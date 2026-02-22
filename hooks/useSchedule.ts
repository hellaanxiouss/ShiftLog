"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";

export interface ScheduleSlot {
  id?: string;
  dayOfWeek: number;
  startMinutes: number;
  endMinutes: number;
}

export interface ScheduleRosterEntry {
  id: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  createdAt?: string;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function useScheduleTemplate() {
  const { user } = useAuth();
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplate = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/schedule/template", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setSlots(Array.isArray(data) ? data : []);
    } catch {
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTemplate();
  }, [fetchTemplate]);

  const saveTemplate = useCallback(
    async (newSlots: ScheduleSlot[]) => {
      if (!user) return;
      const response = await fetch("/api/schedule/template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(newSlots),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save");
      }
      const data = await response.json();
      setSlots(Array.isArray(data) ? data : []);
    },
    [user]
  );

  return { slots, loading, saveTemplate, refetch: fetchTemplate };
}

export function useScheduleRoster(from?: string, to?: string) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<ScheduleRosterEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRoster = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    try {
      const response = await fetch(`/api/schedule/roster?${params}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setEntries(Array.isArray(data) ? data : []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [user, from, to]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const addEntry = useCallback(
    async (date: string, startMinutes: number, endMinutes: number) => {
      if (!user) return;
      const response = await fetch("/api/schedule/roster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ date, startMinutes, endMinutes }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to add");
      }
      await fetchRoster();
    },
    [user, fetchRoster]
  );

  const deleteEntry = useCallback(
    async (id: string) => {
      if (!user) return;
      const response = await fetch(`/api/schedule/roster/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to delete");
      setEntries((prev) => prev.filter((e) => e.id !== id));
    },
    [user]
  );

  return { entries, loading, addEntry, deleteEntry, refetch: fetchRoster };
}

export function minutesToTime(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
}

export function timeToMinutes(time: string): number {
  const [h, min] = time.split(":").map(Number);
  return (h || 0) * 60 + (min || 0);
}

export interface ScheduleSummary {
  scheduledHoursToday: number;
  scheduledHoursWeek: number;
  workedToday: number;
  workedWeek: number;
  leftToday: number;
  leftWeek: number;
}

function getLocalDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useScheduleSummary(date?: string) {
  const { user } = useAuth();
  const [summary, setSummary] = useState<ScheduleSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    const d = date ?? getLocalDateString();
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(
        `/api/schedule/summary?date=${encodeURIComponent(d)}`,
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [user, date]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setSummary(null);
      return;
    }
    setLoading(true);
    fetchSummary();
  }, [user, date, fetchSummary]);

  return { summary, loading, refetch: fetchSummary };
}

export { DAYS };
