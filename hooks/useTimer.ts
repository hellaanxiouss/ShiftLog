"use client";

import { useState, useEffect, useRef } from "react";
import { checkKillSwitch } from "@/lib/utils/compliance";

interface UseTimerProps {
  startTime: string | null;
  breakDuration: number;
  isBreakActive: boolean;
  onKillSwitch?: () => void;
}

export function useTimer({
  startTime,
  breakDuration,
  isBreakActive,
  onKillSwitch,
}: UseTimerProps) {
  const [elapsedHours, setElapsedHours] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentBreakDuration, setCurrentBreakDuration] = useState(breakDuration);
  const [liveBreakSeconds, setLiveBreakSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const breakStartRef = useRef<Date | null>(null);

  useEffect(() => {
    if (!startTime) {
      setElapsedHours(0);
      setElapsedSeconds(0);
      setLiveBreakSeconds(0);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const updateTimer = () => {
      const now = new Date();
      const start = new Date(startTime);

      if (isBreakActive && !breakStartRef.current) {
        breakStartRef.current = now;
      } else if (!isBreakActive && breakStartRef.current) {
        const breakTime = Math.round(
          (now.getTime() - breakStartRef.current.getTime()) / (1000 * 60)
        );
        setCurrentBreakDuration((prev) => prev + breakTime);
        breakStartRef.current = null;
        setLiveBreakSeconds(0);
      }

      if (isBreakActive && breakStartRef.current) {
        setLiveBreakSeconds(
          Math.floor((now.getTime() - breakStartRef.current.getTime()) / 1000)
        );
      } else {
        setLiveBreakSeconds(0);
      }

      if (checkKillSwitch(startTime) && onKillSwitch) {
        onKillSwitch();
        return;
      }

      const totalMinutes = (now.getTime() - start.getTime()) / (1000 * 60);
      const activeBreakTime = isBreakActive && breakStartRef.current
        ? (now.getTime() - breakStartRef.current.getTime()) / (1000 * 60)
        : 0;
      const netMinutes = totalMinutes - currentBreakDuration - activeBreakTime;
      const netSeconds = Math.max(0, Math.floor(netMinutes * 60));
      setElapsedSeconds(netSeconds);
      setElapsedHours(Math.round((netMinutes / 60) * 100) / 100);
    };

    updateTimer();
    intervalRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [startTime, currentBreakDuration, isBreakActive, onKillSwitch]);

  return {
    elapsedHours,
    elapsedSeconds,
    currentBreakDuration: Math.round(currentBreakDuration),
    liveBreakSeconds,
  };
}
