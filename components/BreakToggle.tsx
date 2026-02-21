"use client";

import { useState, useEffect } from "react";
import { useShifts } from "@/hooks/useShifts";
import { SHIFTS_UPDATED } from "@/lib/events";
import { Coffee } from "lucide-react";

interface BreakToggleProps {
  isBreakActive: boolean;
  setBreakActive: (value: boolean) => void;
}

export function BreakToggle({ isBreakActive, setBreakActive }: BreakToggleProps) {
  const { activeShift, toggleBreak, refetch } = useShifts();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetch]);

  if (!activeShift || isBreakActive) {
    return null;
  }

  const handleStartBreak = async () => {
    setIsLoading(true);
    try {
      await toggleBreak(activeShift.id, true);
      setBreakActive(true);
    } catch (error) {
      alert("Failed to toggle break");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleStartBreak}
      disabled={isLoading}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Coffee className="w-5 h-5" />
      <span>Start Break</span>
    </button>
  );
}
