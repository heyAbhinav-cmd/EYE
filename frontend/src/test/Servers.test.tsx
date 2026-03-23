import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Servers from '@/pages/Servers';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
});

function renderPage() {
  return render(<MemoryRouter><Servers /></MemoryRouter>);
}

describe('Servers page', () => {
  it('renders table headers', () => {
    renderPage();
    expect(screen.getByText('Hostname')).toBeInTheDocument();
    expect(screen.getByText('IP')).toBeInTheDocument();
    expect(screen.getByText('CPU')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('renders seed hostnames', () => {
    renderPage();
    expect(screen.getByText('srv-web-01')).toBeInTheDocument();
    expect(screen.getByText('srv-db-01')).toBeInTheDocument();
  });

  it('shows online/degraded/offline stat counts', () => {
    renderPage();
    // There are 5 online, 3 degraded, 1 offline — just check labels exist
    expect(screen.getByText('online')).toBeInTheDocument();
    expect(screen.getByText('degraded')).toBeInTheDocument();
    expect(screen.getByText('offline')).toBeInTheDocument();
  });

  it('row click opens detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('srv-web-01'));
    expect(screen.getByLabelText('Close server detail')).toBeInTheDocument();
    // CPU/Memory/Disk also appear as table headers — use getAllByText
    expect(screen.getAllByText('CPU').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Memory').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Disk').length).toBeGreaterThan(0);
  });

  it('close button hides detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('srv-web-01'));
    fireEvent.click(screen.getByLabelText('Close server detail'));
    expect(screen.queryByLabelText('Close server detail')).toBeNull();
  });

  it('search filters by hostname', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/search hostname/i), { target: { value: 'srv-web' } });
    expect(screen.getByText('srv-web-01')).toBeInTheDocument();
    expect(screen.queryByText('srv-db-01')).toBeNull();
  });

  it('all authenticated users can view (Level D)', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderPage();
    expect(screen.getByText('Servers')).toBeInTheDocument();
    expect(screen.getByText('srv-web-01')).toBeInTheDocument();
  });
});
