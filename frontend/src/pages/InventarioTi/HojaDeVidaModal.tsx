import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Laptop,
  HardDrive,
  Cpu,
  Monitor,
  Calendar,
  User,
  MapPin,
  Clock,
  Wrench,
  FileText,
  Send,
  CheckCircle2,
  AlertCircle,
  Tag,
  Share2,
  ExternalLink,
  Camera,
  Layers,
  Copy,
  Check,
  Edit,
  Keyboard,
  Mouse,
  Printer,
  Wifi,
  Tv,
  Video,
  Scale,
  DollarSign,
  Plug,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/Badge';
import { EquipoModal } from './EquipoModal';
import { MantenimientoModal } from '../Mantenimiento/MantenimientoModal';

interface HojaDeVidaModalProps {
  equipoId: number;
  onClose: () => void;
}

// Helper para extraer y separar Capacidad y Tipo de RAM
const parseRamInfo = (ramRaw?: string | null, tipoProp?: string | null, capProp?: string | null) => {
  const explicitTipo = tipoProp && tipoProp !== 'N/A' && tipoProp.trim() !== '' ? tipoProp.trim() : null;
  const explicitCap = capProp && capProp !== 'N/A' && capProp.trim() !== '' ? capProp.trim() : null;

  if (explicitTipo && explicitCap) {
    return { tipo: explicitTipo, capacidad: explicitCap };
  }

  const str = String(ramRaw || '').trim();
  if (!str || str === 'N/A' || str.toLowerCase() === 'null') {
    return { tipo: explicitTipo || 'DDR4', capacidad: explicitCap || 'N/A' };
  }

  const ddrMatch = str.match(/(LPDDR\d|DDR\d|DDR)/i);
  const detectedTipo = ddrMatch ? ddrMatch[0].toUpperCase() : null;

  const capMatch = str.match(/(\d+\s*(?:GB|MB|TB))/i);
  let detectedCap = capMatch ? capMatch[0].trim().toUpperCase() : null;

  if (!detectedCap) {
    const remaining = str.replace(/(LPDDR\d|DDR\d|DDR)/ig, '').trim();
    if (remaining) {
      detectedCap = /^\d+$/.test(remaining) ? `${remaining} GB` : remaining;
    }
  }

  return {
    tipo: explicitTipo || detectedTipo || 'DDR4',
    capacidad: explicitCap || detectedCap || (str !== detectedTipo ? str : '8 GB'),
  };
};

// Helper para extraer y separar Capacidad y Tipo de Disco
const parseDiscoInfo = (discoRaw?: string | null, tipoProp?: string | null, capProp?: string | null) => {
  const explicitTipo = tipoProp && tipoProp !== 'N/A' && tipoProp.trim() !== '' ? tipoProp.trim() : null;
  const explicitCap = capProp && capProp !== 'N/A' && capProp.trim() !== '' ? capProp.trim() : null;

  if (explicitTipo && explicitCap) {
    return { tipo: explicitTipo, capacidad: explicitCap };
  }

  const str = String(discoRaw || '').trim();
  if (!str || str === 'N/A' || str.toLowerCase() === 'null') {
    return { tipo: explicitTipo || 'SSD', capacidad: explicitCap || 'N/A' };
  }

  const tipoMatch = str.match(/(NVME|M\.2|SSD|HDD)/i);
  const detectedTipo = tipoMatch ? tipoMatch[0].toUpperCase() : null;

  const capMatch = str.match(/(\d+\s*(?:GB|TB|MB))/i);
  let detectedCap = capMatch ? capMatch[0].trim().toUpperCase() : null;

  if (!detectedCap) {
    const remaining = str.replace(/(NVME|M\.2|SSD|HDD)/ig, '').trim();
    if (remaining) {
      detectedCap = /^\d+$/.test(remaining) ? `${remaining} GB` : remaining;
    }
  }

  return {
    tipo: explicitTipo || detectedTipo || 'SSD',
    capacidad: explicitCap || detectedCap || (str !== detectedTipo ? str : '240 GB'),
  };
};

