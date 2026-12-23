import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  PlusCircle,
  Search,
  Send,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Star,
  RotateCcw,
  LogIn,
  LogOut,
  History,
  AlertCircle,
  Clock,
  User,
  Building2,
  MessageSquare,
  Bell,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { ticketsApi } from '../../services/ticketsApi';
import { hasFullSuiteAccess, useAuthStore } from '../../store/authStore';
import {
  PortalFiaUser,
  getPortalFiaExtraProfile,
  resolvePortalFiaUser,
  savePortalFiaExtraProfile,
} from '../../services/portalFiaAuth';
import { TicketCategoria, TicketDetalle } from '../../types/tickets';
import {
  CATEGORIAS_TICKET,
  CategoriaTicketBadge,
  EstadoTicketBadge,
  PrioridadTicketBadge,
  formatFechaHora,
} from '../../components/Tickets/TicketBadges';
import { TicketTimeline } from '../../components/Tickets/TicketTimeline';

const isRealEmail = (val?: string | null): boolean => {
  if (!val) return false;
  return /^[^\s@]+@pollo-fiesta\.com$/i.test(val.trim());
};

export const PortalSolicitudes: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const codigoParam = searchParams.get('codigo') || '';
  const { user: localUser, isAuthenticated, logout } = useAuthStore();
  const canAccessSuite = hasFullSuiteAccess(localUser);

  const [portalFiaUser, setPortalFiaUser] = useState<PortalFiaUser | null>(null);
  const touchedFieldsRef = useRef<Record<string, boolean>>({});

  const [activeTab, setActiveTab] = useState<'nueva' | 'consultar'>(
    codigoParam ? 'consultar' : 'nueva',
  );

  // Estado formulario nueva solicitud
  const [solicitanteNombre, setSolicitanteNombre] = useState('');
  const [solicitanteArea, setSolicitanteArea] = useState('');
  const [solicitanteCorreo, setSolicitanteCorreo] = useState('');
  const [sedeId, setSedeId] = useState<string>('');
  const [ubicacionDetalle, setUbicacionDetalle] = useState('');
  const [categoria, setCategoria] = useState<TicketCategoria>('HARDWARE');
  const [placaEquipo, setPlacaEquipo] = useState('');
  const [anydeskId, setAnydeskId] = useState('');
  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ticketCreadoCodigo, setTicketCreadoCodigo] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Estado consulta / seguimiento
  const [searchTerm, setSearchTerm] = useState(codigoParam);
  const [activeCodigo, setActiveCodigo] = useState(codigoParam);
  const [listaPorCorreo, setListaPorCorreo] = useState<any[] | null>(null);
  const [consultaError, setConsultaError] = useState<string | null>(null);

  // Respuesta pública y calificación
  const [mensajePublico, setMensajePublico] = useState('');
  const [calificacion, setCalificacion] = useState<number>(5);
  const [comentarioCierre, setComentarioCierre] = useState('');
  const [mostrarReabrir, setMostrarReabrir] = useState(false);
  const [motivoReabrir, setMotivoReabrir] = useState('');

  useEffect(() => {
    if (codigoParam) {
      setActiveTab('consultar');
      setSearchTerm(codigoParam);
      setActiveCodigo(codigoParam);
    }
  }, [codigoParam]);

  // Autocompletar datos del solicitante desde Portal FIA (loginMaster) o sesión local
  useEffect(() => {
    let cancelled = false;

    const loadUserContext = async () => {
      const fiaUser = await resolvePortalFiaUser(searchParams);
      if (cancelled) return;

      if (fiaUser) {
        setPortalFiaUser(fiaUser);
        const extra = getPortalFiaExtraProfile(fiaUser.id);

        if (!touchedFieldsRef.current.nombre) {
          setSolicitanteNombre((prev) => prev || fiaUser.nombre || fiaUser.username || '');
        }
        if (!touchedFieldsRef.current.area) {
          setSolicitanteArea((prev) => prev || extra.area || fiaUser.area || '');
        }
        if (!touchedFieldsRef.current.correo) {
          const correoReal =
            (isRealEmail(extra.correo) ? extra.correo : null) ||
            (isRealEmail(fiaUser.email) ? fiaUser.email : null);
          if (correoReal) {
            setSolicitanteCorreo((prev) => prev || correoReal);
          }
        }
        if (!touchedFieldsRef.current.ubicacion) {
          setSolicitanteUbicacion((prev) => prev || extra.ubicacion || fiaUser.cargo || '');
        }
        if (!touchedFieldsRef.current.sede && extra.sedeId) {
          setSedeId((prev) => prev || extra.sedeId || '');
        }

        // Si faltan datos extendidos (sede/ubicación) y tenemos correo, intentar recuperar del último ticket
        if (fiaUser.email && (!extra.sedeId || !extra.ubicacion)) {
          try {
            const previos = await ticketsApi.searchPublic(fiaUser.email);
            if (!cancelled && Array.isArray(previos) && previos.length > 0) {
              const ultimo = previos[0];
              if (!touchedFieldsRef.current.sede && ultimo.sede_id) {
                const sId = String(ultimo.sede_id);
                setSedeId((prev) => prev || sId);
              }
              if (!touchedFieldsRef.current.ubicacion && ultimo.ubicacion_detalle) {
                const ubic = ultimo.ubicacion_detalle;
                setSolicitanteUbicacion((prev) => prev || ubic);
              }
              if (!touchedFieldsRef.current.area && ultimo.solicitante_area) {
                const areaPrev = ultimo.solicitante_area;
                setSolicitanteArea((prev) => prev || areaPrev);
              }
            }
          } catch {
            // Silencioso si no hay tickets previos
          }
        }
      } else if (localUser) {
        if (!touchedFieldsRef.current.nombre) {
          setSolicitanteNombre((prev) => prev || localUser.nombre_completo || '');
        }
        if (!touchedFieldsRef.current.correo && isRealEmail(localUser.correo)) {
          setSolicitanteCorreo((prev) => prev || localUser.correo || '');
        }
      }
    };

    const setSolicitanteUbicacion = (updater: (prev: string) => string) => {
      setUbicacionDetalle(updater);
    };

    void loadUserContext();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: sedes = [] } = useQuery({
    queryKey: ['publicSedesTickets'],
    queryFn: ticketsApi.getPublicSedes,
  });

  // Si el usuario llegó desde Portal FIA con área y aún no hay sede seleccionada, intentar emparejar por nombre
  useEffect(() => {
    if (!sedes.length || sedeId || touchedFieldsRef.current.sede) return;
    const areaRef = (solicitanteArea || portalFiaUser?.area || '').trim().toLowerCase();
    if (!areaRef) return;
    const match = sedes.find(
      (s: any) =>
        s.nombre?.toLowerCase() === areaRef ||
        s.nombre?.toLowerCase().includes(areaRef) ||
        areaRef.includes(s.nombre?.toLowerCase()),
    );
    if (match) {
      setSedeId(String(match.id));
    }
  }, [sedes, sedeId, solicitanteArea, portalFiaUser]);

  const parsedSedeId = sedeId ? Number(sedeId) : 0;

  const {
    data: detalleTicket,
    isLoading: loadingDetalle,
    error: errorDetalle,
    refetch: refetchDetalle,
  } = useQuery({
    queryKey: ['publicTicketTrack', activeCodigo],
    queryFn: () => ticketsApi.trackPublic(activeCodigo),
    enabled: Boolean(activeCodigo),
    retry: false,
    refetchInterval: (query) => {
      const st = query.state.data?.ticket?.estado;
      return st && st !== 'CERRADO' && st !== 'CANCELADO' ? 15000 : false;
    },
  });

  const {
    data: misSolicitudes = [],
    isLoading: loadingMisSolicitudes,
  } = useQuery({
    queryKey: ['misSolicitudes', localUser?.id],
    queryFn: ticketsApi.getMisSolicitudes,
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated ? 10000 : false,
  });

  useEffect(() => {
    if (
      !touchedFieldsRef.current.correo &&
      !solicitanteCorreo.trim() &&
      misSolicitudes.length > 0
    ) {
      const ticketConCorreoReal = misSolicitudes.find((t) => isRealEmail(t.solicitante_correo));
      if (ticketConCorreoReal?.solicitante_correo) {
        setSolicitanteCorreo(ticketConCorreoReal.solicitante_correo);
      }
    }
  }, [misSolicitudes, solicitanteCorreo]);

  const createMutation = useMutation({
    mutationFn: ticketsApi.createPublic,
    onSuccess: (created) => {
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ['misSolicitudes'] });
      if (portalFiaUser?.id) {
        savePortalFiaExtraProfile(portalFiaUser.id, {
          area: solicitanteArea.trim(),
          sedeId: sedeId.trim(),
          ubicacion: ubicacionDetalle.trim(),
          correo: isRealEmail(solicitanteCorreo) ? solicitanteCorreo.trim() : undefined,
        });
      }
      setTicketCreadoCodigo(created.codigo);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message;
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg || 'No se pudo radicar la solicitud.');
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: (payload: { codigo: string; mensaje: string }) =>
      ticketsApi.addPublicMessage(payload.codigo, { mensaje: payload.mensaje }),
    onSuccess: () => {
      setMensajePublico('');
      refetchDetalle();
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (payload: {
      codigo: string;
      accion: 'CONFIRMAR_CIERRE' | 'REABRIR';
      calificacion?: number;
      comentario?: string;
    }) =>
      ticketsApi.confirmOrReopenPublic(payload.codigo, {
        accion: payload.accion,
        calificacion: payload.calificacion,
        comentario: payload.comentario,
      }),
    onSuccess: () => {
      setMostrarReabrir(false);
      setMotivoReabrir('');
      setComentarioCierre('');
      refetchDetalle();
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (codigo: string) => ticketsApi.markPublicNotificationsRead(codigo),
    onSuccess: () => {
      refetchDetalle();
      queryClient.invalidateQueries({ queryKey: ['misSolicitudes'] });
    },
  });

  const handleSubmitSolicitud = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const correoClean = solicitanteCorreo.trim();
    if (!isRealEmail(correoClean)) {
      setFormError('Solo se admiten correos corporativos con dominio @pollo-fiesta.com.');
      return;
    }

    const placaClean = placaEquipo.trim();
    const anydeskClean = anydeskId.trim();
    const placaOAnydesk = [
      placaClean ? `Placa: ${placaClean}` : '',
      anydeskClean ? `AnyDesk: ${anydeskClean}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    createMutation.mutate({
      asunto,
      descripcion,
      categoria,
      solicitante_nombre: solicitanteNombre,
      solicitante_correo: solicitanteCorreo.trim() || undefined,
      solicitante_area: solicitanteArea.trim() || undefined,
      sede_id: parsedSedeId > 0 ? parsedSedeId : undefined,
      ubicacion_detalle: ubicacionDetalle.trim() || undefined,
      placa_o_anydesk: placaOAnydesk || undefined,
    });
  };

  const handleResetNueva = () => {
    setTicketCreadoCodigo(null);
    setAsunto('');
    setDescripcion('');
    setPlacaEquipo('');
    setAnydeskId('');
    setFormError(null);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchTerm.trim();
    if (!clean) return;
    setConsultaError(null);
    setListaPorCorreo(null);

    if (clean.includes('@')) {
      try {
        const list = await ticketsApi.searchPublic(clean);
        if (list.length === 0) {
          setConsultaError(`No se encontraron solicitudes asociadas al correo "${clean}".`);
          setActiveCodigo('');
        } else if (list.length === 1) {
          setActiveCodigo(list[0].codigo);
          setSearchParams({ codigo: list[0].codigo });
        } else {
          setListaPorCorreo(list);
          setActiveCodigo('');
        }
      } catch {
        setConsultaError('Error al consultar solicitudes por correo.');
      }
    } else {
      setActiveCodigo(clean.toUpperCase());
      setSearchParams({ codigo: clean.toUpperCase() });
    }
  };

  const ticket = detalleTicket?.ticket;
  const mensajes = detalleTicket?.mensajes || [];
  const eventos = detalleTicket?.eventos || [];
  const notificaciones = (detalleTicket as TicketDetalle | undefined)?.notificaciones || [];
  const unreadNotifsCount = notificaciones.filter((n) => !n.leida_en_portal).length;
  const ticketsConAvisos = misSolicitudes.filter((t) => (t.notificaciones_no_leidas || 0) > 0);
  const totalAvisosNoLeidos = ticketsConAvisos.reduce(
    (acc, t) => acc + (t.notificaciones_no_leidas || 0),
    0,
  );

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#141D3B] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#DD1A2B] focus:text-white focus:text-xs focus:font-bold focus:outline-none focus:ring-2 focus:ring-[#1E2956]"
      >
        Saltar al contenido principal
      </a>

      {/* Top Bar 2D */}
      <header className="border-b border-[#CBD5E1] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo
            size="sm"
            showText
            title="Pollo Fiesta S.A."
            subtitle="FIA • Portal de Solicitudes & Mesa de Ayuda TI"
          />

          <div className="flex items-center gap-2 sm:gap-3">
            {canAccessSuite && (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-xs font-bold text-[#141D3B] flex items-center gap-2 cursor-pointer transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
                <span>Consola TI</span>
              </button>
            )}

            {isAuthenticated && localUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-[#CBD5E1]">
                <div className="hidden sm:block text-right">
                  <p className="text-[11px] font-bold text-[#141D3B] leading-tight">
                    {localUser.nombre_completo}
                  </p>
                  <p className="text-[10px] font-semibold text-[#52607A] uppercase">
                    {localUser.area || localUser.rol}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    localStorage.removeItem('portal_fia_session');
                    navigate('/login');
                  }}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-[#EEF2F8] hover:bg-[#DD1A2B] border border-[#CBD5E1] hover:border-[#DD1A2B] text-[#334155] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-xs font-bold text-[#141D3B] flex items-center gap-2 cursor-pointer transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
                <span>Iniciar sesión</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 focus:outline-none">
        {/* Hero compacto y Tabs 2D */}
        <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#141D3B] tracking-tight">
              Centro de Solicitudes y Soporte Técnico
            </h1>
            <p className="text-xs sm:text-sm text-[#334155] mt-1">
              Radica incidentes o requerimientos de sistemas y consulta la línea de vida completa de tu ticket en tiempo real.
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('nueva')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 cursor-pointer transition-colors ${
                activeTab === 'nueva'
                  ? 'bg-[#DD1A2B] text-white border-[#1D4ED8]'
                  : 'bg-[#EEF2F8] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nueva Solicitud</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('consultar')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 cursor-pointer transition-colors ${
                activeTab === 'consultar'
                  ? 'bg-[#DD1A2B] text-white border-[#1D4ED8]'
                  : 'bg-[#EEF2F8] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Consultar Ticket</span>
              {totalAvisosNoLeidos > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-black">
                  {totalAvisosNoLeidos}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Banner en vivo de actualizaciones de estado en mis solicitudes */}
        {ticketsConAvisos.length > 0 && (
          <section
            aria-label="Actualizaciones recientes de tus solicitudes"
            className="bg-[#FFFFFF] border border-[#1D4ED8] rounded-2xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="text-xs sm:text-sm font-black text-[#141D3B]">
                  Tienes {totalAvisosNoLeidos} actualización{totalAvisosNoLeidos > 1 ? 'es' : ''} de estado sin leer
                </h2>
              </div>
            </div>

            <div className="space-y-2">
              {ticketsConAvisos.slice(0, 3).map((av) => (
                <div
                  key={`aviso-${av.codigo}`}
                  className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-black text-[#1E2956]">
                        {av.codigo}
                      </span>
                      <EstadoTicketBadge estado={av.ultima_notificacion_estado || av.estado} />
                      <span className="text-xs font-bold text-[#141D3B] truncate">{av.asunto}</span>
                    </div>
                    {av.ultima_notificacion_mensaje && (
                      <p className="text-xs text-[#334155] line-clamp-1">
                        {av.ultima_notificacion_mensaje}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('consultar');
                        setSearchTerm(av.codigo);
                        setActiveCodigo(av.codigo);
                        setSearchParams({ codigo: av.codigo });
                        markReadMutation.mutate(av.codigo);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1E2956] hover:bg-[#141D3B] text-white text-[11px] font-bold cursor-pointer"
                    >
                      Ver solicitud
                    </button>
                    <button
                      type="button"
                      onClick={() => markReadMutation.mutate(av.codigo)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EEF2F8] border border-[#CBD5E1] text-[11px] font-bold text-[#334155] cursor-pointer"
                    >
                      Enterado
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PESTAÑA 1: NUEVA SOLICITUD */}
        {activeTab === 'nueva' && (
          <>
            {ticketCreadoCodigo ? (
              <div className="bg-[#FFFFFF] border border-[#10B981]/50 rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 text-[#047857] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-black text-[#141D3B]">
                    Solicitud Radicada Correctamente
                  </h2>
                  <p className="text-xs text-[#334155]">
                    Guarda este código para hacer seguimiento, responder mensajes y ver la línea de vida de atención.
                    {solicitanteCorreo.trim() ? (
                      <>
                        {' '}
                        Enviaremos notificaciones automáticas ante cada cambio de estado a{' '}
                        <strong className="text-[#141D3B]">{solicitanteCorreo.trim()}</strong> y en este portal.
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1]">
                  <span className="text-xl sm:text-2xl font-mono font-black text-[#1D4ED8] tracking-wider">
                    {ticketCreadoCodigo}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(ticketCreadoCodigo)}
                    aria-label="Copiar código del ticket"
                    className="p-2 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[#141D3B] cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const code = ticketCreadoCodigo;
                      setActiveTab('consultar');
                      setSearchTerm(code);
                      setActiveCodigo(code);
                      setSearchParams({ codigo: code });
                      handleResetNueva();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <span>Abrir seguimiento y Línea de Vida</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetNueva}
                    className="px-4 py-2.5 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-xs font-bold text-[#141D3B] cursor-pointer"
                  >
                    Crear otra solicitud
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitSolicitud} className="space-y-5">
                {formError && (
                  <div className="p-4 rounded-xl bg-[#DD1A2B]/15 border border-[#EF4444]/40 text-xs font-semibold text-[#141D3B] flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Bloque 1: Solicitante y Sede */}
                <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-black text-[#141D3B] flex items-center gap-2">
                    <User className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                    <span>1. ¿Quién solicita y desde dónde?</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Nombre Completo *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={solicitanteNombre}
                        onChange={(e) => {
                          touchedFieldsRef.current.nombre = true;
                          setSolicitanteNombre(e.target.value);
                        }}
                        placeholder="Ej. María Gómez"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Área / Proceso
                      </label>
                      <input
                        type="text"
                        value={solicitanteArea}
                        onChange={(e) => {
                          touchedFieldsRef.current.area = true;
                          setSolicitanteArea(e.target.value);
                        }}
                        placeholder="Ej. Contabilidad, Caja PDV, Planta"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Sede o Punto de Venta
                      </label>
                      <select
                        value={sedeId}
                        onChange={(e) => {
                          touchedFieldsRef.current.sede = true;
                          setSedeId(e.target.value);
                        }}
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] focus:outline-none"
                      >
                        <option value="">Seleccionar sede / tienda...</option>
                        {sedes.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nombre} ({s.tipo === 'PDV' ? 'PDV' : s.ciudad || 'Sede'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Correo Electrónico *
                      </label>
                      <input
                        type="email"
                        required
                        pattern="^[^\s@]+@pollo-fiesta\.com$"
                        title="Solo se admiten correos corporativos con dominio @pollo-fiesta.com"
                        value={solicitanteCorreo}
                        onChange={(e) => {
                          touchedFieldsRef.current.correo = true;
                          setSolicitanteCorreo(e.target.value);
                        }}
                        placeholder="usuario@pollo-fiesta.com"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                      <p className="text-[11px] text-[#52607A] mt-1">
                        Solo se admiten correos corporativos @pollo-fiesta.com. Recibirás notificaciones en cada cambio de estado.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Ubicación / Puesto
                      </label>
                      <input
                        type="text"
                        value={ubicacionDetalle}
                        onChange={(e) => {
                          touchedFieldsRef.current.ubicacion = true;
                          setUbicacionDetalle(e.target.value);
                        }}
                        placeholder="Ej. Piso 2 Escritorio 4 / Caja 1"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Bloque 2: Categoría y Activo */}
                <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-black text-[#141D3B] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#1D4ED8]" />
                    <span>2. Tipo de Soporte y Equipo Afectado</span>
                  </h2>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-2">
                      Categoría *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {CATEGORIAS_TICKET.map((cat) => {
                        const Icon = cat.icon;
                        const selected = categoria === cat.value;
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => setCategoria(cat.value)}
                            className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[#DD1A2B]/15 border-[#1D4ED8] text-[#141D3B]'
                                : 'bg-[#F4F6FB] border-[#CBD5E1] text-[#334155] hover:text-[#141D3B]'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                            <span className="text-xs font-bold leading-tight">{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        Placa del Equipo
                      </label>
                      <input
                        type="text"
                        value={placaEquipo}
                        onChange={(e) => setPlacaEquipo(e.target.value)}
                        placeholder="Ej. 1652"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                        ID AnyDesk
                      </label>
                      <input
                        type="text"
                        value={anydeskId}
                        onChange={(e) => setAnydeskId(e.target.value)}
                        placeholder="Ej. 514 980 022"
                        className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* Bloque 3: Detalle */}
                <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 space-y-4">
                  <h2 className="text-sm font-black text-[#141D3B] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#1D4ED8]" />
                    <span>3. Describe el Problema o Requerimiento</span>
                  </h2>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                      Asunto Breve *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={200}
                      value={asunto}
                      onChange={(e) => setAsunto(e.target.value)}
                      placeholder="Ej. Impresora POS sin conexión en Caja 1"
                      className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#334155] mb-1.5">
                      Descripción Detallada *
                    </label>
                    <textarea
                      required
                      minLength={8}
                      rows={4}
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      placeholder="Cuéntanos qué sucede, desde cuándo ocurre y si aparece algún mensaje de error..."
                      className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="px-6 py-3 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>{createMutation.isPending ? 'Radicando...' : 'Radicar Solicitud TI'}</span>
                    </button>
                  </div>
                </section>
              </form>
            )}
          </>
        )}

        {/* PESTAÑA 2: CONSULTAR TICKET / LÍNEA DE VIDA */}
        {activeTab === 'consultar' && (
          <div className="space-y-6">
            <form
              onSubmit={handleBuscar}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ingresa código de ticket (ej. TKT-0001) o tu correo electrónico..."
                  className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Buscar Solicitud
              </button>
            </form>

            {consultaError && (
              <div className="p-4 rounded-xl bg-[#DD1A2B]/15 border border-[#EF4444]/40 text-xs font-semibold text-[#141D3B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#B91C1C]" />
                <span>{consultaError}</span>
              </div>
            )}

            {isAuthenticated && (
              <section
                aria-label="Historial de mis solicitudes"
                className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[#141D3B] flex items-center gap-2">
                    <History className="w-4 h-4 text-[#1E2956]" aria-hidden="true" />
                    <span>Historial de mis solicitudes ({misSolicitudes.length})</span>
                  </h2>
                </div>

                {loadingMisSolicitudes ? (
                  <p className="text-xs text-[#52607A] py-4 text-center">
                    Cargando tu historial de solicitudes...
                  </p>
                ) : misSolicitudes.length === 0 ? (
                  <p className="text-xs text-[#52607A] py-4 text-center">
                    Aún no tienes solicitudes radicadas con tu usuario.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {misSolicitudes.map((item) => {
                      const hasUnread = (item.notificaciones_no_leidas || 0) > 0;
                      return (
                        <button
                          key={item.id || item.codigo}
                          type="button"
                          onClick={() => {
                            setActiveCodigo(item.codigo);
                            setSearchParams({ codigo: item.codigo });
                          }}
                          className={`p-3 rounded-xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                            activeCodigo === item.codigo
                              ? 'bg-[#EFF6FF] border-[#1E2956]'
                              : hasUnread
                                ? 'bg-[#EFF6FF]/60 border-[#1D4ED8]'
                                : 'bg-[#F4F6FB] hover:border-[#1E2956] border-[#CBD5E1]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-bold text-[#1E2956]">
                              {item.codigo}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {hasUnread && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px] font-bold">
                                  Nuevo estado
                                </span>
                              )}
                              <EstadoTicketBadge estado={item.estado} />
                            </div>
                          </div>
                          <p className="text-xs font-bold text-[#141D3B] truncate">{item.asunto}</p>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#52607A]">
                            <span className="truncate">{item.sede_nombre || 'Sin sede'}</span>
                            <span className="tabular-nums shrink-0">{formatFechaHora(item.created_at)}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {listaPorCorreo && listaPorCorreo.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#334155]">
                  Solicitudes encontradas ({listaPorCorreo.length}). Selecciona una para ver su Línea de Vida:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {listaPorCorreo.map((item) => (
                    <button
                      key={item.codigo}
                      type="button"
                      onClick={() => {
                        setActiveCodigo(item.codigo);
                        setSearchParams({ codigo: item.codigo });
                      }}
                      className="p-3 rounded-xl bg-[#F4F6FB] hover:border-[#1D4ED8] border border-[#CBD5E1] text-left space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-[#1D4ED8]">
                          {item.codigo}
                        </span>
                        <EstadoTicketBadge estado={item.estado} />
                      </div>
                      <p className="text-xs font-bold text-[#141D3B] truncate">{item.asunto}</p>
                      <p className="text-[11px] text-[#52607A]">{formatFechaHora(item.created_at)}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loadingDetalle && (
              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-8 text-center text-xs text-[#334155]">
                Consultando estado y línea de vida de la solicitud...
              </div>
            )}

            {errorDetalle && activeCodigo && !loadingDetalle && (
              <div className="bg-[#FFFFFF] border border-[#EF4444]/40 rounded-2xl p-6 text-center space-y-1">
                <p className="text-sm font-bold text-[#141D3B]">
                  No encontramos el ticket "{activeCodigo}"
                </p>
                <p className="text-xs text-[#334155]">
                  Verifica el código (formato TKT-0001) o busca por el correo con el que radicaste la solicitud.
                </p>
              </div>
            )}

            {ticket && (
              <div className="space-y-5">
                {/* Panel 2D: Notificaciones de Estado */}
                {notificaciones.length > 0 && (
                  <section
                    aria-label="Notificaciones de estado"
                    className={`bg-[#FFFFFF] rounded-2xl p-4 sm:p-5 space-y-3 border ${
                      unreadNotifsCount > 0 ? 'border-[#1D4ED8]' : 'border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                        <h3 className="text-sm font-black text-[#141D3B]">
                          Notificaciones de Estado ({notificaciones.length})
                        </h3>
                        {unreadNotifsCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-[#93C5FD] text-[#1D4ED8] text-[10px] font-bold">
                            {unreadNotifsCount} nueva{unreadNotifsCount > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      {unreadNotifsCount > 0 && (
                        <button
                          type="button"
                          disabled={markReadMutation.isPending}
                          onClick={() => markReadMutation.mutate(ticket.codigo)}
                          className="px-3 py-1.5 rounded-lg bg-[#1E2956] hover:bg-[#141D3B] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          {markReadMutation.isPending ? 'Marcando...' : 'Marcar como enterado'}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {notificaciones.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-xl border text-xs ${
                            !n.leida_en_portal
                              ? 'bg-[#EFF6FF] border-[#BFDBFE]'
                              : 'bg-[#F4F6FB] border-[#CBD5E1]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#141D3B]">
                              {n.estado_anterior ? (
                                <>
                                  <span className="text-[#52607A]">{n.estado_anterior}</span>
                                  <ArrowRight className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
                                </>
                              ) : null}
                              <span className="text-[#1D4ED8]">{n.estado_nuevo}</span>
                              {!n.leida_en_portal && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px]">
                                  Nueva
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#52607A] tabular-nums">
                              {formatFechaHora(n.created_at)}
                            </span>
                          </div>
                          <p className="text-[#334155] mt-1">{n.mensaje}</p>
                          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#52607A]">
                            <Mail className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {n.estado_envio === 'ENVIADO' && n.destinatario_correo
                                ? `Correo enviado a ${n.destinatario_correo}`
                                : 'Notificación en portal'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Resumen Cabecera Ticket Público */}
                <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F4F6FB] border border-[#CBD5E1] text-xs font-mono font-black text-[#1D4ED8]">
                          {ticket.codigo}
                        </span>
                        <EstadoTicketBadge estado={ticket.estado} />
                        <PrioridadTicketBadge prioridad={ticket.prioridad} />
                        <CategoriaTicketBadge categoria={ticket.categoria} />
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-[#141D3B]">{ticket.asunto}</h2>
                    </div>

                    <div className="text-xs text-[#334155] space-y-1">
                      <p>
                        <span className="text-[#52607A]">Técnico asignado:</span>{' '}
                        <span className="font-bold text-[#141D3B]">
                          {ticket.tecnico_nombre || 'Pendiente por asignar'}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#52607A]">Sede:</span>{' '}
                        <span className="font-semibold text-[#141D3B]">
                          {ticket.sede_nombre || 'No especificada'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#334155] bg-[#F4F6FB] border border-[#CBD5E1] rounded-xl p-3.5 whitespace-pre-wrap">
                    {ticket.descripcion}
                  </p>

                  {ticket.solucion_aplicada && (
                    <div className="p-4 rounded-xl bg-[#10B981]/10 border border-[#10B981]/40 space-y-1">
                      <p className="text-xs font-black text-[#047857] uppercase tracking-wider">
                        Solución Documentada por Soporte TI
                      </p>
                      <p className="text-xs text-[#141D3B] whitespace-pre-wrap">
                        {ticket.solucion_aplicada}
                      </p>
                    </div>
                  )}

                  {/* Confirmación / Reapertura cuando está RESUELTO */}
                  {ticket.estado === 'RESUELTO' && (
                    <div className="p-4 rounded-xl bg-[#F4F6FB] border border-[#1D4ED8]/40 space-y-3">
                      <p className="text-xs font-bold text-[#141D3B]">
                        Soporte TI marcó tu solicitud como resuelta. ¿El problema quedó solucionado?
                      </p>

                      {!mostrarReabrir ? (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-[#334155]">Califica la atención:</span>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setCalificacion(n)}
                                aria-label={`Calificar con ${n} estrellas`}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  calificacion >= n
                                    ? 'bg-[#F8C901]/15 border-[#1E2956]/50 text-[#A16207]'
                                    : 'bg-[#EEF2F8] border-[#CBD5E1] text-[#52607A]'
                                }`}
                              >
                                <Star className="w-4 h-4 fill-current" />
                              </button>
                            ))}
                          </div>

                          <input
                            type="text"
                            value={comentarioCierre}
                            onChange={(e) => setComentarioCierre(e.target.value)}
                            placeholder="Comentario opcional sobre la atención..."
                            className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                          />

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={confirmMutation.isPending}
                              onClick={() =>
                                confirmMutation.mutate({
                                  codigo: ticket.codigo,
                                  accion: 'CONFIRMAR_CIERRE',
                                  calificacion,
                                  comentario: comentarioCierre,
                                })
                              }
                              className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#F4F6FB] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Confirmar Solución y Cerrar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setMostrarReabrir(true)}
                              className="px-4 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-xs font-bold text-[#141D3B] flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-[#B91C1C]" />
                              <span>El problema persiste (Reabrir)</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <textarea
                            rows={2}
                            value={motivoReabrir}
                            onChange={(e) => setMotivoReabrir(e.target.value)}
                            placeholder="Indica brevemente por qué necesitas reabrir el caso..."
                            className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={confirmMutation.isPending}
                              onClick={() =>
                                confirmMutation.mutate({
                                  codigo: ticket.codigo,
                                  accion: 'REABRIR',
                                  comentario: motivoReabrir,
                                })
                              }
                              className="px-4 py-2 rounded-xl bg-[#DD1A2B] text-white text-xs font-bold cursor-pointer"
                            >
                              Confirmar Reapertura
                            </button>
                            <button
                              type="button"
                              onClick={() => setMostrarReabrir(false)}
                              className="px-4 py-2 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-xs font-bold text-[#334155] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Conversación Pública */}
                <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-black text-[#141D3B]">
                    Conversación con Soporte TI ({mensajes.length})
                  </h3>

                  {mensajes.length === 0 ? (
                    <p className="text-xs text-[#52607A] py-3">
                      Aún no hay mensajes en esta solicitud. Soporte TI responderá pronto.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {mensajes.map((m) => (
                        <div
                          key={m.id}
                          className={`p-3.5 rounded-xl border ${
                            m.autor_tipo === 'SOLICITANTE'
                              ? 'bg-[#F4F6FB] border-[#CBD5E1]'
                              : 'bg-[#DD1A2B]/10 border-[#1D4ED8]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-[#141D3B]">
                              {m.autor_nombre}{' '}
                              <span className="text-[10px] font-semibold text-[#334155]">
                                ({m.autor_tipo === 'SOLICITANTE' ? 'Solicitante' : 'Soporte TI'})
                              </span>
                            </span>
                            <span className="text-[11px] text-[#52607A]">
                              {formatFechaHora(m.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-[#141D3B] whitespace-pre-wrap">{m.mensaje}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {ticket.estado !== 'CERRADO' && ticket.estado !== 'CANCELADO' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!mensajePublico.trim()) return;
                        sendMessageMutation.mutate({
                          codigo: ticket.codigo,
                          mensaje: mensajePublico,
                        });
                      }}
                      className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#CBD5E1]"
                    >
                      <input
                        type="text"
                        value={mensajePublico}
                        onChange={(e) => setMensajePublico(e.target.value)}
                        placeholder="Escribe un comentario o información adicional para Soporte TI..."
                        className="flex-1 bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3.5 py-2.5 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendMessageMutation.isPending || !mensajePublico.trim()}
                        className="px-4 py-2.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Línea de Vida Pública */}
                <TicketTimeline ticket={ticket} eventos={eventos} showInternalToggle={false} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
