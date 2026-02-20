"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import {
  useScheduleTemplate,
  useScheduleRoster,
  minutesToTime,
  timeToMinutes,
  DAYS,
  type ScheduleSlot,
} from "@/hooks/useSchedule";
import Link from "next/link";
import { ArrowLeft, Upload, Trash2 } from "lucide-react";

export default function SchedulePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { slots, loading: templateLoading, saveTemplate } = useScheduleTemplate();

  const now = new Date();
  const from = new Date(now);
  from.setDate(from.getDate() - 7);
  const to = new Date(now);
  to.setDate(to.getDate() + 60);
  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);

  const { entries, loading: rosterLoading, addEntry, deleteEntry, refetch: refetchRoster } =
    useScheduleRoster(fromStr, toStr);

  const [templateForm, setTemplateForm] = useState<ScheduleSlot[]>([]);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [rosterDate, setRosterDate] = useState("");
  const [rosterStart, setRosterStart] = useState("09:00");
  const [rosterEnd, setRosterEnd] = useState("17:00");
  const [addingRoster, setAddingRoster] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ count?: number; error?: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (slots.length > 0) {
      setTemplateForm([...slots]);
    } else {
      setTemplateForm(
        [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          dayOfWeek,
          startMinutes: 0,
          endMinutes: 0,
        }))
      );
    }
  }, [slots]);

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const toSave = templateForm.filter((s) => s.endMinutes > s.startMinutes);
    setSavingTemplate(true);
    try {
      await saveTemplate(toSave);
    } catch {
      // show error if needed
    } finally {
      setSavingTemplate(false);
    }
  };

  const updateSlot = (dayOfWeek: number, field: "startMinutes" | "endMinutes", value: number) => {
    setTemplateForm((prev) => {
      const existing = prev.find((s) => s.dayOfWeek === dayOfWeek);
      const updated = existing
        ? { ...existing, [field]: value }
        : { dayOfWeek, startMinutes: 0, endMinutes: 0, [field]: value };
      const rest = prev.filter((s) => s.dayOfWeek !== dayOfWeek);
      return [...rest, updated].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    });
  };

  const handleAddRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rosterDate) return;
    const startM = timeToMinutes(rosterStart);
    const endM = timeToMinutes(rosterEnd);
    if (endM <= startM) return;
    setAddingRoster(true);
    try {
      await addEntry(rosterDate, startM, endM);
      setRosterDate("");
    } catch {
      // error
    } finally {
      setAddingRoster(false);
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

  if (authLoading || !user) {
    return (
      <main className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-400">Loading...</div>
      </main>
    );
  }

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
          Set your recurring weekly hours and add date overrides. Used for &quot;hours left
          today/week&quot; and reminders.
        </p>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800 mb-8">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Weekly template</h2>
          <p className="text-zinc-400 text-sm mb-4">
            Set start and end time for each day (leave 00:00–00:00 for off).
          </p>
          {templateLoading ? (
            <div className="text-zinc-400">Loading...</div>
          ) : (
            <form onSubmit={handleSaveTemplate} className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-zinc-400 border-b border-zinc-800">
                      <th className="text-left py-2">Day</th>
                      <th className="text-left py-2">Start</th>
                      <th className="text-left py-2">End</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                      const slot = templateForm.find((s) => s.dayOfWeek === d) ?? {
                        dayOfWeek: d,
                        startMinutes: 0,
                        endMinutes: 0,
                      };
                      return (
                        <tr key={d} className="border-b border-zinc-800/50">
                          <td className="py-2 text-zinc-100">{DAYS[d]}</td>
                          <td className="py-2">
                            <input
                              type="time"
                              value={minutesToTime(slot.startMinutes)}
                              onChange={(e) =>
                                updateSlot(d, "startMinutes", timeToMinutes(e.target.value))
                              }
                              className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-100"
                            />
                          </td>
                          <td className="py-2">
                            <input
                              type="time"
                              value={minutesToTime(slot.endMinutes)}
                              onChange={(e) =>
                                updateSlot(d, "endMinutes", timeToMinutes(e.target.value))
                              }
                              className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-zinc-100"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button
                type="submit"
                disabled={savingTemplate}
                className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium rounded-lg text-sm disabled:opacity-50"
              >
                {savingTemplate ? "Saving..." : "Save template"}
              </button>
            </form>
          )}
        </div>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800 mb-8">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Roster overrides</h2>
          <p className="text-zinc-400 text-sm mb-4">
            Override specific dates (e.g. different hours or days off).
          </p>
          <form onSubmit={handleAddRoster} className="flex flex-wrap gap-3 items-end mb-6">
            <div>
              <label className="block text-zinc-400 text-xs mb-1">Date</label>
              <input
                type="date"
                value={rosterDate}
                onChange={(e) => setRosterDate(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-xs mb-1">Start</label>
              <input
                type="time"
                value={rosterStart}
                onChange={(e) => setRosterStart(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-xs mb-1">End</label>
              <input
                type="time"
                value={rosterEnd}
                onChange={(e) => setRosterEnd(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={addingRoster || !rosterDate}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg text-sm disabled:opacity-50"
            >
              Add
            </button>
          </form>
          {rosterLoading ? (
            <div className="text-zinc-400 text-sm">Loading...</div>
          ) : (
            <ul className="space-y-2">
              {entries.slice(0, 50).map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between py-2 border-b border-zinc-800/50 text-sm"
                >
                  <span className="text-zinc-100">{e.date}</span>
                  <span className="text-zinc-400">
                    {minutesToTime(e.startMinutes)} – {minutesToTime(e.endMinutes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteEntry(e.id)}
                    className="p-1 text-zinc-400 hover:text-rose-400"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
              {entries.length === 0 && (
                <li className="text-zinc-500 text-sm">No overrides in this range.</li>
              )}
            </ul>
          )}
        </div>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Upload CSV</h2>
          <p className="text-zinc-400 text-sm mb-2">
            CSV format: <code className="bg-zinc-800 px-1 rounded">date,start,end</code> with header.
            Date: YYYY-MM-DD. Start/end: HH:MM or decimal hours (e.g. 9.5).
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
