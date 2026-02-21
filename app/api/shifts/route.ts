import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { checkKillSwitch } from "@/lib/utils/compliance";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit");
    const activeOnly = searchParams.get("activeOnly") === "true";

    let query = supabase
      .from("workshifts")
      .select("*")
      .eq("userId", user.id)
      .order("startTime", { ascending: false });

    if (activeOnly) {
      query = query.eq("isActive", true);
    }

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { hourlyRate, workspaceId, startTime, endTime, breakDuration, isManual, isActive } =
      body;

    let resolvedHourlyRate: number;
    if (workspaceId) {
      const { data: workspace, error: wsError } = await supabase
        .from("workspaces")
        .select("hourlyRate")
        .eq("id", workspaceId)
        .eq("userId", user.id)
        .single();
      if (wsError || !workspace) {
        return NextResponse.json({ error: "Workspace not found" }, { status: 400 });
      }
      resolvedHourlyRate = Number(workspace.hourlyRate);
    } else {
      if (!hourlyRate || hourlyRate <= 0) {
        return NextResponse.json(
          { error: "Invalid hourly rate" },
          { status: 400 }
        );
      }
      resolvedHourlyRate = Number(hourlyRate);
    }

    if (isActive !== false) {
      const { data: existingActive } = await supabase
        .from("workshifts")
        .select("id")
        .eq("userId", user.id)
        .eq("isActive", true)
        .single();

      if (existingActive) {
        return NextResponse.json(
          { error: "Active shift already exists" },
          { status: 400 }
        );
      }
    }

    const insertData: Record<string, unknown> = {
      userId: user.id,
      hourlyRate: resolvedHourlyRate,
      breakDuration: breakDuration || 0,
      isManual: isManual ?? false,
      isActive: isActive ?? true,
    };
    if (workspaceId) insertData.workspaceId = workspaceId;

    if (startTime) {
      insertData.startTime = startTime;
    } else {
      insertData.startTime = new Date().toISOString();
    }

    if (endTime) {
      insertData.endTime = endTime;
    }

    const { data, error } = await supabase
      .from("workshifts")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { shiftId, action, isBreakActive, breakDuration, startTime, endTime, hourlyRate, isManual } = body;

    if (!shiftId) {
      return NextResponse.json(
        { error: "Shift ID required" },
        { status: 400 }
      );
    }

    const { data: shift } = await supabase
      .from("workshifts")
      .select("*")
      .eq("id", shiftId)
      .eq("userId", user.id)
      .single();

    if (!shift) {
      return NextResponse.json({ error: "Shift not found" }, { status: 404 });
    }

    let updateData: any = {};

    if (action === "clockOut") {
      updateData.endTime = new Date().toISOString();
      updateData.isActive = false;
      if (breakDuration !== undefined) {
        updateData.breakDuration = breakDuration;
      }
    } else if (action === "toggleBreak") {
      if (breakDuration !== undefined) {
        updateData.breakDuration = breakDuration;
      }
      updateData.updatedAt = new Date().toISOString();
    } else if (action === "updateBreak") {
      updateData.breakDuration = breakDuration;
    } else if (action === "edit") {
      updateData = {
        startTime,
        endTime,
        hourlyRate,
        breakDuration: body.breakDuration,
        isManual: isManual ?? true,
      };
      if (endTime != null) updateData.isActive = false;
    }

    const { data: updated, error } = await supabase
      .from("workshifts")
      .update(updateData)
      .eq("id", shiftId)
      .eq("userId", user.id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Auth error:", authError);
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const shiftId = searchParams.get("shiftId");

    if (!shiftId) {
      return NextResponse.json(
        { error: "Shift ID required" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("workshifts")
      .delete()
      .eq("id", shiftId)
      .eq("userId", user.id);

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
