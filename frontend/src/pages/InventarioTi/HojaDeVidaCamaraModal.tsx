import React, { useState } from 'react';
import {
  X,
  Camera,
  Video,
  HardDrive,
  Cpu,
  MapPin,
  Building2,
  Tag,
  Wifi,
  Activity,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  Edit,
  ShieldCheck,
  Server,
  Layers,
  Printer,
  Radio,
} from 'lucide-react';
import { Badge } from '../../components/Badge';

export interface CamaraDetalle {
  id: string | number;
  nombre: string;
  sede_nombre: string;
  sede_tipo?: string;
  zona: string;
  tipo_camara: string;
  resolucion: string;
  dvr_nombre: string;
  dvr_serial?: string;
  dvr_puertos?: string | number;
  total_camaras_circuito?: string | number;
  canal: number;
  ip_direccion: string;
  placa_sistemas?: string;
  placa_inventario?: string;
  modem?: string;
  anydesk_id?: string;
  estado: 'ONLINE' | 'MANTENIMIENTO' | 'OFFLINE';
  observaciones?: string;
  fecha_instalacion?: string;
  ultimo_mantenimiento?: string;
  ciudad?: string;
}

interface HojaDeVidaCamaraModalProps {
  camara: CamaraDetalle;
  onClose: () => void;
  onEdit?: (camara: CamaraDetalle) => void;
}

