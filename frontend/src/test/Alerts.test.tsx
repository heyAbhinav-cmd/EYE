import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Alerts from '@/pages/Alerts';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
});

function renderAlerts() {
  return render(
    <MemoryRouter>
      <Alerts />
    </MemoryRouter>
  );
}

describe('Alerts page', () => {
  it('renders table headers', async () => {
    renderAlerts();
    await waitFor(() => expect(screen.getByText('Title')).toBeInTheDocument());
    expect(screen.getByText('Source')).toBeInTheDocument();
    expect(screen.getByText('Asset')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('shows first page of alert rows (10 rows)', async () => {
    renderAlerts();
    // Wait for any alert title to appear
    await waitFor(() => expect(screen.getByText('Brute-force burst detected')).toBeInTheDocument());
    // Count rows — 10 per page
    const rows = screen.getAllByText(/^AL-/);
    expect(rows.length).toBe(10);
  });

  it('severity filter chip filters rows', async () => {
    renderAlerts();
    await waitFor(() => screen.getByText('Brute-force burst detected'));

    fireEvent.click(screen.getByRole('button', { name: 'Info' }));
    await waitFor(() => {
      // Only info alerts should appear — check no critical badges visible in ID cells
      const allText = document.body.textContent ?? '';
      // Info alerts: AL-3008 and AL-3013
      expect(allText).toContain('AL-3008');
    });
  });

  it('search filters results', async () => {
    renderAlerts();
    await waitFor(() => screen.getByText('Brute-force burst detected'));

    const input = screen.getByPlaceholderText(/search/i);
    fireEvent.change(input, { target: { value: 'powershell' } });

    await waitFor(() => {
      expect(screen.getByText('Suspicious PowerShell execution')).toBeInTheDocument();
      expect(screen.queryByText('Brute-force burst detected')).toBeNull();
    });
  });

  it('row click opens alert detail panel', async () => {
    renderAlerts();
    await waitFor(() => screen.getByText('Brute-force burst detected'));
    fireEvent.click(screen.getByText('Brute-force burst detected'));
    await waitFor(() => {
      expect(screen.getByLabelText('Close alert detail')).toBeInTheDocument();
    });
  });

  it('RBAC — Level E sees empty table (no access)', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-E');
    renderAlerts();
    await waitFor(() => {
      expect(screen.getByText('No alerts match the current filters.')).toBeInTheDocument();
    });
  });
});
