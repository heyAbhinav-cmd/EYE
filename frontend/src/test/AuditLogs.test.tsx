import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuditLogs from '@/pages/AuditLogs';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  auditService._reset();
});

function renderAuditLogs() {
  return render(<MemoryRouter><AuditLogs /></MemoryRouter>);
}

describe('AuditLogs page', () => {
  it('Level A sees the table and seed entries', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
    renderAuditLogs();
    expect(screen.getByText('Audit Logs')).toBeInTheDocument();
    // Table headers
    expect(screen.getByText('Timestamp')).toBeInTheDocument();
    expect(screen.getByText('Actor')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
    expect(screen.getByText('Result')).toBeInTheDocument();
  });

  it('Level A sees seed audit entries rendered', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
    renderAuditLogs();
    // Seed has auth.login entries
    const loginCells = screen.getAllByText('auth.login');
    expect(loginCells.length).toBeGreaterThan(0);
  });

  it('Level B is denied access', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    renderAuditLogs();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/Level A \(SOC Lead\)/i)).toBeInTheDocument();
  });

  it('Level C is denied access', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderAuditLogs();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });

  it('Level D is denied access', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderAuditLogs();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });

  it('shows READ-ONLY badge for Level A', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
    renderAuditLogs();
    expect(screen.getByText('READ-ONLY · LEVEL A')).toBeInTheDocument();
  });

  it('denied entries appear in result column', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
    renderAuditLogs();
    const deniedCells = screen.getAllByText('denied');
    expect(deniedCells.length).toBeGreaterThan(0);
  });
});
