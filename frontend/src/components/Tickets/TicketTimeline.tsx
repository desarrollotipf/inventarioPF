import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FilePlus2,
  UserCheck,
  RefreshCw,
  MessageSquare,
  Lock,
  Laptop,
  Wrench,
  Star,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
  Flag,
  Bell,
} from 'lucide-react';
import { TicketEvento, TicketSoporte } from '../../types/tickets';
import { formatDuracionEntre, formatFechaHora } from './TicketBadges';

interface TicketTimelineProps {
  ticket: TicketSoporte;
  eventos: TicketEvento[];
  showInternalToggle?: boolean;
  compactHeaderOnly?: boolean;
}

const ETAPAS = [
  { key: 'NUEVO', label: '1. Radicado' },
  { key: 'ASIGNADO', label: '2. Asignado' },
  { key: 'EN_PROCESO', label: '3. En Atención' },
  { key: 'RESUELTO', label: '4. Resuelto' },
  { key: 'CERRADO', label: '5. Cerrado' },
];

function getStepIndex(estado: string): number {
  switch (estado) {
    case 'NUEVO':
      return 0;
    case 'ASIGNADO':
      return 1;
    case 'EN_PROCESO':
    case 'ESPERANDO_USUARIO':
      return 2;
    case 'RESUELTO':
      return 3;
    case 'CERRADO':
      return 4;
    default:
      return 0;
  }
}

