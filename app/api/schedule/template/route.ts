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
      .from("schedule_slots")
      .select("id, dayOfWeek, startMinutes, endMinutes")
      .eq("userId", user.id)
      .order("dayOfWeek");

    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("Schedule template GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    const slots = Array.isArray(body) ? body : body.slots;
    if (!Array.isArray(slots)) {
      return NextResponse.json({ error: "slots array required" }, { status: 400 });
    }

    const valid = slots.every(
      (s: unknown) =>
        typeof s === "object" &&
        s !== null &&
        typeof (s as { dayOfWeek?: number }).dayOfWeek === "number" &&
        typeof (s as { startMinutes?: number }).startMinutes === "number" &&
        typeof (s as { endMinutes?: number }).endMinutes === "number"
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Each slot must have dayOfWeek (0-6), startMinutes, endMinutes" },
        { status: 400 }
      );
    }

    await supabase.from("schedule_slots").delete().eq("userId", user.id);

    if (slots.length > 0) {
      const rows = slots.map(
        (s: { dayOfWeek: number; startMinutes: number; endMinutes: number }) => ({
          userId: user.id,
          dayOfWeek: s.dayOfWeek,
          startMinutes: s.startMinutes,
          endMinutes: s.endMinutes,
        })
      );
      const { error: insertError } = await supabase.from("schedule_slots").insert(rows);
      if (insertError) throw insertError;
    }

    const { data, error: fetchError } = await supabase
      .from("schedule_slots")
      .select("id, dayOfWeek, startMinutes, endMinutes")
      .eq("userId", user.id)
      .order("dayOfWeek");

    if (fetchError) throw fetchError;
    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("Schedule template PUT error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
