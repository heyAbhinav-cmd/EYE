import { useState } from 'react';
import SendReportModal from '@/components/modals/SendReportModal';

interface Props {
  pageTitle: string;
}

export default function GenerateReportButton({ pageTitle }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{
          padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 600,
          background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
          color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s',
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.background = 'rgba(0,191,255,0.08)';
          (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)';
          (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
        }}
      >
        Generate Report
      </button>
      {open && (
        <SendReportModal
          isOpen={open}
          onClose={() => setOpen(false)}
          pageTitle={pageTitle}
        />
      )}
    </>
  );
}
