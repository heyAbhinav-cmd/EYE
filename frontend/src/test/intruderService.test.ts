import { describe, it, expect, beforeEach } from 'vitest';
import { intruderService } from '@/services/intruderService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  intruderService._reset();
  auditService._reset();
});

describe('intruderService.list', () => {
  it('returns all 12 seed sessions by default', () => {
    const res = intruderService.list({ pageSize: 50 });
    expect(res.pagination.total).toBe(12);
  });

  it('newest sessions appear first', () => {
    const res = intruderService.list({ pageSize: 50 });
    const ts = res.data.map(s => s.timestamp);
    for (let i = 1; i < ts.length; i++) {
      expect(ts[i - 1] >= ts[i]).toBe(true);
    }
  });

  it('filters by severity=critical', () => {
    const res = intruderService.list({ severity: 'critical', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.severity).toBe('critical'));
  });

  it('filters by status=active', () => {
    const res = intruderService.list({ status: 'active', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.status).toBe('active'));
  });

  it('filters by status=terminated', () => {
    const res = intruderService.list({ status: 'terminated', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.status).toBe('terminated'));
  });

  it('search matches endpoint', () => {
    const res = intruderService.list({ q: 'ws-001', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.endpoint).toBe('ws-001'));
  });

  it('paginates', () => {
    const p1 = intruderService.list({ page: 1, pageSize: 5 });
    const p2 = intruderService.list({ page: 2, pageSize: 5 });
    expect(p1.data.length).toBe(5);
    expect(p1.data[0].id).not.toBe(p2.data[0].id);
  });
});

describe('intruderService.terminate', () => {
  it('Level A can terminate an active session', () => {
    const res = intruderService.terminate('SES-001');
    expect(res.ok).toBe(true);
    const updated = intruderService.list({ pageSize: 50 }).data.find(s => s.id === 'SES-001');
    expect(updated?.status).toBe('terminated');
  });

  it('emits success audit log on terminate', () => {
    intruderService.terminate('SES-002');
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('session.terminate');
    expect(logs[0].result).toBe('success');
  });

  it('Level B can terminate', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = intruderService.terminate('SES-001');
    expect(res.ok).toBe(true);
  });

  it('Level C cannot terminate — emits denied audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = intruderService.terminate('SES-001');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/insufficient clearance/i);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });

  it('Level D cannot terminate', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    const res = intruderService.terminate('SES-001');
    expect(res.ok).toBe(false);
  });
});

describe('intruderService._generateRandomEvent', () => {
  it('adds a new active session to the list', () => {
    const before = intruderService.list({ pageSize: 50 }).pagination.total;
    intruderService._generateRandomEvent();
    const after = intruderService.list({ pageSize: 50 }).pagination.total;
    expect(after).toBe(before + 1);
  });

  it('new event has status=active', () => {
    const event = intruderService._generateRandomEvent();
    expect(event.status).toBe('active');
  });
});
