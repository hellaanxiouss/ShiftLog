"use client";

import { useEffect } from "react";
import { useShifts } from "@/hooks/useShifts";
import { formatDuration, formatCurrency } from "@/lib/utils/calculations";
import { WorkShift } from "@/types/shift";
import { Clock, Edit, Trash2, Plus } from "lucide-react";
import { useState } from "react";
import { ManualShiftForm } from "./ManualShiftForm";
import { emitShiftsUpdated, SHIFTS_UPDATED } from "@/lib/events";

export function ActivityFeed() {
  const { shifts, loading, refetch } = useShifts();
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);

  const refreshHoursWorked = async () => {
    await refetch();
    emitShiftsUpdated();
  };

  if (loading) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-zinc-400">Loading shifts...</div>
      </div>
    );
  }

  const recentShifts = shifts.slice(0, 5);

  if (recentShifts.length === 0) {
    return (
      <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
        <div className="text-zinc-400 text-center">No shifts recorded yet</div>
      </div>
    );
  }

  const handleSave = async (shiftData: Partial<WorkShift>) => {
    const opts = {
      headers: { "Content-Type": "application/json" } as const,
      credentials: "include" as const,
    };
    if (editingShift) {
      const res = await fetch("/api/shifts", {
        ...opts,
        method: "PATCH",
        body: JSON.stringify({
          shiftId: editingShift.id,
          action: "edit",
          ...shiftData,
        }),
      });
      if (!res.ok) throw new Error("Failed to update shift");
    } else {
      const res = await fetch("/api/shifts", {
        ...opts,
        method: "POST",
        body: JSON.stringify({
          ...shiftData,
          isActive: false,
        }),
      });
      if (!res.ok) throw new Error("Failed to add shift");
    }
    await refreshHoursWorked();
    setEditingShift(null);
    setShowAddForm(false);
  };

  return (
    <div className="bg-zinc-900 rounded-lg p-6 border border-zinc-800">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-zinc-400" />
          <h2 className="text-xl font-semibold text-zinc-100">Recent Shifts</h2>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-lg transition-colors text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Manual
        </button>
      </div>
      <div className="space-y-3">
        {recentShifts.map((shift) => {
          const startDate = new Date(shift.startTime);
          const earnings = shift.endTime
            ? ((new Date(shift.endTime).getTime() -
                startDate.getTime()) /
                (1000 * 60 * 60) -
                shift.breakDuration / 60) *
              shift.hourlyRate
            : 0;

          return (
            <div
              key={shift.id}
              className="bg-zinc-800 rounded-lg p-4 border border-zinc-700"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="text-zinc-100 font-medium mb-1">
                    {startDate.toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </div>
                  <div className="text-zinc-400 text-sm">
                    {formatDuration(shift.startTime, shift.endTime, shift.breakDuration)}
                    {shift.breakDuration > 0 && (
                      <span className="ml-2">
                        ({Math.round(shift.breakDuration)}m break)
                      </span>
                    )}
                  </div>
                  <div className="text-zinc-300 text-sm mt-1">
                    {formatCurrency(earnings)} @ ${shift.hourlyRate}/hr
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingShift(shift)}
                    className="p-2 text-zinc-400 hover:text-zinc-100 transition-colors"
                    title="Edit shift"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      if (confirm("Delete this shift?")) {
                        const res = await fetch(`/api/shifts?shiftId=${shift.id}`, {
                          method: "DELETE",
                          credentials: "include",
                        });
                        if (res.ok) await refreshHoursWorked();
                        else alert("Failed to delete shift");
                      }
                    }}
                    className="p-2 text-zinc-400 hover:text-rose-400 transition-colors"
                    title="Delete shift"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {(editingShift || showAddForm) && (
        <ManualShiftForm
          shift={editingShift}
          onClose={() => {
            setEditingShift(null);
            setShowAddForm(false);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