function getEventoVisual(tipo: TicketEvento['tipo_evento'], esInterno?: boolean) {
  if (esInterno || tipo === 'NOTA_INTERNA') {
    return {
      icon: Lock,
      colorCls: 'text-[#A16207] bg-[#F8C901]/10 border-[#1E2956]/40',
    };
  }
  switch (tipo) {
    case 'CREADO':
      return { icon: FilePlus2, colorCls: 'text-[#1D4ED8] bg-[#DD1A2B]/10 border-[#1D4ED8]/40' };
    case 'ASIGNADO':
    case 'REASIGNADO':
      return { icon: UserCheck, colorCls: 'text-[#A78BFA] bg-[#8B5CF6]/10 border-[#8B5CF6]/40' };
    case 'CAMBIO_ESTADO':
      return { icon: RefreshCw, colorCls: 'text-[#22D3EE] bg-[#06B6D4]/10 border-[#06B6D4]/40' };
    case 'CAMBIO_PRIORIDAD':
      return { icon: Flag, colorCls: 'text-[#A16207] bg-[#F8C901]/10 border-[#1E2956]/40' };
    case 'RESPUESTA_SOPORTE':
    case 'RESPUESTA_SOLICITANTE':
      return { icon: MessageSquare, colorCls: 'text-[#1D4ED8] bg-[#DD1A2B]/10 border-[#1D4ED8]/40' };
    case 'ACTIVO_VINCULADO':
      return { icon: Laptop, colorCls: 'text-[#334155] bg-[#EEF2F8] border-[#CBD5E1]' };
    case 'SOLUCION_REGISTRADA':
      return { icon: CheckCircle2, colorCls: 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/40' };
    case 'MANTENIMIENTO_VINCULADO':
      return { icon: Wrench, colorCls: 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/40' };
    case 'CALIFICADO':
      return { icon: Star, colorCls: 'text-[#A16207] bg-[#F8C901]/10 border-[#1E2956]/40' };
    case 'REABIERTO':
      return { icon: RotateCcw, colorCls: 'text-[#B91C1C] bg-[#DD1A2B]/10 border-[#EF4444]/40' };
    case 'NOTIFICACION_ESTADO':
      return { icon: Bell, colorCls: 'text-[#047857] bg-[#10B981]/10 border-[#10B981]/40' };
    default:
      return { icon: Clock, colorCls: 'text-[#334155] bg-[#EEF2F8] border-[#CBD5E1]' };
  }
}

export const TicketTimelineHeader: React.FC<{ ticket: TicketSoporte }> = ({ ticket }) => {
  const stepIndex = getStepIndex(ticket.estado);
  const isCanceled = ticket.estado === 'CANCELADO';
  const isWaitingUser = ticket.estado === 'ESPERANDO_USUARIO';

  return (
    <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Stepper 2D */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
            Progreso del Ciclo de Vida
          </span>
          {isWaitingUser && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#22D3EE]">
              <Clock className="w-3.5 h-3.5" />
              Esperando respuesta del usuario
            </span>
          )}
          {isCanceled && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B91C1C]">
              <AlertTriangle className="w-3.5 h-3.5" />
              Solicitud Cancelada
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {ETAPAS.map((etapa, idx) => {
            const completed = !isCanceled && idx < stepIndex;
            const active = !isCanceled && idx === stepIndex;

            return (
              <div
                key={etapa.key}
                className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-[#DD1A2B]/15 border-[#1D4ED8] text-[#141D3B]'
                    : completed
                      ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#047857]'
                      : 'bg-[#F4F6FB] border-[#CBD5E1] text-[#52607A]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    active ? 'bg-[#DD1A2B]' : completed ? 'bg-[#10B981]' : 'bg-[#CBD5E1]'
                  }`}
                />
                <span className="truncate">{etapa.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hitos de Tiempo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#CBD5E1]">
        <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#52607A]">Radicación</p>
          <p className="text-xs font-bold text-[#141D3B] mt-0.5">{formatFechaHora(ticket.created_at)}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#52607A]">1ª Respuesta TI</p>
          <p className="text-xs font-bold text-[#141D3B] mt-0.5">
            {ticket.fecha_primera_respuesta
              ? formatDuracionEntre(ticket.created_at, ticket.fecha_primera_respuesta)
              : 'Pendiente'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#52607A]">Tiempo Resolución</p>
          <p className="text-xs font-bold text-[#141D3B] mt-0.5">
            {ticket.fecha_resolucion
              ? formatDuracionEntre(ticket.created_at, ticket.fecha_resolucion)
              : 'En curso'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#52607A]">Cierre / Calificación</p>
          <p className="text-xs font-bold text-[#141D3B] mt-0.5">
            {ticket.fecha_cierre
              ? `${formatFechaHora(ticket.fecha_cierre)}${ticket.calificacion ? ` • ${ticket.calificacion}/5★` : ''}`
              : 'Abierto'}
          </p>
        </div>
      </div>
    </div>
  );
};

export const TicketTimeline: React.FC<TicketTimelineProps> = ({
  ticket,
  eventos,
  showInternalToggle = false,
  compactHeaderOnly = false,
}) => {
  const [filtro, setFiltro] = useState<'ALL' | 'ESTADOS' | 'MENSAJES' | 'INTERNOS'>('ALL');

  const filteredEvents = useMemo(() => {
    if (filtro === 'ESTADOS') {
      return eventos.filter((e) =>
        ['CREADO', 'ASIGNADO', 'REASIGNADO', 'CAMBIO_ESTADO', 'CAMBIO_PRIORIDAD', 'SOLUCION_REGISTRADA', 'REABIERTO', 'CALIFICADO'].includes(
          e.tipo_evento,
        ),
      );
    }
    if (filtro === 'MENSAJES') {
      return eventos.filter((e) =>
        ['RESPUESTA_SOPORTE', 'RESPUESTA_SOLICITANTE', 'NOTIFICACION_ESTADO'].includes(e.tipo_evento),
      );
    }
    if (filtro === 'INTERNOS') {
      return eventos.filter((e) => e.es_interno || e.tipo_evento === 'NOTA_INTERNA');
    }
    return eventos;
  }, [eventos, filtro]);

  if (compactHeaderOnly) {
    return <TicketTimelineHeader ticket={ticket} />;
  }

  return (
    <div className="space-y-4">
      <TicketTimelineHeader ticket={ticket} />

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#CBD5E1]">
          <div>
            <h3 className="text-sm font-black text-[#141D3B]">
              Línea de Vida y Trazabilidad ({filteredEvents.length})
            </h3>
            <p className="text-xs text-[#334155]">
              Registro cronológico inmutable de cada hito desde la creación hasta el cierre.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'Todos' },
              { id: 'ESTADOS', label: 'Hitos y Estados' },
              { id: 'MENSAJES', label: 'Comunicaciones' },
              ...(showInternalToggle ? [{ id: 'INTERNOS', label: 'Notas Internas' }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltro(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  filtro === tab.id
                    ? 'bg-[#DD1A2B] text-white border-[#1D4ED8]'
                    : 'bg-[#EEF2F8] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#52607A]">
            No hay eventos para el filtro seleccionado.
          </div>
        ) : (
          <ol className="relative space-y-4 pl-6 before:content-[''] before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-px before:bg-[#CBD5E1]">
            {filteredEvents.map((ev, idx) => {
              const visual = getEventoVisual(ev.tipo_evento, ev.es_interno);
              const Icon = visual.icon;
              const prevEvent = idx > 0 ? filteredEvents[idx - 1] : null;
              const delta = prevEvent ? formatDuracionEntre(prevEvent.created_at, ev.created_at) : null;

              return (
                <li key={ev.id} className="relative">
                  <span
                    className={`absolute -left-6 top-0.5 w-7 h-7 rounded-lg border flex items-center justify-center ${visual.colorCls}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>

                  <div
                    className={`p-3.5 rounded-xl border ${
                      ev.es_interno
                        ? 'bg-[#F8C901]/5 border-[#1E2956]/30'
                        : 'bg-[#F4F6FB] border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#141D3B]">{ev.titulo}</span>
                        {ev.es_interno && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F8C901]/15 text-[#A16207] border border-[#1E2956]/40">
                            INTERNO TI
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#334155]">
                        {delta && (
                          <span className="px-1.5 py-0.5 rounded bg-[#EEF2F8] border border-[#CBD5E1] font-mono text-[10px] text-[#334155]">
                            +{delta}
                          </span>
                        )}
                        <span>{formatFechaHora(ev.created_at)}</span>
                      </div>
                    </div>

                    {(ev.valor_anterior || ev.valor_nuevo) && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                        {ev.valor_anterior && (
                          <span className="px-2 py-0.5 rounded bg-[#EEF2F8] border border-[#CBD5E1] text-[#334155] font-mono">
                            {ev.valor_anterior}
                          </span>
                        )}
                        {ev.valor_anterior && ev.valor_nuevo && (
                          <ArrowRight className="w-3 h-3 text-[#1D4ED8]" />
                        )}
                        {ev.valor_nuevo && (
                          <span className="px-2 py-0.5 rounded bg-[#DD1A2B]/15 border border-[#1D4ED8]/40 text-[#1E3A8A] font-mono font-bold">
                            {ev.valor_nuevo}
                          </span>
                        )}
                      </div>
                    )}

                    {ev.detalle && (
                      <p className="mt-2 text-xs text-[#334155] whitespace-pre-wrap leading-relaxed">
                        {ev.detalle}
                      </p>
                    )}

                    <div className="mt-2 flex items-center gap-2 text-[10px] text-[#52607A] font-semibold uppercase tracking-wider">
                      <span>Actor: {ev.actor_nombre}</span>
                      <span>•</span>
                      <span>{ev.actor_tipo}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
};
