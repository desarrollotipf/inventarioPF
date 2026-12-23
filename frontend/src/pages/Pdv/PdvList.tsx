import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Store,
  Search,
  Video,
  Monitor,
  HardDrive,
  Printer,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Filter,
  LayoutGrid,
  Table as TableIcon,
  Copy,
  Check,
  Scale,
  CircleDollarSign,
  Radio,
  Tv,
  Zap,
  Eye,
  FileSpreadsheet,
  Building2,
  RotateCcw,
  Plus,
  Edit,
  Trash2,
  Keyboard,
  Mouse,
  Download,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../../services/api';
import { Badge } from '../../components/Badge';
import { PdvModal } from './PdvModal';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';

export const PdvList: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);

  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null) {
      setSearchTerm(s);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const initialFilter = searchParams.get('filter');
  const [filterType, setFilterType] = useState<
    'all' | 'cctv' | 'anydesk' | 'bascula' | 'impresora' | 'cajon'
  >(
    initialFilter === 'cctv' ||
      initialFilter === 'anydesk' ||
      initialFilter === 'bascula' ||
      initialFilter === 'impresora' ||
      initialFilter === 'cajon'
      ? initialFilter
      : 'all',
  );

  useEffect(() => {
    const f = searchParams.get('filter');
    if (
      f === 'all' ||
      f === 'cctv' ||
      f === 'anydesk' ||
      f === 'bascula' ||
      f === 'impresora' ||
      f === 'cajon'
    ) {
      setFilterType(f);
    }
  }, [searchParams]);
  const [copiedAnydesk, setCopiedAnydesk] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPdv, setEditingPdv] = useState<any | null>(null);
  const [deletingPdv, setDeletingPdv] = useState<any | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/pdv/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pdvsList'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardKpis'] });
      setDeletingPdv(null);
    },
  });

  const { data: pdvs, isLoading } = useQuery({
    queryKey: ['pdvsList', debouncedSearch],
    queryFn: async () => {
      const res = await api.get('/pdv', {
        params: { search: debouncedSearch || undefined },
      });
      return res.data;
    },
  });

  const copyToClipboard = (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedAnydesk(text);
    setTimeout(() => setCopiedAnydesk(null), 2000);
  };

  const rawList: any[] = Array.isArray(pdvs) ? pdvs : [];

  const cctvCount = rawList.filter((p: any) => p.dvr && p.dvr !== 'N/A').length;
  const anydeskCount = rawList.filter((p: any) => p.anydesk && p.anydesk !== 'N/A').length;
  const basculaCount = rawList.filter((p: any) => p.bascula_peso && p.bascula_peso !== 'N/A').length;

  const filteredPdvs = rawList.filter((pdv: any) => {
    if (filterType === 'cctv') return pdv.dvr && pdv.dvr !== 'N/A';
    if (filterType === 'anydesk') return pdv.anydesk && pdv.anydesk !== 'N/A';
    if (filterType === 'bascula') return pdv.bascula_peso && pdv.bascula_peso !== 'N/A';
    if (filterType === 'impresora') return pdv.impresora && pdv.impresora !== 'N/A';
    if (filterType === 'cajon') return pdv.cajon_monedero && pdv.cajon_monedero !== 'N/A';
    return true;
  });

  const renderCell = (val: any) => {
    if (val === undefined || val === null || val === '' || String(val).trim() === '') {
      return <span className="text-neutral-600 font-mono">N/A</span>;
    }
    return String(val);
  };

  const handleExportPdvFiltered = () => {
    // Exportamos exactamente la lista filtrada con las 19 columnas de Equipos PDV
    const rows = filteredPdvs.map((p: any) => ({
      'NUMERO': p.numero || '',
      'PC': p.pc_modelo || 'N/A',
      'MONITOR': p.monitor || 'N/A',
      'PROCESADOR': p.procesador || 'N/A',
      'RAM': p.ram || 'N/A',
      'DISCO': p.disco || 'N/A',
      'PLACA': p.pc_placa || 'N/A',
      'TECLADO': p.teclado || 'N/A',
      'MOUSE': p.mouse || 'N/A',
      'IMPRESORA': p.impresora || 'N/A',
      'DVR': p.dvr || 'N/A',
      'CAMARAS': p.camaras || 'N/A',
      'CAJON MONEDERO': p.cajon_monedero || 'N/A',
      'MODEM': p.modem || 'N/A',
      'TELEVISOR': p.televisor || 'N/A',
      'BASCULA DE PESO': p.bascula_peso || 'N/A',
      'UPS': p.ups || 'N/A',
      'ANYDESK': p.anydesk || 'N/A',
      'PDV': p.pdv_nombre || 'N/A',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Equipos PDV');
    const dateStr = new Date().toISOString().split('T')[0];
    const filterSuffix = filterType !== 'all' ? `_${filterType.toUpperCase()}` : '';
    XLSX.writeFile(wb, `Inventario_Equipos_PDV${filterSuffix}_${dateStr}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#CBD5E1] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider mb-2">
            <Store className="w-3.5 h-3.5" />
            <span>Red Nacional de Puntos de Venta</span>
          </div>
          <h1 className="text-2xl font-black text-[#141D3B] tracking-tight">
            Puntos de Venta (PDVs) & Tiendas
          </h1>
          <p className="text-xs text-[#334155] font-medium mt-1">
            Supervisión del computador POS, periféricos de facturación, básculas comerciales y CCTV en las {rawList.length} tiendas.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#CBD5E1] p-1.5 rounded-2xl shrink-0">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#DD1A2B] text-white shadow-md font-extrabold'
                  : 'text-[#334155] hover:text-[#141D3B]'
              }`}
              title="Vista de Tarjetas por Tienda"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Vista Tarjetas</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#DD1A2B] text-white shadow-md font-extrabold'
                  : 'text-[#334155] hover:text-[#141D3B]'
              }`}
              title="Vista de Tabla (19 Columnas Excel)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Hoja Excel (19 Cols)</span>
            </button>
          </div>

          <button
            onClick={handleExportPdvFiltered}
            className="px-3.5 py-2.5 rounded-2xl bg-[#FFFFFF] hover:bg-[#EEF2F8] border border-[#CBD5E1] text-[#141D3B] text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md shrink-0"
            title="Exportar archivo Excel con las 19 columnas oficiales aplicando el filtro actual de lugar/PDV"
          >
            <Download className="w-4 h-4 text-[#1D4ED8]" />
            <span>Exportar PDVs ({filteredPdvs.length})</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#6EA0FF]/20 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo PDV</span>
          </button>
        </div>
      </div>

      {/* Filter and Quick Chips Bar */}
      <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#CBD5E1] flex flex-col md:flex-row items-center justify-between gap-3 shadow-lg">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por PDV, modelo PC, placa o ciudad..."
            className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl pl-10 pr-4 py-2 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none transition-all"
          />
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
              filterType === 'all'
                ? 'bg-[#DD1A2B] text-white border-[#1D4ED8] shadow-sm'
                : 'bg-[#FFFFFF] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
            }`}
          >
            Todos ({rawList.length})
          </button>
          <button
            onClick={() => setFilterType('cctv')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border flex items-center gap-1.5 ${
              filterType === 'cctv'
                ? 'bg-[#DD1A2B] text-white border-[#1D4ED8] shadow-sm'
                : 'bg-[#FFFFFF] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Con CCTV ({cctvCount})</span>
          </button>
          <button
            onClick={() => setFilterType('anydesk')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border flex items-center gap-1.5 ${
              filterType === 'anydesk'
                ? 'bg-[#DD1A2B] text-white border-[#1D4ED8] shadow-sm'
                : 'bg-[#FFFFFF] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Con AnyDesk ({anydeskCount})</span>
          </button>
          <button
            onClick={() => setFilterType('bascula')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border flex items-center gap-1.5 ${
              filterType === 'bascula'
                ? 'bg-[#DD1A2B] text-white border-[#1D4ED8] shadow-sm'
                : 'bg-[#FFFFFF] text-[#334155] border-[#CBD5E1] hover:text-[#141D3B]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Con Báscula ({basculaCount})</span>
          </button>
          {(filterType === 'impresora' || filterType === 'cajon') && (
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                {filterType === 'impresora' ? 'Con Impresora POS' : 'Con Cajón Monedero'}
              </span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#FFFFFF] p-6 rounded-3xl h-52 animate-pulse border border-[#CBD5E1]" />
          ))}
        </div>
      ) : filteredPdvs.length === 0 ? (
        <div className="bg-[#FFFFFF] p-12 text-center text-[#334155] rounded-3xl border border-[#CBD5E1] font-medium">
          No se encontraron puntos de venta con el filtro seleccionado.
        </div>
      ) : viewMode === 'cards' ? (
        /* VISTA TARJETAS (Amigable, práctica y visual) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPdvs.map((pdv: any) => {
            const hasImpresora = pdv.impresora && pdv.impresora !== 'N/A';
            const hasCajon = pdv.cajon_monedero && pdv.cajon_monedero !== 'N/A';
            const hasBascula = pdv.bascula_peso && pdv.bascula_peso !== 'N/A';
            const hasDvr = pdv.dvr && pdv.dvr !== 'N/A';
            const hasAnydesk = pdv.anydesk && pdv.anydesk !== 'N/A';
            const hasTeclado = pdv.teclado && pdv.teclado !== 'N/A';
            const hasMouse = pdv.mouse && pdv.mouse !== 'N/A';
            const estadoTexto = pdv.estado || 'Operativo';
            const isOk = !pdv.estado || /buen|operativ|activ|online/i.test(pdv.estado);

            return (
              <div
                key={pdv.id}
                onClick={() => navigate(`/pdv/${pdv.id}`)}
                className="bg-[#FFFFFF] p-5 rounded-3xl border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all duration-200 group cursor-pointer flex flex-col justify-between hover:-translate-y-0.5 shadow-lg"
              >
                <div className="space-y-3.5">
                  {/* Header de Tienda */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] flex items-center justify-center font-bold text-lg">
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-[#141D3B] group-hover:text-[#1D4ED8] transition-colors">
                          {pdv.pdv_nombre}
                        </h3>
                        <p className="text-[11px] text-[#334155] font-semibold">
                          PDV N° {pdv.numero} • {pdv.ciudad || 'Bogotá'}
                        </p>
                      </div>
                    </div>
                    <Badge variant={isOk ? 'success' : 'warning'}>{estadoTexto}</Badge>
                  </div>

                  {/* Computador de Caja */}
                  <div className="p-3 rounded-2xl bg-[#EEF2F8]/50 border border-[#CBD5E1] space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-[#141D3B] truncate max-w-[180px]">
                        <Monitor className="w-3.5 h-3.5 text-[#334155] shrink-0" />
                        <span className="truncate">{pdv.pc_modelo || 'PC POS'}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#141D3B] bg-[#EEF2F8] border border-[#CBD5E1] px-1.5 py-0.5 rounded font-bold">
                        Placa: {pdv.pc_placa || 'N/A'}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#334155] flex items-center gap-2 pt-0.5">
                      <span>{pdv.procesador || 'Intel / AMD'}</span>
                      <span>•</span>
                      <span>RAM: {pdv.ram || '4 GB'}</span>
                      <span>•</span>
                      <span>{pdv.disco || 'SSD'}</span>
                    </div>
                  </div>

                  {/* Checklist Dotación */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasTeclado ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <Keyboard className={`w-3.5 h-3.5 shrink-0 ${hasTeclado ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasTeclado ? pdv.teclado : 'Sin Teclado'}</span>
                    </div>

                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasMouse ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <Mouse className={`w-3.5 h-3.5 shrink-0 ${hasMouse ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasMouse ? pdv.mouse : 'Sin Mouse'}</span>
                    </div>

                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasImpresora ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <Printer className={`w-3.5 h-3.5 shrink-0 ${hasImpresora ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasImpresora ? pdv.impresora : 'Sin Impresora'}</span>
                    </div>

                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasBascula ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <Scale className={`w-3.5 h-3.5 shrink-0 ${hasBascula ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasBascula ? pdv.bascula_peso : 'Sin Báscula'}</span>
                    </div>

                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasCajon ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <CircleDollarSign className={`w-3.5 h-3.5 shrink-0 ${hasCajon ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasCajon ? pdv.cajon_monedero : 'Sin Cajón'}</span>
                    </div>

                    <div className={`p-1.5 rounded-xl border flex items-center gap-1.5 ${
                      hasDvr ? 'bg-[#EEF2F8] border-[#CBD5E1] text-[#141D3B]' : 'bg-[#FFFFFF] border-[#1E2956] text-[#52607A]'
                    }`}>
                      <Video className={`w-3.5 h-3.5 shrink-0 ${hasDvr ? 'text-[#1D4ED8]' : 'text-[#52607A]'}`} />
                      <span className="truncate">{hasDvr ? `${pdv.camaras || 3} Cámaras` : 'Sin CCTV'}</span>
                    </div>
                  </div>
                </div>

                {/* Footer: AnyDesk y Acciones */}
                <div className="pt-3 mt-3 border-t border-[#CBD5E1] flex items-center justify-between text-xs" onClick={(e) => e.stopPropagation()}>
                  {hasAnydesk ? (
                    <button
                      onClick={(e) => copyToClipboard(e, String(pdv.anydesk))}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#141D3B] hover:text-[#1D4ED8] bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] px-2 py-1 rounded-lg transition-colors cursor-pointer font-bold"
                      title="Copiar ID de AnyDesk"
                    >
                      <Radio className="w-3 h-3 text-[#1D4ED8]" />
                      <span>{pdv.anydesk}</span>
                      {copiedAnydesk === String(pdv.anydesk) ? (
                        <Check className="w-3 h-3 text-[#10B981]" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60" />
                      )}
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#52607A] font-mono">Sin AnyDesk</span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setEditingPdv(pdv)}
                      className="p-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                      title="Editar Tienda"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingPdv(pdv)}
                      className="p-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#DD1A2B] text-[#334155] hover:text-white border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                      title="Eliminar Tienda"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => navigate(`/pdv/${pdv.id}`)}
                      className="px-2.5 py-1 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Ficha</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VISTA TABLA (19 Columnas exactas de Excel) */
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#CBD5E1] overflow-hidden shadow-2xl">
          <div className="overflow-x-auto max-h-[70vh]">
            <table className="w-full text-left border-collapse whitespace-nowrap text-xs">
              <thead className="sticky top-0 z-20 bg-[#EEF2F8] border-b border-[#CBD5E1] shadow-sm">
                <tr className="text-[11px] font-bold uppercase tracking-wider text-[#141D3B] divide-x divide-[#CBD5E1]">
                  <th className="py-3 px-3.5 bg-[#EEF2F8] sticky left-0 z-30 shadow-md">NUMERO</th>
                  <th className="py-3 px-3.5 bg-[#EEF2F8] sticky left-16 z-30 text-[#141D3B] shadow-md">PDV</th>
                  <th className="py-3 px-3.5">PC</th>
                  <th className="py-3 px-3.5">MONITOR</th>
                  <th className="py-3 px-3.5">PROCESADOR</th>
                  <th className="py-3 px-3.5">RAM</th>
                  <th className="py-3 px-3.5">DISCO</th>
                  <th className="py-3 px-3.5 text-[#141D3B]">PLACA</th>
                  <th className="py-3 px-3.5">TECLADO</th>
                  <th className="py-3 px-3.5">MOUSE</th>
                  <th className="py-3 px-3.5">IMPRESORA</th>
                  <th className="py-3 px-3.5">DVR</th>
                  <th className="py-3 px-3.5">CAMARAS</th>
                  <th className="py-3 px-3.5">CAJON MONEDERO</th>
                  <th className="py-3 px-3.5">MODEM</th>
                  <th className="py-3 px-3.5">TELEVISOR</th>
                  <th className="py-3 px-3.5">BASCULA DE PESO</th>
                  <th className="py-3 px-3.5">UPS</th>
                  <th className="py-3 px-3.5 text-[#141D3B]">ANYDESK</th>
                  <th className="py-3 px-3.5 sticky right-0 z-30 bg-[#EEF2F8] text-center shadow-md">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1] bg-[#FFFFFF]">
                {filteredPdvs.map((pdv: any) => (
                  <tr
                    key={pdv.id}
                    onClick={() => navigate(`/pdv/${pdv.id}`)}
                    className="hover:bg-[#EEF2F8]/40 transition-colors divide-x divide-[#CBD5E1] cursor-pointer group"
                  >
                    <td className="py-2.5 px-3.5 sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#EEF2F8] font-mono text-[#334155] font-bold shadow-md">
                      {pdv.numero || pdv.id}
                    </td>
                    <td className="py-2.5 px-3.5 sticky left-16 z-10 bg-[#FFFFFF] group-hover:bg-[#EEF2F8] font-bold text-[#141D3B] shadow-md">
                      {pdv.pdv_nombre}
                    </td>
                    <td className="py-2.5 px-3.5 font-semibold text-[#141D3B]">{renderCell(pdv.pc_modelo)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.monitor)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.procesador)}</td>
                    <td className="py-2.5 px-3.5 font-bold text-[#141D3B]">{renderCell(pdv.ram)}</td>
                    <td className="py-2.5 px-3.5 font-bold text-[#141D3B]">{renderCell(pdv.disco)}</td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#1D4ED8]">{renderCell(pdv.pc_placa)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.teclado)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.mouse)}</td>
                    <td className="py-2.5 px-3.5 text-[#141D3B]">{renderCell(pdv.impresora)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155] max-w-[200px] truncate" title={pdv.dvr}>
                      {renderCell(pdv.dvr)}
                    </td>
                    <td className="py-2.5 px-3.5 text-[#141D3B] font-bold">{renderCell(pdv.camaras)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.cajon_monedero)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.modem)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.televisor)}</td>
                    <td className="py-2.5 px-3.5 text-[#141D3B] font-medium">{renderCell(pdv.bascula_peso)}</td>
                    <td className="py-2.5 px-3.5 text-[#334155]">{renderCell(pdv.ups)}</td>
                    <td className="py-2.5 px-3.5 font-mono text-[#141D3B] font-bold" onClick={(e) => e.stopPropagation()}>
                      {pdv.anydesk && pdv.anydesk !== 'N/A' ? (
                        <button
                          onClick={(e) => copyToClipboard(e, String(pdv.anydesk))}
                          className="inline-flex items-center gap-1 text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer bg-[#EEF2F8] border border-[#CBD5E1] px-1.5 py-0.5 rounded"
                          title="Copiar ID"
                        >
                          <span>{pdv.anydesk}</span>
                          {copiedAnydesk === String(pdv.anydesk) ? (
                            <Check className="w-3 h-3 text-[#10B981]" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60" />
                          )}
                        </button>
                      ) : (
                        renderCell(null)
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 sticky right-0 z-10 bg-[#FFFFFF] group-hover:bg-[#EEF2F8] text-center shadow-md" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => navigate(`/pdv/${pdv.id}`)}
                          className="px-2.5 py-1 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white border border-[#1D4ED8] text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm"
                          title="Ver Ficha Completa"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ficha</span>
                        </button>
                        <button
                          onClick={() => setEditingPdv(pdv)}
                          className="p-1 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                          title="Editar Dotación"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingPdv(pdv)}
                          className="p-1 rounded-lg bg-[#EEF2F8] hover:bg-[#DD1A2B] text-[#334155] hover:text-white border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                          title="Eliminar PDV"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Crear Nuevo PDV Modal */}
      {isCreateModalOpen && (
        <PdvModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          pdv={null}
        />
      )}

      {/* Editar PDV Modal */}
      {editingPdv && (
        <PdvModal
          isOpen={Boolean(editingPdv)}
          onClose={() => setEditingPdv(null)}
          pdv={editingPdv}
        />
      )}

      {/* Confirmar Eliminación */}
      {deletingPdv && (
        <ConfirmDeleteModal
          isOpen={Boolean(deletingPdv)}
          onClose={() => setDeletingPdv(null)}
          onConfirm={() => deleteMutation.mutate(deletingPdv.id)}
          title="Eliminar Punto de Venta"
          description="¿Estás seguro de que deseas eliminar este Punto de Venta de la red de tiendas? Se eliminarán también todas sus notas de soporte y mantenimientos asociados."
          itemName={`${deletingPdv.pdv_nombre} (PDV N° ${deletingPdv.numero || deletingPdv.id})`}
          isLoading={deleteMutation.isPending}
        />
      )}
    </div>
  );
};
