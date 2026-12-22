import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Store,
  ArrowLeft,
  Video,
  Monitor,
  HardDrive,
  Printer,
  Scale,
  DollarSign,
  Wifi,
  Tv,
  Zap,
  Plus,
  ShieldCheck,
  Radio,
  FileText,
  Send,
  Copy,
  Check,
  Cpu,
  Edit,
  Save,
  X,
  Layers,
  Wrench,
  Activity,
  Trash2,
  Keyboard,
  Mouse,
  User,
  MapPin,
  Tag,
  LayoutGrid,
  List,
} from 'lucide-react';
import { api } from '../../services/api';
import { Badge } from '../../components/Badge';
import { PdvModal } from './PdvModal';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { MantenimientoModal } from '../Mantenimiento/MantenimientoModal';

// Helper para extraer marca/modelo y placa de inventario en periféricos (ej. "HP-1105" => modelo: "HP", placa: "1105")
const parseDevicePlate = (val?: string | null) => {
  if (!val || val === 'N/A' || val.trim() === '' || val.toLowerCase() === 'null') {
    return { modelo: '', placa: '', hasDevice: false };
  }
  const clean = val.trim();
  const match = clean.match(/^(.+?)\s*[-–—]\s*([0-9A-Za-z]{3,})$/);
  if (match) {
    return {
      modelo: match[1].trim(),
      placa: match[2].trim(),
      hasDevice: true,
    };
  }
  return { modelo: clean, placa: '', hasDevice: true };
};

// Helper para extraer y separar Capacidad y Tipo de RAM
const parseRamInfo = (ramStr?: string | null) => {
  if (!ramStr || ramStr === 'N/A' || ramStr.trim() === '') {
    return { capacidad: 'N/A', tipo: 'N/A' };
  }
  const str = String(ramStr).trim();
  const ddrMatch = str.match(/(LPDDR\d|DDR\d|DDR)/i);
  const tipo = ddrMatch ? ddrMatch[0].toUpperCase() : 'DDR3 / DDR4';
  const capMatch = str.match(/(\d+\s*(?:GB|MB|TB))/i);
  const capacidad = capMatch ? capMatch[0].toUpperCase() : (str.replace(new RegExp(tipo, 'i'), '').trim() || str);
  return { capacidad, tipo };
};

// Helper para extraer y separar Capacidad y Tipo de Disco
const parseDiscoInfo = (discoStr?: string | null) => {
  if (!discoStr || discoStr === 'N/A' || discoStr.trim() === '') {
    return { capacidad: 'N/A', tipo: 'N/A' };
  }
  const str = String(discoStr).trim();
  const tipoMatch = str.match(/(SSD|HDD|NVME|M\.2)/i);
  const tipo = tipoMatch ? tipoMatch[0].toUpperCase() : 'SSD';
  const capMatch = str.match(/(\d+\s*(?:GB|TB|MB))/i);
  const capacidad = capMatch ? capMatch[0].toUpperCase() : (str.replace(new RegExp(tipo, 'i'), '').trim() || str);
  return { capacidad, tipo };
};

