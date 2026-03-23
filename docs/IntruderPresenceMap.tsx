import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import * as d3 from 'd3';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Named Constants ────────────────────────────────────────────────────────

const NODE_RADIUS_ATTACKER = 12;       // circumscribed circle radius for hexagon
const NODE_RADIUS_HONEYPOT = 9;
const NODE_RADIUS_COMPROMISED = 10;
const NODE_RADIUS_AT_RISK = 10;
const NODE_RADIUS_CLEAN = 7;
const NODE_RADIUS_CROWN_JEWEL = 11;

const RING_GAP = 4;                    // px gap between node stroke and probability ring
const RING_STROKE = 2.5;
const RING_TRACK_OPACITY = 0.04;

const PARTICLE_RADIUS = 2;            // Wazuh telemetry particle radius
const PARTICLE_SPEED_PX_PER_S = 60;  // px/s
const PARTICLE_STAGGER_MS = 500;
const MAX_PARTICLES_TOTAL = 50;

const ATTACKER_DWELL_THRESHOLD_S = 30;   // seconds before breathing pulse starts
const SIGNAL_LOST_PHASE1_S = 120;
const SIGNAL_LOST_PHASE2_S = 300;

const ANIMATION_ENTRANCE_MS = 200;
const ANIMATION_EXIT_MS = 150;
const ANIMATION_DATA_MS = 300;
const ANIMATION_HOVER_MS = 100;

const TOAST_AUTO_DISMISS_MS = 8000;

// Probability ring colour scale stops — matches creative spec Section 4
const RING_COLOUR_SCALE = d3.scaleLinear<string>()
  .domain([0, 0.10, 0.30, 0.45, 0.65, 0.80, 1.0])
  .range([
    'rgba(255, 255, 255, 0.04)',
    'rgba(0, 230, 118, 0.30)',
    'rgba(0, 230, 118, 0.50)',
    'rgba(255, 179, 0, 0.50)',
    'rgba(255, 179, 0, 0.70)',
    'rgba(255, 23, 68, 0.60)',
    'rgba(255, 23, 68, 0.80)',
  ])
  // @ts-ignore — d3.interpolateRgb is valid here
  .interpolate(d3.interpolateRgb);

// ─── Type Definitions ───────────────────────────────────────────────────────

export type NodeType =
  | 'attacker'
  | 'honeypot'
  | 'compromised'
  | 'at-risk'
  | 'clean'
  | 'crown-jewel';

export type EdgeType =
  | 'lateral-movement'
  | 'historical'
  | 'wazuh-telemetry'
  | 'simulation';

export type AttackerState =
  | 'moving'
  | 'dwelling'
  | 'silent'
  | 'honeypot-triggered'
  | 'crown-jewel-proximity';

export type DataSource = 'real' | 'simulation';

export interface NetworkNode {
  id: string;
  type: NodeType;
  label: string;
  x?: number;
  y?: number;
  compromiseProbability: number;
  dwellTimeSeconds?: number;
  isAttackerPosition: boolean;
  dataSource: DataSource;
  wazuhAlertCount?: number;
}

export interface NetworkEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: EdgeType;
  dataSource: DataSource;
  isActive: boolean;
  attackerProgressPercent?: number;
}

export interface IntruderPresenceMapProps {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  attackerState: AttackerState;
  activeAttackerNodeId: string | null;
  panelMode: 'mini' | 'ambient' | 'investigation';
  onNodeClick?: (nodeId: string) => void;
  onExpand?: () => void;
  showSimulation?: boolean;
}

// D3 simulation node type (extends NetworkNode with mutable x/y from force sim)
interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: NodeType;
  label: string;
  compromiseProbability: number;
  dwellTimeSeconds?: number;
  isAttackerPosition: boolean;
  dataSource: DataSource;
  wazuhAlertCount?: number;
  fx?: number | null;
  fy?: number | null;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  type: EdgeType;
  dataSource: DataSource;
  isActive: boolean;
  attackerProgressPercent?: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function hexagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return pts.join(' ');
}

function diamondPoints(cx: number, cy: number, r: number): string {
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
}

function getNodeRadius(type: NodeType): number {
  switch (type) {
    case 'attacker':    return NODE_RADIUS_ATTACKER;
    case 'honeypot':    return NODE_RADIUS_HONEYPOT;
    case 'compromised': return NODE_RADIUS_COMPROMISED;
    case 'at-risk':     return NODE_RADIUS_AT_RISK;
    case 'clean':       return NODE_RADIUS_CLEAN;
    case 'crown-jewel': return NODE_RADIUS_CROWN_JEWEL;
  }
}

function resolveNodeFill(node: SimNode): string {
  if (node.dataSource === 'simulation') {
    switch (node.type) {
      case 'attacker':    return 'rgba(0, 229, 255, 0.20)';
      case 'compromised': return 'rgba(0, 229, 255, 0.12)';
      default: break;
    }
  }
  switch (node.type) {
    case 'attacker':    return 'rgba(255, 23, 68, 0.20)';
    case 'honeypot':    return 'rgba(255, 179, 0, 0.08)';
    case 'compromised': return 'rgba(255, 23, 68, 0.12)';
    case 'at-risk':     return 'rgba(10, 15, 26, 0.80)';
    case 'clean':       return 'rgba(10, 15, 26, 0.65)';
    case 'crown-jewel': return 'rgba(0, 229, 255, 0.10)';
  }
}

function resolveNodeStroke(node: SimNode): string {
  if (node.dataSource === 'simulation') {
    return 'var(--ts-accent-cyan)';
  }
  switch (node.type) {
    case 'attacker':    return 'var(--ts-accent-red)';
    case 'honeypot':    return 'rgba(255, 179, 0, 0.50)';
    case 'compromised': return 'rgba(255, 23, 68, 0.70)';
    case 'at-risk':     return 'rgba(255, 179, 0, 0.60)';
    case 'clean':       return 'rgba(255, 255, 255, 0.03)';
    case 'crown-jewel': return 'var(--ts-accent-cyan)';
  }
}

