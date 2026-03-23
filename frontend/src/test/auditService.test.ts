import { describe, it, expect, beforeEach } from 'vitest';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  auditService._reset();
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
});

describe('auditService.list', () => {
  it('returns seed data when no runtime entries exist', () => {
    const res = auditService.list({ pageSize: 100 });
    expect(res.pagination.total).toBeGreaterThanOrEqual(15);
  });

  it('newest entries come first', () => {
    const res = auditService.list({ pageSize: 100 });
    const ts = res.data.map(e => e.timestamp);
    for (let i = 1; i < ts.length; i++) {
      expect(ts[i - 1] >= ts[i]).toBe(true);
    }
  });

  it('filters by actorId', () => {
    const res = auditService.list({ actorId: 'user-002', pageSize: 100 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(e => expect(e.actorId).toBe('user-002'));
  });

  it('filters by action', () => {
    const res = auditService.list({ action: 'auth.login', pageSize: 100 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(e => expect(e.action).toBe('auth.login'));
  });

  it('filters by result=denied', () => {
    const res = auditService.list({ result: 'denied', pageSize: 100 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(e => expect(e.result).toBe('denied'));
  });

  it('paginates correctly', () => {
    const page1 = auditService.list({ page: 1, pageSize: 5 });
    const page2 = auditService.list({ page: 2, pageSize: 5 });
    expect(page1.data.length).toBe(5);
    expect(page1.data[0].id).not.toBe(page2.data[0].id);
  });
});

describe('auditService.emit', () => {
  it('emit adds entry visible in list()', () => {
    auditService.emit({
      actorId: 'user-001', actorRole: 'A',
      action: 'case.create', targetType: 'case', targetId: 'CASE-TEST',
      result: 'success',
    });
    const res = auditService.list({ action: 'case.create', pageSize: 100 });
    // seed + runtime both included
    const runtimeEntry = res.data.find(e => e.targetId === 'CASE-TEST');
    expect(runtimeEntry).toBeDefined();
    expect(runtimeEntry?.result).toBe('success');
  });

  it('runtime entry appears as newest (first in list)', () => {
    auditService.emit({
      actorId: 'user-001', actorRole: 'A',
      action: 'auth.logout', targetType: 'session', targetId: 'user-001',
      result: 'success',
    });
    const res = auditService.list({ pageSize: 100 });
    // The just-emitted entry has the latest timestamp — should be first
    expect(res.data[0].actorId).toBe('user-001');
    expect(res.data[0].action).toBe('auth.logout');
  });

  it('_reset clears runtime log but seed persists', () => {
    auditService.emit({
      actorId: 'user-001', actorRole: 'A',
      action: 'test.action', targetType: 'test', targetId: 'T-1',
      result: 'success',
    });
    auditService._reset();
    const res = auditService.list({ action: 'test.action', pageSize: 100 });
    expect(res.pagination.total).toBe(0);
    // Seed still intact
    const seed = auditService.list({ pageSize: 100 });
    expect(seed.pagination.total).toBeGreaterThanOrEqual(15);
  });
});
