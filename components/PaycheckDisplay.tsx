"use client";

import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { useShifts } from "@/hooks/useShifts";
import { useCompliance } from "@/hooks/useCompliance";
import { calculatePaycheck, getProjectedEarnings, formatCurrency } from "@/lib/utils/calculations";
import { calculateShiftHours } from "@/lib/utils/compliance";
import { SHIFTS_UPDATED } from "@/lib/events";

export function PaycheckDisplay() {
  const [revealed, setRevealed] = useState(false);
  const { activeShift, shifts, refetch: refetchShifts } = useShifts();
  const { complianceData, loading, error, refetch: refetchCompliance } = useCompliance();

  useEffect(() => {
    const handler = () => {
      refetchShifts();
      refetchCompliance();
    };
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetchShifts, refetchCompliance]);
  const { elapsedHours } = useTimer({
    startTime: activeShift?.startTime || null,
    breakDuration: activeShift?.breakDuration || 0,
    isBreakActive: false,
  });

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

  const completedShiftsEarnings = shifts
    .filter((shift) => shift.endTime && !shift.isActive)
    .reduce((total, shift) => {
      const hours = calculateShiftHours(shift.startTime, shift.endTime!, shift.breakDuration);
      return total + calculatePaycheck(hours, shift.hourlyRate);
    }, 0);

  const activeShiftEarnings = activeShift
    ? calculatePaycheck(elapsedHours, activeShift.hourlyRate)
    : 0;

  const totalEarnings = completedShiftsEarnings + activeShiftEarnings;
  const projectedEarnings = getProjectedEarnings(
    complianceData.safetyBuffer,
    activeShift?.hourlyRate || shifts[0]?.hourlyRate || 0
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setRevealed((r) => !r)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setRevealed((r) => !r)}
      className="bg-zinc-900 rounded-lg p-6 border border-zinc-800 cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-zinc-600 focus:ring-inset"
    >
      <div className="text-zinc-400 text-sm mb-2">Expected Paycheck</div>
      <div
        className={`text-4xl font-bold text-zinc-100 mb-2 transition-all duration-150 ${
          revealed ? "blur-none" : "blur-md"
        }`}
      >
        {formatCurrency(totalEarnings)}
      </div>
      {complianceData.safetyBuffer > 0 && (
        <div
          className={`text-zinc-400 text-sm transition-all duration-150 ${
            revealed ? "blur-none" : "blur-md"
          }`}
        >
          Projected: {formatCurrency(projectedEarnings)} remaining
        </div>
      )}
    </div>
  );
}