function resolveNodeLabelColour(node: SimNode): string {
  switch (node.type) {
    case 'attacker':    return 'var(--ts-text-primary)';
    case 'honeypot':    return 'var(--ts-text-muted)';
    case 'compromised': return 'var(--ts-text-primary)';
    case 'at-risk':     return 'var(--ts-text-secondary)';
    case 'clean':       return 'var(--ts-text-muted)';
    case 'crown-jewel': return 'var(--ts-accent-cyan)';
  }
}

// ─── Sub-component: SVG Probability Ring ─────────────────────────────────────

interface ProbabilityRingProps {
  cx: number;
  cy: number;
  nodeRadius: number;
  probability: number;
  reducedMotion: boolean;
}

const ProbabilityRing: React.FC<ProbabilityRingProps> = ({
  cx,
  cy,
  nodeRadius,
  probability,
  reducedMotion,
}) => {
  const r = nodeRadius + RING_GAP;
  const arcGen = d3.arc<{ startAngle: number; endAngle: number }>()
    .innerRadius(r)
    .outerRadius(r + RING_STROKE)
    .startAngle(-Math.PI / 2);

  const trackArc = arcGen({ startAngle: -Math.PI / 2, endAngle: (3 / 2) * Math.PI }) ?? '';
  const fillArc =
    probability > 0
      ? (arcGen({ startAngle: -Math.PI / 2, endAngle: -Math.PI / 2 + probability * 2 * Math.PI }) ?? '')
      : '';

  const ringColour = RING_COLOUR_SCALE(probability);

  return (
    <g transform={`translate(${cx},${cy})`} aria-hidden="true">
      {/* Background track */}
      <path
        d={trackArc}
        fill={`rgba(255, 255, 255, ${RING_TRACK_OPACITY})`}
      />
      {/* Filled probability arc */}
      {probability > 0 && (
        <path
          d={fillArc}
          fill={ringColour}
          style={
            reducedMotion
              ? { transition: `fill ${ANIMATION_DATA_MS}ms ease-in-out` }
              : { transition: `fill ${ANIMATION_DATA_MS}ms ease-in-out, d ${ANIMATION_DATA_MS}ms ease-in-out` }
          }
        />
      )}
    </g>
  );
};

// ─── Sub-component: Node Renderer ─────────────────────────────────────────────

interface NodeRendererProps {
  node: SimNode;
  isAttackerPosition: boolean;
  attackerState: AttackerState;
  reducedMotion: boolean;
  panelMode: 'mini' | 'ambient' | 'investigation';
  onClick?: (id: string) => void;
  // Seconds since last signal (for ghost degradation)
  silenceDurationS: number;
}

