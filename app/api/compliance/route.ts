import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  calculateWeeklyTotal,
  getSafetyBuffer,
  calculateDailyQuota,
  getDaysRemainingInWeek,
  WEEKLY_LIMIT,
} from "@/lib/utils/compliance";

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

    const { data: shifts, error } = await supabase
      .from("workshifts")
      .select("*")
      .eq("userId", user.id)
      .order("startTime", { ascending: false });

    if (error) {
      throw error;
    }

    const weeklyTotal = calculateWeeklyTotal(shifts || []);
    const safetyBuffer = getSafetyBuffer(weeklyTotal);
    const daysRemaining = getDaysRemainingInWeek();
    const dailyQuota = calculateDailyQuota(weeklyTotal, daysRemaining);
    const isLimitReached = weeklyTotal >= WEEKLY_LIMIT;
    const isWarning = weeklyTotal >= 18;

    return NextResponse.json({
      weeklyTotal,
      safetyBuffer,
      dailyQuota,
      daysRemaining,
      isLimitReached,
      isWarning,
    });
  } catch (error) {
    console.error("Compliance API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
