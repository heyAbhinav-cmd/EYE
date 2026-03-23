import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Incidents from '@/pages/Incidents';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
});

function renderIncidents() {
  return render(<MemoryRouter><Incidents /></MemoryRouter>);
}

describe('Incidents page', () => {
  it('renders table headers', async () => {
    renderIncidents();
    await waitFor(() => expect(screen.getByText('Title')).toBeInTheDocument());
    expect(screen.getByText('Alerts')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Assigned To')).toBeInTheDocument();
  });

  it('shows all 3 incidents', async () => {
    renderIncidents();
    await waitFor(() => screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web'));
    expect(screen.getByText('Lateral Movement — LLM-Host')).toBeInTheDocument();
    expect(screen.getByText('DNS Exfiltration — DB-Primary')).toBeInTheDocument();
  });

  it('severity filter chips filter rows', async () => {
    renderIncidents();
    await waitFor(() => screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web'));

    fireEvent.click(screen.getByRole('button', { name: 'Critical' }));
    await waitFor(() => {
      expect(screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web')).toBeInTheDocument();
      expect(screen.queryByText('DNS Exfiltration — DB-Primary')).toBeNull();
    });
  });

  it('search filters rows', async () => {
    renderIncidents();
    await waitFor(() => screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web'));

    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'dns' } });
    await waitFor(() => {
      expect(screen.getByText('DNS Exfiltration — DB-Primary')).toBeInTheDocument();
      expect(screen.queryByText('Lateral Movement — LLM-Host')).toBeNull();
    });
  });

  it('row click opens incident detail panel', async () => {
    renderIncidents();
    await waitFor(() => screen.getByText('Lateral Movement — LLM-Host'));
    fireEvent.click(screen.getByText('Lateral Movement — LLM-Host'));
    await waitFor(() => {
      expect(screen.getByLabelText('Close incident detail')).toBeInTheDocument();
    });
  });

  it('detail panel shows timeline events', async () => {
    renderIncidents();
    await waitFor(() => screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web'));
    fireEvent.click(screen.getByText('Coordinated Credential Attack — CoffeeCommerce-Web'));
    await waitFor(() => {
      expect(screen.getByText('Timeline')).toBeInTheDocument();
      expect(screen.getByText(/Alert AL-1001 clustered/i)).toBeInTheDocument();
    });
  });

  it('RBAC — Level C sees actions locked (B+ required message)', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderIncidents();
    await waitFor(() => screen.getByText('Lateral Movement — LLM-Host'));
    fireEvent.click(screen.getByText('Lateral Movement — LLM-Host'));
    await waitFor(() => {
      expect(screen.getByText('Level B+ required')).toBeInTheDocument();
    });
  });

  it('RBAC — Level E sees empty table', async () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-E');
    renderIncidents();
    await waitFor(() => {
      expect(screen.getByText('No incidents match the current filters.')).toBeInTheDocument();
    });
  });
});
