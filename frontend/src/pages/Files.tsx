import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Download, ShieldOff, Lock } from 'lucide-react';
import { subscribeExports, getExports } from '@/store/exportedFilesStore';
import { motion, AnimatePresence } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import MockToggle from '@/components/ui/MockToggle';
import GenerateReportButton from '@/components/ui/GenerateReportButton';
import { getCurrentRole, hasMinimumRole } from '@/services/authService';
import { apiFetch } from '@/utils/mockConfig';
import { extractArray } from '@/utils/stabiliser';

interface FileEntry {
  name: string;
  uploadedBy: string;
  date: string;
  size: string;
  clearance: string;
  isNew?: boolean;
}

interface Category {
  id: string;
  label: string;
  files: FileEntry[];
}


const CLEARANCE_COLOR: Record<string, { bg: string; fg: string }> = {
  A: { bg: 'rgba(239,68,68,0.15)',    fg: 'var(--critical)' },
  B: { bg: 'rgba(249,115,22,0.15)',   fg: 'var(--high)' },
  C: { bg: 'rgba(234,179,8,0.15)',    fg: 'var(--medium)' },
  D: { bg: 'rgba(77,166,255,0.15)',   fg: 'var(--low)' },
  E: { bg: 'rgba(154,163,178,0.15)',  fg: 'var(--info)' },
};

const RANK: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };

function isGreyedOut(role: string, index: number): boolean {
  if (RANK[role] >= 4) return false;
  if (RANK[role] === 3) return index >= 2;
  if (RANK[role] === 2) return index >= 1;
  return true;
}

interface CategoryCardProps {
  category: Category;
  greyed: boolean;
  readOnly: boolean;
}

function CategoryCard({ category, greyed, readOnly }: CategoryCardProps) {
  const [open, setOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  function handleDownload(filename: string) {
    if (readOnly || greyed) return;
    setToast(`Download started for ${filename}`);
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <div style={{ opacity: greyed ? 0.4 : 1, pointerEvents: greyed ? 'none' : 'auto' }}>
      <GlassCard className="overflow-hidden">
        <button
          onClick={() => setOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3"
          style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'inherit' }}
          disabled={greyed}
        >
          <div className="flex items-center gap-2">
            {open ? <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} /> : <ChevronRight size={13} style={{ color: 'var(--text-muted)' }} />}
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{category.label}</span>
            <span className="text-[10px] ml-1" style={{ color: 'var(--text-muted)' }}>{(category.files || []).length} file{(category.files || []).length !== 1 ? 's' : ''}</span>
          </div>
          {greyed && (
            <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--critical)' }}>
              <Lock size={9} /> Restricted
            </span>
          )}
        </button>

        <AnimatePresence>
          {open && !greyed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{ overflow: 'hidden' }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    {['Filename', 'Uploaded By', 'Date', 'Size', 'Clearance', ''].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '5px 16px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(category.files || []).map((file, i) => {
                    const badge = CLEARANCE_COLOR[file.clearance] ?? CLEARANCE_COLOR['E'];
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px 16px', fontFamily: 'monospace', color: 'var(--text-primary)', fontSize: 11 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {file.name}
                            {file.isNew && (
                              <span style={{ padding: '1px 6px', borderRadius: 4, fontSize: 9, fontWeight: 700, background: 'rgba(0,191,255,0.15)', color: 'var(--accent)', flexShrink: 0 }}>
                                New
                              </span>
                            )}
                          </span>
                        </td>
                        <td style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>{file.uploadedBy}</td>
                        <td style={{ padding: '8px 16px', color: 'var(--text-muted)' }}>{file.date}</td>
                        <td style={{ padding: '8px 16px', color: 'var(--text-muted)' }}>{file.size}</td>
                        <td style={{ padding: '8px 16px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 6, background: badge.bg, color: badge.fg, fontSize: 10, fontWeight: 700 }}>
                            Level {file.clearance}
                          </span>
                        </td>
                        <td style={{ padding: '8px 16px' }}>
                          <button
                            onClick={() => handleDownload(file.name)}
                            disabled={readOnly}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 4,
                              padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                              background: 'rgba(0,191,255,0.08)', border: '1px solid rgba(0,191,255,0.2)',
                              color: 'var(--accent)', cursor: readOnly ? 'not-allowed' : 'pointer',
                              opacity: readOnly ? 0.4 : 1,
                            }}
                          >
                            <Download size={11} /> Download
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{
                position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
                zIndex: 9999,
                background: 'rgba(10,14,20,0.96)', border: '1px solid rgba(0,191,255,0.3)',
                borderRadius: 12, padding: '10px 20px',
                fontSize: 12, color: 'var(--accent)',
                backdropFilter: 'blur(16px)',
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </div>
  );
}

export default function Files() {
  const role = getCurrentRole() ?? 'E';
  const [labExports, setLabExports] = useState<ReturnType<typeof getExports>>(() => getExports());
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const unsub = subscribeExports(files => setLabExports(files));
    return unsub;
  }, []);

  useEffect(() => {
    function load() {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      apiFetch<unknown>('files', '/api/v1/files')
        .then((r) => setCategories(extractArray(r) as Category[]))
        .catch(() => setCategories([]));
    }
    load();
    const handler = () => load();
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, []);

  // Role E: full-page locked state
  if (!hasMinimumRole('D')) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <ShieldOff size={36} style={{ color: 'var(--critical)' }} />
        <div className="text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Insufficient Clearance</p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>You do not have the required clearance level to access this section.</p>
        </div>
      </div>
    );
  }

  const readOnly = role === 'D';

  // Merge exported files into relevant categories
  const malwareExports = labExports.filter(f => f.category === 'malware');
  const forensicsExports = labExports.filter(f => f.category === 'forensics');

  const categoriesWithExports: Category[] = categories.map(cat => {
    if (cat.id === 'malware-analysis' && malwareExports.length > 0) {
      return {
        ...cat,
        files: [
          ...malwareExports.map(f => ({
            name: f.name,
            uploadedBy: f.uploadedBy,
            date: f.date,
            size: f.size,
            clearance: f.clearance,
            isNew: true,
          })),
          ...cat.files,
        ],
      };
    }
    if (cat.id === 'forensic-evidence' && forensicsExports.length > 0) {
      return {
        ...cat,
        files: [
          ...forensicsExports.map(f => ({
            name: f.name,
            uploadedBy: f.uploadedBy,
            date: f.date,
            size: f.size,
            clearance: f.clearance,
            isNew: true,
          })),
          ...cat.files,
        ],
      };
    }
    return cat;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Files</h1>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Evidence, reports, and forensic data
            {readOnly && <span style={{ color: 'var(--medium)', marginLeft: 8 }}>Read-only access</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <GenerateReportButton pageTitle="Files" />
          <MockToggle page="files" />
        </div>
      </div>

      {/* Categories */}
      {categoriesWithExports.map((cat, i) => (
        <CategoryCard
          key={cat.id}
          category={cat}
          greyed={isGreyedOut(role, i)}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}
