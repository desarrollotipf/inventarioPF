import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Copy,
  Check,
  UserCheck,
  Send,
  Lock,
  Save,
  Wrench,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  X,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { ticketsApi } from '../../services/ticketsApi';
import { useAuthStore } from '../../store/authStore';
import { TicketDetalle, TicketEstado, TicketPrioridad } from '../../types/tickets';
import {
  CategoriaTicketBadge,
  ESTADOS_TICKET,
  EstadoTicketBadge,
  PRIORIDADES_TICKET,
  PrioridadTicketBadge,
  formatDuracionEntre,
  formatFechaHora,
  getSlaInfo,
} from '../../components/Tickets/TicketBadges';
import { TicketTimeline } from '../../components/Tickets/TicketTimeline';

const DEMO_EMAILS = new Set([
  'pdv.caja@pollofiesta.com',
  'laura.martinez@pollofiesta.com',
  'carlos.mendoza@pollofiesta.com',
]);

export const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const ticketId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const canManage = user?.rol === 'ADMIN' || user?.rol === 'TECNICO';

  const [activeTab, setActiveTab] = useState<'ficha' | 'timeline'>('ficha');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPlaca, setCopiedPlaca] = useState(false);
  const [copiedAnydesk, setCopiedAnydesk] = useState(false);

  // Estado formulario gestión
  const [estado, setEstado] = useState<TicketEstado>('NUEVO');
  const [prioridad, setPrioridad] = useState<TicketPrioridad>('MEDIA');
  const [tecnicoId, setTecnicoId] = useState<string>('');
  const [solucion, setSolucion] = useState('');
  const [solicitanteCorreo, setSolicitanteCorreo] = useState('');
  const [registrarMant, setRegistrarMant] = useState(false);
  const [gestionError, setGestionError] = useState<string | null>(null);
  const [feedbackNotificacion, setFeedbackNotificacion] = useState<{
    tipo: 'ok' | 'warn' | 'err';
    texto: string;
  } | null>(null);

  // Estado mensaje (Drawer)
  const [mensaje, setMensaje] = useState('');
  const [esInterno, setEsInterno] = useState(false);
  const [nuevoEstadoChat, setNuevoEstadoChat] = useState<string>('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['ticketDetail', ticketId],
    queryFn: () => ticketsApi.findOne(ticketId),
    enabled: Number.isFinite(ticketId) && ticketId > 0,
  });

  const { data: tecnicos = [] } = useQuery({
    queryKey: ['ticketsTecnicos'],
    queryFn: ticketsApi.getTecnicos,
  });

  useEffect(() => {
    if (data?.ticket) {
      setEstado(data.ticket.estado);
      setPrioridad(data.ticket.prioridad);
      setTecnicoId(data.ticket.tecnico_asignado_id ? String(data.ticket.tecnico_asignado_id) : '');
      setSolucion(data.ticket.solucion_aplicada || '');
      setSolicitanteCorreo(data.ticket.solicitante_correo || '');
    }
  }, [data?.ticket]);

  useEffect(() => {
    if (!isChatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isChatOpen]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['ticketDetail', ticketId] });
    queryClient.invalidateQueries({ queryKey: ['ticketsList'] });
    queryClient.invalidateQueries({ queryKey: ['ticketsKpis'] });
  };

  const showNotificationFeedback = (res: TicketDetalle | undefined, estadoPrevio?: string) => {
    const nuevoEstado = res?.ticket?.estado;
    const estadoCambio = Boolean(estadoPrevio && nuevoEstado && estadoPrevio !== nuevoEstado);
    const ultima = res?.notificaciones?.[0];

    if (!estadoCambio || !ultima) {
      setFeedbackNotificacion({ tipo: 'ok', texto: 'Caso actualizado correctamente.' });
      setTimeout(() => setFeedbackNotificacion(null), 3500);
      return;
    }

    if (ultima.estado_envio === 'ENVIADO') {
      setFeedbackNotificacion({
        tipo: 'ok',
        texto: `Estado actualizado a ${nuevoEstado}. Notificación enviada por correo a ${ultima.destinatario_correo} y publicada en el Portal.`,
      });
    } else if (ultima.estado_envio === 'FALLIDO') {
      setFeedbackNotificacion({
        tipo: 'err',
        texto: `Estado actualizado a ${nuevoEstado} y publicado en el Portal, pero falló el envío SMTP a ${ultima.destinatario_correo}: ${ultima.error_detalle || 'revisar configuración'}.`,
      });
    } else {
      setFeedbackNotificacion({
        tipo: 'warn',
        texto: `Estado actualizado a ${nuevoEstado}. Notificación publicada en el Portal (${ultima.error_detalle || 'sin correo real registrado'}).`,
      });
    }
    setTimeout(() => setFeedbackNotificacion(null), 6500);
  };

  const assignMeMutation = useMutation({
    mutationFn: () => ticketsApi.assignToMe(ticketId),
    onSuccess: (res) => {
      const prev = data?.ticket?.estado;
      invalidateAll();
      showNotificationFeedback(res, prev);
    },
  });

  const gestionMutation = useMutation({
    mutationFn: () => {
      const correoActual = (data?.ticket?.solicitante_correo || '').trim();
      const correoNuevo = solicitanteCorreo.trim();
      const correoChanged = correoNuevo !== correoActual;
      if (correoChanged && correoNuevo && !/^[^\s@]+@pollo-fiesta\.com$/i.test(correoNuevo)) {
        throw new Error('Solo se admiten correos corporativos con dominio @pollo-fiesta.com.');
      }
      return ticketsApi.updateGestion(ticketId, {
        estado,
        prioridad,
        tecnico_asignado_id: tecnicoId ? Number(tecnicoId) : null,
        solucion_aplicada: solucion,
        ...(correoChanged ? { solicitante_correo: correoNuevo || null } : {}),
        registrar_mantenimiento: registrarMant,
      });
    },
    onSuccess: (res) => {
      const prev = data?.ticket?.estado;
      setGestionError(null);
      setRegistrarMant(false);
      invalidateAll();
      showNotificationFeedback(res, prev);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.message;
      setGestionError(Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar la gestión.');
    },
  });

  const messageMutation = useMutation({
    mutationFn: () =>
      ticketsApi.addInternalMessage(ticketId, {
        mensaje,
        es_interno: esInterno,
        nuevo_estado: !esInterno && nuevoEstadoChat ? (nuevoEstadoChat as TicketEstado) : undefined,
      }),
    onSuccess: (res) => {
      const prev = data?.ticket?.estado;
      setMensaje('');
      setNuevoEstadoChat('');
      invalidateAll();
      if (!esInterno) {
        showNotificationFeedback(res, prev);
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message;
      setGestionError(Array.isArray(msg) ? msg.join(', ') : msg || 'Error al enviar el mensaje.');
    },
  });

  const resendNotifMutation = useMutation({
    mutationFn: (notifId: number) => ticketsApi.resendNotification(ticketId, notifId),
    onSuccess: invalidateAll,
  });

  if (isLoading) {
    return (
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-10 text-center text-xs text-[#334155]">
        Cargando ticket y ficha técnica...
      </div>
    );
  }

  if (error || !data?.ticket) {
    return (
      <div className="bg-[#FFFFFF] border border-[#FECACA] rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-bold text-[#141D3B]">No se pudo cargar el ticket solicitado.</p>
        <button
          type="button"
          onClick={() => navigate('/mesa-ayuda')}
          className="px-4 py-2 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-xs font-bold text-[#141D3B] cursor-pointer"
        >
          Volver a Mesa de Ayuda
        </button>
      </div>
    );
  }

  const { ticket, mensajes, eventos } = data;
  const sla = getSlaInfo(ticket.created_at, ticket.prioridad, ticket.estado);
  const hasActivo = Boolean(ticket.origen_activo && ticket.activo_id);
  const primeraRespuesta = formatDuracionEntre(ticket.created_at, ticket.fecha_primera_respuesta);
  const tiempoResolucion = formatDuracionEntre(ticket.created_at, ticket.fecha_resolucion);

  const rawRef = (ticket.placa_o_anydesk || '').trim();
  const placaMatch = rawRef.match(/Placa:\s*([^|]+)/i);
  const anydeskMatch = rawRef.match(/AnyDesk:\s*([^|]+)/i);
  const placaValor = (
    ticket.activo_placa ||
    (placaMatch ? placaMatch[1].trim() : !anydeskMatch && rawRef ? rawRef : '')
  ).trim();
  const anydeskValor = (
    ticket.activo_anydesk || (anydeskMatch ? anydeskMatch[1].trim() : '')
  ).trim();

  return (
    <>
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 sm:p-8 space-y-6">
        {/* Cabecera Editorial */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52607A]">
              <button
                type="button"
                onClick={() => navigate('/mesa-ayuda')}
                className="font-semibold hover:text-[#141D3B] cursor-pointer"
              >
                Mesa de Ayuda
              </button>
              <span aria-hidden="true">›</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(ticket.codigo);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1600);
                }}
                aria-label="Copiar código del ticket"
                className="inline-flex items-center gap-1.5 font-mono font-bold text-[#1E2956] hover:text-[#DD1A2B] cursor-pointer"
              >
                <span>{ticket.codigo}</span>
                {copiedCode ? (
                  <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
              <EstadoTicketBadge estado={ticket.estado} />
              <PrioridadTicketBadge prioridad={ticket.prioridad} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] text-[#047857] text-[11px] font-bold tabular-nums">
                1ª Respuesta: {primeraRespuesta}
              </span>

              <button
                type="button"
                onClick={() => setIsChatOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[#141D3B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
                <span>Mensajes ({mensajes.length})</span>
              </button>

              {canManage && ticket.tecnico_asignado_id !== user?.id && ticket.estado !== 'CERRADO' && (
                <button
                  type="button"
                  disabled={assignMeMutation.isPending}
                  onClick={() => assignMeMutation.mutate()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Asignarme caso</span>
                </button>
              )}
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#141D3B] tracking-tight leading-snug">
            {ticket.asunto}
          </h1>

          {/* Pestañas con subrayado fino de 2px */}
          <nav aria-label="Vistas del ticket" className="flex gap-6 border-b border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setActiveTab('ficha')}
              className={`pb-3 text-xs border-b-2 cursor-pointer transition-colors ${
                activeTab === 'ficha'
                  ? 'font-extrabold text-[#141D3B] border-[#DD1A2B]'
                  : 'font-bold text-[#52607A] hover:text-[#141D3B] border-transparent'
              }`}
            >
              Ficha del Ticket
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`pb-3 text-xs border-b-2 cursor-pointer transition-colors ${
                activeTab === 'timeline'
                  ? 'font-extrabold text-[#141D3B] border-[#DD1A2B]'
                  : 'font-bold text-[#52607A] hover:text-[#141D3B] border-transparent'
              }`}
            >
              Línea de Vida Completa ({eventos.length})
            </button>
          </nav>
        </header>

        {/* Grid Editorial 68% / 32% */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-1">
          {/* Columna Principal (8/12): Ficha Técnica Completa */}
          <main className="lg:col-span-8">
            {activeTab === 'ficha' ? (
              <div className="space-y-6">
                {/* Descripción de la Solicitud */}
                <section className="p-5 sm:p-6 rounded-xl bg-[#EFF6FF]/70 border border-[#BFDBFE] border-l-4 border-l-[#1E2956] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#DBEAFE]">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1E2956]">
                      Descripción del Problema o Requerimiento
                    </span>
                    <span className="text-xs font-semibold text-[#52607A] tabular-nums">
                      {formatFechaHora(ticket.created_at)}
                    </span>
                  </div>
                  <p className="text-[15px] font-medium text-[#141D3B] whitespace-pre-wrap leading-relaxed">
                    {ticket.descripcion}
                  </p>

                  {ticket.solucion_aplicada && (
                    <div className="mt-3 p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1">
                      <p className="text-[11px] font-black uppercase tracking-wider text-[#047857]">
                        Solución Aplicada
                      </p>
                      <p className="text-xs text-[#141D3B] whitespace-pre-wrap">
                        {ticket.solucion_aplicada}
                      </p>
                    </div>
                  )}
                </section>

                {/* Información registrada por el usuario en la solicitud (1 fila por ítem, tipografía unificada) */}
                <section className="space-y-3">
                  <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#52607A]">
                    Datos Registrados en la Solicitud
                  </h2>

                  <div className="border-t border-[#E2E8F0] divide-y divide-[#F1F5F9] text-xs">
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Solicitante</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.solicitante_nombre}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Área</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.solicitante_area || 'No especificada'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Correo electrónico</span>
                      <span className="font-semibold text-[#141D3B] text-right break-all">
                        {ticket.solicitante_correo || 'No registrado'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Sede</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.sede_nombre || 'No especificada'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Ciudad</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.sede_ciudad || 'No especificada'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Ubicación</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.ubicacion_detalle || 'No especificada'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Categoría</span>
                      <CategoriaTicketBadge categoria={ticket.categoria} />
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Canal de ingreso</span>
                      <span className="font-semibold text-[#141D3B] text-right">
                        {ticket.canal_ingreso === 'PORTAL_PUBLICO' ? 'Portal Público' : 'Consola TI'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">Placa</span>
                      {placaValor ? (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(placaValor);
                            setCopiedPlaca(true);
                            setTimeout(() => setCopiedPlaca(false), 1500);
                          }}
                          aria-label="Copiar Placa"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#141D3B] hover:text-[#DD1A2B] cursor-pointer text-right"
                        >
                          <span>{placaValor}</span>
                          {copiedPlaca ? (
                            <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#52607A]" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#52607A]">No reportada</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="font-medium text-[#52607A]">AnyDesk</span>
                      {anydeskValor ? (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(anydeskValor);
                            setCopiedAnydesk(true);
                            setTimeout(() => setCopiedAnydesk(false), 1500);
                          }}
                          aria-label="Copiar ID AnyDesk"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#141D3B] hover:text-[#DD1A2B] cursor-pointer text-right"
                        >
                          <span>{anydeskValor}</span>
                          {copiedAnydesk ? (
                            <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#52607A]" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#52607A]">No reportado</span>
                      )}
                    </div>
                  </div>

                  {/* Activo vinculado o mantenimiento generado */}
                  {(hasActivo || ticket.mantenimiento_id) && (
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      {hasActivo && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              ticket.origen_activo === 'PDV'
                                ? `/pdv/${ticket.activo_id}`
                                : `/inventario-ti?id=${ticket.activo_id}`,
                            )
                          }
                          className="px-3.5 py-2 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-xs font-bold text-[#141D3B] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            Activo: {ticket.activo_nombre || 'Equipo TI'} — Ver Hoja de Vida
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
                        </button>
                      )}

                      {ticket.mantenimiento_id && (
                        <button
                          type="button"
                          onClick={() => navigate('/mantenimientos')}
                          className="px-3.5 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#047857] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mantenimiento #{ticket.mantenimiento_id}</span>
                        </button>
                      )}
                    </div>
                  )}
                </section>

                {/* Métricas de Tiempo y SLA */}
                <section className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#52607A]">
                      Tiempos de Atención y SLA
                    </h2>
                    <span
                      className={`text-[11px] font-bold ${
                        sla.vencido ? 'text-[#B91C1C]' : 'text-[#047857]'
                      }`}
                    >
                      {sla.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E2E8F0]">
                      <p className="text-[10px] font-bold uppercase text-[#52607A]">Creación</p>
                      <p className="font-bold text-[#141D3B] mt-1 tabular-nums">
                        {sla.creadoFormatted}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E2E8F0]">
                      <p className="text-[10px] font-bold uppercase text-[#52607A]">
                        Respuesta Esperada ({sla.horasSla}h)
                      </p>
                      <p
                        className={`font-bold mt-1 tabular-nums ${
                          sla.vencido ? 'text-[#B91C1C]' : 'text-[#141D3B]'
                        }`}
                      >
                        {sla.respuestaEsperadaFormatted}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E2E8F0]">
                      <p className="text-[10px] font-bold uppercase text-[#52607A]">1ª Respuesta</p>
                      <p className="font-black text-[#047857] mt-1 tabular-nums">
                        {primeraRespuesta}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E2E8F0]">
                      <p className="text-[10px] font-bold uppercase text-[#52607A]">Resolución</p>
                      <p className="font-black text-[#141D3B] mt-1 tabular-nums">
                        {tiempoResolucion}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E2E8F0]">
                      <p className="text-[10px] font-bold uppercase text-[#52607A]">Cierre</p>
                      <p className="font-bold text-[#141D3B] mt-1 tabular-nums">
                        {ticket.fecha_cierre ? formatFechaHora(ticket.fecha_cierre) : 'Pendiente'}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            ) : (
              <TicketTimeline ticket={ticket} eventos={eventos} showInternalToggle={true} />
            )}
          </main>

          {/* Columna Derecha (4/12): Solo Estado y Asignación */}
          <aside className="lg:col-span-4 space-y-4 lg:border-l lg:border-[#E2E8F0] lg:pl-6">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-[#52607A]">
              Estado y Asignación
            </h2>

            {!canManage && (
              <p className="text-[11px] text-[#52607A]">
                Perfil Auditor: vista de solo lectura.
              </p>
            )}

            {gestionError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{gestionError}</span>
              </div>
            )}

            {feedbackNotificacion && (
              <div
                role="status"
                className={`p-3 rounded-xl border text-xs font-bold ${
                  feedbackNotificacion.tipo === 'ok'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                    : feedbackNotificacion.tipo === 'warn'
                      ? 'bg-[#FEFCE8] border-[#FDE047] text-[#92400E]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                }`}
              >
                {feedbackNotificacion.texto}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#52607A] mb-1">
                  Técnico Asignado
                </label>
                <select
                  aria-label="Técnico asignado"
                  value={tecnicoId}
                  onChange={(e) => setTecnicoId(e.target.value)}
                  disabled={!canManage}
                  className="w-full bg-[#F4F6FB] border border-[#CBD5E1] rounded-lg px-3 py-2 font-semibold text-[#141D3B] disabled:opacity-60"
                >
                  <option value="">Sin asignar</option>
                  {tecnicos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre_completo} ({t.rol})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#52607A] mb-1">
                    Estado
                  </label>
                  <select
                    aria-label="Estado del ticket"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as TicketEstado)}
                    disabled={!canManage}
                    className="w-full bg-[#F4F6FB] border border-[#CBD5E1] rounded-lg px-3 py-2 font-semibold text-[#141D3B] disabled:opacity-60"
                  >
                    {ESTADOS_TICKET.map((e) => (
                      <option key={e.value} value={e.value}>
                        {e.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#52607A] mb-1">
                    Prioridad
                  </label>
                  <select
                    aria-label="Prioridad del ticket"
                    value={prioridad}
                    onChange={(e) => setPrioridad(e.target.value as TicketPrioridad)}
                    disabled={!canManage}
                    className="w-full bg-[#F4F6FB] border border-[#CBD5E1] rounded-lg px-3 py-2 font-semibold text-[#141D3B] disabled:opacity-60"
                  >
                    {PRIORIDADES_TICKET.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#52607A] mb-1">
                  Correo de Notificación
                </label>
                <input
                  type="email"
                  aria-label="Correo de notificación del solicitante"
                  value={solicitanteCorreo}
                  onChange={(e) => setSolicitanteCorreo(e.target.value)}
                  disabled={!canManage}
                  placeholder="usuario@pollo-fiesta.com"
                  className="w-full bg-[#F4F6FB] border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs text-[#141D3B] placeholder-[#52607A] disabled:opacity-60"
                />
                {(!solicitanteCorreo.trim() || !/^[^\s@]+@pollo-fiesta\.com$/i.test(solicitanteCorreo.trim())) && (
                  <p className="text-[10px] text-[#92400E] mt-1">
                    Solo se admiten correos corporativos @pollo-fiesta.com para notificaciones.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#52607A] mb-1">
                  Solución Aplicada {estado === 'RESUELTO' ? '*' : ''}
                </label>
                <textarea
                  rows={4}
                  aria-label="Solución aplicada"
                  value={solucion}
                  onChange={(e) => setSolucion(e.target.value)}
                  disabled={!canManage}
                  placeholder="Describe la solución técnica aplicada (obligatoria al marcar RESUELTO)..."
                  className="w-full bg-[#F4F6FB] border border-[#CBD5E1] rounded-lg p-3 text-xs text-[#141D3B] placeholder-[#52607A] disabled:opacity-60"
                />
              </div>

              {hasActivo && !ticket.mantenimiento_id && canManage && (
                <label className="flex items-start gap-2 text-[11px] text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={registrarMant}
                    onChange={(e) => setRegistrarMant(e.target.checked)}
                    className="mt-0.5 rounded border-[#CBD5E1]"
                  />
                  <span>Registrar también en Mantenimientos</span>
                </label>
              )}

              {canManage && (
                <button
                  type="button"
                  disabled={gestionMutation.isPending}
                  onClick={() => gestionMutation.mutate()}
                  className="w-full py-2.5 rounded-lg bg-[#1E2956] hover:bg-[#141D3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{gestionMutation.isPending ? 'Guardando...' : 'Actualizar caso'}</span>
                </button>
              )}
            </div>

            {/* Tarjeta 2D: Notificaciones al Solicitante */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#52607A] flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Notificaciones ({data.notificaciones?.length || 0})</span>
                </h3>
              </div>

              {!data.notificaciones || data.notificaciones.length === 0 ? (
                <p className="text-[11px] text-[#52607A]">
                  Sin notificaciones registradas aún.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                  {data.notificaciones.map((n) => {
                    const badgeCls =
                      n.estado_envio === 'ENVIADO'
                        ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                        : n.estado_envio === 'FALLIDO'
                          ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                          : 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]';

                    return (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] text-[11px] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-[#141D3B] truncate">
                            {n.estado_anterior ? `${n.estado_anterior} → ` : ''}
                            {n.estado_nuevo}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeCls}`}>
                            {n.estado_envio}
                          </span>
                        </div>
                        <p className="text-[#334155] truncate">
                          {n.destinatario_correo || 'Sin correo (Solo portal)'}
                        </p>
                        {n.estado_envio === 'FALLIDO' && n.error_detalle && (
                          <p className="text-[10px] text-[#B91C1C] line-clamp-2">{n.error_detalle}</p>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#52607A]">
                          <span>
                            {formatFechaHora(n.created_at)}
                            {n.leida_en_portal ? ' • Leído' : ''}
                          </span>
                          {canManage && (
                            <button
                              type="button"
                              disabled={resendNotifMutation.isPending}
                              onClick={() => resendNotifMutation.mutate(n.id)}
                              aria-label={`Reenviar notificación ${n.estado_nuevo}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] hover:bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className="w-2.5 h-2.5" aria-hidden="true" />
                              <span>Reenviar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Drawer Lateral Deslizable para Mensajes y Notas */}
      {isChatOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141D3B]/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-chat-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsChatOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-[#FFFFFF] h-full border-l border-[#CBD5E1] flex flex-col">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h2 id="drawer-chat-title" className="text-sm font-black text-[#141D3B]">
                  Mensajes y Notas ({mensajes.length})
                </h2>
                <p className="text-[11px] text-[#52607A] font-mono">{ticket.codigo}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsChatOpen(false)}
                aria-label="Cerrar panel de mensajes"
                className="w-8 h-8 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[#334155] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {mensajes.length === 0 ? (
                <p className="text-xs text-[#52607A] py-8 text-center">
                  Sin mensajes registrados aún.
                </p>
              ) : (
                mensajes.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-xl border ${
                      m.es_interno
                        ? 'bg-[#FEFCE8] border-[#FDE047]'
                        : m.autor_tipo === 'SOLICITANTE'
                          ? 'bg-[#F4F6FB] border-[#CBD5E1]'
                          : 'bg-[#F4F6FB] border-[#CBD5E1] border-l-4 border-l-[#1E2956]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1 text-xs">
                      <span className="font-bold text-[#141D3B] inline-flex items-center gap-1.5">
                        {m.es_interno && <Lock className="w-3 h-3 text-[#92400E]" aria-hidden="true" />}
                        <span>{m.autor_nombre}</span>
                      </span>
                      <span className="text-[11px] text-[#52607A] tabular-nums">
                        {formatFechaHora(m.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-[#334155] whitespace-pre-wrap leading-relaxed">
                      {m.mensaje}
                    </p>
                  </div>
                ))
              )}
            </div>

            {canManage && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mensaje.trim()) return;
                  messageMutation.mutate();
                }}
                className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-3"
              >
                <textarea
                  rows={3}
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                  placeholder={
                    esInterno
                      ? 'Escribe una nota interna privada...'
                      : 'Escribe una respuesta para el solicitante...'
                  }
                  className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#1E2956] rounded-xl p-3 text-xs text-[#141D3B] placeholder-[#52607A] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#52607A] inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={esInterno}
                      onChange={(e) => setEsInterno(e.target.checked)}
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>Nota interna</span>
                  </label>
                  {!esInterno && (
                    <select
                      aria-label="Cambiar estado al enviar respuesta"
                      value={nuevoEstadoChat}
                      onChange={(e) => setNuevoEstadoChat(e.target.value)}
                      className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#141D3B]"
                    >
                      <option value="">Estado automático</option>
                      <option value="EN_PROCESO">Marcar: En Proceso</option>
                      <option value="ESPERANDO_USUARIO">Marcar: Esperando Usuario</option>
                      <option value="RESUELTO">Marcar: Resuelto</option>
                      <option value="CERRADO">Marcar: Cerrado</option>
                    </select>
                  )}
                  <button
                    type="submit"
                    disabled={messageMutation.isPending || !mensaje.trim()}
                    className="px-4 py-2 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{esInterno ? 'Guardar nota' : 'Enviar'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
