import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { JwtPayload } from '../types';

export const SOCKET_EVENTS = {
  EQUIPMENT_CREATED: 'equipment:created',
  EQUIPMENT_UPDATED: 'equipment:updated',
  EQUIPMENT_DELETED: 'equipment:deleted',
  EQUIPMENT_STATUS_CHANGED: 'equipment:status-changed',
  ACTIVITY_CREATED: 'activity:created',
} as const;

let ioInstance: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Authenticate every WebSocket connection using JWT
  io.use((socket: Socket, next) => {
    const tokenFromAuth = socket.handshake.auth?.token as string | undefined;
    const authHeader = socket.handshake.headers.authorization;
    const tokenFromHeader =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    const token = tokenFromAuth || tokenFromHeader;
    if (!token) {
      next(new Error('Authentication token required for WebSocket connection'));
      return;
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      socket.data.user = {
        id: decoded.sub,
        email: decoded.email,
        name: decoded.name,
        role: decoded.role,
      };
      next();
    } catch {
      next(new Error('Invalid or expired WebSocket authentication token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    socket.join('fleet');

    socket.on('disconnect', () => {
      socket.leave('fleet');
    });
  });

  ioInstance = io;
  return io;
}

export function getSocketServer(): Server | null {
  return ioInstance;
}

export function emitFleetEvent(event: string, payload: unknown): void {
  if (!ioInstance) return;
  ioInstance.to('fleet').emit(event, payload);
}

export async function closeSocketServer(): Promise<void> {
  if (!ioInstance) return;
  await new Promise<void>((resolve) => {
    ioInstance?.close(() => resolve());
  });
  ioInstance = null;
}