export const HojaDeVidaCamaraModal: React.FC<HojaDeVidaCamaraModalProps> = ({
  camara,
  onClose,
  onEdit,
}) => {
  const [activeTab, setActiveTab] = useState<'circuito' | 'ubicacion' | 'hardware' | 'bitacora'>('circuito');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const isOnline = camara.estado === 'ONLINE';
  const isMantenimiento = camara.estado === 'MANTENIMIENTO';

  return (
    <div className="fixed inset-0 z-50 bg-[#F4F6FB]/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-3xl border border-[#CBD5E1] bg-[#FFFFFF] shadow-2xl flex flex-col overflow-hidden animate-scaleIn">
        {/* Header Ficha Técnica 360 */}
        <div className="p-6 border-b border-[#CBD5E1] flex items-center justify-between bg-[#EEF2F8]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#1D4ED8] flex items-center justify-center font-bold text-xl shadow-inner">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-[#141D3B] tracking-tight">
                  Hoja de Vida de la Cámara
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    isOnline
                      ? 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30'
                      : isMantenimiento
                      ? 'bg-[#F8C901]/15 text-[#A16207] border-[#1E2956]/30'
                      : 'bg-[#DD1A2B]/15 text-[#B91C1C] border-[#EF4444]/30'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOnline ? 'bg-[#10B981] animate-ping' : isMantenimiento ? 'bg-[#F8C901]' : 'bg-[#DD1A2B]'
                    }`}
                  />
                  <span>{camara.estado}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#334155] font-medium mt-0.5">
                <span className="text-[#141D3B] font-bold">{camara.nombre}</span>
                <span>• Sede: <span className="text-[#1E3A8A] font-semibold">{camara.sede_nombre}</span></span>
                {camara.placa_sistemas && camara.placa_sistemas !== 'N/A' && (
                  <span>
                    • Placa Sist: <span className="font-mono text-[#1E3A8A] font-bold">{camara.placa_sistemas}</span>
                  </span>
                )}
                {camara.placa_inventario && camara.placa_inventario !== 'N/A' && (
                  <span>
                    • Placa Inv: <span className="font-mono text-[#334155] font-bold">{camara.placa_inventario}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(camara)}
                className="px-3 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#334155] hover:text-[#141D3B] hover:bg-[#CBD5E1] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-[#CBD5E1] bg-[#FFFFFF] flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'circuito', label: 'DVR & Conexión', icon: Server },
            { id: 'ubicacion', label: 'De Dónde Es (Sede & Zona)', icon: MapPin },
            { id: 'hardware', label: 'Placas & Ficha Técnica', icon: Camera },
            { id: 'bitacora', label: 'Bitácora & Estado', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[#1D4ED8] text-[#1D4ED8] font-black'
                    : 'border-transparent text-[#334155] hover:text-[#141D3B]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* TAB 1: DVR & CONEXIÓN */}
          {activeTab === 'circuito' && (
            <div className="space-y-5">
              {/* Highlight Card Grabador DVR */}
              <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                    <Server className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Grabador DVR / NVR al que está conectada</span>
                  </div>
                  <span className="text-xs bg-[#FFFFFF] border border-[#CBD5E1] px-2.5 py-0.5 rounded-full text-[#334155] font-mono">
                    Canal {camara.canal}
                  </span>
                </div>

                <div className="text-base font-black text-[#141D3B] font-mono">
                  {camara.dvr_nombre || 'NVR Dahua Central'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#CBD5E1]/60 text-xs">
                  <div>
                    <span className="text-[#334155] block text-[11px]">Canal Asignado:</span>
                    <span className="font-bold text-[#141D3B]">Canal {camara.canal} de {camara.dvr_puertos || '16 / 32'}</span>
                  </div>
                  <div>
                    <span className="text-[#334155] block text-[11px]">Cámaras en el Circuito:</span>
                    <span className="font-bold text-[#141D3B]">{camara.total_camaras_circuito || '4'} Cámaras Dahua</span>
                  </div>
                  <div>
                    <span className="text-[#334155] block text-[11px]">Módem / Router Enlace:</span>
                    <span className="font-bold text-[#141D3B]">{camara.modem || 'TP-LINK / Sagemcom'}</span>
                  </div>
                </div>
              </div>

              {/* IP & Enlace Remoto AnyDesk */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#334155] flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>Dirección IP / Puerto Stream</span>
                    </span>
                    <button
                      onClick={() => handleCopy(camara.ip_direccion, 'ip')}
                      className="text-[11px] text-[#1D4ED8] hover:text-[#1E3A8A] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'ip' ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'ip' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <div className="text-sm font-mono font-bold text-[#141D3B] bg-[#EEF2F8] px-3 py-2 rounded-xl border border-[#CBD5E1]">
                    {camara.ip_direccion}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#334155] flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>AnyDesk ID Acceso Remoto Circuito</span>
                    </span>
                    {camara.anydesk_id && camara.anydesk_id !== 'N/A' && (
                      <button
                        onClick={() => handleCopy(camara.anydesk_id!, 'anydesk')}
                        className="text-[11px] text-[#1D4ED8] hover:text-[#1E3A8A] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'anydesk' ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'anydesk' ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-mono font-bold text-[#1D4ED8] bg-[#EEF2F8] px-3 py-2 rounded-xl border border-[#CBD5E1]">
                    {camara.anydesk_id || 'Gestionado por LAN Central'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DE DÓNDE ES (UBICACIÓN & SEDE) */}
          {activeTab === 'ubicacion' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-1.5">
                  <span className="text-[10px] font-bold text-[#334155] uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Sede Corporativa / De Dónde Es</span>
                  </span>
                  <div className="text-base font-extrabold text-[#141D3B]">
                    {camara.sede_nombre}
                  </div>
                  <div className="text-xs text-[#334155]">
                    Ciudad: <strong className="text-[#141D3B]">{camara.ciudad || 'Bogotá D.C.'}</strong>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-1.5">
                  <span className="text-[10px] font-bold text-[#334155] uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Zona / Ubicación Física Exacta</span>
                  </span>
                  <div className="text-base font-extrabold text-[#141D3B]">
                    {camara.zona || 'Área General de Sede'}
                  </div>
                  <div className="text-xs text-[#334155]">
                    Punto de cobertura y vigilancia de seguridad
                  </div>
                </div>
              </div>

              {/* Plano / Detalle de Zona */}
              <div className="p-5 rounded-2xl bg-[#F4F6FB] border border-[#CBD5E1] space-y-2">
                <div className="text-xs font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  <span>Cobertura de Seguridad Asignada</span>
                </div>
                <p className="text-xs text-[#141D3B] leading-relaxed">
                  Esta cámara está asignada permanentemente a la zona <strong>{camara.zona}</strong> de la sede <strong>{camara.sede_nombre}</strong>. Proporciona evidencia visual continua al grabador <strong>{camara.dvr_nombre}</strong> en el <strong>Canal {camara.canal}</strong>.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: PLACAS & FICHA TÉCNICA */}
          {activeTab === 'hardware' && (
            <div className="space-y-5">
              {/* Placas de Inventario */}
              <div className="p-5 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A] flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Placas de Identificación Oficial</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[11px] text-[#334155] font-bold block">Placa de Sistemas TI:</span>
                    <span className="font-mono text-base font-black text-[#1E3A8A]">
                      {camara.placa_sistemas && camara.placa_sistemas !== 'N/A' ? camara.placa_sistemas : 'Sin placa asignada'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                    <span className="text-[11px] text-[#334155] font-bold block">Placa de Inventario Físico:</span>
                    <span className="font-mono text-base font-black text-[#334155]">
                      {camara.placa_inventario && camara.placa_inventario !== 'N/A' ? camara.placa_inventario : 'Sin placa asignada'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Especificaciones de Cámara */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                  <span className="text-[#334155] block text-[10px] uppercase font-bold">Tipo de Cámara</span>
                  <span className="font-extrabold text-[#141D3B]">{camara.tipo_camara}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                  <span className="text-[#334155] block text-[10px] uppercase font-bold">Resolución Óptica</span>
                  <span className="font-extrabold text-[#141D3B]">{camara.resolucion}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                  <span className="text-[#334155] block text-[10px] uppercase font-bold">Marca / Fabricante</span>
                  <span className="font-extrabold text-[#141D3B]">Dahua Technology</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-1">
                  <span className="text-[#334155] block text-[10px] uppercase font-bold">Protección</span>
                  <span className="font-extrabold text-[#141D3B]">IP67 Antivandálica</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BITÁCORA & ESTADO */}
          {activeTab === 'bitacora' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#334155] flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Diagnóstico del Canal CCTV</span>
                </span>
                <div className="flex items-center gap-3">
                  <Badge variant={isOnline ? 'success' : isMantenimiento ? 'warning' : 'danger'}>
                    {camara.estado}
                  </Badge>
                  <span className="text-xs text-[#334155]">
                    {isOnline
                      ? 'Señal continua de video transmitiendo al DVR central'
                      : isMantenimiento
                      ? 'En proceso de calibración o mantenimiento preventivo'
                      : 'Sin señal de video, revisar cableado UTP / BNC o fuente'}
                  </span>
                </div>
              </div>

              {/* Observaciones Técnicas */}
              <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-2">
                <span className="text-xs font-bold text-[#141D3B] block">
                  Observaciones Técnicas Registradas:
                </span>
                <p className="text-xs text-[#334155] bg-[#EEF2F8]/50 p-3 rounded-xl border border-[#CBD5E1] leading-relaxed">
                  {camara.observaciones || 'Cámara operativa en condiciones estándar de vigilancia.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1]">
                  <span className="text-[#334155] block text-[11px]">Fecha de Instalación:</span>
                  <span className="font-semibold text-[#141D3B]">{camara.fecha_instalacion || '2024-03-15'}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1]">
                  <span className="text-[#334155] block text-[11px]">Última Inspección Técnica:</span>
                  <span className="font-semibold text-[#141D3B]">{camara.ultimo_mantenimiento || '2026-08-10'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#EEF2F8] border-t border-[#CBD5E1] flex items-center justify-between text-xs">
          <div className="text-[#334155]">
            ID Sistema: <span className="font-mono text-[#141D3B]">{camara.id}</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#CBD5E1] text-[#141D3B] font-bold transition-colors cursor-pointer border border-[#CBD5E1]"
          >
            Cerrar Ficha
          </button>
        </div>
      </div>
    </div>
  );
};
