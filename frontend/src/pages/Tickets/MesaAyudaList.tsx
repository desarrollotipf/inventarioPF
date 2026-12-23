import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  ExternalLink,
  UserCheck,
  SlidersHorizontal,
  ArrowRight,
  Inbox,
  X,
} from 'lucide-react';
import { ticketsApi } from '../../services/ticketsApi';
import { useAuthStore } from '../../store/authStore';
import {
  CATEGORIAS_TICKET,
  CategoriaTicketBadge,
  ESTADOS_TICKET,
  EstadoTicketBadge,
  PRIORIDADES_TICKET,
  PrioridadTicketBadge,
  formatFechaHora,
  getSlaInfo,
} from '../../components/Tickets/TicketBadges';
import { CrearTicketModal } from './CrearTicketModal';

type QuickTab = 'ALL' | 'SIN_ASIGNAR' | 'MIS_TICKETS' | 'ACTIVOS' | 'CERRADOS_RESUELTOS';

export const MesaAyudaList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const canManage = user?.rol === 'ADMIN' || user?.rol === 'TECNICO';

  const tabParam = searchParams.get('tab');
  const prioridadParam = searchParams.get('prioridad') || '';

  const [quickTab, setQuickTab] = useState<QuickTab>(
    tabParam === 'SIN_ASIGNAR' ||
      tabParam === 'MIS_TICKETS' ||
      tabParam === 'ACTIVOS' ||
      tabParam === 'CERRADOS_RESUELTOS'
      ? tabParam
      : 'ALL',
  );
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');
  const [prioridad, setPrioridad] = useState(prioridadParam);
  const [categoria, setCategoria] = useState('');
  const [area, setArea] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');
  const [showFilters, setShowFilters] = useState(Boolean(prioridadParam));

  useEffect(() => {
    const t = searchParams.get('tab');
    if (
      t === 'ALL' ||
      t === 'SIN_ASIGNAR' ||
      t === 'MIS_TICKETS' ||
      t === 'ACTIVOS' ||
      t === 'CERRADOS_RESUELTOS'
    ) {
      setQuickTab(t);
    }
    const p = searchParams.get('prioridad');
    if (p !== null) {
      setPrioridad(p);
      if (p) setShowFilters(true);
    }
  }, [searchParams]);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: kpis } = useQuery({
    queryKey: ['ticketsKpis'],
    queryFn: ticketsApi.getKpis,
  });

  const { data: tecnicos = [] } = useQuery({
    queryKey: ['ticketsTecnicos'],
    queryFn: ticketsApi.getTecnicos,
  });

  const { data: areas = [] } = useQuery({
    queryKey: ['ticketsAreas'],
    queryFn: ticketsApi.getAreas,
  });

  const filters = {
    search: search.trim() || undefined,
    estado:
      quickTab === 'ACTIVOS'
        ? 'ACTIVOS'
        : quickTab === 'CERRADOS_RESUELTOS'
          ? 'CERRADOS_RESUELTOS'
          : estado || undefined,
    prioridad: prioridad || undefined,
    categoria: categoria || undefined,
    area: area || undefined,
    tecnico_asignado_id:
      quickTab === 'MIS_TICKETS'
        ? user?.id
        : tecnicoId
          ? Number(tecnicoId)
          : undefined,
    sin_asignar: quickTab === 'SIN_ASIGNAR' ? ('true' as const) : undefined,
    page,
    limit: 20,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['ticketsList', filters],
    queryFn: () => ticketsApi.findAll(filters),
  });

  const takeMutation = useMutation({
    mutationFn: (id: number) => ticketsApi.assignToMe(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticketsList'] });
      queryClient.invalidateQueries({ queryKey: ['ticketsKpis'] });
    },
  });

  const resumen = kpis?.resumen;
  const tickets = data?.data || [];
  const meta = data?.meta;

  const activeFiltersCount = [estado, prioridad, categoria, area, tecnicoId].filter(Boolean).length;

  useEffect(() => {
    if (tickets.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !tickets.some((t) => t.id === selectedId)) {
      setSelectedId(tickets[0].id);
    }
  }, [tickets, selectedId]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId],
  );

  const selectedSla = selectedTicket
    ? getSlaInfo(selectedTicket.created_at, selectedTicket.prioridad, selectedTicket.estado)
    : null;

  const clearAdvancedFilters = () => {
    setEstado('');
    setPrioridad('');
    setCategoria('');
    setArea('');
    setTecnicoId('');
    setPage(1);
  };

  return (
    <>
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl overflow-hidden mesa-ayuda-zoom">
      {/* Cabecera Compacta */}
      <header className="px-6 py-5 border-b border-[#E2E8F0] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <h1 className="text-xl font-black text-[#141D3B] tracking-tight">Mesa de Ayuda TI</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="w-4 h-4 text-[#52607A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar tickets"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar ticket..."
              className="bg-[#F4F6FB] border border-[#CBD5E1] focus:border-[#1E2956] rounded-lg pl-9 pr-3 py-2 text-sm text-[#141D3B] placeholder-[#52607A] w-full sm:w-60 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              showFilters || activeFiltersCount > 0
                ? 'bg-[#EEF2F8] border-[#1E2956] text-[#141D3B]'
                : 'bg-[#F4F6FB] border-[#CBD5E1] text-[#334155] hover:text-[#141D3B]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filtros{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/solicitudes')}
            className="px-3.5 py-2 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-xs sm:text-sm font-bold text-[#141D3B] inline-flex items-center gap-2 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 text-[#1E2956]" aria-hidden="true" />
            <span className="hidden sm:inline">Portal Público</span>
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nuevo</span>
            </button>
          )}
        </div>
      </header>

      {/* Filtros Avanzados Colapsables */}
      {showFilters && (
        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
            <select
              aria-label="Filtrar por estado"
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value);
                setQuickTab('ALL');
                setPage(1);
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Todos los Estados</option>
              {ESTADOS_TICKET.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por prioridad"
              value={prioridad}
              onChange={(e) => {
                setPrioridad(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Todas Prioridades</option>
              {PRIORIDADES_TICKET.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por categoría"
              value={categoria}
              onChange={(e) => {
                setCategoria(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Todas Categorías</option>
              {CATEGORIAS_TICKET.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por área"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Todas las Áreas</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por técnico"
              value={tecnicoId}
              onChange={(e) => {
                setTecnicoId(e.target.value);
                setQuickTab('ALL');
                setPage(1);
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Todos Técnicos</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre_completo}
                </option>
              ))}
            </select>
          </div>

          {activeFiltersCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearAdvancedFilters}
                className="text-[11px] font-bold text-[#DD1A2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                <span>Limpiar filtros</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pestañas Rápidas */}
      <nav
        aria-label="Filtros rápidos de tickets"
        className="px-6 flex flex-wrap gap-6 border-b border-[#E2E8F0] text-sm"
      >
        {[
          { id: 'ALL', label: 'Todos' },
          { id: 'SIN_ASIGNAR', label: `Sin Asignar (${resumen?.sin_asignar ?? 0})` },
          { id: 'MIS_TICKETS', label: `Mis Tickets (${resumen?.mis_tickets_abiertos ?? 0})` },
          { id: 'ACTIVOS', label: `Activos (${resumen?.abiertos_total ?? 0})` },
          { id: 'CERRADOS_RESUELTOS', label: 'Resueltos / Cerrados' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setQuickTab(t.id as QuickTab);
              setPage(1);
            }}
            className={`py-3 border-b-2 cursor-pointer transition-colors ${
              quickTab === t.id
                ? 'font-extrabold text-[#141D3B] border-[#DD1A2B]'
                : 'font-semibold text-[#52607A] hover:text-[#141D3B] border-transparent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Layout Split Master-Detail (58% / 42%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Lista Master (Izquierda) */}
        <div className="lg:col-span-7 divide-y divide-[#E2E8F0]">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-[#52607A]">
              Cargando tickets de Mesa de Ayuda...
            </div>
          ) : tickets.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2 text-xs text-[#52607A]">
              <Inbox className="w-6 h-6 mx-auto text-[#94A3B8]" aria-hidden="true" />
              <p className="font-semibold text-[#141D3B]">No se encontraron tickets</p>
              <p>Prueba cambiando la pestaña o limpiando los filtros.</p>
            </div>
          ) : (
            tickets.map((t) => {
              const sla = getSlaInfo(t.created_at, t.prioridad, t.estado);
              const isSelected = t.id === selectedId;
              const priorityDot =
                t.prioridad === 'CRITICA'
                  ? 'bg-[#DD1A2B]'
                  : t.prioridad === 'ALTA'
                    ? 'bg-[#D97706]'
                    : t.prioridad === 'MEDIA'
                      ? 'bg-[#2563EB]'
                      : 'bg-[#94A3B8]';

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  onDoubleClick={() => navigate(`/mesa-ayuda/${t.id}`)}
                  className={`w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer border-l-4 transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF]/60 border-l-[#DD1A2B]'
                      : 'bg-[#FFFFFF] hover:bg-[#F8FAFC] border-l-transparent'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${priorityDot}`}
                        title={`Prioridad ${t.prioridad}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-[#52607A] shrink-0">
                        {t.codigo}
                      </span>
                      <span className="text-sm font-bold text-[#141D3B] truncate">
                        {t.asunto}
                      </span>
                    </div>
                    <p className="text-xs text-[#52607A] truncate pl-[18px]">
                      {t.solicitante_nombre}
                      {t.sede_nombre ? ` • ${t.sede_nombre}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {sla.vencido && (
                      <div
                        className="text-right"
                        title={`Creado: ${sla.creadoFormatted} • Respuesta esperada (${sla.horasSla}h): ${sla.respuestaEsperadaFormatted}`}
                      >
                        <span className="block text-xs font-bold text-[#B91C1C]">
                          SLA vencido
                        </span>
                        <span className="block text-[10px] text-[#52607A] tabular-nums">
                          Esp: {sla.respuestaEsperadaFormatted}
                        </span>
                      </div>
                    )}
                    <EstadoTicketBadge estado={t.estado} />
                  </div>
                </button>
              );
            })
          )}

          {/* Paginación */}
          {meta && meta.totalPages > 1 && (
            <div className="px-4 py-3 flex items-center justify-between text-xs text-[#334155] bg-[#F8FAFC]">
              <span>
                Página {meta.page} de {meta.totalPages} ({meta.total} tickets)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Vista Rápida Detail (Derecha) */}
        <aside className="lg:col-span-5 bg-[#F8FAFC] border-t lg:border-t-0 lg:border-l border-[#E2E8F0] p-6">
          {selectedTicket ? (
            <div className="space-y-5 lg:sticky lg:top-20">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[#1E2956]">
                  {selectedTicket.codigo}
                </span>
                <div className="flex items-center gap-2">
                  <PrioridadTicketBadge prioridad={selectedTicket.prioridad} />
                  <EstadoTicketBadge estado={selectedTicket.estado} />
                </div>
              </div>

              <h2 className="text-lg font-black text-[#141D3B] leading-snug">
                {selectedTicket.asunto}
              </h2>

              <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 text-sm text-[#334155] leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                {selectedTicket.descripcion}
              </div>

              <div className="space-y-2.5 text-sm text-[#334155] border-t border-[#E2E8F0] pt-4">
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Solicitante</span>
                  <strong className="text-[#141D3B] text-right">
                    {selectedTicket.solicitante_nombre}
                  </strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Área</span>
                  <strong className="text-[#141D3B] text-right">
                    {selectedTicket.solicitante_area || 'No especificada'}
                  </strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Sede</span>
                  <strong className="text-[#141D3B] text-right">
                    {selectedTicket.sede_nombre || 'No especificada'}
                  </strong>
                </div>
                <div className="flex justify-between items-center gap-3">
                  <span className="text-[#52607A]">Categoría</span>
                  <CategoriaTicketBadge categoria={selectedTicket.categoria} />
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Equipo / AnyDesk</span>
                  <strong className="text-[#1E2956] text-right">
                    {selectedTicket.placa_o_anydesk || 'No reportado'}
                  </strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Técnico</span>
                  <strong
                    className={`text-right ${
                      selectedTicket.tecnico_nombre ? 'text-[#141D3B]' : 'text-[#A16207]'
                    }`}
                  >
                    {selectedTicket.tecnico_nombre || 'Sin asignar'}
                  </strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#52607A]">Actualizado</span>
                  <span className="text-right font-medium text-[#141D3B]">
                    {formatFechaHora(selectedTicket.updated_at)}
                  </span>
                </div>
                {selectedSla && (
                  <>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#52607A]">Creación</span>
                      <span className="text-right font-medium text-[#141D3B] tabular-nums">
                        {selectedSla.creadoFormatted}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#52607A]">SLA</span>
                      <span
                        className={`font-bold ${
                          selectedSla.vencido ? 'text-[#B91C1C]' : 'text-[#047857]'
                        }`}
                      >
                        {selectedSla.label}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#52607A]">
                        Respuesta esperada ({selectedSla.horasSla}h)
                      </span>
                      <span
                        className={`text-right font-bold tabular-nums ${
                          selectedSla.vencido ? 'text-[#B91C1C]' : 'text-[#141D3B]'
                        }`}
                      >
                        {selectedSla.respuestaEsperadaFormatted}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {canManage && !selectedTicket.tecnico_asignado_id && (
                  <button
                    type="button"
                    disabled={takeMutation.isPending}
                    onClick={() => takeMutation.mutate(selectedTicket.id)}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#1E2956] hover:bg-[#141D3B] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Tomar caso</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate(`/mesa-ayuda/${selectedTicket.id}`)}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Abrir detalle completo</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[#52607A]">
              Selecciona un ticket de la lista para ver su resumen rápido.
            </div>
          )}
        </aside>
      </div>

      </div>

      {isModalOpen && (
        <CrearTicketModal
          onClose={() => setIsModalOpen(false)}
          onCreated={(newId) => {
            setIsModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['ticketsList'] });
            queryClient.invalidateQueries({ queryKey: ['ticketsKpis'] });
            navigate(`/mesa-ayuda/${newId}`);
          }}
        />
      )}
    </>
  );
};
