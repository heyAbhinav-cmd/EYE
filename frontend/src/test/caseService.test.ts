import { describe, it, expect, beforeEach } from 'vitest';
import { caseService } from '@/services/caseService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  auditService._reset();
  caseService._reset();
});

describe('caseService.list', () => {
  it('Level A sees all 3 cases', () => {
    const res = caseService.list({ pageSize: 25 });
    expect(res.pagination.total).toBe(3);
  });

  it('Level B sees all 3 cases', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = caseService.list({ pageSize: 25 });
    expect(res.pagination.total).toBe(3);
  });

  it('Level C sees only own cases (user-003 → CASE-003)', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = caseService.list({ pageSize: 25 });
    expect(res.pagination.total).toBe(1);
    expect(res.data[0].id).toBe('CASE-003');
  });

  it('Level D sees no cases', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    const res = caseService.list();
    expect(res.data.length).toBe(0);
  });

  it('filters by status', () => {
    const res = caseService.list({ status: 'open', pageSize: 25 });
    expect(res.data.every(c => c.status === 'open')).toBe(true);
    expect(res.pagination.total).toBeGreaterThan(0);
  });

  it('search matches name', () => {
    const res = caseService.list({ q: 'dns', pageSize: 25 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(c => expect((c.name + c.description).toLowerCase()).toContain('dns'));
  });

  it('default sort is updatedAt desc', () => {
    const res = caseService.list({ pageSize: 25 });
    const dates = res.data.map(c => c.updatedAt);
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1] >= dates[i]).toBe(true);
    }
  });
});

describe('caseService.create', () => {
  it('Level B+ can create a case, emits audit log, returns new case', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = caseService.create({ name: 'Test Case', description: 'Desc', assignee: 'user-002', incidentIds: ['INC-001'] });
    expect(res.ok).toBe(true);
    expect(res.data?.name).toBe('Test Case');
    expect(res.data?.status).toBe('open');
    expect(res.data?.incidentIds).toContain('INC-001');

    const logs = auditService.getAll();
    expect(logs.length).toBe(1);
    expect(logs[0].action).toBe('case.create');
    expect(logs[0].result).toBe('success');
  });

  it('Level C cannot create, emits denied audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = caseService.create({ name: 'X', description: 'Y', assignee: 'user-003', incidentIds: [] });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/insufficient clearance/i);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });

  it('new case appears in list after creation', () => {
    const before = caseService.list({ pageSize: 25 }).pagination.total;
    caseService.create({ name: 'New', description: 'Desc', assignee: 'user-001', incidentIds: [] });
    const after = caseService.list({ pageSize: 25 }).pagination.total;
    expect(after).toBe(before + 1);
  });
});

describe('caseService.addUpdate', () => {
  it('Level A can add update, emits case.update audit event', () => {
    const res = caseService.addUpdate('CASE-001', 'Forensic review complete.');
    expect(res.ok).toBe(true);
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('case.update');
    expect(logs[0].result).toBe('success');
    const c = caseService.getById('CASE-001');
    expect(c?.updates.at(-1)?.content).toBe('Forensic review complete.');
  });

  it('Level C cannot add update, emits denied log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = caseService.addUpdate('CASE-003', 'Trying to update.');
    expect(res.ok).toBe(false);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });
});

describe('caseService.updateStatus', () => {
  it('Level B+ can change status, emits audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = caseService.updateStatus('CASE-001', 'closed');
    expect(res.ok).toBe(true);
    const c = caseService.getById('CASE-001');
    expect(c?.status).toBe('closed');
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('case.status_change');
    expect(logs[0].result).toBe('success');
  });

  it('Level C cannot change status', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = caseService.updateStatus('CASE-003', 'closed');
    expect(res.ok).toBe(false);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });
});
