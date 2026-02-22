"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useScheduleTemplate, useScheduleRoster, timeToMinutes, minutesToTime, DAYS } from "@/hooks/useSchedule";
import type { ScheduleSlot } from "@/hooks/useSchedule";
import Link from "next/link";
import { ArrowLeft, Upload, Plus } from "lucide-react";

function getTimeOptions() {
  const out: { value: string; minutes: number }[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      if (h === 23 && m === 30) break;
      const str = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      out.push({ value: str, minutes: h * 60 + m });
    }
  }
  return out;
}

const TIME_OPTIONS = getTimeOptions();
const DAY_OPTIONS = DAYS.map((label, i) => ({ value: i, label }));

export default function SchedulePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ count?: number; error?: string } | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [addDay, setAddDay] = useState(1);
  const [addStart, setAddStart] = useState("09:00");
  const [addEnd, setAddEnd] = useState("17:00");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const { slots, saveTemplate, refetch: refetchTemplate, loading: templateLoading } = useScheduleTemplate();

  const now = new Date();
  const from = new Date(now);
  from.setDate(from.getDate() - 7);
  const to = new Date(now);
  to.setDate(to.getDate() + 60);
  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);
  const { refetch: refetchRoster } = useScheduleRoster(fromStr, toStr);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <main className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-400">Loading...</div>
      </main>
    );
  }

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const startM = timeToMinutes(addStart);
    const endM = timeToMinutes(addEnd);
    if (endM <= startM) {
      setAddError("End must be after start");
      return;
    }
    setAdding(true);
    try {
      const newSlot: ScheduleSlot = { dayOfWeek: addDay, startMinutes: startM, endMinutes: endM };
      const newSlots: ScheduleSlot[] = [...slots, newSlot].sort(
        (a, b) => a.dayOfWeek - b.dayOfWeek || a.startMinutes - b.startMinutes
      );
      await saveTemplate(newSlots);
      setAddStart("09:00");
      setAddEnd("17:00");
      setShowAdd(false);
    } catch {
      setAddError("Failed to add");
    } finally {
      setAdding(false);
    }
  };

  const removeSlot = async (slot: ScheduleSlot) => {
    if (slot.id) {
      const newSlots = slots.filter((s) => s.id !== slot.id);
      await saveTemplate(newSlots);
    } else {
      const newSlots = slots.filter(
        (s) =>
          !(s.dayOfWeek === slot.dayOfWeek && s.startMinutes === slot.startMinutes && s.endMinutes === slot.endMinutes)
      );
      await saveTemplate(newSlots);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadResult({ error: "Select a file" });
      return;
    }
    setUploading(true);
    setUploadResult(null);
    try {
      const formData = new FormData();
      formData.set("file", uploadFile);
      const response = await fetch("/api/schedule/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setUploadResult({ error: data.error || "Upload failed" });
        return;
      }
      setUploadResult({ count: data.count });
      setUploadFile(null);
      await refetchRoster();
    } catch {
      setUploadResult({ error: "Upload failed" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <header className="mb-8 flex items-center gap-4">
          <Link
            href="/settings"
            className="flex items-center gap-2 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Settings
          </Link>
        </header>

        <h1 className="text-3xl font-bold text-zinc-100 mb-6">Schedule</h1>
        <p className="text-zinc-400 text-sm mb-8">
          Set your recurring weekly hours (Mon–Sun). Used for &quot;hours left today/week&quot; on the dashboard.
        </p>

        <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800 mb-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-zinc-100">Weekly schedule</h2>
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg text-sm"
            >
              <Plus className="w-4 h-4" />
              {showAdd ? "Cancel" : "Add"}
            </button>
          </div>
          {showAdd && (
            <form onSubmit={handleAddEntry} className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-zinc-400 text-xs mb-1">Day</label>
                <select
                  value={addDay}
                  onChange={(e) => setAddDay(Number(e.target.value))}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm min-w-[100px]"
                >
                  {DAY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 text-xs mb-1">Start</label>
                <select
                  value={addStart}
                  onChange={(e) => setAddStart(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm min-w-[100px]"
                >
                  {TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-400 text-xs mb-1">End</label>
                <select
                  value={addEnd}
                  onChange={(e) => setAddEnd(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm min-w-[100px]"
                >
                  {TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={adding}
                className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-100 rounded-lg text-sm disabled:opacity-50"
              >
                {adding ? "Adding..." : "Add"}
              </button>
              {addError && <p className="text-rose-400 text-sm w-full">{addError}</p>}
            </form>
          )}
          {!templateLoading && slots.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm border-t border-zinc-800 pt-4">
              {slots
                .filter((s) => s.endMinutes > s.startMinutes)
                .map((s, i) => (
                  <li key={s.id ?? `${s.dayOfWeek}-${s.startMinutes}-${i}`} className="flex items-center justify-between text-zinc-300">
                    <span>{DAYS[s.dayOfWeek]}</span>
                    <span className="text-zinc-400">
                      {minutesToTime(s.startMinutes)} – {minutesToTime(s.endMinutes)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSlot(s)}
                      className="text-zinc-500 hover:text-rose-400 text-xs"
                    >
                      Remove
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {!templateLoading && slots.length === 0 && !showAdd && (
            <p className="text-zinc-500 text-sm mt-2">No days set. Click Add to set hours for each day.</p>
          )}
        </div>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Upload CSV</h2>
          <p className="text-zinc-400 text-sm mb-2">
            Format: <code className="bg-zinc-800 px-1 rounded">date,start,end</code> with header. Date: YYYY-MM-DD. Start/end: HH:MM or decimal hours (e.g. 9.5).
          </p>
          <form onSubmit={handleUpload} className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-zinc-400 text-xs mb-1">File</label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="block text-zinc-400 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={uploading || !uploadFile}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg text-sm disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </form>
          {uploadResult && (
            <p
              className={
                uploadResult.error
                  ? "text-rose-400 text-sm mt-2"
                  : "text-emerald-400 text-sm mt-2"
              }
            >
              {uploadResult.error ?? `Imported ${uploadResult.count} row(s).`}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
