"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSettings } from "@/hooks/useSettings";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import Link from "next/link";
import { ArrowLeft, Plus, Pencil, Trash2 } from "lucide-react";
import type { Workspace } from "@/types/shift";

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { defaultHourlyRate, defaultWorkspaceId, loading: settingsLoading, setDefaultRate, setDefaultWorkspaceId } = useSettings();
  const { workspaces, loading: workspacesLoading, createWorkspace, updateWorkspace, deleteWorkspace } = useWorkspaces();
  const router = useRouter();
  const [rateInput, setRateInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [newWsName, setNewWsName] = useState("");
  const [newWsRate, setNewWsRate] = useState("");
  const [addingWs, setAddingWs] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRate, setEditRate] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (defaultHourlyRate != null && defaultHourlyRate > 0) {
      setRateInput(String(defaultHourlyRate));
    } else {
      setRateInput("");
    }
  }, [defaultHourlyRate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(rateInput);
    if (rateInput === "" || isNaN(rate) || rate < 0) {
      setMessage({ type: "error", text: "Enter a valid hourly rate." });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await setDefaultRate(rate);
      setMessage({ type: "success", text: "Default rate saved." });
    } catch {
      setMessage({ type: "error", text: "Failed to save." });
    } finally {
      setSaving(false);
    }
  };

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(newWsRate);
    if (!newWsName.trim() || isNaN(rate) || rate < 0) {
      setMessage({ type: "error", text: "Name and valid rate required." });
      return;
    }
    setAddingWs(true);
    setMessage(null);
    try {
      await createWorkspace(newWsName.trim(), rate);
      setNewWsName("");
      setNewWsRate("");
      setMessage({ type: "success", text: "Workspace added." });
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Failed to add." });
    } finally {
      setAddingWs(false);
    }
  };

  const handleUpdateWorkspace = async (w: Workspace) => {
    const rate = parseFloat(editRate);
    if (!editName.trim() || isNaN(rate) || rate < 0) return;
    try {
      await updateWorkspace(w.id, { name: editName.trim(), hourlyRate: rate });
      setEditingId(null);
    } catch {
      setMessage({ type: "error", text: "Failed to update workspace." });
    }
  };

  const handleDeleteWorkspace = async (id: string) => {
    if (!confirm("Delete this workspace? Shifts linked to it will keep their rate.")) return;
    try {
      await deleteWorkspace(id);
      if (defaultWorkspaceId === id) {
        await setDefaultWorkspaceId(null);
      }
    } catch {
      setMessage({ type: "error", text: "Failed to delete." });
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
            href="/"
            className="flex items-center gap-2 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </Link>
          <Link
            href="/schedule"
            className="ml-auto text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            Schedule
          </Link>
        </header>

        <h1 className="text-3xl font-bold text-zinc-100 mb-6">Settings</h1>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800 max-w-md">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Default hourly rate</h2>
          <p className="text-zinc-400 text-sm mb-4">
            This rate is used when you clock in with one click. You can still choose a different
            rate when clocking in.
          </p>
          {settingsLoading ? (
            <div className="text-zinc-400">Loading...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-zinc-400 text-sm mb-2">Hourly rate ($)</label>
                <input
                  type="number"
                  value={rateInput}
                  onChange={(e) => setRateInput(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-600"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>
              {message && (
                <p
                  className={
                    message.type === "success"
                      ? "text-emerald-400 text-sm"
                      : "text-rose-400 text-sm"
                  }
                >
                  {message.text}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </form>
          )}
        </div>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800 max-w-2xl mt-8">
          <h2 className="text-lg font-semibold text-zinc-100 mb-2">Default workspace</h2>
          <p className="text-zinc-400 text-sm mb-4">
            When you have workspaces, this one is pre-selected when you clock in.
          </p>
          {workspacesLoading ? (
            <div className="text-zinc-400">Loading...</div>
          ) : workspaces.length === 0 ? (
            <p className="text-zinc-500 text-sm">Add a workspace below to set a default.</p>
          ) : (
            <select
              value={defaultWorkspaceId ?? ""}
              onChange={(e) => setDefaultWorkspaceId(e.target.value || null)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-600"
            >
              <option value="">None</option>
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ($ {w.hourlyRate}/hr)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="bg-zinc-900 rounded-lg p-8 border border-zinc-800 max-w-2xl mt-8">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">Workspaces</h2>
          <p className="text-zinc-400 text-sm mb-4">
            Each workspace has a name and hourly rate. When you clock in, you can pick a workspace and its rate is used.
          </p>
          {workspacesLoading ? (
            <div className="text-zinc-400">Loading...</div>
          ) : (
            <>
              <ul className="space-y-3 mb-6">
                {workspaces.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-4 py-3 border-b border-zinc-800 last:border-0"
                  >
                    {editingId === w.id ? (
                      <div className="flex flex-1 gap-2 flex-wrap">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 min-w-[120px] bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm"
                          placeholder="Name"
                        />
                        <input
                          type="number"
                          value={editRate}
                          onChange={(e) => setEditRate(e.target.value)}
                          step="0.01"
                          min="0"
                          className="w-24 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm"
                          placeholder="Rate"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateWorkspace(w)}
                          className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-100 rounded text-sm"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-2 text-zinc-400 hover:text-zinc-100 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-zinc-100">{w.name}</span>
                        <span className="text-zinc-400">$ {w.hourlyRate}/hr</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(w.id);
                              setEditName(w.name);
                              setEditRate(String(w.hourlyRate));
                            }}
                            className="p-2 text-zinc-400 hover:text-zinc-100 rounded"
                            aria-label="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWorkspace(w.id)}
                            className="p-2 text-zinc-400 hover:text-rose-400 rounded"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddWorkspace} className="flex flex-wrap gap-3 items-end">
                <div>
                  <label className="block text-zinc-400 text-xs mb-1">Name</label>
                  <input
                    type="text"
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm w-40"
                    placeholder="e.g. Main job"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs mb-1">Hourly rate ($)</label>
                  <input
                    type="number"
                    value={newWsRate}
                    onChange={(e) => setNewWsRate(e.target.value)}
                    step="0.01"
                    min="0"
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm w-28"
                    placeholder="0.00"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingWs}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg text-sm disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  Add workspace
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
