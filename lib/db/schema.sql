CREATE TABLE IF NOT EXISTS workshifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  "startTime" TIMESTAMP WITH TIME ZONE NOT NULL,
  "endTime" TIMESTAMP WITH TIME ZONE,
  "breakDuration" INTEGER NOT NULL DEFAULT 0,
  "hourlyRate" NUMERIC(10, 2) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "isManual" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workshifts_userId ON workshifts("userId");
CREATE INDEX IF NOT EXISTS idx_workshifts_startTime ON workshifts("startTime");
CREATE INDEX IF NOT EXISTS idx_workshifts_isActive ON workshifts("isActive");
CREATE INDEX IF NOT EXISTS idx_workshifts_userId_isActive ON workshifts("userId", "isActive");

ALTER TABLE workshifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own shifts"
  ON workshifts FOR SELECT
  USING (auth.uid() = "userId");

CREATE POLICY "Users can insert their own shifts"
  ON workshifts FOR INSERT
  WITH CHECK (auth.uid() = "userId");

CREATE POLICY "Users can update their own shifts"
  ON workshifts FOR UPDATE
  USING (auth.uid() = "userId");

CREATE POLICY "Users can delete their own shifts"
  ON workshifts FOR DELETE
  USING (auth.uid() = "userId");

-- Workspaces (name + hourly rate per workspace) - created before user_settings FK
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  "hourlyRate" NUMERIC(10, 2) NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspaces_userId ON workspaces("userId");
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own workspaces"
  ON workspaces FOR SELECT
  USING (auth.uid() = "userId");

CREATE POLICY "Users can insert own workspaces"
  ON workspaces FOR INSERT
  WITH CHECK (auth.uid() = "userId");

CREATE POLICY "Users can update own workspaces"
  ON workspaces FOR UPDATE
  USING (auth.uid() = "userId");

CREATE POLICY "Users can delete own workspaces"
  ON workspaces FOR DELETE
  USING (auth.uid() = "userId");

ALTER TABLE workshifts ADD COLUMN IF NOT EXISTS "workspaceId" UUID REFERENCES workspaces(id) ON DELETE SET NULL;

-- Per-user settings (default rate, default workspace)
CREATE TABLE IF NOT EXISTS user_settings (
  "userId" UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  "defaultHourlyRate" NUMERIC(10, 2),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS "defaultWorkspaceId" UUID REFERENCES workspaces(id) ON DELETE SET NULL;

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings"
  ON user_settings FOR SELECT
  USING (auth.uid() = "userId");

CREATE POLICY "Users can insert own settings"
  ON user_settings FOR INSERT
  WITH CHECK (auth.uid() = "userId");

CREATE POLICY "Users can update own settings"
  ON user_settings FOR UPDATE
  USING (auth.uid() = "userId");

-- Schedule: recurring weekly template (dayOfWeek 0=Sun .. 6=Sat, times in minutes from midnight)
CREATE TABLE IF NOT EXISTS schedule_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  "dayOfWeek" SMALLINT NOT NULL CHECK ("dayOfWeek" >= 0 AND "dayOfWeek" <= 6),
  "startMinutes" INTEGER NOT NULL CHECK ("startMinutes" >= 0 AND "startMinutes" < 1440),
  "endMinutes" INTEGER NOT NULL CHECK ("endMinutes" >= 0 AND "endMinutes" <= 1440),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
-- Multiple slots per day allowed: drop unique index if present (migration), then non-unique
DROP INDEX IF EXISTS idx_schedule_slots_user_day;
CREATE INDEX IF NOT EXISTS idx_schedule_slots_userId ON schedule_slots("userId");
CREATE INDEX IF NOT EXISTS idx_schedule_slots_user_day ON schedule_slots("userId", "dayOfWeek");
ALTER TABLE schedule_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own schedule_slots"
  ON schedule_slots FOR ALL USING (auth.uid() = "userId");

-- Schedule roster: dated overrides (one slot per date)
CREATE TABLE IF NOT EXISTS schedule_roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  "startMinutes" INTEGER NOT NULL CHECK ("startMinutes" >= 0 AND "startMinutes" < 1440),
  "endMinutes" INTEGER NOT NULL CHECK ("endMinutes" >= 0 AND "endMinutes" <= 1440),
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_schedule_roster_user_date ON schedule_roster("userId", date);
CREATE INDEX IF NOT EXISTS idx_schedule_roster_userId ON schedule_roster("userId");
CREATE INDEX IF NOT EXISTS idx_schedule_roster_date ON schedule_roster(date);
ALTER TABLE schedule_roster ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own schedule_roster"
  ON schedule_roster FOR ALL USING (auth.uid() = "userId");
