import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '@/utils/mockConfig';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import BackgroundLayer from '@/layout/BackgroundLayer';
import logoSvg from '@/assets/logo.svg';
import { Z } from '@/styles/zindex';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [showPass, setShowPass]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Invalid credentials');
      }
      const data = await res.json();
      localStorage.setItem('eye_jwt', data.token);
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <BackgroundLayer />
      <div className="min-h-screen flex flex-col items-center justify-center px-4" style={{ position: 'relative', zIndex: Z.ELEVATED }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="glass-card w-full max-w-[420px] p-8 flex flex-col gap-6"
        >
          {/* Logo + title */}
          <div className="flex flex-col items-center gap-3">
            <img src={logoSvg} alt="EYE" className="h-10 w-10" />
            <div className="text-center">
              <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                EYE
              </h1>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Secure SOC Command Centre
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="analyst@eye.io"
                autoComplete="email"
                className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]/50 transition-colors"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/[0.08] rounded-lg px-3 py-2.5 pr-10 text-sm outline-none focus:border-[var(--accent)]/50 transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(prev => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass
                    ? <EyeOff size={14} style={{ color: 'var(--text-muted)' }} />
                    : <Eye size={14} style={{ color: 'var(--text-muted)' }} />
                  }
                </button>
              </div>
            </div>

            {error && (
              <p
                className="text-xs rounded-lg px-3 py-2"
                style={{ background: 'rgba(255,43,43,0.08)', color: 'var(--critical)', border: '1px solid rgba(255,43,43,0.2)' }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #ff2b2b, #a00)',
                color: '#fff',
                boxShadow: loading ? 'none' : '0 0 20px rgba(255,43,43,0.3)',
              }}
            >
              {loading ? 'Authenticating…' : 'Sign In'}
            </button>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-center gap-1.5">
            <ShieldCheck size={11} style={{ color: 'var(--text-muted)' }} />
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Protected by EYE RBAC · Level A–E clearance required
            </p>
          </div>
        </motion.div>

        {/* Watermark */}
        <p className="fixed bottom-4 right-6 text-[10px]" style={{ color: 'rgba(255,255,255,0.08)' }}>
          Abhinav Kadam
        </p>
      </div>
    </>
  );
}
