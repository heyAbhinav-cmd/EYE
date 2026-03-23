import { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { orgConfigService } from '@/services/orgConfigService';
import BackgroundLayer from '@/layout/BackgroundLayer';
import Sidebar from '@/layout/Sidebar';
import { Z } from '@/styles/zindex';
import Topbar from '@/layout/Topbar';
import AICopilot from '@/components/ui/AICopilot';
import WarRoomFloat from '@/components/ui/WarRoomFloat';

export default function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!orgConfigService.isConfigured()) {
      navigate('/setup');
    }
  }, [navigate]);

  return (
    <>
      {/* Layer 1+2: Background image + dark overlay */}
      <BackgroundLayer />

      {/* Layer 3: Glass AppShell */}
      <div className="flex h-screen overflow-hidden" style={{ position: 'relative', zIndex: Z.ELEVATED }}>
        {/* Sidebar */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(prev => !prev)}
        />

        {/* Main column: topbar + content */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <Topbar
            onAIToggle={() => setAiOpen(prev => !prev)}
            aiOpen={aiOpen}
          />

          {/* Page content — Layer 4: Widgets */}
          <main className="flex-1 overflow-y-auto p-5">
            <Outlet />
          </main>
        </div>

        {/* EYE AI — right slide drawer */}
        <AICopilot open={aiOpen} onClose={() => setAiOpen(false)} />
      </div>

      {/* War Room floating widget — floats over all pages */}
      <WarRoomFloat />
    </>
  );
}
