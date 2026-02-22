import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { calculateShiftHours } from "@/lib/utils/compliance";

function getWeekStartString(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff));
  return monday.toISOString().slice(0, 10);
}

function slotHours(startMinutes: number, endMinutes: number): number {
  return Math.max(0, (endMinutes - startMinutes) / 60);
}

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

    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const today =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? dateParam
        : new Date().toISOString().slice(0, 10);

    const weekStartStr = getWeekStartString(new Date(today + "T12:00:00Z"));

    const [slotsRes, rosterRes, rosterWeekRes, shiftsRes] = await Promise.all([
      supabase
        .from("schedule_slots")
        .select("dayOfWeek, startMinutes, endMinutes")
        .eq("userId", user.id),
      supabase
        .from("schedule_roster")
        .select("date, startMinutes, endMinutes")
        .eq("userId", user.id)
        .eq("date", today)
        .maybeSingle(),
      supabase
        .from("schedule_roster")
        .select("date, startMinutes, endMinutes")
        .eq("userId", user.id)
        .gte("date", weekStartStr)
        .lte("date", today),
      supabase
        .from("workshifts")
        .select("*")
        .eq("userId", user.id)
        .order("startTime", { ascending: false }),
    ]);

    if (slotsRes.error) throw slotsRes.error;
    if (rosterRes.error) throw rosterRes.error;
    if (rosterWeekRes.error) throw rosterWeekRes.error;
    if (shiftsRes.error) throw shiftsRes.error;

    const slots = slotsRes.data ?? [];
    const rosterToday = rosterRes.data;
    const rosterWeek = rosterWeekRes.data ?? [];
    const shifts = shiftsRes.data ?? [];

    let scheduledHoursToday = 0;
    if (rosterToday) {
      scheduledHoursToday = slotHours(rosterToday.startMinutes, rosterToday.endMinutes);
    } else {
      const dayOfWeek = new Date(today + "T12:00:00Z").getUTCDay();
      const daySlots = slots.filter((s) => s.dayOfWeek === dayOfWeek);
      scheduledHoursToday = daySlots.reduce(
        (sum, s) => sum + slotHours(s.startMinutes, s.endMinutes),
        0
      );
    }

    const rosterDates = new Set(rosterWeek.map((r) => r.date));
    let scheduledHoursWeek = 0;
    const weekStartDate = new Date(weekStartStr + "T00:00:00Z");
    const todayEnd = new Date(today + "T23:59:59.999Z");
    for (let d = new Date(weekStartDate); d <= todayEnd; d.setUTCDate(d.getUTCDate() + 1)) {
      const dateStr = d.toISOString().slice(0, 10);
      const rosterEntry = rosterWeek.find((r) => r.date === dateStr);
      if (rosterEntry) {
        scheduledHoursWeek += slotHours(rosterEntry.startMinutes, rosterEntry.endMinutes);
      } else {
        const daySlots = slots.filter((s) => s.dayOfWeek === d.getUTCDay());
        scheduledHoursWeek += daySlots.reduce(
          (sum, s) => sum + slotHours(s.startMinutes, s.endMinutes),
          0
        );
      }
    }

    const workedToday = shifts
      .filter((s) => {
        const start = new Date(s.startTime);
        const startStr = start.toISOString().slice(0, 10);
        if (startStr === today) {
          if (s.endTime) {
            return true;
          }
          return true;
        }
        if (s.endTime) {
          const end = new Date(s.endTime);
          const endStr = end.toISOString().slice(0, 10);
          if (endStr === today) return true;
        }
        return false;
      })
      .reduce((acc, s) => {
        const start = new Date(s.startTime);
        const end = s.endTime ? new Date(s.endTime) : new Date();
        const dayStart = new Date(today + "T00:00:00Z").getTime();
        const dayEnd = new Date(today + "T23:59:59.999Z").getTime();
        const overlapStart = Math.max(start.getTime(), dayStart);
        const overlapEnd = Math.min(end.getTime(), dayEnd);
        if (overlapEnd > overlapStart) {
          const minutes = (overlapEnd - overlapStart) / (1000 * 60);
          const breakM = s.breakDuration || 0;
          acc += Math.max(0, (minutes - breakM) / 60);
        }
        return acc;
      }, 0);

    const weekStart = weekStartDate.getTime();
    const weekEnd = new Date(today + "T23:59:59.999Z").getTime();
    let workedWeek = 0;
    shifts.forEach((s) => {
      const start = new Date(s.startTime).getTime();
      if (start < weekStart || start > weekEnd) return;
      const end = s.endTime ? new Date(s.endTime).getTime() : Date.now();
      const effectiveEnd = Math.min(end, weekEnd);
      if (effectiveEnd <= start) return;
      const minutes = (effectiveEnd - start) / (1000 * 60);
      workedWeek += Math.max(0, (minutes - (s.breakDuration || 0)) / 60);
    });
    workedWeek = Math.round(workedWeek * 100) / 100;

    const leftToday = Math.max(0, scheduledHoursToday - workedToday);
    const leftWeek = Math.max(0, scheduledHoursWeek - workedWeek);

    return NextResponse.json({
      scheduledHoursToday,
      scheduledHoursWeek,
      workedToday,
      workedWeek,
      leftToday,
      leftWeek,
    });
  } catch (error) {
    console.error("Schedule summary error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
