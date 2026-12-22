import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Laptop,
  Store,
  Video,
  Wrench,
  ExternalLink,
  Copy,
  Check,
  ArrowRight,
  Filter,
  CheckCircle2,
  Building2,
  MapPin,
  Cpu,
  HardDrive,
  Loader2,
  Headset,
} from 'lucide-react';
import { api } from '../../services/api';

export const SearchResults: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQuery = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'sedes' | 'pdv' | 'cctv' | 'mantenimientos' | 'tickets'>('all');
  const [copiedAnydesk, setCopiedAnydesk] = useState<string | null>(null);

  const query = searchParams.get('q') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['globalSearch', query],
    queryFn: async () => {
      if (!query.trim()) return null;
      const res = await api.get('/catalogos/global-search', { params: { q: query.trim() } });
      return res.data;
    },
    enabled: Boolean(query.trim()),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() });
    }
  };

  const handleCopyAnydesk = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedAnydesk(id);
    setTimeout(() => setCopiedAnydesk(null), 1800);
  };

  const total = data?.total || 0;
  const sedesCount = data?.sedes_ti?.length || 0;
  const pdvCount = data?.puntos_venta?.length || 0;
  const cctvCount = data?.cctv?.length || 0;
  const mantCount = data?.mantenimientos?.length || 0;
  const ticketsCount = data?.tickets?.length || 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Search Header Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-[#CBD5E1] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider">
            <Search className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Motor de Búsqueda Global Unificado</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#141D3B]">
            Resultados de búsqueda
          </h1>

          <p className="text-sm text-[#334155]">
            Buscando coincidencias en tiempo real en <span className="text-[#141D3B] font-semibold">Sedes TI</span>, <span className="text-[#141D3B] font-semibold">Puntos de Venta</span>, <span className="text-[#141D3B] font-semibold">CCTV</span> y <span className="text-[#141D3B] font-semibold">Mantenimientos</span>.
          </p>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 pt-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Escribe placa, serial, sede, AnyDesk, técnico..."
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-2xl pl-10 pr-4 py-3 text-sm text-[#141D3B] placeholder-[#64748B] focus:outline-none transition-all shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-extrabold text-xs uppercase transition-all cursor-pointer shadow-lg shadow-[#6EA0FF]/20"
            >
              Buscar
            </button>
          </form>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#CBD5E1]">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <span>Todos</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'all' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {total}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('sedes')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'sedes'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <Laptop className="w-3.5 h-3.5" />
          <span>Sedes TI</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'sedes' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {sedesCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('pdv')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'pdv'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Puntos de Venta</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'pdv' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {pdvCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('cctv')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'cctv'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>CCTV</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'cctv' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {cctvCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('mantenimientos')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'mantenimientos'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Mantenimientos</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'mantenimientos' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {mantCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'tickets'
              ? 'bg-[#DD1A2B] text-white font-extrabold shadow-sm'
              : 'text-[#334155] hover:text-[#141D3B] hover:bg-[#EEF2F8] border border-[#CBD5E1]'
          }`}
        >
          <Headset className="w-3.5 h-3.5" />
          <span>Tickets</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === 'tickets' ? 'bg-white/20 text-white font-bold' : 'bg-[#EEF2F8] text-[#334155]'}`}>
            {ticketsCount}
          </span>
        </button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="py-16 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#1D4ED8]" />
          <p className="text-sm text-[#334155]">Consultando todas las listas del sistema...</p>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && total === 0 && (
        <div className="p-12 text-center border border-[#CBD5E1] rounded-3xl bg-[#FFFFFF] space-y-2">
          <p className="text-lg font-bold text-[#141D3B]">No se encontraron resultados para "{query}"</p>
          <p className="text-xs text-[#334155] max-w-md mx-auto">
            Verifica la ortografía o intenta buscar por número de placa, serial de fabricante, AnyDesk o nombre de sede.
          </p>
        </div>
      )}

      {/* Results Content */}
      {!isLoading && total > 0 && (
        <div className="space-y-8">
          {/* Section 1: Sedes TI */}
          {(activeTab === 'all' || activeTab === 'sedes') && sedesCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#141D3B] uppercase tracking-wider flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Sedes TI ({sedesCount})</span>
                </h2>
                <button
                  onClick={() => navigate(`/inventario-ti?search=${encodeURIComponent(query)}`)}
                  className="text-xs text-[#334155] hover:text-[#1D4ED8] flex items-center gap-1 font-bold transition-colors cursor-pointer"
                >
                  <span>Abrir en Sedes TI</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.sedes_ti.map((eq: any) => (
                  <div
                    key={`sede-${eq.id}`}
                    onClick={() => navigate(`/inventario-ti?search=${encodeURIComponent(eq.placa_sistemas || eq.nombre_computo || query)}&id=${eq.id}`)}
                    className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-sm hover:shadow-md"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[#141D3B]">
                          {eq.nombre_computo || eq.modelo_computo || 'Estación TI'}
                        </span>
                        {eq.placa_sistemas && (
                          <span className="text-xs px-2 py-0.5 rounded-lg bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] font-mono font-bold">
                            #{eq.placa_sistemas}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-[#334155]">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span className="truncate">{eq.ubicacion_fisica || 'Sede no especificada'}</span>
                        </p>
                        {eq.usuario_asignado && (
                          <p className="truncate text-[#141D3B] font-medium">
                            Responsable: {eq.usuario_asignado}
                          </p>
                        )}
                        {eq.modelo_computo && (
                          <p className="truncate text-[#334155]">
                            Modelo: {eq.modelo_computo}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between text-xs">
                      {eq.id_anydesk ? (
                        <button
                          onClick={(e) => handleCopyAnydesk(eq.id_anydesk, e)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#1D4ED8] font-mono text-[11px] border border-[#CBD5E1]"
                        >
                          {copiedAnydesk === eq.id_anydesk ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                          <span>{eq.id_anydesk}</span>
                        </button>
                      ) : (
                        <span className="text-[#52607A] text-[11px]">Sin AnyDesk</span>
                      )}
                      <span className="text-[#1D4ED8] hover:text-[#1E3A8A] flex items-center gap-1 text-[11px] font-bold">
                        Ver ficha <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: Puntos de Venta */}
          {(activeTab === 'all' || activeTab === 'pdv') && pdvCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#141D3B] uppercase tracking-wider flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Puntos de Venta ({pdvCount})</span>
                </h2>
                <button
                  onClick={() => navigate(`/pdv?search=${encodeURIComponent(query)}`)}
                  className="text-xs text-[#334155] hover:text-[#1D4ED8] flex items-center gap-1 font-bold transition-colors cursor-pointer"
                >
                  <span>Abrir en Puntos de Venta</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.puntos_venta.map((pdv: any) => (
                  <div
                    key={`pdv-${pdv.id}`}
                    onClick={() => navigate(`/pdv/${pdv.id}`)}
                    className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-sm hover:shadow-md"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[#141D3B]">
                          {pdv.pdv_nombre}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-lg bg-[#EEF2F8] border border-[#CBD5E1] text-[#334155] font-bold">
                          {pdv.ciudad || 'Colombia'}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs text-[#334155]">
                        {pdv.pc_modelo && (
                          <p className="truncate text-[#141D3B] font-medium">
                            PC: {pdv.pc_modelo} {pdv.pc_placa ? `(#${pdv.pc_placa})` : ''}
                          </p>
                        )}
                        {pdv.impresora && (
                          <p className="truncate text-[#334155]">
                            Impresora: {pdv.impresora}
                          </p>
                        )}
                        {pdv.dvr && (
                          <p className="truncate text-[#334155]">
                            DVR: {pdv.dvr} {pdv.camaras ? `(${pdv.camaras} cámaras)` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between text-xs">
                      {pdv.anydesk ? (
                        <button
                          onClick={(e) => handleCopyAnydesk(pdv.anydesk, e)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#1D4ED8] font-mono text-[11px] border border-[#CBD5E1]"
                        >
                          {copiedAnydesk === pdv.anydesk ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                          <span>AnyDesk: {pdv.anydesk}</span>
                        </button>
                      ) : (
                        <span className="text-[#52607A] text-[11px]">Sin AnyDesk</span>
                      )}
                      <span className="text-[#1D4ED8] hover:text-[#1E3A8A] flex items-center gap-1 text-[11px] font-bold">
                        Ver detalle <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 3: CCTV */}
          {(activeTab === 'all' || activeTab === 'cctv') && cctvCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#141D3B] uppercase tracking-wider flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#1D4ED8]" />
                  <span>CCTV & Seguridad ({cctvCount})</span>
                </h2>
                <button
                  onClick={() => navigate(`/cctv`)}
                  className="text-xs text-[#334155] hover:text-[#1D4ED8] flex items-center gap-1 font-bold transition-colors cursor-pointer"
                >
                  <span>Abrir CCTV</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.cctv.map((c: any) => (
                  <div
                    key={`cctv-${c.id}`}
                    onClick={() => navigate(`/cctv`)}
                    className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-sm hover:shadow-md"
                  >
                    <div className="space-y-1">
                      <span className="text-sm font-bold text-[#141D3B] block">{c.pdv_nombre}</span>
                      <p className="text-xs text-[#334155]">DVR: {c.dvr}</p>
                      <p className="text-xs text-[#334155]">Cámaras: {c.camaras || 'N/A'}</p>
                    </div>
                    <div className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between text-xs">
                      <span className="text-[#334155]">{c.ciudad || 'Colombia'}</span>
                      <span className="text-[#1D4ED8] hover:text-[#1E3A8A] flex items-center gap-1 text-[11px] font-bold">
                        Monitorear <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Mantenimientos */}
          {(activeTab === 'all' || activeTab === 'mantenimientos') && mantCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#141D3B] uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Mantenimientos ({mantCount})</span>
                </h2>
                <button
                  onClick={() => navigate(`/mantenimientos`)}
                  className="text-xs text-[#334155] hover:text-[#1D4ED8] flex items-center gap-1 font-bold transition-colors cursor-pointer"
                >
                  <span>Abrir Mantenimientos</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.mantenimientos.map((m: any) => (
                  <div
                    key={`mant-${m.id}`}
                    onClick={() => navigate(`/mantenimientos`)}
                    className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-sm hover:shadow-md"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[#141D3B] truncate">{m.equipo_nombre}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] font-bold uppercase">
                          {m.tipo || 'Soporte'}
                        </span>
                      </div>
                      <p className="text-xs text-[#141D3B] line-clamp-2">{m.descripcion || 'Sin descripción'}</p>
                      <p className="text-xs text-[#334155]">Técnico: {m.tecnico_responsable || 'TI'}</p>
                    </div>
                    <div className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between text-xs">
                      <span className="text-[#334155] text-[11px]">Estado: {m.estado || 'Registrado'}</span>
                      <span className="text-[#1D4ED8] hover:text-[#1E3A8A] flex items-center gap-1 text-[11px] font-bold">
                        Ver <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 5: Tickets / Mesa de Ayuda */}
          {(activeTab === 'all' || activeTab === 'tickets') && ticketsCount > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[#141D3B] uppercase tracking-wider flex items-center gap-2">
                  <Headset className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Mesa de Ayuda / Tickets ({ticketsCount})</span>
                </h2>
                <button
                  onClick={() => navigate(`/mesa-ayuda`)}
                  className="text-xs text-[#334155] hover:text-[#1D4ED8] flex items-center gap-1 font-bold transition-colors cursor-pointer"
                >
                  <span>Abrir Mesa de Ayuda</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.tickets.map((t: any) => (
                  <div
                    key={`tkt-${t.id}`}
                    onClick={() => navigate(`/mesa-ayuda/${t.id}`)}
                    className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-[#1D4ED8]">{t.codigo}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#EEF2F8] border border-[#CBD5E1] text-[#141D3B] font-bold uppercase">
                          {t.estado}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#141D3B] line-clamp-2">{t.asunto}</p>
                      <p className="text-xs text-[#334155]">
                        {t.solicitante_nombre} {t.sede_nombre ? `• ${t.sede_nombre}` : ''}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#CBD5E1] flex items-center justify-between text-xs">
                      <span className="text-[#334155] text-[11px]">Prioridad: {t.prioridad}</span>
                      <span className="text-[#1D4ED8] hover:text-[#1E3A8A] flex items-center gap-1 text-[11px] font-bold">
                        Ver Línea de Vida <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchResults;
