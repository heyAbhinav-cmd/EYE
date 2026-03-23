import { describe, it, expect, beforeEach } from 'vitest';
import { incidentService } from '@/services/incidentService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  auditService._reset();
});

describe('incidentService.list', () => {
  it('returns all 3 mock incidents by default', () => {
    const res = incidentService.list({ pageSize: 25 });
    expect(res.pagination.total).toBe(3);
  });

  it('default sort is createdAt desc (most recent first)', () => {
    const res = incidentService.list({ pageSize: 25 });
    const dates = res.data.map(i => i.createdAt);
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1] >= dates[i]).toBe(true);
    }
  });

  it('filters by severity', () => {
    const res = incidentService.list({ severity: 'critical', pageSize: 25 });
    expect(res.data.every(i => i.severity === 'critical')).toBe(true);
    expect(res.pagination.total).toBe(1);
  });

  it('filters by status', () => {
    const res = incidentService.list({ status: 'open', pageSize: 25 });
    expect(res.data.every(i => i.status === 'open')).toBe(true);
    expect(res.pagination.total).toBeGreaterThan(0);
  });

  it('full-text search matches title', () => {
    const res = incidentService.list({ q: 'dns', pageSize: 25 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(i =>
      expect((i.title + i.description).toLowerCase()).toContain('dns')
    );
  });

  it('returns empty for Level E (no access)', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-E');
    const res = incidentService.list();
    expect(res.data.length).toBe(0);
  });
});

describe('incidentService.updateStatus', () => {
  it('happy path — Level B+ can update status and emits audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = incidentService.updateStatus('INC-002', 'investigating');
    expect(res.ok).toBe(true);
    const logs = auditService.getAll();
    expect(logs.length).toBe(1);
    expect(logs[0].action).toBe('incident.status_change');
    expect(logs[0].result).toBe('success');
    expect(logs[0].actorRole).toBe('B');
    expect(logs[0].metadata?.to).toBe('investigating');
  });

  it('RBAC — Level C cannot update status, emits denied audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = incidentService.updateStatus('INC-002', 'resolved');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/insufficient clearance/i);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
    expect(logs[0].actorRole).toBe('C');
  });

  it('status change appends a timeline event', () => {
    const before = incidentService.getById('INC-003');
    const beforeLen = before!.timeline.length;
    incidentService.updateStatus('INC-003', 'contained');
    const after = incidentService.getById('INC-003');
    expect(after!.timeline.length).toBe(beforeLen + 1);
    expect(after!.timeline.at(-1)?.type).toBe('status_change');
  });
});

describe('incidentService.assign', () => {
  it('happy path — Level A can assign and emits audit log', () => {
    const res = incidentService.assign('INC-002', 'user-002');
    expect(res.ok).toBe(true);
    const inc = incidentService.getById('INC-002');
    expect(inc?.assignedTo).toBe('user-002');
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('incident.assignment');
    expect(logs[0].result).toBe('success');
  });

  it('RBAC — Level C cannot assign, emits denied audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = incidentService.assign('INC-002', 'user-003');
    expect(res.ok).toBe(false);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });

  it('assignment appends a timeline event', () => {
    const before = incidentService.getById('INC-002');
    const beforeLen = before!.timeline.length;
    incidentService.assign('INC-002', 'user-001');
    const after = incidentService.getById('INC-002');
    expect(after!.timeline.length).toBe(beforeLen + 1);
    expect(after!.timeline.at(-1)?.type).toBe('assignment');
  });
});
