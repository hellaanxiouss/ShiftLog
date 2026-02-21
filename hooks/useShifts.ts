"use client";

import { useState, useEffect } from "react";
import { WorkShift } from "@/types/shift";
import { useAuth } from "@/lib/auth/AuthProvider";

export function useShifts() {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [activeShift, setActiveShift] = useState<WorkShift | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchShifts = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch("/api/shifts", {
        credentials: "include",
      });
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch shifts");
      }
      const data = await response.json();
      setShifts(data);
      const active = data.find((shift: WorkShift) => shift.isActive);
      setActiveShift(active || null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const clockIn = async (hourlyRate: number, workspaceId?: string) => {
    try {
      const body: { hourlyRate: number; workspaceId?: string } = { hourlyRate };
      if (workspaceId) body.workspaceId = workspaceId;
      const response = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to clock in");
      }
      await fetchShifts();
    } catch (err) {
      throw err;
    }
  };

  const createManualShift = async (params: {
    startTime: string;
    endTime?: string | null;
    hourlyRate: number;
    workspaceId?: string;
  }) => {
    try {
      const body: Record<string, unknown> = {
        startTime: params.startTime,
        isManual: true,
        isActive: !params.endTime,
        hourlyRate: params.hourlyRate,
      };
      if (params.workspaceId) body.workspaceId = params.workspaceId;
      if (params.endTime) body.endTime = params.endTime;
      const response = await fetch("/api/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to create shift");
      }
      await fetchShifts();
    } catch (err) {
      throw err;
    }
  };

  const clockOut = async (shiftId: string) => {
    try {
      const response = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ shiftId, action: "clockOut" }),
      });
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to clock out");
      }
      await fetchShifts();
    } catch (err) {
      throw err;
    }
  };

  const toggleBreak = async (shiftId: string, isBreakActive: boolean, breakDuration?: number) => {
    try {
      const response = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ 
          shiftId, 
          action: "toggleBreak", 
          isBreakActive,
          breakDuration,
        }),
      });
      if (!response.ok) {
        throw new Error("Failed to toggle break");
      }
      await fetchShifts();
    } catch (err) {
      throw err;
    }
  };

  const updateBreakDuration = async (shiftId: string, breakDuration: number) => {
    try {
      const response = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ shiftId, action: "updateBreak", breakDuration }),
      });
      if (!response.ok) {
        throw new Error("Failed to update break duration");
      }
      await fetchShifts();
    } catch (err) {
      throw err;
    }
  };

  useEffect(() => {
    if (user) {
      fetchShifts();
      const interval = setInterval(fetchShifts, 30000);
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [user]);

  return {
    shifts,
    activeShift,
    loading,
    error,
    clockIn,
    clockOut,
    createManualShift,
    toggleBreak,
    updateBreakDuration,
    refetch: fetchShifts,
  };
}
