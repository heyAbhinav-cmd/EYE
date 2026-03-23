import { describe, it, expect, beforeEach } from 'vitest';
import { identityService } from '@/services/identityService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  identityService._reset();
  auditService._reset();
});

describe('identityService.list', () => {
  it('returns all 8 seed users', () => {
    const res = identityService.list({ pageSize: 50 });
    expect(res.pagination.total).toBe(8);
  });

  it('higher roles appear first', () => {
    const res = identityService.list({ pageSize: 50 });
    const roles = res.data.map(u => u.role);
    const RANK: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };
    for (let i = 1; i < roles.length; i++) {
      expect(RANK[roles[i - 1]]).toBeGreaterThanOrEqual(RANK[roles[i]]);
    }
  });

  it('filters by status=locked', () => {
    const res = identityService.list({ status: 'locked', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(u => expect(u.status).toBe('locked'));
  });

  it('filters by role=B', () => {
    const res = identityService.list({ role: 'B', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(u => expect(u.role).toBe('B'));
  });

  it('search matches name', () => {
    const res = identityService.list({ q: 'sarah', pageSize: 50 });
    expect(res.pagination.total).toBe(1);
    expect(res.data[0].name).toBe('Sarah Chen');
  });

  it('search matches department', () => {
    const res = identityService.list({ q: 'soc', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(u => expect(u.department.toLowerCase()).toContain('soc'));
  });
});

describe('identityService.toggleLock', () => {
  it('Level A can lock an active user', () => {
    const res = identityService.toggleLock('user-002');
    expect(res.ok).toBe(true);
    expect(res.newStatus).toBe('locked');
    const updated = identityService.list({ pageSize: 50 }).data.find(u => u.id === 'user-002');
    expect(updated?.status).toBe('locked');
  });

  it('Level A can unlock a locked user', () => {
    identityService.toggleLock('user-005'); // user-005 is already locked → unlock
    const updated = identityService.list({ pageSize: 50 }).data.find(u => u.id === 'user-005');
    expect(updated?.status).toBe('active');
  });

  it('emits audit log on lock', () => {
    identityService.toggleLock('user-002');
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('identity.lock_toggle');
    expect(logs[0].result).toBe('success');
    expect(logs[0].metadata?.newStatus).toBe('locked');
  });

  it('Level B cannot lock — emits denied log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = identityService.toggleLock('user-003');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Level A/i);
    expect(auditService.getAll()[0].result).toBe('denied');
  });

  it('Level C cannot lock', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = identityService.toggleLock('user-003');
    expect(res.ok).toBe(false);
  });
});
