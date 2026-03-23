// Simple module-level reactive store (no Redux/Zustand needed)

interface WarRoomState {
  active: boolean;
  incidentId: string;
  title: string;
  participantCount: number;
  startTime: Date | null;
}

let state: WarRoomState = {
  active: false,
  incidentId: '',
  title: '',
  participantCount: 0,
  startTime: null,
};

type Listener = (state: WarRoomState) => void;
const listeners: Set<Listener> = new Set();

export function getWarRoomState(): WarRoomState {
  return { ...state };
}

export function startWarRoom(incidentId: string, title: string, participantCount = 3): void {
  state = { active: true, incidentId, title, participantCount, startTime: new Date() };
  listeners.forEach(l => l({ ...state }));
}

export function endWarRoom(): void {
  state = { active: false, incidentId: '', title: '', participantCount: 0, startTime: null };
  listeners.forEach(l => l({ ...state }));
}

export function subscribeWarRoom(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
