"use client";

import { useState, useEffect, useCallback } from "react";
import { useShifts } from "@/hooks/useShifts";
import { useTimer } from "@/hooks/useTimer";
import { useCompliance } from "@/hooks/useCompliance";
import { emitShiftsUpdated, SHIFTS_UPDATED } from "@/lib/events";
import { useSettings } from "@/hooks/useSettings";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { formatHms } from "@/lib/utils/calculations";
import { Clock, PlayCircle, StopCircle, X } from "lucide-react";

interface ClockButtonProps {
  isBreakActive?: boolean;
  setBreakActive?: (value: boolean) => void;
}

export function ClockButton({ isBreakActive = false, setBreakActive }: ClockButtonProps) {
  const { activeShift, clockIn, clockOut, toggleBreak, refetch } = useShifts();
  const { complianceData } = useCompliance();

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);
  const { defaultHourlyRate, defaultWorkspaceId, setDefaultRate } = useSettings();
  const { workspaces } = useWorkspaces();
  const defaultWorkspace = workspaces.find((w) => w.id === defaultWorkspaceId) ?? workspaces[0];
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [hourlyRate, setHourlyRate] = useState("");
  const [showRateInput, setShowRateInput] = useState(false);
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const selectedWorkspace = workspaces.find((w) => w.id === selectedWorkspaceId) ?? defaultWorkspace;

  useEffect(() => {
    if (showRateInput && defaultHourlyRate != null && defaultHourlyRate > 0) {
      setHourlyRate(String(defaultHourlyRate));
    }
  }, [showRateInput, defaultHourlyRate]);

  useEffect(() => {
    if (defaultWorkspace?.id && selectedWorkspaceId === null) {
      setSelectedWorkspaceId(defaultWorkspace.id);
    }
  }, [defaultWorkspace?.id, selectedWorkspaceId]);

  const handleClockIn = async (rateOverride?: number, workspaceIdOverride?: string) => {
    const rate = rateOverride ?? parseFloat(hourlyRate);
    if (!rate || rate <= 0) {
      alert("Please enter a valid hourly rate");
      return;
    }
    setIsLoading(true);
    try {
      await clockIn(rate, workspaceIdOverride);
      emitShiftsUpdated();
      if (saveAsDefault && !rateOverride) {
        try {
          await setDefaultRate(rate);
        } catch {
          // non-blocking
        }
      }
      setShowRateInput(false);
      setHourlyRate("");
    } catch (error) {
      alert("Failed to clock in");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!activeShift) return;
    setIsLoading(true);
    try {
      await clockOut(activeShift.id);
      emitShiftsUpdated();
      setBreakActive?.(false);
    } catch (error) {
      alert("Failed to clock out");
    } finally {
      setIsLoading(false);
    }
  };

  const onKillSwitch = useCallback(async () => {
    if (activeShift) await handleClockOut();
  }, [activeShift?.id]);

  const { elapsedSeconds, liveBreakSeconds, currentBreakDuration } = useTimer({
    startTime: activeShift?.startTime || null,
    breakDuration: activeShift?.breakDuration || 0,
    isBreakActive,
    onKillSwitch,
  });

  const handleEndBreak = async () => {
    if (!activeShift) return;
    setIsLoading(true);
    try {
      const totalBreakMinutes = currentBreakDuration + Math.ceil(liveBreakSeconds / 60);
      await toggleBreak(activeShift.id, false, totalBreakMinutes);
      emitShiftsUpdated();
      setBreakActive?.(false);
    } catch (error) {
      alert("Failed to toggle break");
    } finally {
      setIsLoading(false);
    }
  };

  const isDisabled =
    complianceData?.isLimitReached || isLoading || (showRateInput && !hourlyRate);

  if (showRateInput && !activeShift) {
    return (
      <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
        <div className="space-y-4">
          <div>
            <label className="block text-zinc-400 text-sm mb-2">
              Hourly Rate ($)
            </label>
            <input
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-600"
              placeholder="0.00"
              step="0.01"
              min="0"
              autoFocus
            />
          </div>
          <label className="flex items-center gap-2 text-zinc-400 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={saveAsDefault}
              onChange={(e) => setSaveAsDefault(e.target.checked)}
              className="rounded border-zinc-600 bg-zinc-800 text-zinc-100 focus:ring-zinc-500"
            />
            Save as my default rate
          </label>
          <div className="flex gap-3">
            <button
              onClick={() => handleClockIn()}
              disabled={isDisabled}
              className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-4 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PlayCircle className="w-5 h-5" />
              Clock In
            </button>
            <button
              onClick={() => {
                setShowRateInput(false);
                setHourlyRate("");
              }}
              className="px-6 py-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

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
          disabled={isLoading}
          className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-6 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xl"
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
        <div className="text-center mb-6">
          <div className="text-zinc-400 text-sm mb-2">Current Shift</div>
          <div className="text-3xl font-bold text-zinc-100 tabular-nums">
            {formatHms(elapsedSeconds)}
          </div>
        </div>
        <button
          onClick={handleClockOut}
          disabled={isLoading}
          className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-6 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xl"
        >
          <StopCircle className="w-6 h-6" />
          Clock Out
        </button>
      </div>
    );
  }

  const hasWorkspace = selectedWorkspace && workspaces.length > 0;
  const hasDefaultRate =
    defaultHourlyRate != null && defaultHourlyRate > 0;

  return (
    <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
      {hasWorkspace ? (
        <div className="space-y-3">
          <div>
            <label className="block text-zinc-400 text-sm mb-2">Workspace</label>
            <select
              value={selectedWorkspaceId ?? ""}
              onChange={(e) => setSelectedWorkspaceId(e.target.value || null)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-600"
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — $ {w.hourlyRate}/hr
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() =>
              handleClockIn(selectedWorkspace!.hourlyRate, selectedWorkspace!.id)
            }
            disabled={isDisabled}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-12 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-2xl"
          >
            <Clock className="w-8 h-8" />
            Clock In
          </button>
          <button
            type="button"
            onClick={() => setShowRateInput(true)}
            className="w-full text-zinc-500 hover:text-zinc-400 text-sm transition-colors"
          >
            Use different rate (no workspace)
          </button>
        </div>
      ) : hasDefaultRate ? (
        <div className="space-y-3">
          <button
            onClick={() => handleClockIn(defaultHourlyRate!)}
            disabled={isDisabled}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-12 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-2xl"
          >
            <Clock className="w-8 h-8" />
            Clock In
          </button>
          <button
            type="button"
            onClick={() => setShowRateInput(true)}
            className="w-full text-zinc-500 hover:text-zinc-400 text-sm transition-colors"
          >
            Use different rate
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowRateInput(true)}
          disabled={isDisabled}
          className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-12 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-2xl"
        >
          <Clock className="w-8 h-8" />
          Clock In
        </button>
      )}
    </div>
  );
}
