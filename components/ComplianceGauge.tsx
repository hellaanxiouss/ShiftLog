"use client";

import { useEffect } from "react";
import { useCompliance } from "@/hooks/useCompliance";
import { WEEKLY_LIMIT } from "@/lib/utils/compliance";
import { formatTime } from "@/lib/utils/calculations";
import { SHIFTS_UPDATED } from "@/lib/events";

export function ComplianceGauge() {
  const { complianceData, loading, error, refetch } = useCompliance();

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);

  if (loading) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-zinc-400">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-rose-400 text-sm">Error: {error}</div>
      </div>
    );
  }

  if (!complianceData) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-zinc-400">No data available</div>
      </div>
    );
  }

  const percentage = Math.min(100, (complianceData.weeklyTotal / WEEKLY_LIMIT) * 100);
  
  let gradientColor = "from-emerald-500 to-emerald-400";
  if (complianceData.weeklyTotal >= 18) {
    gradientColor = "from-rose-500 to-rose-400";
  } else if (complianceData.weeklyTotal >= 15) {
    gradientColor = "from-amber-500 to-amber-400";
  }

  return (
    <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
      <div className="flex justify-between items-center mb-3">
        <div className="text-zinc-400 text-sm">Weekly Limit</div>
        <div className="text-zinc-100 font-semibold">
          {formatTime(complianceData.weeklyTotal)} / {WEEKLY_LIMIT}h
        </div>
      </div>
      <div className="w-full bg-zinc-800 rounded-full h-4 mb-3">
        <div
          className={`h-4 rounded-full bg-gradient-to-r ${gradientColor} transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="flex justify-between items-center text-sm">
        <div className="text-zinc-400">
          Remaining: {formatTime(complianceData.safetyBuffer)}
        </div>
        {complianceData.dailyQuota > 0 && (
          <div className="text-zinc-400">
            Daily Quota: {formatTime(complianceData.dailyQuota)}/day
          </div>
        )}
      </div>
      {complianceData.isWarning && (
        <div className="mt-3 text-amber-400 text-sm">
          ⚠️ Approaching weekly limit
        </div>
      )}
      {complianceData.isLimitReached && (
        <div className="mt-3 text-rose-400 text-sm">
          ⛔ Weekly limit reached
        </div>
      )}
    </div>
  );
}