const NodeRenderer: React.FC<NodeRendererProps> = ({
  node,
  isAttackerPosition,
  attackerState,
  reducedMotion,
  panelMode,
  onClick,
  silenceDurationS,
}) => {
  const cx = node.x ?? 0;
  const cy = node.y ?? 0;
  const r = getNodeRadius(node.type);
  const fill = resolveNodeFill(node);
  const stroke = resolveNodeStroke(node);
  const labelColour = resolveNodeLabelColour(node);
  const showLabels = panelMode === 'investigation';

  // Ghost state opacity for attacker node when signal is lost
  let nodeOpacity = 1;
  if (node.type === 'attacker' && attackerState === 'silent') {
    if (silenceDurationS >= SIGNAL_LOST_PHASE2_S) {
      nodeOpacity = 0.40;
    } else if (silenceDurationS >= SIGNAL_LOST_PHASE1_S) {
      nodeOpacity = 0.60;
    }
  }

  const strokeDasharray =
    node.type === 'honeypot'
      ? '4 3'
      : node.type === 'attacker' && attackerState === 'silent' && silenceDurationS >= SIGNAL_LOST_PHASE1_S
      ? '4 3'
      : undefined;

  const handleClick = useCallback(() => {
    onClick?.(node.id);
  }, [onClick, node.id]);

  return (
    <g
      opacity={nodeOpacity}
      onClick={handleClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {/* Probability ring for at-risk/compromised/crown-jewel nodes */}
      {(node.type === 'at-risk' || node.type === 'compromised' || node.type === 'crown-jewel') && (
        <ProbabilityRing
          cx={cx}
          cy={cy}
          nodeRadius={r}
          probability={node.compromiseProbability}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Crown-jewel outer pulse ring when proximity is active */}
      {node.type === 'crown-jewel' && attackerState === 'crown-jewel-proximity' && (
        <>
          {!reducedMotion && (
            <circle
              cx={cx}
              cy={cy}
              r={r + 8}
              fill="none"
              stroke="var(--ts-accent-red)"
              strokeWidth={3}
              strokeOpacity={0.7}
              style={{
                animation: 'ts-crown-pulse 1.2s ease-in-out 2',
              }}
            />
          )}
          <circle
            cx={cx}
            cy={cy}
            r={r + 8}
            fill="none"
            stroke="var(--ts-accent-red)"
            strokeWidth={2}
            strokeOpacity={0.5}
          />
        </>
      )}

      {/* Node shape */}
      {node.type === 'attacker' || node.type === 'crown-jewel' ? (
        node.type === 'attacker' ? (
          <polygon
            points={hexagonPoints(cx, cy, r)}
            fill={fill}
            stroke={stroke}
            strokeWidth={2}
            style={{
              filter:
                node.dataSource === 'simulation'
                  ? 'drop-shadow(0 0 8px rgba(0, 229, 255, 0.3))'
                  : 'drop-shadow(0 0 8px rgba(255, 23, 68, 0.3))',
            }}
          />
        ) : (
          // Crown-jewel: diamond
          <polygon
            points={diamondPoints(cx, cy, r)}
            fill={fill}
            stroke={stroke}
            strokeWidth={2}
            style={{
              filter: 'drop-shadow(0 0 6px rgba(0, 229, 255, 0.35))',
            }}
          />
        )
      ) : (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={fill}
          stroke={stroke}
          strokeWidth={node.type === 'compromised' ? 2 : node.type === 'at-risk' ? 1.5 : node.type === 'honeypot' ? 1.5 : 1}
          strokeDasharray={strokeDasharray}
        />
      )}

      {/* Attacker crosshair inner icon */}
      {node.type === 'attacker' && (
        <g opacity={0.8}>
          <line
            x1={cx - 4}
            y1={cy}
            x2={cx + 4}
            y2={cy}
            stroke={node.dataSource === 'simulation' ? 'var(--ts-accent-cyan)' : 'var(--ts-accent-red)'}
            strokeWidth={1}
          />
          <line
            x1={cx}
            y1={cy - 4}
            x2={cx}
            y2={cy + 4}
            stroke={node.dataSource === 'simulation' ? 'var(--ts-accent-cyan)' : 'var(--ts-accent-red)'}
            strokeWidth={1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={2}
            fill="none"
            stroke={node.dataSource === 'simulation' ? 'var(--ts-accent-cyan)' : 'var(--ts-accent-red)'}
            strokeWidth={1}
          />
        </g>
      )}

      {/* Compromise badge for compromised nodes */}
      {node.type === 'compromised' && (
        <circle
          cx={cx + r * 0.65}
          cy={cy - r * 0.65}
          r={3}
          fill="var(--ts-accent-red)"
        />
      )}

      {/* Attacker "?" overlay when signal lost */}
      {node.type === 'attacker' && attackerState === 'silent' && silenceDurationS >= SIGNAL_LOST_PHASE2_S && (
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize={10}
          fontFamily="JetBrains Mono, monospace"
          fill="var(--ts-accent-amber)"
          fillOpacity={0.6}
          aria-hidden="true"
        >
          ?
        </text>
      )}

      {/* Node label */}
      {showLabels && (
        <text
          x={cx}
          y={cy + r + 14}
          textAnchor="middle"
          fontSize={11}
          fontFamily="JetBrains Mono, monospace"
          fontWeight={400}
          fill={labelColour}
        >
          {node.label}
        </text>
      )}

      {/* Dwell timer label */}
      {node.type === 'attacker' &&
        attackerState === 'dwelling' &&
        (node.dwellTimeSeconds ?? 0) >= 60 && (
          <text
            x={cx}
            y={cy + r + 26}
            textAnchor="middle"
            fontSize={11}
            fontFamily="JetBrains Mono, monospace"
            fontWeight={400}
            fill="var(--ts-text-secondary)"
          >
            {`DWELL +${Math.floor((node.dwellTimeSeconds ?? 0) / 60)
              .toString()
              .padStart(2, '0')}:${((node.dwellTimeSeconds ?? 0) % 60)
              .toString()
              .padStart(2, '0')}`}
          </text>
        )}

      {/* Signal lost label */}
      {node.type === 'attacker' &&
        attackerState === 'silent' &&
        silenceDurationS >= SIGNAL_LOST_PHASE1_S && (
          <text
            x={cx}
            y={cy + r + 26}
            textAnchor="middle"
            fontSize={11}
            fontFamily="JetBrains Mono, monospace"
            fontWeight={400}
            fill="var(--ts-accent-amber)"
          >
            {`SIGNAL LOST +${Math.floor(silenceDurationS / 60)
              .toString()
              .padStart(2, '0')}:${(silenceDurationS % 60)
              .toString()
              .padStart(2, '0')}`}
          </text>
        )}

      {/* [SIM] badge for simulation attacker */}
      {node.type === 'attacker' && node.dataSource === 'simulation' && (
        <g transform={`translate(${cx + r + 2}, ${cy - r})`}>
          <rect
            x={0}
            y={-8}
            width={24}
            height={10}
            rx={1}
            fill="rgba(0, 229, 255, 0.06)"
            stroke="rgba(0, 229, 255, 0.12)"
            strokeWidth={1}
          />
          <text
            x={12}
            y={0}
            textAnchor="middle"
            fontSize={9}
            fontFamily="JetBrains Mono, monospace"
            fontWeight={400}
            fill="var(--ts-accent-cyan)"
            fillOpacity={0.7}
          >
            SIM
          </text>
        </g>
      )}
    </g>
  );
};

// ─── Sub-component: Edge Renderer ─────────────────────────────────────────────

interface EdgeRendererProps {
  edge: SimLink;
  sourceNode: SimNode;
  targetNode: SimNode;
  reducedMotion: boolean;
  edgeIdPrefix: string;
}

const EdgeRenderer: React.FC<EdgeRendererProps> = ({
  edge,
  sourceNode,
  targetNode,
  reducedMotion,
  edgeIdPrefix,
}) => {
  const x1 = sourceNode.x ?? 0;
  const y1 = sourceNode.y ?? 0;
  const x2 = targetNode.x ?? 0;
  const y2 = targetNode.y ?? 0;

  const pathData = `M${x1},${y1} L${x2},${y2}`;

  // Active lateral movement edge: animated dashed offset
  if (edge.type === 'lateral-movement' && edge.isActive) {
    return (
      <g>
        <path
          d={pathData}
          stroke="var(--ts-accent-red)"
          strokeOpacity={0.6}
          strokeWidth={2}
          fill="none"
          style={{
            filter: 'drop-shadow(0 0 4px rgba(255, 23, 68, 0.2))',
          }}
          strokeDasharray={reducedMotion ? undefined : '6 4'}
          strokeDashoffset={0}
        >
          {!reducedMotion && (
            <animate
              attributeName="stroke-dashoffset"
              from="10"
              to="0"
              dur="0.5s"
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>
    );
  }

  // Historical edge
  if (edge.type === 'historical') {
    return (
      <path
        d={pathData}
        stroke="var(--ts-accent-red)"
        strokeOpacity={0.20}
        strokeWidth={1}
        fill="none"
        strokeDasharray="6 4"
      />
    );
  }

  // Wazuh telemetry — solid blue line (particles handled separately)
  if (edge.type === 'wazuh-telemetry') {
    return (
      <path
        id={`${edgeIdPrefix}-${edge.id}`}
        d={pathData}
        stroke="var(--ts-accent-blue)"
        strokeOpacity={0.30}
        strokeWidth={1}
        fill="none"
      />
    );
  }

  // Simulation edge
  if (edge.type === 'simulation') {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    return (
      <g>
        <path
          d={pathData}
          stroke="var(--ts-accent-cyan)"
          strokeOpacity={0.30}
          strokeWidth={1.5}
          fill="none"
          strokeDasharray="2 4"
        />
        {/* [SIM] edge label at midpoint */}
        <g transform={`translate(${mx},${my})`}>
          <rect
            x={-12}
            y={-7}
            width={24}
            height={11}
            rx={1}
            fill="rgba(0, 229, 255, 0.06)"
            stroke="rgba(0, 229, 255, 0.10)"
            strokeWidth={1}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fontSize={9}
            fontFamily="JetBrains Mono, monospace"
            fontWeight={400}
            fill="var(--ts-accent-cyan)"
            fillOpacity={0.5}
          >
            [SIM]
          </text>
        </g>
      </g>
    );
  }

  return null;
};

// ─── Wazuh Particle Layer ──────────────────────────────────────────────────────

interface WazuhParticle {
  edgeId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number;  // 0 to 1
  length: number;
  offset: number;    // stagger offset in progress units
}

function useWazuhParticles(
  wazuhEdges: Array<{ edge: SimLink; source: SimNode; target: SimNode }>,
  reducedMotion: boolean
): WazuhParticle[] {
  const [particles, setParticles] = useState<WazuhParticle[]>([]);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const stateRef = useRef<WazuhParticle[]>([]);

  useEffect(() => {
    if (reducedMotion) {
      // Static dots at midpoints
      const staticDots = wazuhEdges.slice(0, MAX_PARTICLES_TOTAL).map(({ edge, source, target }) => ({
        edgeId: edge.id,
        x1: source.x ?? 0,
        y1: source.y ?? 0,
        x2: target.x ?? 0,
        y2: target.y ?? 0,
        progress: 0.5,
        length: 100,
        offset: 0,
      }));
      setParticles(staticDots);
      return;
    }

    // Build initial particle state with staggered offsets
    const initialParticles: WazuhParticle[] = [];
    let particleCount = 0;

    for (const { edge, source, target } of wazuhEdges) {
      if (particleCount >= MAX_PARTICLES_TOTAL) break;
      const dx = (target.x ?? 0) - (source.x ?? 0);
      const dy = (target.y ?? 0) - (source.y ?? 0);
      const length = Math.sqrt(dx * dx + dy * dy);
      // One particle per 40px of edge
      const numParticles = Math.max(1, Math.floor(length / 40));

      for (let i = 0; i < numParticles && particleCount < MAX_PARTICLES_TOTAL; i++) {
        initialParticles.push({
          edgeId: edge.id,
          x1: source.x ?? 0,
          y1: source.y ?? 0,
          x2: target.x ?? 0,
          y2: target.y ?? 0,
          progress: (i / numParticles),
          length,
          offset: (i * PARTICLE_STAGGER_MS) / 1000, // seconds
        });
        particleCount++;
      }
    }

    stateRef.current = initialParticles;
    setParticles([...initialParticles]);

    const animate = (timestamp: number) => {
      const dt = lastTimeRef.current === 0 ? 0 : (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      stateRef.current = stateRef.current.map((p) => {
        // Speed in progress/s = px/s / length
        const speed = length > 0 ? PARTICLE_SPEED_PX_PER_S / p.length : 0;
        const newProgress = (p.progress + speed * dt) % 1;
        return { ...p, progress: newProgress };
      });

      setParticles([...stateRef.current]);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = 0;
    };
  }, [wazuhEdges, reducedMotion]);

  return particles;
}

// ─── Predicted Path Line (Crown-Jewel Proximity) ──────────────────────────────

interface PredictedPathProps {
  attackerNode: SimNode | undefined;
  crownJewelNode: SimNode | undefined;
}

const PredictedPathLine: React.FC<PredictedPathProps> = ({ attackerNode, crownJewelNode }) => {
  if (!attackerNode || !crownJewelNode) return null;
  const x1 = attackerNode.x ?? 0;
  const y1 = attackerNode.y ?? 0;
  const x2 = crownJewelNode.x ?? 0;
  const y2 = crownJewelNode.y ?? 0;

  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="var(--ts-accent-red)"
      strokeOpacity={0.40}
      strokeWidth={1.5}
      strokeDasharray="8 6"
      aria-hidden="true"
    />
  );
};

// ─── Toast Notification ────────────────────────────────────────────────────────

interface ToastNotificationProps {
  nodeLabel: string;
  onDismiss: () => void;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({ nodeLabel, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(onDismiss, TOAST_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: ANIMATION_ENTRANCE_MS / 1000, ease: 'easeOut' }}
      role="alert"
      aria-live="assertive"
      style={{
        background: 'rgba(255, 179, 0, 0.06)',
        border: '1px solid rgba(255, 179, 0, 0.12)',
        borderRadius: '2px',
        padding: 'var(--ts-3) var(--ts-4)',
        marginBottom: 'var(--ts-2)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--ts-2)',
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: 'var(--ts-accent-amber)',
          marginTop: 3,
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
      <div>
        <div
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--ts-accent-amber)',
            letterSpacing: '0.04em',
          }}
        >
          HONEYPOT ACTIVATED — {nodeLabel}
        </div>
        <div
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: 12,
            fontWeight: 400,
            color: 'var(--ts-text-secondary)',
            marginTop: 2,
          }}
        >
          Attacker entered decoy. Evidence collection active.
        </div>
      </div>
    </motion.div>
  );
};

// ─── Mini Indicator Strip ──────────────────────────────────────────────────────

interface MiniIndicatorProps {
  hasAttacker: boolean;
  attackerCount: number;
  onExpand?: () => void;
  reducedMotion: boolean;
}

const MiniIndicator: React.FC<MiniIndicatorProps> = ({
  hasAttacker,
  attackerCount,
  onExpand,
  reducedMotion,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_ENTRANCE_MS / 1000, ease: 'easeOut' }}
      onClick={hasAttacker ? onExpand : undefined}
      role="status"
      aria-live="polite"
      aria-label={
        hasAttacker
          ? `Intruder Presence Layer: ${attackerCount} active intruder${attackerCount !== 1 ? 's' : ''} detected. Click to expand.`
          : 'Intruder Presence Layer: no active intruders detected'
      }
      style={{
        height: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 var(--ts-4)',
        background: hasAttacker ? 'rgba(10, 15, 26, 0.65)' : 'rgba(10, 15, 26, 0.50)',
        backdropFilter: 'blur(40px)',
        border: hasAttacker
          ? '1px solid rgba(255, 23, 68, 0.08)'
          : '1px solid rgba(255, 255, 255, 0.03)',
        borderRadius: '2px',
        cursor: hasAttacker ? 'pointer' : 'default',
        transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out',
        userSelect: 'none',
      }}
    >
      {/* Left: icon + label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ts-2)' }}>
        <svg
          width={16}
          height={16}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{
            opacity: hasAttacker ? 0.7 : 0.4,
            transition: 'opacity 300ms ease-in-out',
          }}
        >
          <path
            d="M8 1L14 4.5V11.5L8 15L2 11.5V4.5L8 1Z"
            stroke={hasAttacker ? 'var(--ts-accent-red)' : 'var(--ts-text-muted)'}
            strokeWidth={1.5}
            fill={
              hasAttacker
                ? 'rgba(255, 23, 68, 0.15)'
                : 'none'
            }
          />
        </svg>
        <AnimatePresence mode="wait">
          <motion.span
            key={hasAttacker ? 'active' : 'clear'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_EXIT_MS / 1000, ease: 'easeIn' }}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              fontWeight: hasAttacker ? 600 : 400,
              letterSpacing: '0.04em',
              color: hasAttacker ? 'var(--ts-text-primary)' : 'var(--ts-text-muted)',
            }}
          >
            {hasAttacker ? 'INTRUDER PRESENT' : 'INTRUDER PRESENCE'}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Right: count badge + status dot */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ts-2)' }}>
        {hasAttacker && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: ANIMATION_DATA_MS / 1000, ease: 'easeInOut' }}
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              fontWeight: 400,
              color: 'var(--ts-accent-red)',
              background: 'rgba(255, 23, 68, 0.10)',
              border: '1px solid rgba(255, 23, 68, 0.15)',
              borderRadius: '1px',
              padding: '1px var(--ts-1)',
            }}
          >
            {attackerCount}
          </motion.span>
        )}
        <motion.div
          animate={
            hasAttacker && !reducedMotion
              ? { opacity: [1, 0.6, 1], scale: [1, 1, 1] }
              : { opacity: 0.3 }
          }
          transition={
            hasAttacker && !reducedMotion
              ? { duration: 2, ease: 'easeInOut', repeat: Infinity }
              : {}
          }
          style={{
            width: hasAttacker ? 8 : 6,
            height: hasAttacker ? 8 : 6,
            borderRadius: '50%',
            background: hasAttacker ? 'var(--ts-accent-red)' : 'var(--ts-accent-green)',
            transition: 'width 300ms, height 300ms, background 300ms',
          }}
          aria-hidden="true"
        />
      </div>
    </motion.div>
  );
};

