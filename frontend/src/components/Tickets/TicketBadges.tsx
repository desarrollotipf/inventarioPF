import React from 'react';
import {
  Laptop,
  AppWindow,
  Wifi,
  Store,
  Printer,
  Video,
  KeyRound,
  HelpCircle,
} from 'lucide-react';
import { TicketCategoria, TicketEstado, TicketPrioridad } from '../../types/tickets';

export const CATEGORIAS_TICKET: {
  value: TicketCategoria;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'HARDWARE', label: 'Hardware / PC', icon: Laptop },
  { value: 'SOFTWARE', label: 'Software / ERP', icon: AppWindow },
  { value: 'REDES_INTERNET', label: 'Redes / Internet', icon: Wifi },
  { value: 'POS_CAJA', label: 'POS / Caja PDV', icon: Store },
  { value: 'IMPRESORAS_BASCULAS', label: 'Impresoras / Básculas', icon: Printer },
  { value: 'CCTV', label: 'CCTV / Cámaras', icon: Video },
  { value: 'ACCESOS_CUENTAS', label: 'Accesos / Cuentas', icon: KeyRound },
  { value: 'OTRO', label: 'Otro Requerimiento', icon: HelpCircle },
];

export const ESTADOS_TICKET: { value: TicketEstado; label: string }[] = [
  { value: 'NUEVO', label: 'Nuevo' },
  { value: 'ASIGNADO', label: 'Asignado' },
  { value: 'EN_PROCESO', label: 'En Proceso' },
  { value: 'ESPERANDO_USUARIO', label: 'Esperando Usuario' },
  { value: 'RESUELTO', label: 'Resuelto' },
  { value: 'CERRADO', label: 'Cerrado' },
  { value: 'CANCELADO', label: 'Cancelado' },
];

export const PRIORIDADES_TICKET: { value: TicketPrioridad; label: string; slaHoras: number }[] = [
  { value: 'BAJA', label: 'Baja', slaHoras: 24 },
  { value: 'MEDIA', label: 'Media', slaHoras: 8 },
  { value: 'ALTA', label: 'Alta', slaHoras: 4 },
  { value: 'CRITICA', label: 'Crítica', slaHoras: 2 },
];

export const EstadoTicketBadge: React.FC<{ estado: TicketEstado | string }> = ({ estado }) => {
  const map: Record<string, { label: string; cls: string }> = {
    NUEVO: {
      label: 'Nuevo',
      cls: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
    },
    ASIGNADO: {
      label: 'Asignado',
      cls: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
    },
    EN_PROCESO: {
      label: 'En Proceso',
      cls: 'bg-[#FEF9C3] text-[#92400E] border-[#FDE047]',
    },
    ESPERANDO_USUARIO: {
      label: 'Esperando Usuario',
      cls: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
    },
    RESUELTO: {
      label: 'Resuelto',
      cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    },
    CERRADO: {
      label: 'Cerrado',
      cls: 'bg-[#EEF2F8] text-[#334155] border-[#CBD5E1]',
    },
    CANCELADO: {
      label: 'Cancelado',
      cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    },
  };

  const item = map[estado] || {
    label: estado,
    cls: 'bg-[#EEF2F8] text-[#141D3B] border-[#CBD5E1]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${item.cls}`}
    >
      {item.label}
    </span>
  );
};

export const PrioridadTicketBadge: React.FC<{ prioridad: TicketPrioridad | string }> = ({
  prioridad,
}) => {
  const map: Record<string, { label: string; cls: string }> = {
    CRITICA: {
      label: 'Crítica',
      cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    },
    ALTA: {
      label: 'Alta',
      cls: 'bg-[#FEF9C3] text-[#92400E] border-[#FDE047]',
    },
    MEDIA: {
      label: 'Media',
      cls: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
    },
    BAJA: {
      label: 'Baja',
      cls: 'bg-[#EEF2F8] text-[#334155] border-[#CBD5E1]',
    },
  };

  const item = map[prioridad] || map.MEDIA;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${item.cls}`}
    >
      {item.label}
    </span>
  );
};

export const CategoriaTicketBadge: React.FC<{ categoria: TicketCategoria | string }> = ({
  categoria,
}) => {
  const cat = CATEGORIAS_TICKET.find((c) => c.value === categoria);
  const Icon = cat?.icon || HelpCircle;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-[#EEF2F8] text-[#141D3B] border border-[#CBD5E1]">
      <Icon className="w-3 h-3 text-[#1E2956]" aria-hidden="true" />
      <span>{cat?.label || categoria}</span>
    </span>
  );
};

export function formatFechaHora(dateStr?: string | null): string {
  if (!dateStr) return 'Pendiente';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuracionEntre(startStr?: string | null, endStr?: string | null): string {
  if (!startStr || !endStr) return '—';
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return '—';
  const diffMin = Math.max(0, Math.round((end - start) / 60000));
  return formatMinutos(diffMin);
}

export function formatMinutos(min?: number | null): string {
  if (min === null || min === undefined) return '—';
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  const hrs = Math.floor(min / 60);
  const remMin = min % 60;
  if (hrs < 24) {
    return remMin > 0 ? `${hrs}h ${remMin}m` : `${hrs}h`;
  }
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`;
}

export function getSlaInfo(createdAt: string, prioridad: TicketPrioridad | string, estado: string) {
  const slaMap: Record<string, number> = {
    CRITICA: 2,
    ALTA: 4,
    MEDIA: 8,
    BAJA: 24,
  };
  const horasSla = slaMap[prioridad] ?? 8;
  const createdTime = new Date(createdAt).getTime();
  const creadoFormatted = formatFechaHora(createdAt);
  const respuestaEsperadaFormatted = Number.isNaN(createdTime)
    ? '—'
    : formatFechaHora(new Date(createdTime + horasSla * 3600000).toISOString());

  const cerrados = ['RESUELTO', 'CERRADO', 'CANCELADO'];
  if (cerrados.includes(estado)) {
    return {
      label: `SLA ${horasSla}h`,
      vencido: false,
      horasSla,
      creadoFormatted,
      respuestaEsperadaFormatted,
    };
  }
  const elapsedHours = (Date.now() - createdTime) / 3600000;
  const vencido = elapsedHours > horasSla;
  return {
    label: vencido ? `SLA vencido (+${Math.floor(elapsedHours - horasSla)}h)` : `SLA ${horasSla}h`,
    vencido,
    horasSla,
    creadoFormatted,
    respuestaEsperadaFormatted,
  };
}

export function formatTicketCodigo(codigo?: string | null): string {
  return (codigo || '').trim().replace(/^TKT-\d{4}-/i, 'TKT-');
}
