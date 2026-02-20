import { WorkShift } from "@/types/shift";

export const WEEKLY_LIMIT = 20;

export function getWeekStart(date: Date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function calculateShiftHours(
  startTime: string,
  endTime: string | null,
  breakDuration: number
): number {
  if (!endTime) return 0;
  const start = new Date(startTime);
  const end = new Date(endTime);
  const totalMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
  const netMinutes = totalMinutes - breakDuration;
  return Math.max(0, netMinutes / 60);
}

export function calculateWeeklyTotal(
  shifts: WorkShift[],
  weekStart: Date = getWeekStart()
): number {
  const weekEnd = new Date();
  let totalHours = 0;

  shifts.forEach((shift) => {
    const shiftStart = new Date(shift.startTime);
    if (shiftStart >= weekStart && shiftStart <= weekEnd) {
      if (shift.endTime) {
        totalHours += calculateShiftHours(
          shift.startTime,
          shift.endTime,
          shift.breakDuration
        );
      } else if (shift.isActive) {
        const now = new Date();
        const activeHours = calculateShiftHours(
          shift.startTime,
          now.toISOString(),
          shift.breakDuration
        );
        totalHours += activeHours;
      }
    }
  });

  return Math.round(totalHours * 100) / 100;
}

export function getSafetyBuffer(weeklyTotal: number): number {
  return Math.max(0, WEEKLY_LIMIT - weeklyTotal);
}

export function calculateDailyQuota(
  weeklyTotal: number,
  daysRemaining: number
): number {
  if (daysRemaining <= 0) return 0;
  const remainingHours = getSafetyBuffer(weeklyTotal);
  return Math.round((remainingHours / daysRemaining) * 100) / 100;
}

export function checkKillSwitch(shiftStartTime: string): boolean {
  const start = new Date(shiftStartTime);
  const now = new Date();
  const hoursElapsed = (now.getTime() - start.getTime()) / (1000 * 60 * 60);
  return hoursElapsed >= 8;
}

export function getDaysRemainingInWeek(): number {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  return daysUntilSunday + 1;
}