// Helper para normalizar y extraer Marca y Placa de periféricos
const parsePerifericoInfo = (device?: any, rawStr?: string | null) => {
  let marca = (device?.marca_nombre || device?.marca || '').trim();
  let placa = (device?.placa_inventario || device?.placa || '').trim();
  const raw = String(rawStr || '').trim();

  // Texto a evaluar
  const toTest = (raw && raw !== 'N/A' && raw.toLowerCase() !== 'null')
    ? raw
    : (placa && placa !== 'N/A' ? placa : '');

  if (toTest) {
    // Si contiene guión o barra: ej. "Lenovo - 3002", "ASUS-3182", "HP / 4102"
    const matchHyphen = toTest.match(/^([A-Za-z0-9\s.]+?)\s*[-–—/]\s*([0-9A-Za-z]+)$/);
    if (matchHyphen) {
      const extractedMarca = matchHyphen[1].trim();
      const extractedPlaca = matchHyphen[2].trim();
      if (!marca || marca === 'USB Estándar' || marca === 'Óptico USB' || marca === 'Genérico' || /^\d+$/.test(marca)) {
        marca = extractedMarca;
      }
      placa = extractedPlaca;
    } else {
      // Si contiene texto seguido de números: ej. "Genius 3303", "Logitech 3709"
      const matchSpace = toTest.match(/^([A-Za-z]{2,}(?:\s+[A-Za-z]+)?)\s+([0-9]{2,})$/);
      if (matchSpace) {
        if (!marca || marca === 'USB Estándar' || marca === 'Óptico USB' || marca === 'Genérico' || /^\d+$/.test(marca)) {
          marca = matchSpace[1].trim();
        }
        placa = matchSpace[2].trim();
      } else if (/^\d+$/.test(toTest)) {
        // Solo dígitos => Es número de placa
        placa = toTest;
        if (!marca || marca === 'USB Estándar' || marca === 'Óptico USB') {
          marca = 'Estándar';
        }
      } else {
        // Solo texto => Es una marca (ej. "Lenovo", "HP", "Genius")
        if (!marca || marca === 'USB Estándar' || marca === 'Óptico USB' || marca === 'Genérico') {
          marca = toTest;
        }
        if (!placa || placa === toTest) placa = 'N/A';
      }
    }
  }

  // Sanitizar valores finales
  if (!marca || marca === 'N/A' || marca.toLowerCase() === 'null') {
    marca = 'Estándar';
  }
  if (!placa || placa.toLowerCase() === 'null') {
    placa = 'N/A';
  }

  const hasDevice = (marca !== 'Estándar' && marca !== 'N/A') || (placa !== 'N/A' && placa !== '');

  return {
    marca,
    placa,
    hasDevice,
  };
};

