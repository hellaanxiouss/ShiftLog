"use client";

import { useState, useEffect } from "react";
import { useShifts } from "@/hooks/useShifts";
import { useSettings } from "@/hooks/useSettings";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useCompliance } from "@/hooks/useCompliance";
import { emitShiftsUpdated, SHIFTS_UPDATED } from "@/lib/events";
import { CalendarClock, Plus } from "lucide-react";

function toDatetimeLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const inputClass =
  "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-600";

export function ManualClockEntry() {
  const { activeShift, createManualShift, clockOut, refetch } = useShifts();
  const { defaultHourlyRate, defaultWorkspaceId } = useSettings();
  const { workspaces } = useWorkspaces();
  const { complianceData } = useCompliance();
  const defaultWorkspace = workspaces.find((w) => w.id === defaultWorkspaceId) ?? workspaces[0];

  const now = new Date();
  const [clockInLocal, setClockInLocal] = useState(toDatetimeLocal(now));
  const [clockOutLocal, setClockOutLocal] = useState("");
  const [showEndTime, setShowEndTime] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [hourlyRate, setHourlyRate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [endingShift, setEndingShift] = useState(false);

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);

  useEffect(() => {
    if (defaultWorkspace?.id && workspaceId === null) {
      setWorkspaceId(defaultWorkspace.id);
    }
  }, [defaultWorkspace?.id, workspaceId]);

  useEffect(() => {
    if (defaultHourlyRate != null && defaultHourlyRate > 0 && !hourlyRate) {
      setHourlyRate(String(defaultHourlyRate));
    }
  }, [defaultHourlyRate, hourlyRate]);

  const selectedWorkspace = workspaces.find((w) => w.id === workspaceId);
  const rate = selectedWorkspace?.hourlyRate ?? parseFloat(hourlyRate);
  const isLogPastOnly = !!activeShift;
  const hasEndTime = clockOutLocal.trim() !== "";
  const showEndField = activeShift || showEndTime || hasEndTime;
  const canStart = !isLogPastOnly && !hasEndTime && rate > 0;
  const canLog = rate > 0 && clockInLocal && (hasEndTime || isLogPastOnly);
  const canSubmit = isLogPastOnly ? canLog && hasEndTime : canStart || canLog;
  const isDisabled = complianceData?.isLimitReached || isLoading || !canSubmit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const startIso = new Date(clockInLocal).toISOString();
    const endIso = clockOutLocal ? new Date(clockOutLocal).toISOString() : null;

    if (isLogPastOnly && !endIso) return;
    if (endIso && new Date(clockOutLocal) <= new Date(clockInLocal)) {
      alert("End must be after start");
      return;
    }

    setIsLoading(true);
    try {
      await createManualShift({
        startTime: startIso,
        endTime: endIso ?? undefined,
        hourlyRate: rate,
        workspaceId: selectedWorkspace?.id,
      });
      emitShiftsUpdated();
      setClockOutLocal("");
      setShowEndTime(false);
      setClockInLocal(toDatetimeLocal(new Date()));
    } catch {
      alert("Failed to save shift");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
      <div className="flex items-center gap-2 text-zinc-400 text-sm mb-3">
        <CalendarClock className="w-4 h-4" />
        <span>Enter times</span>
      </div>
      {activeShift && (
        <div className="mb-4 space-y-2">
          <p className="text-zinc-500 text-xs">
            Active shift started {new Date(activeShift.startTime).toLocaleString()}.
          </p>
          <button
            type="button"
            disabled={endingShift}
            onClick={async () => {
              setEndingShift(true);
              try {
                await clockOut(activeShift.id);
                emitShiftsUpdated();
              } catch {
                alert("Failed to end shift");
              } finally {
                setEndingShift(false);
              }
            }}
            className="w-full bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 text-sm"
          >
            {endingShift ? "Ending..." : "End shift now"}
          </button>
          <p className="text-zinc-600 text-xs">Or log a past shift below.</p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-zinc-500 text-xs mb-1">Start</label>
            <input
              type="datetime-local"
              value={clockInLocal}
              onChange={(e) => setClockInLocal(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          {showEndField ? (
            <div>
              <label className="block text-zinc-500 text-xs mb-1">
                End {activeShift ? "" : "(optional)"}
              </label>
              <input
                type="datetime-local"
                value={clockOutLocal}
                onChange={(e) => setClockOutLocal(e.target.value)}
                className={inputClass}
                min={clockInLocal || undefined}
                required={!!activeShift}
              />
            </div>
          ) : (
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowEndTime(true)}
                className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-400 text-xs py-2"
              >
                <Plus className="w-3.5 h-3.5" />
                Add end time
              </button>
            </div>
          )}
        </div>
        {workspaces.length > 0 ? (
          <div>
            <label className="block text-zinc-500 text-xs mb-1">Workspace</label>
            <select
              value={workspaceId ?? ""}
              onChange={(e) => setWorkspaceId(e.target.value || null)}
              className={inputClass}
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — ${w.hourlyRate}/hr
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-zinc-500 text-xs mb-1">Rate ($/hr)</label>
            <input
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="0"
              step="0.01"
              min="0"
              className={inputClass}
            />
          </div>
        )}
        <button
          type="submit"
          disabled={isDisabled}
          className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading
            ? "Saving..."
            : activeShift
              ? "Log past shift"
              : hasEndTime
                ? "Log shift"
                : "Start"}
        </button>
      </form>
    </div>
  );
}
