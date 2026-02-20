import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

function timeToMinutes(s: string): number {
  const trimmed = s.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (match) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const sec = match[3] ? parseInt(match[3], 10) : 0;
    return h * 60 + m + sec / 60;
  }
  const num = parseFloat(trimmed);
  if (!isNaN(num) && num >= 0 && num < 24) return Math.floor(num * 60);
  return -1;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";
    let text: string;
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      }
      text = await file.text();
    } else {
      text = await request.text();
    }

    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      return NextResponse.json(
        { error: "CSV must have header and at least one row" },
        { status: 400 }
      );
    }

    const header = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
    const dateIdx = header.findIndex((h) => h === "date");
    const startIdx = header.findIndex((h) => h === "start" || h === "starttime" || h === "start_time");
    const endIdx = header.findIndex((h) => h === "end" || h === "endtime" || h === "end_time");

    if (dateIdx === -1 || startIdx === -1 || endIdx === -1) {
      return NextResponse.json(
        {
          error:
            "CSV must have columns: date (YYYY-MM-DD), start (time or decimal hours), end (time or decimal hours)",
        },
        { status: 400 }
      );
    }

    const rows: { date: string; startMinutes: number; endMinutes: number }[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCSVLine(lines[i]);
      const date = cells[dateIdx]?.trim();
      const startM = timeToMinutes(cells[startIdx] ?? "");
      const endM = timeToMinutes(cells[endIdx] ?? "");
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || startM < 0 || endM < 0 || endM <= startM) {
        continue;
      }
      rows.push({ date, startMinutes: Math.round(startM), endMinutes: Math.round(endM) });
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: "No valid rows to import", count: 0 }, { status: 400 });
    }

    const toInsert = rows.map((r) => ({
      userId: user.id,
      date: r.date,
      startMinutes: r.startMinutes,
      endMinutes: r.endMinutes,
    }));

    const { error: insertError } = await supabase.from("schedule_roster").upsert(toInsert, {
      onConflict: "userId,date",
    });

    if (insertError) throw insertError;

    return NextResponse.json({ count: rows.length });
  } catch (error) {
    console.error("Schedule upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