export const HojaDeVidaModal: React.FC<HojaDeVidaModalProps> = ({ equipoId, onClose }) => {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  type ActiveTabKey = 'computador' | 'software' | 'monitor' | 'impresora' | 'perifericos' | 'accesorios' | 'mantenimientos' | 'notas';
  const [activeTab, setActiveTab] = useState<ActiveTabKey>('computador');
  const [nuevaNota, setNuevaNota] = useState('');
  const [copiedAnydesk, setCopiedAnydesk] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMantenimientoModalOpen, setIsMantenimientoModalOpen] = useState(false);

  const copyField = (val: string, fieldName: string) => {
    if (!val || val === 'N/A') return;
    navigator.clipboard.writeText(val);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const { data: rawData, isLoading } = useQuery({
    queryKey: ['hojaDeVida', equipoId],
    queryFn: async () => {
      const res = await api.get(`/inventario-ti/equipos/${equipoId}/hoja-de-vida`);
      return res.data;
    },
  });

  const equipo = rawData?.equipo || {};
  const especificaciones = equipo?.especificaciones || {};

  const ramParsed = parseRamInfo(
    especificaciones.ram || equipo.ram,
    equipo.ram_tipo || especificaciones.ram_tipo,
    equipo.ram_capacidad || especificaciones.ram_capacidad
  );
  const ramTipo = ramParsed.tipo;
  const ramCapacidad = ramParsed.capacidad;

  const discoParsed = parseDiscoInfo(
    especificaciones.disco || equipo.disco,
    equipo.disco_tipo || especificaciones.disco_tipo,
    equipo.disco_capacidad || especificaciones.disco_capacidad
  );
  const discoTipo = discoParsed.tipo;
  const discoCapacidad = discoParsed.capacidad;

  const procesador = equipo?.procesador || especificaciones.procesador || 'N/A';
  const modeloComputo = equipo?.modelo_computo || equipo?.modelo || 'Estándar';
  const serialComputo = equipo?.serial_computo || equipo?.serial_fabricante || 'N/A';
  const estadoEquipo = equipo?.estado_equipo || equipo?.estado || 'Buen estado';
  const sistemaOperativo = equipo?.sistema_operativo || especificaciones.so || 'Windows';
  const idAnydesk = equipo?.id_anydesk || especificaciones.anydesk_id || '';
  const softwareBase = equipo?.software_base || especificaciones.software_base || '';
  const accesorios = equipo?.accesorios || especificaciones.accesorios || '';

  const perifericos: any[] = Array.isArray(rawData?.perifericos) ? rawData.perifericos : [];
  const mantenimientos: any[] = Array.isArray(rawData?.mantenimientos) ? rawData.mantenimientos : [];
  const notas: any[] = Array.isArray(rawData?.notas) ? rawData.notas : [];

  // Clasificación estricta de periféricos para que ninguno comparta apartado
  const monitorDevice = perifericos.find((p: any) => (p.tipo_nombre || p.tipo || '').toLowerCase().includes('monitor')) || (
    (equipo?.monitor_marca || equipo?.monitor_placa || equipo?.monitor_serial) ? {
      tipo: 'Monitor',
      marca: equipo.monitor_marca || 'Genérico',
      placa: equipo.monitor_placa || 'N/A',
      serial: equipo.monitor_serial || 'N/A',
    } : null
  );

  const impresoraDevice = perifericos.find((p: any) => (p.tipo_nombre || p.tipo || '').toLowerCase().includes('impresora')) || (
    equipo?.impresora_placa ? {
      tipo: 'Impresora',
      placa: equipo.impresora_placa,
      marca: 'POS / Térmica',
    } : null
  );

  const rawTeclado = perifericos.find((p: any) => (p.tipo_nombre || p.tipo || '').toLowerCase().includes('teclado'));
  const tecladoInfo = parsePerifericoInfo(rawTeclado, equipo?.teclado_placa);
  const tecladoDevice = tecladoInfo.hasDevice ? {
    tipo: 'Teclado',
    marca: tecladoInfo.marca,
    placa: tecladoInfo.placa,
  } : null;

  const rawMouse = perifericos.find((p: any) => (p.tipo_nombre || p.tipo || '').toLowerCase().includes('mouse'));
  const mouseInfo = parsePerifericoInfo(rawMouse, equipo?.mouse_placa);
  const mouseDevice = mouseInfo.hasDevice ? {
    tipo: 'Mouse',
    marca: mouseInfo.marca,
    placa: mouseInfo.placa,
  } : null;

  const modemDevice = perifericos.find((p: any) => (p.tipo_nombre || p.tipo || '').toLowerCase().includes('modem')) || (
    equipo?.modem ? {
      tipo: 'Módem / Conexión',
      modelo: equipo.modem,
      marca: 'Proveedor Internet',
    } : null
  );

  const addNotaMutation = useMutation({
    mutationFn: async (nota: string) => {
      await api.post(`/inventario-ti/equipos/${equipoId}/notas`, {
        nota,
        autor: user?.nombre_completo || user?.correo || 'Técnico Soporte TI',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hojaDeVida', equipoId] });
      setNuevaNota('');
    },
  });

  const handleAddNota = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevaNota.trim()) return;
    addNotaMutation.mutate(nuevaNota);
  };

  const copyAnydesk = (idStr: string) => {
    navigator.clipboard.writeText(idStr);
    setCopiedAnydesk(true);
    setTimeout(() => setCopiedAnydesk(false), 2000);
  };

  const isGood = equipo?.estado_equipo?.toLowerCase().includes('buen');

  // Definición de pestañas estrictas independientes
  const tabsList = [
    { id: 'computador' as const, label: 'Computador (Hardware)', icon: Laptop, badge: null },
    { id: 'software' as const, label: 'Software & Red', icon: Cpu, badge: null },
    { id: 'monitor' as const, label: 'Monitor', icon: Monitor, badge: monitorDevice ? 'Asignado' : null },
    { id: 'impresora' as const, label: 'Impresora', icon: Printer, badge: impresoraDevice ? 'Asignada' : null },
    { id: 'perifericos' as const, label: 'Periféricos', icon: Keyboard, badge: null },
    { id: 'accesorios' as const, label: 'Accesorios', icon: Plug, badge: (accesorios && accesorios !== 'N/A' && accesorios.trim() !== '') ? 'Asignados' : null },
    { id: 'mantenimientos' as const, label: 'Mantenimientos', icon: Wrench, badge: mantenimientos.length ? `${mantenimientos.length}` : null },
    { id: 'notas' as const, label: 'Bitácora de Soporte', icon: FileText, badge: notas.length ? `${notas.length}` : null },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#F4F6FB]/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-3xl border border-[#CBD5E1] bg-[#FFFFFF] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-[#CBD5E1] flex items-center justify-between bg-[#EEF2F8]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#1D4ED8] flex items-center justify-center font-bold text-xl">
              {equipo?.tipo_equipo?.toLowerCase().includes('portatil') ? (
                <Laptop className="w-6 h-6" />
              ) : (
                <Monitor className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-[#141D3B]">
                  {equipo?.nombre_computo || 'Estación TI'}
                </h2>
                {equipo?.tipo_equipo && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#334155] font-semibold border border-[#CBD5E1]">
                    {equipo.tipo_equipo}
                  </span>
                )}
                <Badge variant={isGood ? 'success' : 'warning'}>
                  {estadoEquipo}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#334155] font-semibold mt-0.5">
                {modeloComputo && modeloComputo !== 'N/A' && (
                  <span>Modelo: <span className="text-[#141D3B] font-medium">{modeloComputo}</span></span>
                )}
                {equipo?.placa_sistemas && equipo.placa_sistemas !== 'N/A' && (
                  <span>
                    {modeloComputo && modeloComputo !== 'N/A' && '• '}
                    Placa Sistemas: <span className="font-mono text-[#1E3A8A] font-bold">{equipo.placa_sistemas}</span>
                  </span>
                )}
                {equipo?.placa_inventario && equipo.placa_inventario !== 'N/A' && (
                  <span>• Placa Inv: <span className="font-mono text-[#1E3A8A] font-bold">{equipo.placa_inventario}</span></span>
                )}
                {serialComputo && serialComputo !== 'N/A' && (
                  <span>• S/N: <span className="font-mono text-[#334155]">{serialComputo}</span></span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Editar Activo</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#334155] hover:text-[#141D3B] hover:bg-[#CBD5E1] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-[#CBD5E1] bg-[#FFFFFF] flex items-center gap-1.5 overflow-x-auto">
          {tabsList.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'border-[#1D4ED8] text-[#1D4ED8] font-black'
                    : 'border-transparent text-[#334155] hover:text-[#141D3B]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    isSelected ? 'bg-[#DD1A2B]/20 text-[#1D4ED8]' : 'bg-[#EEF2F8] text-[#334155]'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-20 bg-[#EEF2F8] rounded-2xl" />
              <div className="h-40 bg-[#EEF2F8] rounded-2xl" />
            </div>
          ) : (
            <>
              {/* PESTAÑA EXCLUSIVA 1: COMPUTADOR (HARDWARE PURO) */}
              {activeTab === 'computador' && (
                <div className="space-y-6">
                  {/* Encabezado del Computador y Placas Oficiales */}
                  <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8] shrink-0">
                        {equipo?.tipo_equipo?.toLowerCase().includes('portatil') ? (
                          <Laptop className="w-6 h-6" />
                        ) : (
                          <Monitor className="w-6 h-6" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-black text-[#141D3B]">
                            {equipo?.nombre_computo || 'Estación de Cómputo TI'}
                          </h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#1D4ED8] font-bold border border-[#CBD5E1]">
                            {equipo?.tipo_equipo || 'Equipo TI'}
                          </span>
                          <Badge variant={isGood ? 'success' : 'warning'}>
                            {estadoEquipo}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#334155] mt-0.5">
                          Modelo: <strong className="text-[#141D3B]">{modeloComputo}</strong> • Serial: <strong className="text-[#141D3B] font-mono">{serialComputo}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <div className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center gap-2 shadow-inner">
                        <div>
                          <span className="text-[10px] text-[#334155] uppercase block font-bold">Placa Sistemas</span>
                          <span className="font-mono font-bold text-[#1E3A8A]">{equipo?.placa_sistemas || 'N/A'}</span>
                        </div>
                        {equipo?.placa_sistemas && equipo.placa_sistemas !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => copyField(equipo.placa_sistemas, 'placa_sistemas')}
                            className="p-1 rounded text-[#334155] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                            title="Copiar Placa Sistemas"
                          >
                            {copiedField === 'placa_sistemas' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      <div className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center gap-2 shadow-inner">
                        <div>
                          <span className="text-[10px] text-[#334155] uppercase block font-bold">Placa Inventario</span>
                          <span className="font-mono font-bold text-[#10B981]">{equipo?.placa_inventario || 'N/A'}</span>
                        </div>
                        {equipo?.placa_inventario && equipo.placa_inventario !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => copyField(equipo.placa_inventario, 'placa_inventario')}
                            className="p-1 rounded text-[#334155] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                            title="Copiar Placa Inventario"
                          >
                            {copiedField === 'placa_inventario' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Componentes Internos del Computador: Especificaciones Destacadas */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-[#1D4ED8]" />
                        <span>Especificaciones Técnicas de Hardware</span>
                      </span>
                      <span className="text-[10px] text-[#52607A] font-medium">Arquitectura y Memoria Principal</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                      {/* 1. CPU */}
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Cpu className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Procesador (CPU)</span>
                            </span>
                          </div>
                          <p className="text-sm font-black text-[#141D3B] mt-1.5 line-clamp-2" title={procesador}>
                            {procesador}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Unidad de Cómputo</p>
                      </div>

                      {/* 2. TIPO DE RAM (¡COLUMNA/TARJETA EXPLÍCITA!) */}
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#1D4ED8]/40 space-y-2 flex flex-col justify-between shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-[#DD1A2B]/10 rounded-bl-full pointer-events-none" />
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Tipo de RAM</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFFFFF] text-[#1D4ED8] font-bold border border-[#CBD5E1]">
                              Tecnología
                            </span>
                          </div>
                          <p className="text-base font-black text-[#1E3A8A] mt-1.5">
                            {ramTipo}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Generación de Memoria</p>
                      </div>

                      {/* 3. CAPACIDAD DE RAM */}
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-[#10B981]" />
                              <span>Capacidad RAM</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFFFFF] text-[#10B981] font-bold border border-[#CBD5E1]">
                              Memoria
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {ramCapacidad}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Memoria Instalada</p>
                      </div>

                      {/* 4. TIPO DE DISCO */}
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <HardDrive className="w-3.5 h-3.5 text-[#A16207]" />
                              <span>Tipo de Disco</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFFFFF] text-[#A16207] font-bold border border-[#CBD5E1]">
                              Tecnología
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {discoTipo}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Unidad de Disco</p>
                      </div>

                      {/* 5. CAPACIDAD DE DISCO */}
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <HardDrive className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Capacidad Disco</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFFFFF] text-[#334155] font-bold border border-[#CBD5E1]">
                              Espacio
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {discoCapacidad}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Almacenamiento Total</p>
                      </div>
                    </div>
                  </div>

                  {/* Ficha Técnica Estructurada (Datasheet Table) */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Ficha Técnica Oficial del Equipo</span>
                    </h4>
                    <div className="rounded-2xl border border-[#CBD5E1] overflow-hidden bg-[#EEF2F8]/60 shadow-sm">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="bg-[#FFFFFF] text-[#334155] border-b border-[#CBD5E1] uppercase text-[10px] font-bold">
                            <th className="py-2.5 px-4">Componente</th>
                            <th className="py-2.5 px-4">Tipo / Tecnología</th>
                            <th className="py-2.5 px-4">Capacidad / Valor</th>
                            <th className="py-2.5 px-4">Función / Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#CBD5E1] text-[#141D3B]">
                          <tr className="hover:bg-[#EEF2F8] transition-colors">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Cpu className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Procesador (CPU)</span>
                            </td>
                            <td className="py-2.5 px-4 text-[#334155]">x64 Arquitectura</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{procesador}</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Unidad Central</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors bg-[#FFFFFF]/30">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Layers className="w-3.5 h-3.5 text-[#1E3A8A]" />
                              <span>Memoria RAM</span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1E3A8A]">
                              <span className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#1D4ED8]/40 text-[#1D4ED8]">
                                {ramTipo}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{ramCapacidad}</td>
                            <td className="py-2.5 px-4 text-[#1E3A8A] font-semibold">Memoria de Trabajo</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <HardDrive className="w-3.5 h-3.5 text-[#A16207]" />
                              <span>Almacenamiento (Disco)</span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#A16207]">
                              <span className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1]">
                                {discoTipo}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{discoCapacidad}</td>
                            <td className="py-2.5 px-4 text-[#334155] font-semibold">Partición de Sistema</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors bg-[#FFFFFF]/30">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Laptop className="w-3.5 h-3.5 text-[#334155]" />
                              <span>Sistema Operativo</span>
                            </td>
                            <td className="py-2.5 px-4 text-[#334155]">Windows</td>
                            <td className="py-2.5 px-4 font-medium text-[#141D3B]">{equipo?.sistema_operativo || 'Windows'}</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Licenciado</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Asignación y Ubicación del Computador */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <User className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Asignación & Ubicación de la Estación</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-1 shadow-sm">
                        <span className="text-[10px] text-[#334155] uppercase font-bold">Usuario Responsable</span>
                        <p className="text-sm font-bold text-[#141D3B]">{equipo?.usuario_asignado || 'Sin Asignar'}</p>
                        <p className="text-xs text-[#334155]">{equipo?.proceso_oficina || 'Área General'}</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-1 shadow-sm">
                        <span className="text-[10px] text-[#334155] uppercase font-bold">Ubicación Física</span>
                        <p className="text-sm font-bold text-[#141D3B]">{equipo?.ubicacion_fisica || 'Sede Administrativa'}</p>
                        <p className="text-xs text-[#334155]">{equipo?.sede_ciudad || 'Bogotá'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Registro Fotográfico de SharePoint */}
                  {equipo?.foto_url && equipo.foto_url.trim() !== '' && equipo.foto_url !== 'N/A' && (
                    <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] flex items-center justify-between gap-4 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8] shrink-0">
                          <Camera className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#141D3B]">Registro Fotográfico del Computador</p>
                          <p className="text-[11px] text-[#334155]">Fotografía de auditoría física archivada en SharePoint</p>
                        </div>
                      </div>
                      <a
                        href={equipo.foto_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow"
                      >
                        <span>Abrir Foto</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* PESTAÑA EXCLUSIVA 2: SOFTWARE & RED */}
              {activeTab === 'software' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Sistema Operativo */}
                    <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#334155] uppercase">Sistema Operativo</span>
                        <Badge variant="info">Licenciado</Badge>
                      </div>
                      <p className="text-base font-black text-[#141D3B]">{sistemaOperativo}</p>
                      <p className="text-xs text-[#334155]">Ambiente operativo de la estación</p>
                    </div>

                    {/* AnyDesk */}
                    <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#334155] uppercase">AnyDesk Soporte Remoto</span>
                        {idAnydesk && idAnydesk !== 'N/A' && (
                          <button
                            onClick={() => copyAnydesk(String(idAnydesk))}
                            className="px-2.5 py-1 rounded bg-[#FFFFFF] hover:bg-[#E2E8F0] text-[#141D3B] border border-[#CBD5E1] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            {copiedAnydesk ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3 text-[#334155]" />}
                            <span>{copiedAnydesk ? 'Copiado' : 'Copiar ID'}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-base font-black font-mono text-[#1D4ED8]">
                        {idAnydesk && idAnydesk !== 'N/A' ? idAnydesk : 'Sin AnyDesk'}
                      </p>
                      <p className="text-xs text-[#334155]">Acceso directo para soporte corporativo</p>
                    </div>
                  </div>

                  {/* Software Base */}
                  <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2">
                    <span className="text-xs font-bold text-[#334155] uppercase">Software Base & Aplicaciones Instaladas</span>
                    <p className="text-sm font-medium text-[#141D3B] leading-relaxed">
                      {softwareBase || 'Office 365, Antivirus Corporativo, Navegadores, Suite Pollo Fiesta'}
                    </p>
                  </div>
                </div>
              )}

              {/* PESTAÑA EXCLUSIVA 3: MONITOR */}
              {activeTab === 'monitor' && (
                <div className="space-y-6">
                  {monitorDevice ? (
                    <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4">
                      <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                            <Monitor className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-black text-[#141D3B]">Monitor de Visualización</h3>
                            <p className="text-xs text-[#334155]">Pantalla conectada a la estación</p>
                          </div>
                        </div>
                        <Badge variant="info">{monitorDevice.marca || 'Marca Estándar'}</Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <span className="text-[10px] text-[#334155] uppercase font-bold">Marca del Monitor</span>
                          <p className="text-sm font-bold text-[#141D3B]">{monitorDevice.marca || 'Genérico'}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de Inventario</span>
                          <p className="text-sm font-mono font-bold text-[#1E3A8A]">{monitorDevice.placa || 'N/A'}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <span className="text-[10px] text-[#334155] uppercase font-bold">Serial de Fabricante</span>
                          <p className="text-sm font-mono font-bold text-[#141D3B]">{monitorDevice.serial || 'N/A'}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 rounded-2xl bg-[#EEF2F8]/50 border border-[#CBD5E1] text-[#52607A] space-y-2">
                      <Monitor className="w-10 h-10 mx-auto text-[#52607A]" />
                      <p className="text-xs font-bold text-[#334155]">No registra monitor independiente asignado</p>
                      <p className="text-[11px] text-[#52607A]">Este equipo puede ser portátil con pantalla integrada o usar display compartido.</p>
                    </div>
                  )}
                </div>
              )}

              {/* PESTAÑA EXCLUSIVA 4: IMPRESORA */}
              {activeTab === 'impresora' && (
                <div className="space-y-6">
                  {impresoraDevice ? (
                    <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4">
                      <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                            <Printer className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-black text-[#141D3B]">Impresora Asignada</h3>
                            <p className="text-xs text-[#334155]">Dispositivo de impresión o facturación térmica</p>
                          </div>
                        </div>
                        <Badge variant="success">Asignada</Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de la Impresora</span>
                          <p className="text-base font-mono font-bold text-[#1E3A8A]">{impresoraDevice.placa || 'N/A'}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <span className="text-[10px] text-[#334155] uppercase font-bold">Tipo / Función</span>
                          <p className="text-sm font-bold text-[#141D3B]">{impresoraDevice.marca || 'Impresión de Oficina'}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 rounded-2xl bg-[#EEF2F8]/50 border border-[#CBD5E1] text-[#52607A] space-y-2">
                      <Printer className="w-10 h-10 mx-auto text-[#52607A]" />
                      <p className="text-xs font-bold text-[#334155]">Sin impresora local asignada</p>
                      <p className="text-[11px] text-[#52607A]">Esta estación no tiene impresora física dedicada en la planilla.</p>
                    </div>
                  )}
                </div>
              )}

              {/* PESTAÑA EXCLUSIVA 5: TECLADO & MOUSE & RED */}
              {activeTab === 'perifericos' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Teclado */}
                    <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4 shadow-sm">
                      <div className="flex items-center justify-between pb-3 border-b border-[#CBD5E1]">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                            <Keyboard className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[#141D3B]">Teclado USB</h4>
                            <p className="text-xs text-[#334155]">Periférico de digitación y control</p>
                          </div>
                        </div>
                        <Badge variant="info">{tecladoInfo.marca}</Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <div className="flex items-center gap-1.5 text-[#334155]">
                            <Tag className="w-3 h-3 text-[#1D4ED8]" />
                            <span className="text-[10px] uppercase font-bold tracking-wider">Marca / Fabricante</span>
                          </div>
                          <p className="text-sm font-bold text-[#141D3B]">{tecladoInfo.marca}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold tracking-wider">Placa / Referencia</span>
                            {tecladoInfo.placa !== 'N/A' && (
                              <button
                                type="button"
                                onClick={() => copyField(tecladoInfo.placa, 'teclado_placa')}
                                className="text-[#334155] hover:text-[#1D4ED8] transition-colors"
                                title="Copiar placa"
                              >
                                {copiedField === 'teclado_placa' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                          <p className="text-sm font-mono font-bold text-[#1E3A8A]">{tecladoInfo.placa}</p>
                        </div>
                      </div>
                    </div>

                    {/* Mouse */}
                    <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4 shadow-sm">
                      <div className="flex items-center justify-between pb-3 border-b border-[#CBD5E1]">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                            <Mouse className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-[#141D3B]">Mouse Óptico</h4>
                            <p className="text-xs text-[#334155]">Dispositivo apuntador USB</p>
                          </div>
                        </div>
                        <Badge variant="info">{mouseInfo.marca}</Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <div className="flex items-center gap-1.5 text-[#334155]">
                            <Tag className="w-3 h-3 text-[#1D4ED8]" />
                            <span className="text-[10px] uppercase font-bold tracking-wider">Marca / Fabricante</span>
                          </div>
                          <p className="text-sm font-bold text-[#141D3B]">{mouseInfo.marca}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold tracking-wider">Placa / Referencia</span>
                            {mouseInfo.placa !== 'N/A' && (
                              <button
                                type="button"
                                onClick={() => copyField(mouseInfo.placa, 'mouse_placa')}
                                className="text-[#334155] hover:text-[#1D4ED8] transition-colors"
                                title="Copiar placa"
                              >
                                {copiedField === 'mouse_placa' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                          <p className="text-sm font-mono font-bold text-[#1E3A8A]">{mouseInfo.placa}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ficha Técnica de Periféricos & Entrada */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Ficha Técnica de Periféricos & Entrada</span>
                    </h4>
                    <div className="rounded-2xl border border-[#CBD5E1] overflow-hidden bg-[#EEF2F8]/60 shadow-sm">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="bg-[#FFFFFF] text-[#334155] border-b border-[#CBD5E1] uppercase text-[10px] font-bold">
                            <th className="py-2.5 px-4">Periférico</th>
                            <th className="py-2.5 px-4">Marca / Fabricante</th>
                            <th className="py-2.5 px-4">Placa de Inventario</th>
                            <th className="py-2.5 px-4">Interfaz / Conexión</th>
                            <th className="py-2.5 px-4">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#CBD5E1] text-[#141D3B]">
                          <tr className="hover:bg-[#EEF2F8] transition-colors">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Keyboard className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Teclado</span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#1D4ED8]/40 text-[#1D4ED8] font-bold">
                                {tecladoInfo.marca}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1E3A8A]">{tecladoInfo.placa}</td>
                            <td className="py-2.5 px-4 text-[#334155]">USB Cableado</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Asignado</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors bg-[#FFFFFF]/30">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Mouse className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Mouse</span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#1D4ED8]/40 text-[#1D4ED8] font-bold">
                                {mouseInfo.marca}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1E3A8A]">{mouseInfo.placa}</td>
                            <td className="py-2.5 px-4 text-[#334155]">Óptico USB</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Asignado</td>
                          </tr>
                          {modemDevice && (
                            <tr className="hover:bg-[#EEF2F8] transition-colors">
                              <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                                <Wifi className="w-3.5 h-3.5 text-[#10B981]" />
                                <span>Módem / Router</span>
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] text-[#334155]">
                                  {modemDevice.marca || 'ISP'}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-mono font-bold text-[#1E3A8A]">{modemDevice.modelo || 'N/A'}</td>
                              <td className="py-2.5 px-4 text-[#334155]">Enlace Red / Ethernet</td>
                              <td className="py-2.5 px-4 text-[#10B981] font-semibold">Activo</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Módem de Conexión si existe */}
                  {modemDevice && (
                    <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                      <div className="flex items-center gap-2.5">
                        <Wifi className="w-5 h-5 text-[#1D4ED8]" />
                        <h4 className="text-xs font-bold text-[#141D3B] uppercase">Módem / Enlace de Red</h4>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                        <span className="text-[10px] text-[#334155] uppercase">Detalle del Equipo de Enlace</span>
                        <p className="text-sm font-medium text-[#141D3B]">{modemDevice.modelo}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PESTAÑA EXCLUSIVA 6: ACCESORIOS */}
              {activeTab === 'accesorios' && (
                <div className="space-y-6">
                  {accesorios && accesorios !== 'N/A' && accesorios.trim() !== '' ? (
                    <>
                      {/* Tarjeta Principal de Accesorios */}
                      <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4 shadow-sm">
                        <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                              <Plug className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="text-base font-black text-[#141D3B]">Accesorios & Cables Asignados</h3>
                              <p className="text-xs text-[#334155]">Dotación complementaria de cableado, adaptadores y accesorios de puesto</p>
                            </div>
                          </div>
                          <Badge variant="success">Asignados</Badge>
                        </div>

                        {/* Descripción Completa */}
                        <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1.5">
                          <span className="text-[10px] text-[#334155] uppercase font-bold tracking-wider">
                            Detalle Registrado de Accesorios
                          </span>
                          <p className="text-base font-bold text-[#141D3B] leading-relaxed">
                            {accesorios}
                          </p>
                        </div>

                        {/* Desglose de Elementos Detectados */}
                        {(() => {
                          const items = accesorios
                            .split(/[-–—,;/+]/)
                            .map((s: string) => s.trim())
                            .filter(Boolean);

                          if (items.length <= 1) return null;

                          return (
                            <div className="space-y-2 pt-1">
                              <span className="text-[10px] text-[#334155] uppercase font-bold tracking-wider">
                                Elementos Individuales Identificados
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {items.map((item: string, idx: number) => (
                                  <div
                                    key={idx}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#1D4ED8]/30 text-xs font-semibold text-[#141D3B]"
                                  >
                                    <Plug className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                    <span>{item}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Ficha Técnica de Accesorios */}
                      <div>
                        <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#1D4ED8]" />
                          <span>Inventario Detallado de Dotación Complementaria</span>
                        </h4>
                        <div className="rounded-2xl border border-[#CBD5E1] overflow-hidden bg-[#EEF2F8]/60 shadow-sm">
                          <table className="w-full text-xs text-left">
                            <thead>
                              <tr className="bg-[#FFFFFF] text-[#334155] border-b border-[#CBD5E1] uppercase text-[10px] font-bold">
                                <th className="py-2.5 px-4">Accesorio / Cable</th>
                                <th className="py-2.5 px-4">Categoría</th>
                                <th className="py-2.5 px-4">Función Principal</th>
                                <th className="py-2.5 px-4">Estado</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#CBD5E1] text-[#141D3B]">
                              {accesorios
                                .split(/[-–—,;/+]/)
                                .map((s: string) => s.trim())
                                .filter(Boolean)
                                .map((item: string, idx: number) => {
                                  const isHdmi = /hdmi|vga|displayport|dvi/i.test(item);
                                  const isPower = /poder|alimentaci|energia|corriente|ac/i.test(item);
                                  const isNet = /red|ethernet|rj45|patch/i.test(item);
                                  const isUsb = /usb|hub|adaptador/i.test(item);

                                  let cat = 'Accesorio de Estación';
                                  let func = 'Conexión y operación de equipo';
                                  if (isHdmi) {
                                    cat = 'Cable de Video';
                                    func = 'Transmisión de señal a pantalla';
                                  } else if (isPower) {
                                    cat = 'Cable de Poder / Alimentación';
                                    func = 'Suministro eléctrico al equipo';
                                  } else if (isNet) {
                                    cat = 'Cable de Datos / Red';
                                    func = 'Conexión a LAN corporativa';
                                  } else if (isUsb) {
                                    cat = 'Conectividad / Adaptador';
                                    func = 'Enlace de periféricos';
                                  }

                                  return (
                                    <tr key={idx} className="hover:bg-[#EEF2F8] transition-colors">
                                      <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                                        <Plug className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                        <span>{item}</span>
                                      </td>
                                      <td className="py-2.5 px-4 text-[#1E3A8A] font-medium">{cat}</td>
                                      <td className="py-2.5 px-4 text-[#334155]">{func}</td>
                                      <td className="py-2.5 px-4 text-[#10B981] font-semibold">Asignado</td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 rounded-2xl bg-[#EEF2F8]/50 border border-[#CBD5E1] text-[#52607A] space-y-2">
                      <Plug className="w-10 h-10 mx-auto text-[#52607A]" />
                      <p className="text-xs font-bold text-[#334155]">Sin accesorios o cables independientes registrados</p>
                      <p className="text-[11px] text-[#52607A]">Esta estación no registra cables adicionales en la planilla de inventario.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB: MANTENIMIENTOS */}
              {activeTab === 'mantenimientos' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-1 border-b border-[#CBD5E1]">
                    <span className="text-xs text-[#334155] font-medium">
                      Historial y programación de intervenciones técnicas
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsMantenimientoModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Programar Mantenimiento</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {mantenimientos.map((m: any) => (
                      <div key={m.id} className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#141D3B]">{m.tipo}</span>
                            <Badge variant={m.estado === 'FINALIZADO' ? 'success' : 'warning'}>
                              {m.estado}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#334155]">{m.descripcion}</p>
                          <p className="text-[10px] text-[#52607A]">Técnico: {m.tecnico_responsable || 'Mantenimiento TI'}</p>
                        </div>
                        <span className="text-xs font-mono text-[#334155]">
                          {new Date(m.fecha_programada || m.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                    {mantenimientos.length === 0 && (
                      <div className="text-center py-8 text-[#52607A] text-xs font-medium">
                        No registra intervenciones técnicas pendientes ni correctivos.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: NOTAS / BITÁCORA */}
              {activeTab === 'notas' && (
                <div className="space-y-4">
                  {/* Form to add note */}
                  <form onSubmit={handleAddNota} className="flex gap-2">
                    <input
                      type="text"
                      value={nuevaNota}
                      onChange={(e) => setNuevaNota(e.target.value)}
                      placeholder="Escribir nota de soporte técnico o auditoría..."
                      className="flex-1 bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-4 py-2 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={addNotaMutation.isPending || !nuevaNota.trim()}
                      className="px-4 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-bold text-xs uppercase flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shadow-md"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Guardar</span>
                    </button>
                  </form>

                  {/* Notes list */}
                  <div className="space-y-2.5">
                    {notas.map((n: any) => (
                      <div key={n.id} className="p-3.5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#141D3B]">{n.autor}</span>
                          <span className="font-mono text-[#52607A]">
                            {new Date(n.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed">{n.nota}</p>
                      </div>
                    ))}
                    {notas.length === 0 && (
                      <div className="text-center py-8 text-[#52607A] text-xs font-medium">
                        Aún no se han agregado notas a la bitácora de este equipo.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {isEditModalOpen && (
        <EquipoModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          equipo={equipo}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['hojaDeVida', equipoId] });
          }}
        />
      )}

      {isMantenimientoModalOpen && (
        <MantenimientoModal
          isOpen={isMantenimientoModalOpen}
          onClose={() => setIsMantenimientoModalOpen(false)}
          initialEquipo={{
            origen: 'SEDE',
            id: equipoId,
            nombre: equipo.nombre_computo || `Equipo #${equipoId}`,
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['hojaDeVida', equipoId] });
            queryClient.invalidateQueries({ queryKey: ['mantenimientos'] });
          }}
        />
      )}
    </div>
  );
};
