"use client";

import { useEffect, useCallback } from "react";
import { useShifts } from "@/hooks/useShifts";
import { useTimer } from "@/hooks/useTimer";
import { emitShiftsUpdated, SHIFTS_UPDATED } from "@/lib/events";
import { formatHms } from "@/lib/utils/calculations";
import { X } from "lucide-react";

interface ClockButtonProps {
  isBreakActive?: boolean;
  setBreakActive?: (value: boolean) => void;
}

export function ClockButton({ isBreakActive = false, setBreakActive }: ClockButtonProps) {
  const { activeShift, clockOut, toggleBreak, refetch } = useShifts();

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);

  const onKillSwitch = useCallback(async () => {
    if (activeShift) {
      try {
        await clockOut(activeShift.id);
        emitShiftsUpdated();
        setBreakActive?.(false);
      } catch {
        // non-blocking
      }
    }
  }, [activeShift?.id, clockOut, setBreakActive]);

  const { elapsedSeconds, liveBreakSeconds, currentBreakDuration } = useTimer({
    startTime: activeShift?.startTime || null,
    breakDuration: activeShift?.breakDuration || 0,
    isBreakActive,
    onKillSwitch,
  });

  const handleEndBreak = async () => {
    if (!activeShift) return;
    try {
      const totalBreakMinutes = currentBreakDuration + Math.ceil(liveBreakSeconds / 60);
      await toggleBreak(activeShift.id, false, totalBreakMinutes);
      emitShiftsUpdated();
      setBreakActive?.(false);
    } catch {
      alert("Failed to toggle break");
    }
  };

  if (activeShift && isBreakActive) {
    return (
      <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
        <div className="text-center mb-6">
          <div className="text-zinc-400 text-sm mb-2">Break</div>
          <div className="text-3xl font-bold text-amber-400 tabular-nums">
            {formatHms(liveBreakSeconds)}
          </div>
        </div>
        <button
          onClick={handleEndBreak}
          className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-6 px-8 rounded-lg transition-colors flex items-center justify-center gap-2 text-xl"
        >
          <X className="w-6 h-6" />
          End Break
        </button>
      </div>
    );
  }

  if (activeShift) {
    return (
      <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
        <div className="text-center">
          <div className="text-zinc-400 text-sm mb-2">Current shift</div>
          <div className="text-3xl font-bold text-zinc-100 tabular-nums">
            {formatHms(elapsedSeconds)}
          </div>
          <p className="text-zinc-500 text-sm mt-2">
            End this shift in &quot;Enter times&quot; below.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
      <p className="text-zinc-400 text-center">
        No active shift. Use &quot;Enter times&quot; below to start one.
      </p>
    </div>
  );
}
