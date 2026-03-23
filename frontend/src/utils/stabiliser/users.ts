// src/utils/stabiliser/users.ts
import { extractArray, normaliseStatus, safeStr, safeBool, normaliseDate, normalisePagination } from './base';

export interface StabilisedUser {
  id: string;
  loginId: string;
  name: string;
  email: string;
  role: 'A' | 'B' | 'C' | 'D' | 'E';
  department: string;
  status: 'active' | 'locked' | 'disabled' | 'terminated';
  mfaEnabled: boolean;
  lastLogin: string;
}

function normaliseRole(val: unknown): StabilisedUser['role'] {
  const s = String(val || '').toUpperCase();
  if (['A', 'B', 'C', 'D', 'E'].includes(s)) return s as StabilisedUser['role'];
  return 'E';
}

export function normaliseUser(raw: unknown): StabilisedUser {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.user_id, `user-${Date.now()}`),
    loginId: safeStr(r?.loginId || r?.login_id || r?.username, 'TS-0000'),
    name: safeStr(r?.name || r?.full_name || r?.display_name, 'Unknown User'),
    email: safeStr(r?.email || r?.email_address, 'unknown@eye.io'),
    role: normaliseRole(r?.role || r?.clearance || r?.level),
    department: safeStr(r?.department || r?.dept || r?.team, 'Unknown'),
    status: normaliseStatus(r?.status || r?.state,
      ['active', 'locked', 'disabled', 'terminated'], 'active'),
    mfaEnabled: safeBool(r?.mfaEnabled || r?.mfa_enabled || r?.mfa),
    lastLogin: normaliseDate(r?.lastLogin || r?.last_login || r?.lastActive),
  };
}

export function normaliseUserList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseUser),
    pagination: normalisePagination(response),
  };
}
