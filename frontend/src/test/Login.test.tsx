import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from '@/pages/Login';

vi.mock('@/layout/BackgroundLayer', () => ({
  default: () => <div data-testid="bg-layer" />,
}));

vi.mock('@/assets/logo.svg', () => ({ default: 'logo.svg' }));

const navigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );
}

describe('Login page', () => {
  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders form fields and submit button', () => {
    renderLogin();
    expect(screen.getByPlaceholderText('analyst@eye.io')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows validation error when fields are empty', () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText(/email and password are required/i)).toBeInTheDocument();
  });

  it('happy path — valid credentials set jwt and navigate to dashboard', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('analyst@eye.io'), {
      target: { value: 'admin@eye.io' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'demo1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    // Advance the 800ms mock setTimeout
    await act(async () => { vi.advanceTimersByTime(1000); });

    expect(localStorage.getItem('eye_jwt')).toBe('eye-jwt-level-A');
    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });

  it('auth failure — bad credentials show error message', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('analyst@eye.io'), {
      target: { value: 'attacker@evil.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await act(async () => { vi.advanceTimersByTime(1000); });

    expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    expect(localStorage.getItem('eye_jwt')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });
});
