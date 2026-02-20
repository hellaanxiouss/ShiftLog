export interface WorkShift {
  id: string;
  userId: string;
  startTime: string;
  endTime: string | null;
  breakDuration: number;
  hourlyRate: number;
  isActive: boolean;
  isManual: boolean;
  workspaceId?: string | null;
}

export interface Workspace {
  id: string;
  userId: string;
  name: string;
  hourlyRate: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ComplianceData {
  weeklyTotal: number;
  safetyBuffer: number;
  dailyQuota: number;
  daysRemaining: number;
  isLimitReached: boolean;
  isWarning: boolean;
}
