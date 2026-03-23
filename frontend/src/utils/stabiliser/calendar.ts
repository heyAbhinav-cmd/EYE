// src/utils/stabiliser/calendar.ts
import { extractArray, normaliseStatus, safeStr, safeNum, safeArr, normaliseSeverity, normaliseDate, normalisePagination } from './base';

export interface StabilisedEvent {
  id: string;
  title: string;
  type: string;
  // Calendar.tsx SOCEvent fields
  date: string;       // YYYY-MM-DD
  time: string;       // HH:MM
  duration: number;   // minutes
  color: string;
  assignedTo: string;
  description: string;
  recurrence: string;
  visibility: string;
  // CalendarEvent (types/messages.ts) fields
  startTime: string;
  endTime: string;
  durationMinutes: number;
  attendeeIds: string[];
  platform: string;
  meetLink: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  createdBy: string;
}

/** Extract YYYY-MM-DD from an ISO datetime string or a plain date string */
function extractDate(raw: unknown): string {
  const s = safeStr(raw, '');
  if (!s) return new Date().toISOString().slice(0, 10);
  // If already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // Extract from ISO: "2026-03-05T10:00:00Z"
  return s.slice(0, 10);
}

/** Extract HH:MM from an ISO datetime or HH:MM string */
function extractTime(raw: unknown): string {
  const s = safeStr(raw, '');
  if (!s) return '00:00';
  // HH:MM already
  if (/^\d{2}:\d{2}/.test(s)) return s.slice(0, 5);
  // ISO datetime: "2026-03-05T10:00:00Z"
  const t = s.slice(11, 16);
  return t || '00:00';
}

/** Compute duration in minutes from start/end ISO strings */
function durationFromStartEnd(start: unknown, end: unknown, fallback: number): number {
  try {
    const s = safeStr(start, '');
    const e = safeStr(end, '');
    if (s && e) {
      const ms = new Date(e).getTime() - new Date(s).getTime();
      if (!isNaN(ms) && ms > 0) return Math.round(ms / 60000);
    }
  } catch { /* ignore */ }
  return fallback;
}

export function normaliseEvent(raw: unknown): StabilisedEvent {
  const r = raw as Record<string, unknown>;

  // Prefer explicit `date` field; fall back to extracting from `start`
  const date = r?.date
    ? extractDate(r.date)
    : extractDate(r?.start || r?.start_date);

  // Prefer explicit `time` field; fall back to extracting time portion of `start`
  const time = r?.time
    ? extractTime(r.time)
    : r?.startTime
    ? extractTime(r.startTime)
    : extractTime(r?.start || r?.start_time);

  const endTime = r?.endTime
    ? extractTime(r.endTime)
    : extractTime(r?.end || r?.end_time);

  const duration = r?.duration
    ? safeNum(r.duration, 60)
    : r?.durationMinutes
    ? safeNum(r.durationMinutes, 60)
    : durationFromStartEnd(r?.start, r?.end, 60);

  return {
    id: safeStr(r?.id || r?.event_id, `EVT-${Date.now()}`),
    title: safeStr(r?.title || r?.name || r?.subject, 'Untitled Event'),
    type: safeStr(r?.type || r?.event_type || r?.category, 'meeting'),
    date,
    time,
    duration,
    color: safeStr(r?.color || r?.colour, 'var(--accent)'),
    assignedTo: safeStr(r?.assignedTo || r?.assigned_to || r?.organizer || r?.createdBy, ''),
    description: safeStr(r?.description || r?.notes, ''),
    recurrence: safeStr(r?.recurrence || r?.repeat, 'none'),
    visibility: safeStr(r?.visibility || r?.access, 'all'),
    // CalendarEvent aliases
    startTime: time,
    endTime,
    durationMinutes: duration,
    attendeeIds: safeArr<string>(r?.attendeeIds || r?.attendees || r?.participants || r?.members),
    platform: safeStr(r?.platform || r?.tool || r?.medium, ''),
    meetLink: safeStr(r?.meetLink || r?.meet_link || r?.url || r?.link, ''),
    status: normaliseStatus(r?.status,
      ['scheduled', 'in_progress', 'completed', 'cancelled'], 'scheduled'),
    severity: normaliseSeverity(r?.severity || r?.priority),
    createdBy: safeStr(r?.createdBy || r?.created_by || r?.organizer || r?.assignedTo, 'system'),
  };
}

export function normaliseEventList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseEvent),
    pagination: normalisePagination(response),
  };
}
