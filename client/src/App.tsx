import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { FleetProvider, useFleet } from './context/FleetContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { ActivityPage } from './pages/ActivityPage';
import { MissionReadinessPage } from './pages/MissionReadinessPage';
import { SettingsPage } from './pages/SettingsPage';
import { EquipmentFormModal } from './components/equipment/EquipmentFormModal';
import { EquipmentInspector } from './components/equipment/EquipmentInspector';
import { AbyssNavigator } from './components/navigator/AbyssNavigator';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { Skeleton } from './components/ui/Skeleton';
import { api } from './services/api';
import { Equipment, EquipmentInput, EquipmentStatus, PageRoute } from './types';
import { STATUS_META } from './utils/format';

function Workspace() {
  const { user, loading } = useAuth();
  const { equipment } = useFleet();
  const { showToast } = useToast();

  const [showAuth, setShowAuth] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | 'ALL'>('ALL');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    target: Equipment | null;
  }>({ open: false, mode: 'create', target: null });
  const [submittingForm, setSubmittingForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060d18] p-6">
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 w-full" />
          <p className="text-center text-xs text-slate-500">Verifying operator session…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (!showAuth) {
      return <LandingPage onEnterAuth={() => setShowAuth(true)} />;
    }
    return <LoginPage onBack={() => setShowAuth(false)} />;
  }

  const inspectedEquipment = inspectedId
    ? equipment.find((item) => item.id === inspectedId) ?? null
    : null;

  const handleFilterStatus = (status: EquipmentStatus) => {
    setStatusFilter(status);
    setActivePage('equipment');
  };

  const handleFormSubmit = async (payload: EquipmentInput) => {
    setSubmittingForm(true);
    try {
      if (formModalState.mode === 'create') {
        const created = await api.equipment.create(payload);
        showToast({
          type: 'success',
          title: `Registered ${created.code}`,
          description: `${created.name} added to the fleet.`,
        });
      } else if (formModalState.target) {
        const updated = await api.equipment.update(formModalState.target.id, payload);
        showToast({
          type: 'success',
          title: `Updated ${updated.code}`,
          description: 'Changes persisted and broadcast live.',
        });
      }
      setFormModalState({ open: false, mode: 'create', target: null });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleStatusChange = async (
    item: Equipment,
    nextStatus: EquipmentStatus,
    note = ''
  ) => {
    try {
      await api.equipment.updateStatus(item.id, nextStatus, note);
      showToast({
        type: 'success',
        title: `${item.code} → ${STATUS_META[nextStatus].label}`,
        description: 'Status updated in PostgreSQL.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update status',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.equipment.remove(deleteTarget.id);
      if (inspectedId === deleteTarget.id) setInspectedId(null);
      showToast({
        type: 'success',
        title: `Deleted ${deleteTarget.code}`,
        description: `${deleteTarget.name} removed from fleet inventory.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete equipment',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      onOpenNavigator={() => setNavigatorOpen(true)}
      onOpenCreate={() => setFormModalState({ open: true, mode: 'create', target: null })}
      onInspectById={(id) => setInspectedId(id)}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          onNavigate={setActivePage}
          onFilterStatus={handleFilterStatus}
          onInspectEquipment={(item) => setInspectedId(item.id)}
          onEditEquipment={(item) => setFormModalState({ open: true, mode: 'edit', target: item })}
          onDeleteEquipment={(item) => setDeleteTarget(item)}
          onQuickStatusChange={(item, status) => handleStatusChange(item, status)}
        />
      )}

      {activePage === 'equipment' && (
        <EquipmentPage
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onOpenCreate={() => setFormModalState({ open: true, mode: 'create', target: null })}
          onInspect={(item) => setInspectedId(item.id)}
          onEdit={(item) => setFormModalState({ open: true, mode: 'edit', target: item })}
          onDelete={(item) => setDeleteTarget(item)}
          onQuickStatusChange={(item, status) => handleStatusChange(item, status)}
        />
      )}

      {activePage === 'missions' && (
        <MissionReadinessPage onInspect={(item) => setInspectedId(item.id)} />
      )}

      {activePage === 'activity' && <ActivityPage />}

      {activePage === 'settings' && <SettingsPage />}

      <EquipmentInspector
        equipment={inspectedEquipment}
        onClose={() => setInspectedId(null)}
        onEdit={(item) => setFormModalState({ open: true, mode: 'edit', target: item })}
        onDelete={(item) => setDeleteTarget(item)}
        onStatusChange={handleStatusChange}
      />

      <EquipmentFormModal
        open={formModalState.open}
        mode={formModalState.mode}
        initialData={formModalState.target}
        submitting={submittingForm}
        onSubmit={handleFormSubmit}
        onClose={() => setFormModalState({ open: false, mode: 'create', target: null })}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.code ?? 'Equipment'}?`}
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" (${deleteTarget.code})? This action is recorded in the activity audit log and synchronized across all tabs.`
            : ''
        }
        confirmLabel="Delete Equipment"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <AbyssNavigator
        open={navigatorOpen}
        onClose={() => setNavigatorOpen(false)}
        onInspectById={(id) => {
          setNavigatorOpen(false);
          setInspectedId(id);
        }}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <FleetProvider>
            <Workspace />
          </FleetProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
