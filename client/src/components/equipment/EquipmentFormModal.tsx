import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Equipment, EquipmentInput, EquipmentStatus } from '../../types';
import {
  EQUIPMENT_STATUS_OPTIONS,
  EQUIPMENT_TYPE_SUGGESTIONS,
  STATUS_META,
  formatDateInputValue,
} from '../../utils/format';

export function EquipmentFormModal({
  open,
  mode,
  initialData,
  submitting,
  onSubmit,
  onClose,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  initialData?: Equipment | null;
  submitting: boolean;
  onSubmit: (payload: EquipmentInput) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState('Underwater ROV');
  const [status, setStatus] = useState<EquipmentStatus>('STANDBY');
  const [location, setLocation] = useState('');
  const [lastMaintenanceDate, setLastMaintenanceDate] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitError(null);
    if (mode === 'edit' && initialData) {
      setName(initialData.name);
      setCode(initialData.code);
      setType(initialData.type);
      setStatus(initialData.status);
      setLocation(initialData.location);
      setLastMaintenanceDate(formatDateInputValue(initialData.lastMaintenanceDate));
      setDescription(initialData.description || '');
    } else {
      setName('');
      setCode('');
      setType('Underwater ROV');
      setStatus('STANDBY');
      setLocation('');
      setLastMaintenanceDate(new Date().toISOString().slice(0, 10));
      setDescription('');
    }
  }, [open, mode, initialData]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Equipment name must be at least 2 characters.';
    if (!/^[A-Za-z0-9\-_]{2,32}$/.test(code.trim())) {
      next.code = 'Use 2–32 letters, numbers, hyphens, or underscores.';
    }
    if (type.trim().length < 2) next.type = 'Equipment type is required.';
    if (location.trim().length < 2) next.location = 'Location is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    try {
      await onSubmit({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        type: type.trim(),
        status,
        location: location.trim(),
        description: description.trim(),
        lastMaintenanceDate: lastMaintenanceDate ? lastMaintenanceDate : null,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save equipment record');
    }
  };

  const inputClass =
    'w-full rounded-lg border border-[#1f395c] bg-[#07101d] px-3 py-2 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Register Equipment' : `Edit ${initialData?.code ?? 'Equipment'}`}
      subtitle={
        mode === 'create'
          ? 'Add a new underwater robotics asset to the live fleet database.'
          : 'Changes are persisted in PostgreSQL and broadcast to connected tabs.'
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="eq-name" className="mb-1.5 block text-xs font-medium text-slate-300">
              Equipment Name *
            </label>
            <input
              id="eq-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. EyeROV Tuna MK-V"
              className={inputClass}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="eq-code" className="mb-1.5 block text-xs font-medium text-slate-300">
              Equipment Code *
            </label>
            <input
              id="eq-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. ROV-004"
              className={`${inputClass} font-mono uppercase`}
            />
            {errors.code && <p className="mt-1 text-xs text-rose-400">{errors.code}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="eq-type" className="mb-1.5 block text-xs font-medium text-slate-300">
              Equipment Type *
            </label>
            <input
              id="eq-type"
              type="text"
              list="equipment-type-options"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Select or enter type"
              className={inputClass}
            />
            <datalist id="equipment-type-options">
              {EQUIPMENT_TYPE_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {errors.type && <p className="mt-1 text-xs text-rose-400">{errors.type}</p>}
          </div>

          <div>
            <label htmlFor="eq-status" className="mb-1.5 block text-xs font-medium text-slate-300">
              Status *
            </label>
            <select
              id="eq-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
              className={inputClass}
            >
              {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-[#0a1424]">
                  {STATUS_META[opt].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="eq-location" className="mb-1.5 block text-xs font-medium text-slate-300">
              Location *
            </label>
            <input
              id="eq-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Kochi Test Basin — Bay A"
              className={inputClass}
            />
            {errors.location && <p className="mt-1 text-xs text-rose-400">{errors.location}</p>}
          </div>

          <div>
            <label htmlFor="eq-maint" className="mb-1.5 block text-xs font-medium text-slate-300">
              Last Maintenance Date
            </label>
            <input
              id="eq-maint"
              type="date"
              value={lastMaintenanceDate}
              onChange={(e) => setLastMaintenanceDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="eq-desc" className="mb-1.5 block text-xs font-medium text-slate-300">
            Description & Technical Notes
          </label>
          <textarea
            id="eq-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Operational rating, payload notes, calibration state…"
            className={inputClass}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#162a45] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : mode === 'create'
                ? 'Add Equipment'
                : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
