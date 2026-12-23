import { io, Socket } from 'socket.io-client';

const SOCKET_URL =
  (import.meta.env.VITE_SOCKET_URL as string | undefined) || window.location.origin;

let activeSocket: Socket | null = null;
let activeToken: string | null = null;

export function connectSocket(token: string): Socket {
  if (activeSocket && activeToken === token) {
    if (!activeSocket.connected && !activeSocket.active) {
      activeSocket.connect();
    }
    return activeSocket;
  }

  disconnectSocket();

  activeToken = token;
  activeSocket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 6000,
  });

  return activeSocket;
}

export function disconnectSocket(): void {
  if (activeSocket) {
    activeSocket.removeAllListeners();
    activeSocket.disconnect();
    activeSocket = null;
    activeToken = null;
  }
}

export const SOCKET_EVENTS = {
  EQUIPMENT_CREATED: 'equipment:created',
  EQUIPMENT_UPDATED: 'equipment:updated',
  EQUIPMENT_DELETED: 'equipment:deleted',
  EQUIPMENT_STATUS_CHANGED: 'equipment:status-changed',
  ACTIVITY_CREATED: 'activity:created',
} as const;
