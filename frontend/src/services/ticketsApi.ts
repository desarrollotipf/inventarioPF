import { api } from './api';
import {
  ActivoSedeItem,
  SedePublica,
  TecnicoUsuario,
  TicketCategoria,
  TicketDetalle,
  TicketEstado,
  TicketFilters,
  TicketKpis,
  TicketPrioridad,
  TicketSoporte,
} from '../types/tickets';

export interface CreateTicketPayload {
  asunto: string;
  descripcion: string;
  categoria: TicketCategoria;
  prioridad?: TicketPrioridad;
  solicitante_nombre: string;
  solicitante_correo?: string;
  solicitante_telefono?: string;
  solicitante_area?: string;
  sede_id?: number;
  ubicacion_detalle?: string;
  origen_activo?: 'SEDE' | 'PDV';
  activo_id?: number;
  placa_o_anydesk?: string;
  tecnico_asignado_id?: number;
}

export const ticketsApi = {
  // ===== PORTAL PÚBLICO =====
  async getPublicSedes(): Promise<SedePublica[]> {
    const res = await api.get('/tickets/publico/sedes');
    return res.data;
  },

  async getActivosPorSede(sedeId: number): Promise<ActivoSedeItem[]> {
    if (!sedeId) return [];
    const res = await api.get('/tickets/publico/activos', { params: { sede_id: sedeId } });
    return res.data;
  },

  async createPublic(payload: CreateTicketPayload): Promise<TicketSoporte> {
    const res = await api.post('/tickets/publico', payload);
    return res.data;
  },

  async getMisSolicitudes(): Promise<TicketSoporte[]> {
    const res = await api.get('/tickets/mis-solicitudes');
    return res.data;
  },

  async searchPublic(q: string): Promise<TicketSoporte[]> {
    const res = await api.get('/tickets/publico/consultar', { params: { q } });
    return res.data;
  },

  async trackPublic(codigo: string): Promise<TicketDetalle> {
    const res = await api.get(`/tickets/publico/seguimiento/${encodeURIComponent(codigo.trim())}`);
    return res.data;
  },

  async addPublicMessage(
    codigo: string,
    payload: { autor_nombre?: string; mensaje: string },
  ): Promise<TicketDetalle> {
    const res = await api.post(
      `/tickets/publico/seguimiento/${encodeURIComponent(codigo.trim())}/mensajes`,
      payload,
    );
    return res.data;
  },

  async confirmOrReopenPublic(
    codigo: string,
    payload: { accion: 'CONFIRMAR_CIERRE' | 'REABRIR'; calificacion?: number; comentario?: string },
  ): Promise<TicketDetalle> {
    const res = await api.post(
      `/tickets/publico/seguimiento/${encodeURIComponent(codigo.trim())}/confirmacion`,
      payload,
    );
    return res.data;
  },

  // ===== CONSOLA INTERNA SUITE TI =====
  async getKpis(): Promise<TicketKpis> {
    const res = await api.get('/tickets/kpis');
    return res.data;
  },

  async getTecnicos(): Promise<TecnicoUsuario[]> {
    const res = await api.get('/tickets/tecnicos');
    return res.data;
  },

  async getAreas(): Promise<string[]> {
    const res = await api.get('/tickets/areas');
    return res.data;
  },

  async findAll(filters: TicketFilters): Promise<{
    data: TicketSoporte[];
    meta: { total: number; page: number; limit: number; totalPages: number; currentUserId: number | null };
  }> {
    const res = await api.get('/tickets', { params: filters });
    return res.data;
  },

  async createInternal(payload: CreateTicketPayload): Promise<TicketSoporte> {
    const res = await api.post('/tickets', payload);
    return res.data;
  },

  async findOne(id: number): Promise<TicketDetalle> {
    const res = await api.get(`/tickets/${id}`);
    return res.data;
  },

  async assignToMe(id: number): Promise<TicketDetalle> {
    const res = await api.post(`/tickets/${id}/asignarme`);
    return res.data;
  },

  async updateGestion(
    id: number,
    payload: {
      estado?: TicketEstado;
      prioridad?: TicketPrioridad;
      categoria?: TicketCategoria;
      tecnico_asignado_id?: number | null;
      sede_id?: number | null;
      origen_activo?: 'SEDE' | 'PDV' | null;
      activo_id?: number | null;
      placa_o_anydesk?: string;
      solucion_aplicada?: string;
      registrar_mantenimiento?: boolean;
      comentario_cambio?: string;
      solicitante_correo?: string | null;
    },
  ): Promise<TicketDetalle> {
    const res = await api.patch(`/tickets/${id}/gestion`, payload);
    return res.data;
  },

  async addInternalMessage(
    id: number,
    payload: { mensaje: string; es_interno?: boolean; nuevo_estado?: TicketEstado },
  ): Promise<TicketDetalle> {
    const res = await api.post(`/tickets/${id}/mensajes`, payload);
    return res.data;
  },

  async markPublicNotificationsRead(codigo: string): Promise<{ ok: boolean; actualizadas: number }> {
    const res = await api.post(
      `/tickets/publico/seguimiento/${encodeURIComponent(codigo.trim())}/notificaciones/leer`,
    );
    return res.data;
  },

  async resendNotification(ticketId: number, notifId: number): Promise<TicketDetalle> {
    const res = await api.post(`/tickets/${ticketId}/notificaciones/${notifId}/reenviar`);
    return res.data;
  },
};
