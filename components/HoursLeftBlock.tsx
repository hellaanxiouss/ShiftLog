"use client";

import { useScheduleSummary } from "@/hooks/useSchedule";
import { formatTime } from "@/lib/utils/calculations";
import Link from "next/link";

export function HoursLeftBlock() {
  const { summary, loading } = useScheduleSummary();

  if (loading) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-zinc-400 text-sm">Loading...</div>
      </div>
    );
  }

  const hasSchedule =
    summary &&
    (summary.scheduledHoursToday > 0 || summary.scheduledHoursWeek > 0);

  if (!hasSchedule) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <p className="text-zinc-500 text-sm">
          <Link href="/schedule" className="text-zinc-400 hover:text-zinc-100 underline">
            Set your schedule
          </Link>{" "}
          to see hours left today and this week.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
      <h3 className="text-zinc-400 text-sm font-medium mb-3">Hours left</h3>
      <div className="space-y-1 text-zinc-100">
        <p>
          Today: <span className="font-semibold">{formatTime(summary!.leftToday)}</span>
        </p>
        <p>
          This week: <span className="font-semibold">{formatTime(summary!.leftWeek)}</span>
        </p>
      </div>
    </div>
  );
}
