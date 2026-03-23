import { useState, useEffect } from 'react';
import { identityService } from '@/services/identityService';
import { auditService } from '@/services/auditService';
import { getCurrentUser, getCurrentRole } from '@/services/authService';

export interface PromotionRecord {
  userId: string;
  originalLevel: string;
  promotedLevel: string;
  expiresAt: Date;
}

interface PromotionTimerProps extends PromotionRecord {}

export default function PromotionTimer({ userId, originalLevel, promotedLevel, expiresAt }: PromotionTimerProps) {
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, expiresAt.getTime() - Date.now()));
  const [expired, setExpired] = useState(false);

  // One-time expiry action — guarded by `expired` flag
  useEffect(() => {
    if (timeLeft > 0 || expired) return;

    setExpired(true);
    identityService.setUserClearance(userId, originalLevel);
    auditService.emit({
      action: 'identity.temp_promotion_expired',
      targetId: userId,
      targetType: 'user',
      actorId: getCurrentUser()?.id ?? 'system',
      actorRole: getCurrentRole() ?? 'A',
      result: 'success',
      metadata: { revertedTo: `Level ${originalLevel}`, from: `Level ${promotedLevel}` },
    });
  }, [timeLeft, expired, userId, originalLevel, promotedLevel]);

  // Countdown tick
  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const minutes = Math.floor(timeLeft / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);
  const urgent = timeLeft < 300000 && timeLeft > 0; // < 5 min

  if (expired || timeLeft === 0) {
    return (
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 8,
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
        }}
      >
        <p style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>
          Access Reverted — Level {originalLevel} restored
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 8,
        background: urgent ? 'rgba(239,68,68,0.08)' : 'rgba(0,191,255,0.06)',
        border: `1px solid ${urgent ? 'rgba(239,68,68,0.4)' : 'rgba(0,191,255,0.2)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: urgent ? '#ef4444' : '#00bfff',
        }}
      >
        Temp Elevation — Expires In
      </span>
      <span
        style={{
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 22,
          fontWeight: 700,
          color: urgent ? '#ef4444' : '#00bfff',
          animation: urgent ? 'pulse 1.5s ease-in-out infinite' : 'none',
          letterSpacing: '0.05em',
        }}
      >
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </span>
      <span
        style={{
          fontSize: 10,
          color: urgent ? '#ef4444' : '#94a3b8',
          fontWeight: 500,
        }}
      >
        Level {originalLevel} → Level {promotedLevel}
      </span>
    </div>
  );
}
