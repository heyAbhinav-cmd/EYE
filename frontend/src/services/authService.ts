// Mock JWT role decoder — swap body for real JWT decode when backend ships.
// Token key: eye_jwt (per RBAC-RULES.md)

export type RoleLevel = 'A' | 'B' | 'C' | 'D' | 'E';

export interface UserIdentity {
  id: string;
  name: string;
  email: string;
  role: RoleLevel;
}

const ROLE_RANK: Record<RoleLevel, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };

const MOCK_TOKEN_MAP: Record<string, RoleLevel> = {
  'eye-jwt-level-A': 'A',
  'eye-jwt-level-B': 'B',
  'eye-jwt-level-C': 'C',
  'eye-jwt-level-D': 'D',
  'eye-jwt-level-E': 'E',
  'eye-jwt-analyst-C': 'C',
};

const _USER_IDENTITY_MAP: Record<string, UserIdentity> = {
  'eye-jwt-level-A':   { id: 'user-001', name: 'Abhinav Kadam',  email: 'admin@eye.io',            role: 'A' },
  'eye-jwt-level-B':   { id: 'user-002', name: 'Sarah Chen',     email: 'sarah@eye.io',            role: 'B' },
  'eye-jwt-level-C':   { id: 'user-003', name: 'Marcus Rowe',    email: 'marcus@eye.io',           role: 'C' },
  'eye-jwt-level-D':   { id: 'user-004', name: 'Guest D',        email: 'guest-d@eye.io',          role: 'D' },
  'eye-jwt-level-E':   { id: 'user-005', name: 'Guest E',        email: 'guest-e@eye.io',          role: 'E' },
  'eye-jwt-analyst-C': { id: 'user-006', name: 'Analyst Account', email: 'analyst@eye.local',      role: 'C' },
};

export function getCurrentRole(): RoleLevel | null {
  const token = localStorage.getItem('eye_jwt');
  if (!token) return null;
  return MOCK_TOKEN_MAP[token] ?? null;
}

export function getCurrentUser(): UserIdentity | null {
  const token = localStorage.getItem('eye_jwt');
  if (!token) return null;
  return _USER_IDENTITY_MAP[token] ?? null;
}

export function hasMinimumRole(required: RoleLevel): boolean {
  const current = getCurrentRole();
  if (!current) return false;
  return ROLE_RANK[current] >= ROLE_RANK[required];
}
