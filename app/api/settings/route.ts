import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("user_settings")
      .select("defaultHourlyRate, defaultWorkspaceId")
      .eq("userId", user.id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ defaultHourlyRate: null, defaultWorkspaceId: null });
      }
      throw error;
    }

    return NextResponse.json({
      defaultHourlyRate: data?.defaultHourlyRate ?? null,
      defaultWorkspaceId: data?.defaultWorkspaceId ?? null,
    });
  } catch (error) {
    console.error("Settings GET error:", error);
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

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { defaultHourlyRate, defaultWorkspaceId } = body;

    if (defaultHourlyRate != null) {
      const rate = parseFloat(String(defaultHourlyRate));
      if (isNaN(rate) || rate < 0) {
        return NextResponse.json(
          { error: "Invalid default hourly rate" },
          { status: 400 }
        );
      }
    }

    const payload: Record<string, unknown> = {
      userId: user.id,
      updatedAt: new Date().toISOString(),
    };
    if (defaultHourlyRate !== undefined) payload.defaultHourlyRate = defaultHourlyRate ?? null;
    if (defaultWorkspaceId !== undefined) payload.defaultWorkspaceId = defaultWorkspaceId ?? null;

    const { data, error } = await supabase
      .from("user_settings")
      .upsert(payload, { onConflict: "userId" })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      defaultHourlyRate: data?.defaultHourlyRate ?? null,
      defaultWorkspaceId: data?.defaultWorkspaceId ?? null,
    });
  } catch (error) {
    console.error("Settings PATCH error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