export const PdvDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  type PdvActiveTab = 'computador' | 'monitor' | 'impresora' | 'perifericos' | 'bascula_cajon' | 'cctv' | 'red_ups' | 'mantenimientos' | 'notas';
  const [activeTab, setActiveTab] = useState<PdvActiveTab>('computador');
  const [nuevaNota, setNuevaNota] = useState('');
  const [copiedAnydesk, setCopiedAnydesk] = useState(false);
  const [copiedPlaca, setCopiedPlaca] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isMantenimientoModalOpen, setIsMantenimientoModalOpen] = useState(false);
  const [editingMantenimiento, setEditingMantenimiento] = useState<any | null>(null);

  const copyPlate = (val: string, label: string) => {
    if (!val || val === 'N/A') return;
    navigator.clipboard.writeText(val);
    setCopiedPlaca(label);
    setTimeout(() => setCopiedPlaca(null), 2000);
  };

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/pdv/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pdvsList'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardKpis'] });
      navigate('/pdv');
    },
  });

  const { data: rawData, isLoading } = useQuery({
    queryKey: ['pdvDetail', id],
    queryFn: async () => {
      const res = await api.get(`/pdv/${id}`);
      return res.data;
    },
  });

  const pdv = rawData?.pdv || {};
  const notas: any[] = Array.isArray(rawData?.notas) ? rawData.notas : [];
  const mantenimientos: any[] = Array.isArray(rawData?.mantenimientos) ? rawData.mantenimientos : [];

  const addNotaMutation = useMutation({
    mutationFn: async (nota: string) => {
      await api.post(`/pdv/${id}/notas`, {
        nota,
        autor: 'Técnico Soporte TI',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pdvDetail', id] });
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

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 bg-[#EEF2F8] rounded-2xl w-1/3" />
        <div className="h-64 bg-neutral-900 rounded-3xl" />
      </div>
    );
  }

  const tecladoParsed = parseDevicePlate(pdv.teclado);
  const mouseParsed = parseDevicePlate(pdv.mouse);
  const impresoraParsed = parseDevicePlate(pdv.impresora);
  const monitorParsed = parseDevicePlate(pdv.monitor);

  // Lista de periféricos y dotación tecnológica real (solo lo que tiene el PDV)
  const allPossibleEquipment = [
    {
      id: 'pc',
      categoria: 'Cómputo POS',
      dispositivo: 'Computador Principal de Caja',
      modelo: pdv.pc_modelo || 'Terminal POS',
      placa: pdv.pc_placa && pdv.pc_placa !== 'N/A' ? pdv.pc_placa : '',
      detalle: `${pdv.procesador || 'Procesador POS'} • RAM: ${pdv.ram || '4 GB'} • ${pdv.disco || 'SSD'}`,
      anydesk: pdv.anydesk && pdv.anydesk !== 'N/A' ? pdv.anydesk : '',
      estado: 'Operativo',
      icon: Monitor,
      hasDevice: true,
    },
    {
      id: 'monitor',
      categoria: 'Pantalla',
      dispositivo: 'Monitor de Facturación',
      modelo: monitorParsed.hasDevice
        ? monitorParsed.modelo
        : pdv.pc_modelo?.toUpperCase().includes('AIO')
        ? 'Display Integrado AIO'
        : 'Monitor POS',
      placa: monitorParsed.placa || (pdv.monitor_placa && pdv.monitor_placa !== 'N/A' ? pdv.monitor_placa : ''),
      detalle: 'Display Mostrador de Caja para visualización de ventas',
      anydesk: '',
      estado: 'Operativo',
      icon: Monitor,
      hasDevice: true,
    },
    {
      id: 'teclado',
      categoria: 'Periférico POS',
      dispositivo: 'Teclado USB de Facturación',
      modelo: tecladoParsed.modelo || 'Teclado Estándar USB',
      placa: tecladoParsed.placa,
      detalle: 'Teclado alfanumérico para emisión y digitación de facturas',
      anydesk: '',
      estado: 'Operativo',
      icon: Keyboard,
      hasDevice: tecladoParsed.hasDevice,
    },
    {
      id: 'mouse',
      categoria: 'Periférico POS',
      dispositivo: 'Mouse Óptico de Caja',
      modelo: mouseParsed.modelo || 'Mouse Óptico USB',
      placa: mouseParsed.placa,
      detalle: 'Mouse óptico USB para punto de venta',
      anydesk: '',
      estado: 'Operativo',
      icon: Mouse,
      hasDevice: mouseParsed.hasDevice,
    },
    {
      id: 'impresora',
      categoria: 'Impresión POS',
      dispositivo: 'Impresora Térmica de Recibos',
      modelo: impresoraParsed.modelo || 'Impresora Térmica POS',
      placa: impresoraParsed.placa || (pdv.impresora_placa && pdv.impresora_placa !== 'N/A' ? pdv.impresora_placa : ''),
      detalle: 'Emisión de facturas electrónicas y vales de caja POS',
      anydesk: '',
      estado: 'Operativo',
      icon: Printer,
      hasDevice: impresoraParsed.hasDevice,
    },
    {
      id: 'bascula',
      categoria: 'Pesaje Comercial',
      dispositivo: 'Báscula Electrónica de Peso',
      modelo: pdv.bascula_peso,
      placa: pdv.bascula_placa && pdv.bascula_placa !== 'N/A' ? pdv.bascula_placa : '',
      detalle: 'Puerto Serial / Comunicación a Caja para pesaje en mostrador',
      anydesk: '',
      estado: 'Operativo',
      icon: Scale,
      hasDevice: pdv.bascula_peso && pdv.bascula_peso !== 'N/A' && pdv.bascula_peso.trim() !== '',
    },
    {
      id: 'cajon',
      categoria: 'Custodia Efectivo',
      dispositivo: 'Cajón Monedero',
      modelo: pdv.cajon_monedero,
      placa: '',
      detalle: 'Gaveta de Efectivo con apertura automática RJ11',
      anydesk: '',
      estado: 'Operativo',
      icon: DollarSign,
      hasDevice: pdv.cajon_monedero && pdv.cajon_monedero !== 'N/A' && pdv.cajon_monedero.trim() !== '',
    },
    {
      id: 'dvr',
      categoria: 'Seguridad CCTV',
      dispositivo: 'Grabador Digital de Video (DVR)',
      modelo: pdv.dvr,
      placa: pdv.dvr_placa && pdv.dvr_placa !== 'N/A' ? pdv.dvr_placa : '',
      detalle: `${pdv.camaras || 4} Cámaras HD instaladas para videovigilancia`,
      anydesk: '',
      estado: 'Operativo',
      icon: Video,
      hasDevice: pdv.dvr && pdv.dvr !== 'N/A' && pdv.dvr.trim() !== '',
    },
    {
      id: 'modem',
      categoria: 'Comunicaciones',
      dispositivo: 'Módem / Router de Conectividad',
      modelo: pdv.modem,
      placa: '',
      detalle: 'Conexión WAN para enlace a Servidores Centrales',
      anydesk: '',
      estado: 'Operativo',
      icon: Wifi,
      hasDevice: pdv.modem && pdv.modem !== 'N/A' && pdv.modem.trim() !== '',
    },
    {
      id: 'televisor',
      categoria: 'Multimedia',
      dispositivo: 'Pantalla / Televisor Menú Board',
      modelo: pdv.televisor,
      placa: '',
      detalle: 'Pantalla de Turnos y Menú Dinámico',
      anydesk: '',
      estado: 'Operativo',
      icon: Tv,
      hasDevice: pdv.televisor && pdv.televisor !== 'N/A' && pdv.televisor.trim() !== '',
    },
    {
      id: 'ups',
      categoria: 'Energía',
      dispositivo: 'Sistema de Respaldo UPS',
      modelo: pdv.ups,
      placa: '',
      detalle: 'Regulación de voltaje y batería de soporte ante cortes eléctricos',
      anydesk: '',
      estado: 'Operativo',
      icon: Zap,
      hasDevice: pdv.ups && pdv.ups !== 'N/A' && pdv.ups.trim() !== '',
    },
  ];

  // Filtramos estrictamente: "si no tiene, no lo pongas"
  const activeEquipment = allPossibleEquipment.filter((item) => item.hasDevice);

  // Periféricos específicos para la pestaña de Periféricos (excluyendo el PC central de caja)
  const perifericosPdv = activeEquipment.filter((item) => item.id !== 'pc');

  return (
    <div className="space-y-6">
      {/* Botón de regreso */}
      <div>
        <button
          onClick={() => navigate('/pdv')}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#334155] hover:text-[#1D4ED8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Lista de Puntos de Venta</span>
        </button>
      </div>

      {/* FICHA PRINCIPAL DEL PDV */}
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#CBD5E1] shadow-2xl overflow-hidden">
        {/* Header con Icono, Nombre, Subtítulo y Acciones */}
        <div className="p-6 border-b border-[#CBD5E1] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] flex items-center justify-center font-bold text-2xl shadow-xl shrink-0">
              <Store className="w-7 h-7 text-[#1D4ED8]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black text-[#141D3B] tracking-tight">
                  {pdv.pdv_nombre}
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EEF2F8] text-[#334155] font-semibold border border-[#CBD5E1]">
                  Punto de Venta POS
                </span>
                <Badge variant={pdv.estado === 'ACTIVO' ? 'success' : 'default'}>
                  {pdv.estado || 'Activo'}
                </Badge>
              </div>

              {/* Subtítulo dinámico */}
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#334155] font-semibold mt-1">
                {pdv.numero && (
                  <span>Código: <strong className="text-[#141D3B]">#{pdv.numero}</strong></span>
                )}
                {pdv.pc_modelo && pdv.pc_modelo !== 'N/A' && (
                  <span>• Modelo: <strong className="text-[#141D3B] font-medium">{pdv.pc_modelo}</strong></span>
                )}
                {pdv.pc_placa && pdv.pc_placa !== 'N/A' && (
                  <span>• Placa PC: <strong className="font-mono text-[#1D4ED8] font-bold">{pdv.pc_placa}</strong></span>
                )}
                {pdv.anydesk && pdv.anydesk !== 'N/A' && (
                  <span>• AnyDesk: <strong className="font-mono text-[#141D3B]">{pdv.anydesk}</strong></span>
                )}
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-[#6EA0FF]/20"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Editar Equipamiento</span>
            </button>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="p-2 rounded-xl text-[#334155] hover:text-[#B91C1C] hover:bg-[#DD1A2B]/10 transition-colors cursor-pointer border border-transparent hover:border-[#EF4444]/20"
              title="Eliminar punto de venta"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de Navegación por Pestañas Estrictas */}
        <div className="px-6 border-b border-[#CBD5E1] bg-[#FFFFFF]/60 flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'computador', label: 'Computador (Hardware)', icon: Monitor, badge: null },
            { id: 'monitor', label: 'Monitor', icon: Monitor, badge: monitorParsed.hasDevice ? 'Activo' : null },
            { id: 'impresora', label: 'Impresora POS', icon: Printer, badge: impresoraParsed.hasDevice ? 'Activa' : null },
            { id: 'perifericos', label: 'Periféricos', icon: Keyboard, badge: (tecladoParsed.hasDevice || mouseParsed.hasDevice) ? 'Activo' : null },
            { id: 'bascula_cajon', label: 'Báscula & Cajón', icon: Scale, badge: (pdv.bascula_peso || pdv.cajon_monedero) ? 'Activo' : null },
            { id: 'cctv', label: 'Seguridad CCTV & DVR', icon: Video, badge: pdv.dvr ? 'CCTV' : null },
            { id: 'red_ups', label: 'Módem & UPS', icon: Wifi, badge: null },
            { id: 'mantenimientos', label: 'Mantenimientos', icon: Wrench, badge: mantenimientos.length ? `${mantenimientos.length}` : null },
            { id: 'notas', label: 'Bitácora de Soporte', icon: FileText, badge: notas.length ? `${notas.length}` : null },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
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

        {/* Cuerpo de Contenido */}
        <div className="p-6 space-y-6">
          {/* PESTAÑA EXCLUSIVA 1: COMPUTADOR (HARDWARE PURO DE CAJA) */}
          {activeTab === 'computador' && (() => {
            const ramInfo = parseRamInfo(pdv.ram);
            const discoInfo = parseDiscoInfo(pdv.disco);
            return (
              <div className="space-y-6">
                {/* Tarjeta Principal del Computador */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4 shadow-sm">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#CBD5E1]">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8] shrink-0">
                        <Monitor className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-black text-[#141D3B]">{pdv.pc_modelo || 'Computador POS'}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFFFFF] text-[#1D4ED8] font-bold border border-[#CBD5E1]">
                            Equipo Principal de Caja
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] mt-0.5">
                          Terminal de punto de venta asignado a {pdv.pdv_nombre}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center gap-2 shadow-inner">
                        <div>
                          <span className="text-[10px] text-[#334155] uppercase block font-bold">Placa PC</span>
                          <span className="font-mono text-sm font-bold text-[#1D4ED8]">
                            {pdv.pc_placa && pdv.pc_placa !== 'N/A' ? pdv.pc_placa : 'Sin Placa'}
                          </span>
                        </div>
                        {pdv.pc_placa && pdv.pc_placa !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => copyPlate(pdv.pc_placa, 'placa_pc')}
                            className="p-1 rounded text-[#334155] hover:text-white transition-colors cursor-pointer"
                            title="Copiar Placa"
                          >
                            {copiedPlaca === 'placa_pc' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      <div className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center gap-2 shadow-inner">
                        <div>
                          <span className="text-[10px] text-[#334155] uppercase block font-bold">AnyDesk ID</span>
                          <span className="font-mono text-sm font-bold text-[#141D3B]">
                            {pdv.anydesk && pdv.anydesk !== 'N/A' ? pdv.anydesk : 'N/A'}
                          </span>
                        </div>
                        {pdv.anydesk && pdv.anydesk !== 'N/A' && (
                          <button
                            type="button"
                            onClick={() => copyPlate(pdv.anydesk, 'anydesk')}
                            className="p-1 rounded text-[#334155] hover:text-white transition-colors cursor-pointer"
                            title="Copiar AnyDesk"
                          >
                            {copiedPlaca === 'anydesk' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Todo lo que tiene el computador: Procesador, RAM Tipo, RAM Capacidad, Disco Tipo, Disco Capacidad */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-[#1D4ED8]" />
                        <span>Especificaciones de Hardware Integradas en el Computador</span>
                      </span>
                      <span className="text-[10px] text-[#52607A] font-medium">Arquitectura POS de Punto de Venta</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                      {/* 1. CPU */}
                      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Cpu className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Procesador (CPU)</span>
                            </span>
                          </div>
                          <p className="text-sm font-black text-[#141D3B] mt-1.5 line-clamp-2" title={pdv.procesador}>
                            {pdv.procesador || 'Intel / AMD POS'}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Cerebro de Facturación</p>
                      </div>

                      {/* 2. TIPO DE RAM (¡COLUMNA/TARJETA EXPLÍCITA!) */}
                      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#1D4ED8]/40 space-y-2 flex flex-col justify-between shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-12 h-12 bg-[#DD1A2B]/10 rounded-bl-full pointer-events-none" />
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Tipo de RAM</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEF2F8] text-[#1D4ED8] font-bold border border-[#CBD5E1]">
                              Tecnología
                            </span>
                          </div>
                          <p className="text-base font-black text-[#1E3A8A] mt-1.5">
                            {ramInfo.tipo}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Generación de Bus</p>
                      </div>

                      {/* 3. CAPACIDAD DE RAM */}
                      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-[#10B981]" />
                              <span>Capacidad RAM</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEF2F8] text-[#10B981] font-bold border border-[#CBD5E1]">
                              Memoria
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {ramInfo.capacidad}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Memoria Volátil</p>
                      </div>

                      {/* 4. TIPO DE DISCO */}
                      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <HardDrive className="w-3.5 h-3.5 text-[#A16207]" />
                              <span>Tipo de Disco</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEF2F8] text-[#A16207] font-bold border border-[#CBD5E1]">
                              Tecnología
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {discoInfo.tipo}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Unidad de Almacenamiento</p>
                      </div>

                      {/* 5. CAPACIDAD DE DISCO */}
                      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2 flex flex-col justify-between shadow-sm">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-[#334155] uppercase font-bold flex items-center gap-1">
                              <HardDrive className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Capacidad Disco</span>
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEF2F8] text-[#334155] font-bold border border-[#CBD5E1]">
                              Espacio
                            </span>
                          </div>
                          <p className="text-base font-black text-[#141D3B] mt-1.5">
                            {discoInfo.capacidad}
                          </p>
                        </div>
                        <p className="text-[10px] text-[#334155] pt-1.5 border-t border-[#CBD5E1]/60">Almacenamiento Local</p>
                      </div>
                    </div>
                  </div>

                  {/* Ficha Técnica Oficial del POS */}
                  <div>
                    <h4 className="text-xs font-bold text-[#334155] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Ficha Técnica Oficial del Terminal POS</span>
                    </h4>
                    <div className="rounded-2xl border border-[#CBD5E1] overflow-hidden bg-[#FFFFFF]/80 shadow-sm">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="bg-[#FFFFFF] text-[#334155] border-b border-[#CBD5E1] uppercase text-[10px] font-bold">
                            <th className="py-2.5 px-4">Componente</th>
                            <th className="py-2.5 px-4">Tipo / Tecnología</th>
                            <th className="py-2.5 px-4">Capacidad / Valor</th>
                            <th className="py-2.5 px-4">Función en Caja</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#CBD5E1] text-[#141D3B]">
                          <tr className="hover:bg-[#EEF2F8] transition-colors">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Cpu className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Procesador (CPU)</span>
                            </td>
                            <td className="py-2.5 px-4 text-[#334155]">Cálculo POS</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{pdv.procesador || 'Intel / AMD'}</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Cerebro de Facturación</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors bg-[#EEF2F8]/30">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Layers className="w-3.5 h-3.5 text-[#1E3A8A]" />
                              <span>Memoria RAM</span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1E3A8A]">
                              <span className="px-2 py-0.5 rounded bg-[#EEF2F8] border border-[#1D4ED8]/40 text-[#1D4ED8]">
                                {ramInfo.tipo}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{ramInfo.capacidad}</td>
                            <td className="py-2.5 px-4 text-[#1E3A8A] font-semibold">Memoria de Ejecución POS</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <HardDrive className="w-3.5 h-3.5 text-[#A16207]" />
                              <span>Almacenamiento (Disco)</span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#A16207]">
                              <span className="px-2 py-0.5 rounded bg-[#EEF2F8] border border-[#CBD5E1]">
                                {discoInfo.tipo}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#141D3B]">{discoInfo.capacidad}</td>
                            <td className="py-2.5 px-4 text-[#334155] font-semibold">Base de Datos Local</td>
                          </tr>
                          <tr className="hover:bg-[#EEF2F8] transition-colors bg-[#EEF2F8]/30">
                            <td className="py-2.5 px-4 font-bold flex items-center gap-2">
                              <Monitor className="w-3.5 h-3.5 text-[#334155]" />
                              <span>Placa de Inventario</span>
                            </td>
                            <td className="py-2.5 px-4 text-[#334155]">Identificación</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1D4ED8]">{pdv.pc_placa || 'Sin Placa'}</td>
                            <td className="py-2.5 px-4 text-[#10B981] font-semibold">Activo Fijo</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* PESTAÑA EXCLUSIVA: PERIFÉRICOS DE ENTRADA (TECLADO & MOUSE) */}
          {activeTab === 'perifericos' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Teclado */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3 shadow-sm">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Keyboard className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Teclado USB de Facturación</h4>
                      <p className="text-xs text-[#334155]">Digitación de comandas y ventas</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase font-bold">Modelo / Referencia</span>
                      <p className="text-sm font-bold text-[#141D3B]">{pdv.teclado || 'Teclado Estándar USB'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de Inventario</span>
                      <p className="text-sm font-mono font-bold text-[#1D4ED8]">{tecladoParsed.placa || 'Sin Placa'}</p>
                    </div>
                  </div>
                </div>

                {/* Mouse */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3 shadow-sm">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Mouse className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Mouse Óptico de Caja</h4>
                      <p className="text-xs text-[#334155]">Navegación en el software POS</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase font-bold">Modelo / Referencia</span>
                      <p className="text-sm font-bold text-[#141D3B]">{pdv.mouse || 'Mouse Óptico USB'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de Inventario</span>
                      <p className="text-sm font-mono font-bold text-[#1D4ED8]">{mouseParsed.placa || 'Sin Placa'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA EXCLUSIVA 2: MONITOR */}
          {activeTab === 'monitor' && (
            <div className="space-y-6">
              <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Monitor className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-[#141D3B]">Monitor de Facturación</h3>
                      <p className="text-xs text-[#334155]">Pantalla conectada a la caja registradora</p>
                    </div>
                  </div>
                  <Badge variant="info">Display Activo</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Modelo / Tipo de Pantalla</span>
                    <p className="text-sm font-bold text-[#141D3B]">{pdv.monitor || 'Display Integrado POS'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de Inventario</span>
                    <p className="text-base font-mono font-bold text-[#1D4ED8]">
                      {monitorParsed.placa || (pdv.monitor_placa && pdv.monitor_placa !== 'N/A' ? pdv.monitor_placa : 'N/A')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA EXCLUSIVA 3: IMPRESORA POS */}
          {activeTab === 'impresora' && (
            <div className="space-y-6">
              <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Printer className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-[#141D3B]">Impresora Térmica de Recibos</h3>
                      <p className="text-xs text-[#334155]">Emisión de tirillas, facturas electrónicas y comandas</p>
                    </div>
                  </div>
                  <Badge variant="success">Asignada al PDV</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Modelo / Marca</span>
                    <p className="text-sm font-bold text-[#141D3B]">{pdv.impresora || 'Impresora Térmica POS'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Placa de Inventario</span>
                    <p className="text-base font-mono font-bold text-[#1D4ED8]">
                      {impresoraParsed.placa || (pdv.impresora_placa && pdv.impresora_placa !== 'N/A' ? pdv.impresora_placa : 'N/A')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA EXCLUSIVA 4: BÁSCULA & CAJÓN */}
          {activeTab === 'bascula_cajon' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Báscula */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Scale className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Báscula de Peso Comercial</h4>
                      <p className="text-xs text-[#334155]">Pesaje de pollo en mostrador</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase">Referencia Registrada</span>
                      <p className="text-sm font-bold text-[#141D3B]">{pdv.bascula_peso || 'No registrada'}</p>
                    </div>
                  </div>
                </div>

                {/* Cajón Monedero */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Cajón Monedero</h4>
                      <p className="text-xs text-[#334155]">Apertura automática con impresora</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                      <span className="text-[10px] text-[#334155] uppercase">Referencia Registrada</span>
                      <p className="text-sm font-bold text-[#141D3B]">{pdv.cajon_monedero || 'No registrado'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA EXCLUSIVA 5: SEGURIDAD CCTV & DVR */}
          {activeTab === 'cctv' && (
            <div className="space-y-6">
              <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[#CBD5E1]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Video className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-[#141D3B]">Circuito Cerrado de Televisión (CCTV)</h3>
                      <p className="text-xs text-[#334155]">Videovigilancia del Punto de Venta</p>
                    </div>
                  </div>
                  <Badge variant="info">{pdv.camaras || 'CCTV Activo'}</Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Grabador Digital (DVR / NVR)</span>
                    <p className="text-sm font-bold text-[#141D3B]">{pdv.dvr || 'Sin DVR asignado'}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase font-bold">Total Cámaras Conectadas</span>
                    <p className="text-sm font-bold text-[#1E3A8A]">{pdv.camaras || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PESTAÑA EXCLUSIVA 6: RED & UPS */}
          {activeTab === 'red_ups' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Módem */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Wifi className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Módem & Enlace de Datos</h4>
                      <p className="text-xs text-[#334155]">Conectividad a la red corporativa</p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase">Proveedor y Equipo</span>
                    <p className="text-sm font-bold text-[#141D3B]">{pdv.modem || 'Sin Módem dedicado'}</p>
                  </div>
                </div>

                {/* UPS */}
                <div className="p-6 rounded-3xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#CBD5E1]">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#141D3B]">Sistema de Respaldo UPS</h4>
                      <p className="text-xs text-[#334155]">Protección eléctrica de caja y POS</p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[10px] text-[#334155] uppercase">Referencia UPS</span>
                    <p className="text-sm font-bold text-[#141D3B]">{pdv.ups || 'Conexión eléctrica directa'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}


          {/* TAB 3: MANTENIMIENTOS */}
          {activeTab === 'mantenimientos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-[#CBD5E1]">
                <span className="text-xs text-[#334155] font-medium">
                  Historial y programación de intervenciones técnicas del PDV
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMantenimiento(null);
                    setIsMantenimientoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Programar Mantenimiento</span>
                </button>
              </div>

              <div className="space-y-3">
                {mantenimientos.map((m: any) => (
                  <div key={m.id} className="p-4 rounded-2xl bg-[#EEF2F8]/40 border border-[#CBD5E1] flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#141D3B]">{m.tipo}</span>
                        <Badge variant={m.estado === 'FINALIZADO' ? 'success' : m.estado === 'EN_PROCESO' ? 'info' : 'warning'}>
                          {m.estado}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#334155]">{m.descripcion}</p>
                      <p className="text-[10px] text-[#52607A]">Técnico: {m.tecnico_responsable || 'Soporte TI'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-[#334155]">
                        {m.fecha_programada ? new Date(m.fecha_programada).toLocaleDateString() : 'Por agendar'}
                      </span>
                      <button
                        onClick={() => {
                          setEditingMantenimiento(m);
                          setIsMantenimientoModalOpen(true);
                        }}
                        className="p-1 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] border border-[#CBD5E1] transition-colors cursor-pointer"
                        title="Editar mantenimiento"
                      >
                        <Edit className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {mantenimientos.length === 0 && (
                  <div className="text-center py-8 text-[#52607A] text-xs font-medium">
                    No registra intervenciones técnicas ni mantenimientos pendientes para este Punto de Venta.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: BITÁCORA DE SOPORTE */}
          {activeTab === 'notas' && (
            <div className="space-y-4">
              <form onSubmit={handleAddNota} className="flex gap-2">
                <input
                  type="text"
                  value={nuevaNota}
                  onChange={(e) => setNuevaNota(e.target.value)}
                  placeholder="Escribir novedad técnica, mantenimiento o cambio de periférico..."
                  className="flex-1 bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-4 py-2 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  disabled={addNotaMutation.isPending || !nuevaNota.trim()}
                  className="px-4 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-bold text-xs uppercase flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-[#6EA0FF]/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Guardar</span>
                </button>
              </form>

              <div className="space-y-2.5">
                {notas.map((n: any) => (
                  <div key={n.id} className="p-3.5 rounded-2xl bg-[#EEF2F8]/40 border border-[#CBD5E1] space-y-1">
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
                    Aún no se han agregado notas a la bitácora de este Punto de Venta.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modales */}
      {isEditModalOpen && (
        <PdvModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          pdv={pdv}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['pdvDetail', id] });
          }}
        />
      )}

      {isDeleteModalOpen && (
        <ConfirmDeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={() => deleteMutation.mutate()}
          title="Eliminar Punto de Venta"
          description="¿Estás seguro de que deseas eliminar permanentemente este Punto de Venta? Se eliminarán también todas sus notas de bitácora y registros asociados."
          itemName={`${pdv.pdv_nombre} (PDV N° ${pdv.numero || pdv.id})`}
          isLoading={deleteMutation.isPending}
        />
      )}

      {isMantenimientoModalOpen && (
        <MantenimientoModal
          isOpen={isMantenimientoModalOpen}
          onClose={() => {
            setIsMantenimientoModalOpen(false);
            setEditingMantenimiento(null);
          }}
          mantenimiento={editingMantenimiento}
          initialEquipo={{
            origen: 'PDV',
            id: Number(id),
            nombre: pdv.pdv_nombre || `PDV N° ${pdv.numero || id}`,
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['pdvDetail', id] });
            queryClient.invalidateQueries({ queryKey: ['mantenimientos'] });
          }}
        />
      )}
    </div>
  );
};

export default PdvDetail;