// ─── Screen-reader summary table ───────────────────────────────────────────────

interface SRTableProps {
  nodes: NetworkNode[];
  attackerState: AttackerState;
  activeAttackerNodeId: string | null;
}

const SRTable: React.FC<SRTableProps> = ({ nodes, attackerState, activeAttackerNodeId }) => (
  <table
    className="sr-only"
    aria-label="Network node summary for screen readers"
    style={{ position: 'absolute', left: -9999, top: 0, width: 1, height: 1, overflow: 'hidden' }}
  >
    <caption>
      Network intrusion map — attacker state: {attackerState}
      {activeAttackerNodeId ? `, currently at node ${activeAttackerNodeId}` : ''}
    </caption>
    <thead>
      <tr>
        <th scope="col">Node ID</th>
        <th scope="col">Label</th>
        <th scope="col">Type</th>
        <th scope="col">Data Source</th>
        <th scope="col">Compromise Probability</th>
        <th scope="col">Attacker Position</th>
      </tr>
    </thead>
    <tbody>
      {nodes.map((n) => (
        <tr key={n.id}>
          <td>{n.id}</td>
          <td>{n.label}</td>
          <td>{n.type}</td>
          <td>{n.dataSource}</td>
          <td>{Math.round(n.compromiseProbability * 100)}%</td>
          <td>{n.isAttackerPosition ? 'Yes' : 'No'}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

// ─── Main Graph Canvas ─────────────────────────────────────────────────────────

interface GraphCanvasProps {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  attackerState: AttackerState;
  activeAttackerNodeId: string | null;
  panelMode: 'mini' | 'ambient' | 'investigation';
  onNodeClick?: (nodeId: string) => void;
  reducedMotion: boolean;
  width: number;
  height: number;
  silenceDurationS: number;
}

const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes,
  edges,
  attackerState,
  activeAttackerNodeId,
  panelMode,
  onNodeClick,
  reducedMotion,
  width,
  height,
  silenceDurationS,
}) => {
  const [simNodes, setSimNodes] = useState<SimNode[]>([]);
  const [simLinks, setSimLinks] = useState<SimLink[]>([]);
  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);

  // Build sim nodes and links
  const nodeMap = useMemo(() => {
    const map = new Map<string, SimNode>();
    const maxNodes = panelMode === 'ambient' ? 15 : nodes.length;
    nodes.slice(0, maxNodes).forEach((n) => {
      map.set(n.id, {
        ...n,
        fx: n.x != null ? n.x : undefined,
        fy: n.y != null ? n.y : undefined,
      });
    });
    return map;
  }, [nodes, panelMode]);

  useEffect(() => {
    const sNodes = Array.from(nodeMap.values());
    const sLinks: SimLink[] = edges
      .filter((e) => nodeMap.has(e.sourceId) && nodeMap.has(e.targetId))
      .map((e) => ({
        source: e.sourceId,
        target: e.targetId,
        id: e.id,
        type: e.type,
        dataSource: e.dataSource,
        isActive: e.isActive,
        attackerProgressPercent: e.attackerProgressPercent,
      }));

    // Tear down previous simulation
    simulationRef.current?.stop();

    const sim = d3
      .forceSimulation<SimNode>(sNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(sLinks)
          .id((d) => d.id)
          .distance(80)
      )
      .force('charge', d3.forceManyBody().strength(-120))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force(
        'collision',
        d3.forceCollide<SimNode>().radius((d) => getNodeRadius(d.type) + 12)
      );

    sim.on('tick', () => {
      setSimNodes([...sNodes]);
      setSimLinks([...sLinks]);
    });

    simulationRef.current = sim;

    return () => {
      sim.stop();
    };
  }, [nodeMap, edges, width, height]);

  // Wazuh edges for particles
  const wazuhEdgePairs = useMemo(() => {
    return simLinks
      .filter((l) => l.type === 'wazuh-telemetry')
      .map((l) => {
        const source = typeof l.source === 'object' ? (l.source as SimNode) : nodeMap.get(l.source as string);
        const target = typeof l.target === 'object' ? (l.target as SimNode) : nodeMap.get(l.target as string);
        if (!source || !target) return null;
        return { edge: l, source, target };
      })
      .filter((x): x is { edge: SimLink; source: SimNode; target: SimNode } => x !== null);
  }, [simLinks, nodeMap]);

  const wazuhParticles = useWazuhParticles(wazuhEdgePairs, reducedMotion);

  // Nodes for attacker path prediction
  const attackerSimNode = simNodes.find((n) => n.isAttackerPosition || n.id === activeAttackerNodeId);
  const crownJewelSimNode = simNodes.find((n) => n.type === 'crown-jewel');

  // Resolve actual source/target objects from sim links
  const resolvedEdges = useMemo(() => {
    return simLinks.map((l) => {
      const source = typeof l.source === 'object' ? (l.source as SimNode) : simNodes.find((n) => n.id === l.source);
      const target = typeof l.target === 'object' ? (l.target as SimNode) : simNodes.find((n) => n.id === l.target);
      return { edge: l, source, target };
    }).filter((x): x is { edge: SimLink; source: SimNode; target: SimNode } => !!x.source && !!x.target);
  }, [simLinks, simNodes]);

  const attackerNodeCount = useMemo(
    () => nodes.filter((n) => n.isAttackerPosition || n.type === 'attacker').length,
    [nodes]
  );

  const compromisedCount = useMemo(() => nodes.filter((n) => n.type === 'compromised').length, [nodes]);
  const atRiskCount = useMemo(() => nodes.filter((n) => n.type === 'at-risk').length, [nodes]);
  const honeypotCount = useMemo(() => nodes.filter((n) => n.type === 'honeypot').length, [nodes]);

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={`Network intrusion graph. Attacker state: ${attackerState}. ${nodes.length} monitored assets. ${compromisedCount} compromised, ${atRiskCount} at risk.`}
      style={{ display: 'block', overflow: 'visible', willChange: 'transform' }}
    >
      <title>
        {`Intruder presence map — ${attackerState}. ${attackerNodeCount} attacker(s), ${compromisedCount} compromised, ${atRiskCount} at-risk, ${honeypotCount} honeypots.`}
      </title>
      <desc>
        {`Attacker at ${activeAttackerNodeId ?? 'unknown position'}. ${compromisedCount} assets compromised. ${atRiskCount} assets at risk. ${honeypotCount} honeypots deployed.`}
      </desc>

      {/* Predicted path line for crown-jewel proximity */}
      {attackerState === 'crown-jewel-proximity' && (
        <PredictedPathLine
          attackerNode={attackerSimNode}
          crownJewelNode={crownJewelSimNode}
        />
      )}

      {/* Edges */}
      <g aria-hidden="true">
        {resolvedEdges.map(({ edge, source, target }) => (
          <EdgeRenderer
            key={edge.id}
            edge={edge}
            sourceNode={source}
            targetNode={target}
            reducedMotion={reducedMotion}
            edgeIdPrefix="ts-edge"
          />
        ))}
      </g>

      {/* Wazuh telemetry particles */}
      {!reducedMotion && (
        <g aria-hidden="true">
          {wazuhParticles.map((p, i) => {
            const px = p.x1 + (p.x2 - p.x1) * p.progress;
            const py = p.y1 + (p.y2 - p.y1) * p.progress;
            return (
              <circle
                key={`particle-${p.edgeId}-${i}`}
                cx={px}
                cy={py}
                r={PARTICLE_RADIUS}
                fill="var(--ts-accent-blue)"
                fillOpacity={0.80}
              />
            );
          })}
          {/* Static particles for reduced-motion (handled inside hook but rendered here) */}
        </g>
      )}
      {reducedMotion && (
        <g aria-hidden="true">
          {wazuhParticles.map((p, i) => {
            const px = p.x1 + (p.x2 - p.x1) * 0.5;
            const py = p.y1 + (p.y2 - p.y1) * 0.5;
            return (
              <circle
                key={`particle-static-${p.edgeId}-${i}`}
                cx={px}
                cy={py}
                r={PARTICLE_RADIUS}
                fill="var(--ts-accent-blue)"
                fillOpacity={0.50}
              />
            );
          })}
        </g>
      )}

      {/* Nodes */}
      <g>
        {simNodes.map((node) => (
          <NodeRenderer
            key={node.id}
            node={node}
            isAttackerPosition={node.isAttackerPosition || node.id === activeAttackerNodeId}
            attackerState={attackerState}
            reducedMotion={reducedMotion}
            panelMode={panelMode}
            onClick={onNodeClick}
            silenceDurationS={silenceDurationS}
          />
        ))}
      </g>
    </svg>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────

const IntruderPresenceMap: React.FC<IntruderPresenceMapProps> = ({
  nodes,
  edges,
  attackerState,
  activeAttackerNodeId,
  panelMode,
  onNodeClick,
  onExpand,
  showSimulation = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });
  const [showToast, setShowToast] = useState(false);
  const [toastNodeLabel, setToastNodeLabel] = useState('');
  const [silenceDurationS, setSilenceDurationS] = useState(0);
  const silenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Detect prefers-reduced-motion
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false,
    []
  );

  // Observe container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width: Math.max(width, 100), height: Math.max(height, 100) });
      }
    });
    obs.observe(el);
    setDimensions({
      width: Math.max(el.clientWidth, 100),
      height: Math.max(el.clientHeight, 100),
    });
    return () => obs.disconnect();
  }, []);

  // Track silence duration when attacker is silent
  useEffect(() => {
    if (attackerState === 'silent') {
      if (silenceTimerRef.current === null) {
        silenceTimerRef.current = setInterval(() => {
          setSilenceDurationS((s) => s + 1);
        }, 1000);
      }
    } else {
      if (silenceTimerRef.current !== null) {
        clearInterval(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      setSilenceDurationS(0);
    }
    return () => {
      if (silenceTimerRef.current !== null) {
        clearInterval(silenceTimerRef.current);
      }
    };
  }, [attackerState]);

  // Honeypot triggered: show toast
  useEffect(() => {
    if (attackerState === 'honeypot-triggered') {
      const honeypotNode = nodes.find((n) => n.type === 'honeypot');
      if (honeypotNode) {
        setToastNodeLabel(honeypotNode.label);
        setShowToast(true);
      }
    }
  }, [attackerState, nodes]);

  const dismissToast = useCallback(() => setShowToast(false), []);

  // Determine glass style based on panel state
  const glassStyle = useMemo((): React.CSSProperties => {
    if (attackerState === 'crown-jewel-proximity') {
      return {
        background: 'rgba(10, 15, 26, 0.80)',
        backdropFilter: 'blur(48px)',
        border: '1px solid rgba(255, 23, 68, 0.20)',
        boxShadow: '0 4px 24px rgba(2, 4, 8, 0.6), 0 0 40px rgba(255, 23, 68, 0.08)',
        transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out, box-shadow 300ms ease-in-out',
      };
    }
    if (attackerState === 'honeypot-triggered') {
      return {
        background: 'rgba(10, 15, 26, 0.75)',
        backdropFilter: 'blur(44px)',
        border: '1px solid rgba(255, 179, 0, 0.15)',
        boxShadow: '0 4px 24px rgba(2, 4, 8, 0.6), 0 0 20px rgba(255, 23, 68, 0.04)',
        transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out, box-shadow 300ms ease-in-out',
      };
    }
    if (panelMode === 'investigation') {
      return {
        background: 'rgba(10, 15, 26, 0.75)',
        backdropFilter: 'blur(44px)',
        border: '1px solid rgba(255, 23, 68, 0.10)',
        boxShadow: '0 6px 32px rgba(2, 4, 8, 0.7), 0 0 30px rgba(255, 23, 68, 0.06)',
        transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out, box-shadow 300ms ease-in-out',
      };
    }
    if (attackerState === 'silent' && silenceDurationS >= SIGNAL_LOST_PHASE1_S) {
      return {
        background: 'rgba(10, 15, 26, 0.70)',
        backdropFilter: 'blur(40px)',
        border: '1px solid rgba(255, 179, 0, 0.06)',
        boxShadow: '0 4px 24px rgba(2, 4, 8, 0.6), 0 0 20px rgba(255, 23, 68, 0.04)',
        transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out, box-shadow 300ms ease-in-out',
      };
    }
    // Ambient with attacker
    return {
      background: 'rgba(10, 15, 26, 0.70)',
      backdropFilter: 'blur(40px)',
      border: '1px solid rgba(255, 255, 255, 0.03)',
      boxShadow: '0 4px 24px rgba(2, 4, 8, 0.6), 0 0 20px rgba(255, 23, 68, 0.04)',
      transition: 'background 300ms ease-in-out, border-color 300ms ease-in-out, box-shadow 300ms ease-in-out',
    };
  }, [attackerState, panelMode, silenceDurationS]);

  const hasAttacker = nodes.some(
    (n) => n.isAttackerPosition || n.type === 'attacker'
  );
  const attackerCount = nodes.filter(
    (n) => n.isAttackerPosition || n.type === 'attacker'
  ).length;

  // Simulation mode header label
  const hasRealAttacker = nodes.some((n) => n.dataSource === 'real' && n.type === 'attacker');
  const hasSimAttacker = nodes.some((n) => n.dataSource === 'simulation' && n.type === 'attacker');

  // aria-live attacker state announcement
  const [prevAttackerState, setPrevAttackerState] = useState<AttackerState>(attackerState);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (attackerState !== prevAttackerState) {
      setAnnouncement(`Attacker state changed to: ${attackerState.replace(/-/g, ' ')}`);
      setPrevAttackerState(attackerState);
    }
  }, [attackerState, prevAttackerState]);

  // Mini mode
  if (panelMode === 'mini') {
    return (
      <div style={{ borderRadius: '2px', overflow: 'hidden' }}>
        <MiniIndicator
          hasAttacker={hasAttacker}
          attackerCount={attackerCount}
          onExpand={onExpand}
          reducedMotion={reducedMotion}
        />
        <SRTable
          nodes={nodes}
          attackerState={attackerState}
          activeAttackerNodeId={activeAttackerNodeId}
        />
      </div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: ANIMATION_ENTRANCE_MS / 1000, ease: 'easeOut' }}
      style={{
        ...glassStyle,
        borderRadius: '2px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        height: '100%',
      }}
    >
      {/* Aria-live region for attacker state changes */}
      <div
        aria-live="assertive"
        aria-atomic="true"
        style={{ position: 'absolute', left: -9999, top: 0, width: 1, height: 1, overflow: 'hidden' }}
      >
        {announcement}
      </div>

      {/* Screen-reader node table */}
      <SRTable
        nodes={nodes}
        attackerState={attackerState}
        activeAttackerNodeId={activeAttackerNodeId}
      />

      {/* Panel header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--ts-3) var(--ts-4)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ts-2)' }}>
          <svg
            width={14}
            height={14}
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 1L14 4.5V11.5L8 15L2 11.5V4.5L8 1Z"
              stroke={hasAttacker ? 'var(--ts-accent-red)' : 'var(--ts-text-muted)'}
              strokeWidth={1.5}
              fill={hasAttacker ? 'rgba(255, 23, 68, 0.15)' : 'none'}
            />
          </svg>
          <span
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.04em',
              color: hasAttacker ? 'var(--ts-text-primary)' : 'var(--ts-text-muted)',
            }}
          >
            INTRUDER PRESENCE
            {showSimulation && hasRealAttacker && hasSimAttacker && ' [SIMULATION]'}
          </span>
          {showSimulation && hasRealAttacker && hasSimAttacker && (
            <div style={{ display: 'flex', gap: 'var(--ts-1)', marginLeft: 'var(--ts-2)' }}>
              <span
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 9,
                  fontWeight: 400,
                  color: 'var(--ts-accent-red)',
                  background: 'rgba(255, 23, 68, 0.10)',
                  border: '1px solid rgba(255, 23, 68, 0.15)',
                  borderRadius: '1px',
                  padding: '1px 4px',
                }}
              >
                LIVE: {nodes.filter((n) => n.dataSource === 'real' && n.type === 'attacker').length}
              </span>
              <span
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 9,
                  fontWeight: 400,
                  color: 'var(--ts-accent-cyan)',
                  background: 'rgba(0, 229, 255, 0.06)',
                  border: '1px solid rgba(0, 229, 255, 0.12)',
                  borderRadius: '1px',
                  padding: '1px 4px',
                }}
              >
                SIM: {nodes.filter((n) => n.dataSource === 'simulation' && n.type === 'attacker').length}
              </span>
            </div>
          )}
          {showSimulation && !hasRealAttacker && hasSimAttacker && (
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 9,
                fontWeight: 400,
                color: 'var(--ts-accent-cyan)',
                background: 'rgba(0, 229, 255, 0.06)',
                border: '1px solid rgba(0, 229, 255, 0.12)',
                borderRadius: '1px',
                padding: '1px 4px',
                marginLeft: 'var(--ts-2)',
              }}
            >
              [SIM]
            </span>
          )}
        </div>

        {/* Right: attacker state indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ts-2)' }}>
          {hasAttacker && (
            <motion.div
              animate={
                !reducedMotion && attackerState !== 'silent'
                  ? { opacity: [1, 0.6, 1] }
                  : { opacity: 1 }
              }
              transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity }}
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--ts-accent-red)',
              }}
              aria-hidden="true"
            />
          )}
          <span
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              fontWeight: 400,
              color: hasAttacker ? 'var(--ts-text-secondary)' : 'var(--ts-text-muted)',
            }}
          >
            {hasAttacker ? attackerState.replace(/-/g, ' ').toUpperCase() : 'CLEAR'}
          </span>
        </div>
      </div>

      {/* Crown-jewel proximity priority banner */}
      <AnimatePresence>
        {attackerState === 'crown-jewel-proximity' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_ENTRANCE_MS / 1000, ease: 'easeOut' }}
            role="alert"
            style={{
              background: 'rgba(255, 23, 68, 0.06)',
              border: '1px solid rgba(255, 23, 68, 0.15)',
              borderRadius: '2px',
              margin: 'var(--ts-2) var(--ts-4)',
              padding: 'var(--ts-2) var(--ts-3)',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--ts-accent-red)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--ts-2)',
              }}
            >
              <span aria-hidden="true">!</span>
              CRITICAL: Crown-jewel asset at high risk
            </div>
            <div
              style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: 12,
                fontWeight: 400,
                color: 'var(--ts-text-secondary)',
                marginTop: 4,
              }}
            >
              Predicted lateral movement path calculated. Immediate action recommended.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast notifications */}
      <div style={{ padding: '0 var(--ts-4)', flexShrink: 0 }}>
        <AnimatePresence>
          {showToast && (
            <ToastNotification
              key="honeypot-toast"
              nodeLabel={toastNodeLabel}
              onDismiss={dismissToast}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Graph canvas */}
      <div
        ref={containerRef}
        style={{ flex: 1, overflow: 'hidden', position: 'relative' }}
        aria-hidden="true"
      >
        <GraphCanvas
          nodes={nodes}
          edges={edges}
          attackerState={attackerState}
          activeAttackerNodeId={activeAttackerNodeId}
          panelMode={panelMode}
          onNodeClick={onNodeClick}
          reducedMotion={reducedMotion}
          width={dimensions.width}
          height={dimensions.height}
          silenceDurationS={silenceDurationS}
        />
      </div>

      {/* CSS keyframes injection for crown-jewel pulse */}
      <style>{`
        @keyframes ts-crown-pulse {
          0%   { transform: scale(1); opacity: 0.7; }
          50%  { transform: scale(1.6); opacity: 0.2; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0,0,0,0);
          white-space: nowrap;
          border-width: 0;
        }
      `}</style>
    </motion.div>
  );
};

export default IntruderPresenceMap;
