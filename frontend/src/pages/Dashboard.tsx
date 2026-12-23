import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Laptop,
  Video,
  HardDrive,
  Activity,
  ArrowUpRight,
  Printer,
  Scale,
  DollarSign,
  Cpu,
  Headset,
  ExternalLink,
  Table as TableIcon,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/api';
import { ticketsApi } from '../services/ticketsApi';
import { StatCard } from '../components/StatCard';
import { BrandLogo } from '../components/BrandLogo';
import {
  EstadoTicketBadge,
  PrioridadTicketBadge,
  formatFechaHora,
  formatMinutos,
} from '../components/Tickets/TicketBadges';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [showTiposTable, setShowTiposTable] = useState(false);
  const [showDiscosTable, setShowDiscosTable] = useState(false);

  const { data: kpis } = useQuery({
    queryKey: ['dashboardKpis'],
    queryFn: async () => {
      const res = await api.get('/inventario-ti/dashboard-kpis');
      return res.data;
    },
  });

  const { data: pdvs } = useQuery({
    queryKey: ['pdvListDashboard'],
    queryFn: async () => {
      const res = await api.get('/pdv');
      return res.data;
    },
  });

  const { data: ticketKpis } = useQuery({
    queryKey: ['ticketsKpisDashboard'],
    queryFn: ticketsApi.getKpis,
  });

  const totalSedesEquipos = Number(kpis?.modulos?.find((m: any) => m.modulo.includes('Sedes'))?.total ?? 0);
  const totalPdvs = Array.isArray(pdvs)
    ? pdvs.length
    : Number(kpis?.modulos?.find((m: any) => m.modulo.includes('PDV'))?.total ?? 0);
  const pdvStats = kpis?.pdv_stats || {};
  const dvrCount = Number(pdvStats.pdvs_con_dvr ?? 0);
  const dvrPct = totalPdvs > 0 ? Math.round((dvrCount / totalPdvs) * 100) : 0;

  const discosRaw: any[] = Array.isArray(kpis?.discos) ? kpis.discos : [];
  const ssdCount = discosRaw
    .filter((d: any) => /ssd|nvme|m\.2/i.test(String(d.tipo || '')))
    .reduce((acc: number, d: any) => acc + parseInt(d.total, 10), 0);
  const totalDiscosKpi = discosRaw.reduce((acc: number, d: any) => acc + parseInt(d.total, 10), 0);
  const ssdPct = totalDiscosKpi > 0 ? Number(((ssdCount / totalDiscosKpi) * 100).toFixed(1)) : 0;

  // Paleta accesible para daltonismo sobre fondo claro armonizada con identidad FIA
  const brandPalette = ['#1E2956', '#DD1A2B', '#D97706', '#047857', '#2563EB'];
  const tiposData = (kpis?.tipos || []).slice(0, 5).map((t: any, idx: number) => ({
    name: t.nombre,
    value: parseInt(t.total, 10),
    color: brandPalette[idx % brandPalette.length],
  }));

  const discosData = discosRaw.map((d: any) => ({
    name: d.tipo,
    value: parseInt(d.total, 10),
    color: /ssd|nvme|m\.2/i.test(String(d.tipo || '')) ? '#1E2956' : '#D97706',
  }));

  const totalTipos = tiposData.reduce((acc: number, item: any) => acc + (item.value || 0), 0);
  const totalDiscos = discosData.reduce((acc: number, item: any) => acc + (item.value || 0), 0);

  return (
    <div className="space-y-6">
      {/* Banner Corporativo FIA 2D Plano (Modo Claro) */}
      <section
        aria-label="Resumen principal de Sistemas TI"
        className="rounded-2xl overflow-hidden border border-[#CBD5E1] bg-[#FFFFFF]"
      >
        <div className="h-1.5 w-full flex" aria-hidden="true">
          <div className="flex-1 bg-[#DD1A2B]" />
          <div className="w-32 bg-[#F8C901]" />
          <div className="flex-1 bg-[#EEF2F8]" />
        </div>

        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <BrandLogo size="md" className="hidden sm:inline-flex mt-1" />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E2956] text-xs font-bold uppercase tracking-wider">
                <Activity className="w-3.5 h-3.5 text-[#DD1A2B]" aria-hidden="true" />
                <span>FIA • Pollo Fiesta S.A.</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#141D3B]">
                Suite de Sistemas TI &amp; Puntos de Venta
              </h1>
              <p className="text-sm text-[#334155] max-w-2xl font-medium">
                Control centralizado del parque de cómputo en Sedes (<span className="tabular-nums font-bold text-[#141D3B]">{totalSedesEquipos}</span> estaciones), <span className="tabular-nums font-bold text-[#141D3B]">{totalPdvs}</span> Puntos de Venta y Mesa de Ayuda con trazabilidad completa.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/mesa-ayuda')}
              className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-extrabold text-xs uppercase flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Headset className="w-4 h-4 text-white" aria-hidden="true" />
              <span>Mesa de Ayuda</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/inventario-ti')}
              className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#141D3B] font-extrabold text-xs uppercase flex items-center gap-2 border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer"
            >
              <Laptop className="w-4 h-4 text-[#1E2956]" aria-hidden="true" />
              <span>Ver Sedes TI</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/pdv')}
              className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#141D3B] font-extrabold text-xs uppercase flex items-center gap-2 border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 text-[#1E2956]" aria-hidden="true" />
              <span>Ver PDVs</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main KPI Stat Cards */}
      <section aria-label="Indicadores principales" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Estaciones en Sedes TI"
          value={String(totalSedesEquipos)}
          description="Puestos de cómputo activos"
          icon={Laptop}
          trend={{ value: 100, isPositive: true }}
          onClick={() => navigate('/inventario-ti')}
          ariaLabel="Ver estaciones en Sedes TI"
        />
        <StatCard
          title="Puntos de Venta (PDV)"
          value={String(totalPdvs)}
          description="Tiendas con caja POS"
          icon={Store}
          trend={{ value: 100, isPositive: true }}
          onClick={() => navigate('/pdv')}
          ariaLabel="Ver Puntos de Venta (PDV)"
        />
        <StatCard
          title="Circuito CCTV en PDV"
          value={`${dvrCount} / ${totalPdvs}`}
          description="Tiendas con DVR Dahua activo"
          icon={Video}
          trend={{ value: dvrPct, isPositive: dvrPct >= 50 }}
          onClick={() => navigate('/cctv')}
          ariaLabel="Ver circuitos CCTV en PDV"
        />
        <StatCard
          title="Almacenamiento Rápido"
          value={`${ssdPct}%`}
          description={`${ssdCount} de ${totalDiscosKpi} equipos con SSD`}
          icon={HardDrive}
          trend={{ value: Math.round(ssdPct), isPositive: ssdPct >= 50 }}
          onClick={() => navigate('/inventario-ti?disco=SSD')}
          ariaLabel="Ver equipos con almacenamiento SSD en Sedes TI"
        />
      </section>

      {/* Secondary POS Dotación Metrics */}
      <section aria-label="Dotación de puntos de venta" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/pdv?filter=impresora')}
          className="text-left p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
        >
          <div className="p-2.5 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E2956]" aria-hidden="true">
            <Printer className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#334155] font-medium truncate">Impresoras POS</p>
            <p className="text-lg font-black text-[#141D3B] tabular-nums">{Number(pdvStats.pdvs_con_impresora ?? 0)} Tiendas</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/pdv?filter=bascula')}
          className="text-left p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
        >
          <div className="p-2.5 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E2956]" aria-hidden="true">
            <Scale className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#334155] font-medium truncate">Básculas de Pesaje</p>
            <p className="text-lg font-black text-[#141D3B] tabular-nums">{Number(pdvStats.pdvs_con_bascula ?? 0)} Tiendas</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/pdv?filter=cajon')}
          className="text-left p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
        >
          <div className="p-2.5 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E2956]" aria-hidden="true">
            <DollarSign className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#334155] font-medium truncate">Cajones Monederos</p>
            <p className="text-lg font-black text-[#141D3B] tabular-nums">{Number(pdvStats.pdvs_con_cajon ?? 0)} Tiendas</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/pdv?filter=anydesk')}
          className="text-left p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
        >
          <div className="p-2.5 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E2956]" aria-hidden="true">
            <Cpu className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#334155] font-medium truncate">AnyDesk Remoto</p>
            <p className="text-lg font-black text-[#141D3B] tabular-nums">{Number(pdvStats.pdvs_con_anydesk ?? 0)} Tiendas</p>
          </div>
        </button>
      </section>

      {/* Charts Section */}
      <section aria-label="Gráficos de inventario" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Distribución por Tipo de Computador */}
        <figure className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#141D3B]">
                Distribución por Tipo de Computador en Sedes
              </h2>
              <figcaption className="text-xs text-[#334155] font-medium mt-0.5">
                Clasificación de las {totalSedesEquipos} estaciones de trabajo; predominan los equipos {tiposData[0]?.name || 'ALL IN ONE'}.
              </figcaption>
            </div>
            <button
              type="button"
              onClick={() => setShowTiposTable((v) => !v)}
              aria-expanded={showTiposTable}
              className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[11px] font-bold text-[#141D3B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <TableIcon className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
              <span>{showTiposTable ? 'Ocultar tabla' : 'Ver tabla de datos'}</span>
            </button>
          </div>

          <div
            className="h-64"
            role="img"
            aria-label={`Gráfico de barras de distribución por tipo de computador: ${tiposData.map((d: any) => `${d.name} ${d.value}`).join(', ')}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tiposData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#CBD5E1" tick={{ fill: '#334155', fontSize: 11 }} tickLine={false} />
                <YAxis stroke="#CBD5E1" tick={{ fill: '#334155', fontSize: 11 }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#141D3B',
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {tiposData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {showTiposTable && (
            <div className="overflow-x-auto border border-[#CBD5E1] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <caption className="sr-only">Tabla de distribución por tipo de computador en sedes</caption>
                <thead className="bg-[#EEF2F8] border-b border-[#CBD5E1]">
                  <tr className="text-[11px] font-bold uppercase text-[#141D3B]">
                    <th scope="col" className="py-2 px-3">Tipo de Equipo</th>
                    <th scope="col" className="py-2 px-3 text-right">Cantidad</th>
                    <th scope="col" className="py-2 px-3 text-right">Participación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {tiposData.map((item: any) => (
                    <tr key={item.name}>
                      <td className="py-2 px-3 font-semibold text-[#141D3B] flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} aria-hidden="true" />
                        <span>{item.name}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums text-[#141D3B]">{item.value}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-[#334155]">
                        {totalTipos > 0 ? `${((item.value / totalTipos) * 100).toFixed(1)}%` : '0%'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </figure>

        {/* Cobertura Discos SSD vs HDD */}
        <figure className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-4 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-[#141D3B]">
                Tecnología de Almacenamiento
              </h2>
              <figcaption className="text-xs text-[#334155] font-medium mt-0.5">
                Proporción de unidades SSD de alta velocidad frente a HDD.
              </figcaption>
            </div>
            <button
              type="button"
              onClick={() => setShowDiscosTable((v) => !v)}
              aria-expanded={showDiscosTable}
              className="px-2.5 py-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[11px] font-bold text-[#141D3B] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <TableIcon className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
              <span>{showDiscosTable ? 'Ocultar' : 'Tabla'}</span>
            </button>
          </div>

          <div
            className="h-44 flex items-center justify-center"
            role="img"
            aria-label={`Gráfico circular de almacenamiento: ${discosData.map((d: any) => `${d.name} ${d.value}`).join(', ')}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={discosData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={4}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  dataKey="value"
                >
                  {discosData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#141D3B',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#CBD5E1]">
            {discosData.map((d: any) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} aria-hidden="true" />
                <span className="text-[#334155] font-semibold">{d.name}:</span>
                <span className="font-bold text-[#141D3B] tabular-nums">{d.value}</span>
              </div>
            ))}
          </div>

          {showDiscosTable && (
            <div className="overflow-x-auto border border-[#CBD5E1] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <caption className="sr-only">Tabla de tecnología de almacenamiento SSD vs HDD</caption>
                <thead className="bg-[#EEF2F8] border-b border-[#CBD5E1]">
                  <tr className="text-[11px] font-bold uppercase text-[#141D3B]">
                    <th scope="col" className="py-2 px-3">Tipo</th>
                    <th scope="col" className="py-2 px-3 text-right">Equipos</th>
                    <th scope="col" className="py-2 px-3 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {discosData.map((d: any) => (
                    <tr key={d.name}>
                      <td className="py-2 px-3 font-semibold text-[#141D3B]">{d.name}</td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums text-[#141D3B]">{d.value}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-[#334155]">
                        {totalDiscos > 0 ? `${((d.value / totalDiscos) * 100).toFixed(1)}%` : '0%'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </figure>
      </section>

      {/* Mesa de Ayuda & Solicitudes en Tiempo Real (Diseño 2D plano) */}
      <section aria-label="Mesa de Ayuda y Solicitudes" className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-black text-[#141D3B] flex items-center gap-2">
              <Headset className="w-4 h-4 text-[#DD1A2B]" aria-hidden="true" />
              <span>Mesa de Ayuda &amp; Solicitudes en Tiempo Real</span>
            </h2>
            <p className="text-xs text-[#334155] font-medium mt-0.5">
              Seguimiento operativo de tickets de soporte técnico y tiempos de atención.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/solicitudes')}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-xs font-bold text-[#141D3B] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
              <span>Portal Solicitudes</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/mesa-ayuda')}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Ir a Mesa de Ayuda</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => navigate('/mesa-ayuda?tab=ACTIVOS')}
            className="text-left p-3.5 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
          >
            <p className="text-[11px] font-bold uppercase text-[#334155]">Tickets Abiertos</p>
            <p className="text-xl font-black text-[#141D3B] mt-1 tabular-nums">
              {ticketKpis?.resumen?.abiertos_total ?? 0}
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/mesa-ayuda?tab=SIN_ASIGNAR')}
            className="text-left p-3.5 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
          >
            <p className="text-[11px] font-bold uppercase text-[#334155]">Sin Asignar</p>
            <p className="text-xl font-black text-[#A16207] mt-1 tabular-nums">
              {ticketKpis?.resumen?.sin_asignar ?? 0}
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/mesa-ayuda?tab=ACTIVOS&prioridad=CRITICA')}
            className="text-left p-3.5 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
          >
            <p className="text-[11px] font-bold uppercase text-[#334155]">Críticos Abiertos</p>
            <p className="text-xl font-black text-[#B91C1C] mt-1 tabular-nums">
              {ticketKpis?.resumen?.criticos_abiertos ?? 0}
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/mesa-ayuda')}
            className="text-left p-3.5 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] hover:border-[#1E2956] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
          >
            <p className="text-[11px] font-bold uppercase text-[#334155]">1ª Respuesta Prom.</p>
            <p className="text-xl font-black text-[#047857] mt-1 tabular-nums">
              {formatMinutos(ticketKpis?.resumen?.promedio_primera_respuesta_min)}
            </p>
          </button>
        </div>

        <div className="overflow-x-auto border border-[#CBD5E1] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <caption className="sr-only">Listado de solicitudes recientes de mesa de ayuda</caption>
            <thead className="bg-[#EEF2F8] border-b border-[#CBD5E1]">
              <tr className="text-[11px] font-bold uppercase text-[#141D3B]">
                <th scope="col" className="py-2.5 px-3.5">Código</th>
                <th scope="col" className="py-2.5 px-3.5">Asunto</th>
                <th scope="col" className="py-2.5 px-3.5">Solicitante / Sede</th>
                <th scope="col" className="py-2.5 px-3.5">Prioridad</th>
                <th scope="col" className="py-2.5 px-3.5">Estado</th>
                <th scope="col" className="py-2.5 px-3.5">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {!ticketKpis?.recientes || ticketKpis.recientes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#52607A]">
                    Sin solicitudes registradas aún.
                  </td>
                </tr>
              ) : (
                ticketKpis.recientes.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-[#F4F6FB] transition-colors"
                  >
                    <td className="py-2.5 px-3.5 font-mono font-bold whitespace-nowrap">
                      <Link
                        to={`/mesa-ayuda/${t.id}`}
                        className="text-[#1E2956] hover:text-[#DD1A2B] hover:underline focus-visible:outline-none"
                      >
                        {t.codigo}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3.5 font-semibold text-[#141D3B] max-w-xs truncate">
                      {t.asunto}
                    </td>
                    <td className="py-2.5 px-3.5 text-[#334155] whitespace-nowrap">
                      {t.solicitante_nombre}
                      {t.sede_nombre ? ` • ${t.sede_nombre}` : ''}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <PrioridadTicketBadge prioridad={t.prioridad} />
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <EstadoTicketBadge estado={t.estado} />
                    </td>
                    <td className="py-2.5 px-3.5 text-[#334155] whitespace-nowrap tabular-nums">
                      {formatFechaHora(t.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
