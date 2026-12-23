import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { X, PlusCircle, AlertCircle } from 'lucide-react';
import { ticketsApi } from '../../services/ticketsApi';
import { TicketCategoria, TicketPrioridad } from '../../types/tickets';
import { CATEGORIAS_TICKET, PRIORIDADES_TICKET } from '../../components/Tickets/TicketBadges';

interface CrearTicketModalProps {
  onClose: () => void;
  onCreated: (ticketId: number) => void;
}

export const CrearTicketModal: React.FC<CrearTicketModalProps> = ({ onClose, onCreated }) => {
  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState<TicketCategoria>('HARDWARE');
  const [prioridad, setPrioridad] = useState<TicketPrioridad>('MEDIA');
  const [solicitanteNombre, setSolicitanteNombre] = useState('');
  const [solicitanteCorreo, setSolicitanteCorreo] = useState('');
  const [solicitanteTelefono, setSolicitanteTelefono] = useState('');
  const [solicitanteArea, setSolicitanteArea] = useState('');
  const [sedeId, setSedeId] = useState('');
  const [activoSeleccionado, setActivoSeleccionado] = useState('');
  const [placaAnydesk, setPlacaAnydesk] = useState('');
  const [tecnicoId, setTecnicoId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: sedes = [] } = useQuery({
    queryKey: ['publicSedesTickets'],
    queryFn: ticketsApi.getPublicSedes,
  });

  const { data: tecnicos = [] } = useQuery({
    queryKey: ['ticketsTecnicos'],
    queryFn: ticketsApi.getTecnicos,
  });

  const parsedSedeId = sedeId ? Number(sedeId) : 0;
  const { data: activos = [] } = useQuery({
    queryKey: ['publicActivosSede', parsedSedeId],
    queryFn: () => ticketsApi.getActivosPorSede(parsedSedeId),
    enabled: parsedSedeId > 0,
  });

  const createMutation = useMutation({
    mutationFn: ticketsApi.createInternal,
    onSuccess: (created) => {
      onCreated(created.id);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message;
      setErrorMsg(Array.isArray(msg) ? msg.join(', ') : msg || 'No se pudo crear el ticket.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const correoClean = solicitanteCorreo.trim();
    if (correoClean && !/^[^\s@]+@pollo-fiesta\.com$/i.test(correoClean)) {
      setErrorMsg('Solo se admiten correos corporativos con dominio @pollo-fiesta.com.');
      return;
    }
    let origenActivo: 'SEDE' | 'PDV' | undefined;
    let activoId: number | undefined;
    if (activoSeleccionado) {
      const [ori, idStr] = activoSeleccionado.split(':');
      origenActivo = ori as 'SEDE' | 'PDV';
      activoId = Number(idStr);
    }

    createMutation.mutate({
      asunto,
      descripcion,
      categoria,
      prioridad,
      solicitante_nombre: solicitanteNombre,
      solicitante_correo: solicitanteCorreo.trim() || undefined,
      solicitante_telefono: solicitanteTelefono.trim() || undefined,
      solicitante_area: solicitanteArea.trim() || undefined,
      sede_id: parsedSedeId > 0 ? parsedSedeId : undefined,
      origen_activo: origenActivo,
      activo_id: activoId,
      placa_o_anydesk: placaAnydesk.trim() || undefined,
      tecnico_asignado_id: tecnicoId ? Number(tecnicoId) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#CBD5E1] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="text-base font-black text-[#141D3B]">
              Registrar Nuevo Ticket desde Consola TI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-1.5 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] text-[#334155] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#DD1A2B]/15 border border-[#EF4444]/40 text-xs text-[#141D3B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Solicitante *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={solicitanteNombre}
                onChange={(e) => setSolicitanteNombre(e.target.value)}
                placeholder="Nombre del colaborador o PDV"
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Área / Proceso
              </label>
              <input
                type="text"
                value={solicitanteArea}
                onChange={(e) => setSolicitanteArea(e.target.value)}
                placeholder="Ej. Cartera, Punto de Venta"
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Correo
              </label>
              <input
                type="email"
                value={solicitanteCorreo}
                onChange={(e) => setSolicitanteCorreo(e.target.value)}
                placeholder="usuario@pollo-fiesta.com"
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Teléfono / Extensión
              </label>
              <input
                type="text"
                value={solicitanteTelefono}
                onChange={(e) => setSolicitanteTelefono(e.target.value)}
                placeholder="Ej. 310... / Ext. 204"
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Categoría *
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as TicketCategoria)}
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              >
                {CATEGORIAS_TICKET.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Prioridad
              </label>
              <select
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as TicketPrioridad)}
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              >
                {PRIORIDADES_TICKET.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Asignar Técnico
              </label>
              <select
                value={tecnicoId}
                onChange={(e) => setTecnicoId(e.target.value)}
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              >
                <option value="">Dejar sin asignar (NUEVO)</option>
                {tecnicos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre_completo} ({t.rol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Sede / PDV
              </label>
              <select
                value={sedeId}
                onChange={(e) => {
                  setSedeId(e.target.value);
                  setActivoSeleccionado('');
                }}
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              >
                <option value="">Sin sede específica</option>
                {sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Activo Vinculado
              </label>
              <select
                value={activoSeleccionado}
                onChange={(e) => setActivoSeleccionado(e.target.value)}
                disabled={!parsedSedeId}
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none disabled:opacity-50"
              >
                <option value="">Opcional...</option>
                {activos.map((a) => (
                  <option key={`${a.origen}-${a.id}`} value={`${a.origen}:${a.id}`}>
                    {a.etiqueta}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Placa / AnyDesk
              </label>
              <input
                type="text"
                value={placaAnydesk}
                onChange={(e) => setPlacaAnydesk(e.target.value)}
                placeholder="Placa o AnyDesk"
                className="w-full bg-[#EEF2F8] border border-[#CBD5E1] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
              Asunto *
            </label>
            <input
              type="text"
              required
              minLength={4}
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Resumen corto del incidente o requerimiento"
              className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
              Descripción *
            </label>
            <textarea
              required
              minLength={8}
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalle técnico del caso..."
              className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
            />
          </div>

          <div className="pt-2 border-t border-[#CBD5E1] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#EEF2F8] border border-[#CBD5E1] text-xs font-bold text-[#334155] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-5 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {createMutation.isPending ? 'Guardando...' : 'Crear Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
