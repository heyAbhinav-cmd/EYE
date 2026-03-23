import { describe, it, expect, beforeEach } from 'vitest';
import { deceptionService } from '@/services/deceptionService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  deceptionService._reset();
  auditService._reset();
});

describe('deceptionService.list', () => {
  it('returns all 8 seed assets', () => {
    const res = deceptionService.list({ pageSize: 50 });
    expect(res.pagination.total).toBe(8);
  });

  it('triggered assets come first', () => {
    const res = deceptionService.list({ pageSize: 50 });
    const statuses = res.data.map(a => a.status);
    const firstNonTriggered = statuses.findIndex(s => s !== 'triggered');
    statuses.slice(firstNonTriggered).forEach(s => expect(s).not.toBe('triggered'));
  });

  it('filters by type=honeypot', () => {
    const res = deceptionService.list({ type: 'honeypot', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(a => expect(a.type).toBe('honeypot'));
  });

  it('filters by status=triggered', () => {
    const res = deceptionService.list({ status: 'triggered', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(a => expect(a.status).toBe('triggered'));
  });

  it('search matches name', () => {
    const res = deceptionService.list({ q: 'canary', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(a => expect(a.name.toLowerCase()).toContain('canary'));
  });
});

describe('deceptionService.deploy', () => {
  it('Level A can deploy — asset appears in list', () => {
    const res = deceptionService.deploy({ name: 'Test Trap', type: 'honeypot', location: '10.0.99.99', description: 'Test.' });
    expect(res.ok).toBe(true);
    expect(res.data?.name).toBe('Test Trap');
    expect(res.data?.status).toBe('active');
    expect(deceptionService.list({ pageSize: 50 }).pagination.total).toBe(9);
  });

  it('Level B can deploy', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = deceptionService.deploy({ name: 'B Trap', type: 'canary-token', location: 'ws-002', description: 'B test.' });
    expect(res.ok).toBe(true);
  });

  it('emits audit log on success', () => {
    deceptionService.deploy({ name: 'X', type: 'honey-share', location: 'srv-001', description: 'Y' });
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('deception.deploy');
    expect(logs[0].result).toBe('success');
  });

  it('Level C cannot deploy — emits denied log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = deceptionService.deploy({ name: 'X', type: 'honeypot', location: 'Y', description: 'Z' });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Level B\+/i);
    expect(auditService.getAll()[0].result).toBe('denied');
  });
});

describe('deceptionService.getById', () => {
  it('returns triggered asset with triggers', () => {
    const asset = deceptionService.getById('DEC-001');
    expect(asset).toBeDefined();
    expect(asset!.triggers.length).toBeGreaterThan(0);
  });
});
