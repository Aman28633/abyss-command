import { Equipment } from '../types';
import { STATUS_META } from './format';

function escapeCsvCell(value: string | null | undefined): string {
  const text = value ?? '';
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportEquipmentToCsv(items: Equipment[], filename = 'abyss-command-equipment.csv'): void {
  const headers = [
    'Code',
    'Name',
    'Type',
    'Status',
    'Location',
    'Last Maintenance Date',
    'Description',
    'Updated At',
    'Created At',
  ];

  const rows = items.map((item) => [
    escapeCsvCell(item.code),
    escapeCsvCell(item.name),
    escapeCsvCell(item.type),
    escapeCsvCell(STATUS_META[item.status].label),
    escapeCsvCell(item.location),
    escapeCsvCell(item.lastMaintenanceDate ? item.lastMaintenanceDate.slice(0, 10) : ''),
    escapeCsvCell(item.description),
    escapeCsvCell(item.updatedAt),
    escapeCsvCell(item.createdAt),
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
