# Constraint - Time Tracking App

A Next.js 14+ time-tracking application that enforces a 20-hour weekly work limit with real-time paycheck estimation. Built with strict dark mode UI and compliance engine.

## Features

- **20-Hour Weekly Limit**: Automatic tracking and enforcement of weekly work hours
- **Real-Time Paycheck Estimation**: Live calculation of earnings based on active and completed shifts (tap to reveal)
- **Compliance Engine**: Safety buffer calculations and daily quota suggestions
- **Kill-Switch**: Auto clock-out after 8 hours to prevent limit overflow
- **Inactivity Logout**: After 30 minutes of no activity, a warning then automatic sign-out (session security)
- **Break Management**: Toggle breaks without ending the shift session
- **Clock In/Out**: Button clock-in or enter start/end times manually; edit and delete any shift
- **Manual Shift Management**: Add, edit, and delete every shift (button or manual entry)
- **Default Hourly Rate**: Set a default rate per user for one-click clock-in
- **Workspaces**: Multiple workspaces with different hourly rates
- **Schedule Management**: Set recurring weekly schedules and date-specific overrides (CSV upload supported)
- **Hours Left Tracking**: See hours left to work today and this week based on your schedule
- **Strict Dark Mode**: High-contrast zinc-950/black theme with no light mode support

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Database & Auth**: Supabase (PostgreSQL)
- **Styling**: Tailwind CSS (Strict Dark Mode)
- **Icons**: Lucide React
- **Type Safety**: TypeScript

## Setup Instructions

### 1. Install Dependencies

```bash
bun install
```

Or with npm:
```bash
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL schema from `lib/db/schema.sql` in your Supabase SQL editor
3. Get your Supabase URL and anon key from Project Settings > API

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon/public key

### 4. Run the Development Server

```bash
bun run dev
```

Or with npm:
```bash
npm run dev
```

Open [http://localhost:4000](http://localhost:4000) in your browser.

## Database Schema

### Core Tables

**`workshifts`**: Work shift records
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key to auth.users)
- `startTime`: Timestamp (ISO)
- `endTime`: Timestamp (ISO, nullable)
- `breakDuration`: Integer (minutes)
- `hourlyRate`: Numeric (snapshot at shift creation)
- `isActive`: Boolean (default: false)
- `isManual`: Boolean (default: false)
- `workspaceId`: UUID (nullable, Foreign Key to workspaces)

**`workspaces`**: User workspaces with hourly rates
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key to auth.users)
- `name`: Text
- `hourlyRate`: Numeric

**`user_settings`**: Per-user default settings
- `userId`: UUID (Primary Key, Foreign Key to auth.users)
- `defaultHourlyRate`: Numeric (nullable)
- `defaultWorkspaceId`: UUID (nullable, Foreign Key to workspaces)

**`schedule_slots`**: Recurring weekly schedule template
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key to auth.users)
- `dayOfWeek`: Smallint (0-6, Sunday-Saturday)
- `startMinutes`: Integer (minutes from midnight)
- `endMinutes`: Integer (minutes from midnight)

**`schedule_roster`**: Date-specific schedule overrides
- `id`: UUID (Primary Key)
- `userId`: UUID (Foreign Key to auth.users)
- `date`: Date
- `startMinutes`: Integer (minutes from midnight)
- `endMinutes`: Integer (minutes from midnight)

## Usage

1. **Set Default Rate**: Go to Settings to set your default hourly rate (or create workspaces with different rates)
2. **Clock In**: Click "Clock In" - if you have a default rate or workspace, it's one click. Otherwise, enter your hourly rate
3. **Track Time**: The app displays real-time hours worked and estimated paycheck
4. **Take Breaks**: Use the break toggle to pause time tracking without ending the shift
5. **Clock Out**: Click "Clock Out" when finished
6. **Monitor Compliance**: View the compliance gauge showing progress toward the 20-hour limit
7. **Set Schedule**: Go to Schedule to set your weekly work hours and see "hours left today/week"
8. **Manage Shifts**: Add, edit, or delete any shift from the activity feed, or use "Enter times" to log by start/end time
9. **Inactivity**: After 30 minutes with no activity you’ll see a warning, then be logged out if you don’t interact

## Compliance Engine

- **Weekly Limit**: 20 hours (Monday 12:00 AM to current moment)
- **Safety Buffer**: Shows remaining hours available
- **Daily Quota**: Suggests hours per day based on days remaining
- **Kill-Switch**: Automatically clocks out after 8 hours to prevent overflow

## Project Structure

```
ShiftLog/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Dashboard
├── components/            # React components
├── hooks/                 # Custom React hooks
├── lib/                   # Utilities and config
│   ├── supabase/         # Supabase clients
│   ├── db/               # Database schema
│   └── utils/            # Helper functions
└── types/                 # TypeScript types
```

## Coding Standards

- Strict camelCase for all variables, functions, and database columns
- No unnecessary comments
- Zero light mode support
- Components use PascalCase
- Utility files use camelCase

## License

Private project
