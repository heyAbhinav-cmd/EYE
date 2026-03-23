import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Cases from '@/pages/Cases';
import { caseService } from '@/services/caseService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  caseService._reset();
  auditService._reset();
});

function renderCases() {
  return render(<MemoryRouter><Cases /></MemoryRouter>);
}

describe('Cases page', () => {
  it('renders table headers', async () => {
    renderCases();
    await waitFor(() => expect(screen.getByText('Name')).toBeInTheDocument());
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Assignee')).toBeInTheDocument();
  });

  it('Level A sees all 3 cases', async () => {
    renderCases();
    await waitFor(() => screen.getByText('Q1 Credential Campaign Investigation'));
    expect(screen.getByText('Lateral Movement — LLM-Host Containment')).toBeInTheDocument();
    expect(screen.getByText('DNS Exfiltration — DB-Primary Review')).toBeInTheDocument();
  });

  it('Level C sees only their own case', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderCases();
    await waitFor(() => screen.getByText('DNS Exfiltration — DB-Primary Review'));
    expect(screen.queryByText('Q1 Credential Campaign Investigation')).toBeNull();
  });

  it('Level B+ sees "New Case" button', async () => {
    renderCases();
    await waitFor(() => expect(screen.getByRole('button', { name: /new case/i })).toBeInTheDocument());
  });

  it('Level C does NOT see "New Case" button', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderCases();
    await waitFor(() => screen.getByText('DNS Exfiltration — DB-Primary Review'));
    expect(screen.queryByRole('button', { name: /new case/i })).toBeNull();
  });

  it('row click opens case detail panel', async () => {
    renderCases();
    await waitFor(() => screen.getByText('Q1 Credential Campaign Investigation'));
    fireEvent.click(screen.getByText('Q1 Credential Campaign Investigation'));
    await waitFor(() => {
      expect(screen.getByLabelText('Close case detail')).toBeInTheDocument();
    });
  });

  it('detail panel shows update thread', async () => {
    renderCases();
    await waitFor(() => screen.getByText('Q1 Credential Campaign Investigation'));
    fireEvent.click(screen.getByText('Q1 Credential Campaign Investigation'));
    await waitFor(() => {
      expect(screen.getByText(/Opened case\. Correlated incidents/i)).toBeInTheDocument();
    });
  });

  it('Level C sees "Level B+ required" lock in detail panel', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderCases();
    await waitFor(() => screen.getByText('DNS Exfiltration — DB-Primary Review'));
    fireEvent.click(screen.getByText('DNS Exfiltration — DB-Primary Review'));
    await waitFor(() => {
      expect(screen.getByText('Level B+ required')).toBeInTheDocument();
    });
  });

  it('Level D sees empty table', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderCases();
    await waitFor(() => {
      expect(screen.getByText('No cases match the current filters.')).toBeInTheDocument();
    });
  });

  it('search filter works', async () => {
    renderCases();
    await waitFor(() => screen.getByText('Q1 Credential Campaign Investigation'));
    fireEvent.change(screen.getByPlaceholderText(/search cases/i), { target: { value: 'dns' } });
    await waitFor(() => {
      expect(screen.getByText('DNS Exfiltration — DB-Primary Review')).toBeInTheDocument();
      expect(screen.queryByText('Q1 Credential Campaign Investigation')).toBeNull();
    });
  });
});
