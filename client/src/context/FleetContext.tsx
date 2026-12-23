import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { connectSocket, disconnectSocket, SOCKET_EVENTS } from '../services/socket';
import { ActivityLog, ConnectionState, Equipment, EquipmentStatus } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { STATUS_META } from '../utils/format';

interface FleetContextValue {
  equipment: Equipment[];
  activity: ActivityLog[];
  loading: boolean;
  error: string | null;
  connectionState: ConnectionState;
  lastSyncedAt: Date | null;
  refreshAll: () => Promise<void>;
}

const FleetContext = createContext<FleetContextValue | null>(null);

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const { showToast } = useToast();

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const hasConnectedOnceRef = useRef(false);
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const fetchAll = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    setError(null);

    try {
      const [eqList, actRes] = await Promise.all([
        api.equipment.list({ sortBy: 'updatedAt', sortOrder: 'desc' }),
        api.activity.list({ limit: 100 }),
      ]);
      setEquipment(eqList);
      setActivity(actRes.items);
      setLastSyncedAt(new Date());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to synchronize fleet data';
      setError(message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) {
      disconnectSocket();
      setEquipment([]);
      setActivity([]);
      setConnectionState('disconnected');
      setLastSyncedAt(null);
      hasConnectedOnceRef.current = false;
      return;
    }

    fetchAll(false);

    const socket = connectSocket(token);

    const onConnect = () => {
      setConnectionState('connected');
      if (hasConnectedOnceRef.current) {
        // Recover any missed events after reconnect
        fetchAll(true);
        showToastRef.current({
          type: 'success',
          title: 'Live stream reconnected',
          description: 'Synchronized latest fleet records from PostgreSQL.',
        });
      }
      hasConnectedOnceRef.current = true;
    };

    const onDisconnect = () => {
      setConnectionState('disconnected');
    };

    const onReconnectAttempt = () => {
      setConnectionState('reconnecting');
    };

    const onConnectError = () => {
      setConnectionState('reconnecting');
    };

    const onCreated = (item: Equipment) => {
      setEquipment((prev) => {
        if (prev.some((e) => e.id === item.id)) {
          return prev.map((e) => (e.id === item.id ? item : e));
        }
        return [item, ...prev];
      });
      setLastSyncedAt(new Date());
    };

    const onUpdated = (item: Equipment) => {
      setEquipment((prev) => {
        const exists = prev.some((e) => e.id === item.id);
        if (!exists) return [item, ...prev];
        return prev.map((e) => (e.id === item.id ? item : e));
      });
      setLastSyncedAt(new Date());
    };

    const onStatusChanged = (payload: {
      equipment: Equipment;
      previousStatus: EquipmentStatus;
      newStatus: EquipmentStatus;
    }) => {
      const updated = payload.equipment;
      setEquipment((prev) => {
        const exists = prev.some((e) => e.id === updated.id);
        if (!exists) return [updated, ...prev];
        return prev.map((e) => (e.id === updated.id ? updated : e));
      });
      setLastSyncedAt(new Date());
      showToastRef.current({
        type: payload.newStatus === 'OFFLINE' ? 'warning' : 'info',
        title: `${updated.code} → ${STATUS_META[payload.newStatus].label}`,
        description: `${updated.name} synchronized in real time.`,
      });
    };

    const onDeleted = (payload: { id: string; code: string; name: string }) => {
      setEquipment((prev) => prev.filter((e) => e.id !== payload.id));
      setLastSyncedAt(new Date());
    };

    const onActivityCreated = (entry: ActivityLog) => {
      setActivity((prev) => {
        if (prev.some((a) => a.id === entry.id)) return prev;
        return [entry, ...prev].slice(0, 200);
      });
      setLastSyncedAt(new Date());
    };

    // Guard against duplicate listeners on re-mount
    socket.off('connect', onConnect);
    socket.off('disconnect', onDisconnect);
    socket.io.off('reconnect_attempt', onReconnectAttempt);
    socket.off('connect_error', onConnectError);
    socket.off(SOCKET_EVENTS.EQUIPMENT_CREATED, onCreated);
    socket.off(SOCKET_EVENTS.EQUIPMENT_UPDATED, onUpdated);
    socket.off(SOCKET_EVENTS.EQUIPMENT_STATUS_CHANGED, onStatusChanged);
    socket.off(SOCKET_EVENTS.EQUIPMENT_DELETED, onDeleted);
    socket.off(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.on('connect_error', onConnectError);
    socket.on(SOCKET_EVENTS.EQUIPMENT_CREATED, onCreated);
    socket.on(SOCKET_EVENTS.EQUIPMENT_UPDATED, onUpdated);
    socket.on(SOCKET_EVENTS.EQUIPMENT_STATUS_CHANGED, onStatusChanged);
    socket.on(SOCKET_EVENTS.EQUIPMENT_DELETED, onDeleted);
    socket.on(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);

    if (socket.connected) {
      setConnectionState('connected');
      hasConnectedOnceRef.current = true;
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.off('connect_error', onConnectError);
      socket.off(SOCKET_EVENTS.EQUIPMENT_CREATED, onCreated);
      socket.off(SOCKET_EVENTS.EQUIPMENT_UPDATED, onUpdated);
      socket.off(SOCKET_EVENTS.EQUIPMENT_STATUS_CHANGED, onStatusChanged);
      socket.off(SOCKET_EVENTS.EQUIPMENT_DELETED, onDeleted);
      socket.off(SOCKET_EVENTS.ACTIVITY_CREATED, onActivityCreated);
    };
  }, [token, user, fetchAll]);

  const refreshAll = useCallback(() => fetchAll(true), [fetchAll]);

  return (
    <FleetContext.Provider
      value={{
        equipment,
        activity,
        loading,
        error,
        connectionState,
        lastSyncedAt,
        refreshAll,
      }}
    >
      {children}
    </FleetContext.Provider>
  );
}

export function useFleet() {
  const ctx = useContext(FleetContext);
  if (!ctx) {
    throw new Error('useFleet must be used within a FleetProvider');
  }
  return ctx;
}
