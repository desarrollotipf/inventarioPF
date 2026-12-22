export type TicketEstado =
  | 'NUEVO'
  | 'ASIGNADO'
  | 'EN_PROCESO'
  | 'ESPERANDO_USUARIO'
  | 'RESUELTO'
  | 'CERRADO'
  | 'CANCELADO';

export type TicketPrioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type TicketCategoria =
  | 'HARDWARE'
  | 'SOFTWARE'
  | 'REDES_INTERNET'
  | 'POS_CAJA'
  | 'IMPRESORAS_BASCULAS'
  | 'CCTV'
  | 'ACCESOS_CUENTAS'
  | 'OTRO';

export type TicketCanal = 'PORTAL_PUBLICO' | 'CONSOLA_TI';

export type TicketEventoTipo =
  | 'CREADO'
  | 'ASIGNADO'
  | 'REASIGNADO'
  | 'CAMBIO_ESTADO'
  | 'CAMBIO_PRIORIDAD'
  | 'RESPUESTA_SOPORTE'
  | 'RESPUESTA_SOLICITANTE'
  | 'NOTA_INTERNA'
  | 'ACTIVO_VINCULADO'
  | 'SOLUCION_REGISTRADA'
  | 'MANTENIMIENTO_VINCULADO'
  | 'CALIFICADO'
  | 'REABIERTO'
  | 'NOTIFICACION_ESTADO';

export interface TicketSoporte {
  id: number;
  codigo: string;
  asunto: string;
  descripcion: string;
  categoria: TicketCategoria;
  prioridad: TicketPrioridad;
  estado: TicketEstado;
  canal_ingreso: TicketCanal;
  solicitante_nombre: string;
  solicitante_correo?: string | null;
  solicitante_telefono?: string | null;
  solicitante_area?: string | null;
  creado_por_usuario_id?: number | null;
  creado_por_nombre?: string | null;
  sede_id?: number | null;
  sede_nombre?: string | null;
  sede_tipo?: string | null;
  sede_ciudad?: string | null;
  sede_direccion?: string | null;
  ubicacion_detalle?: string | null;
  origen_activo?: 'SEDE' | 'PDV' | null;
  activo_id?: number | null;
  activo_nombre?: string | null;
  activo_modelo?: string | null;
  activo_placa?: string | null;
  activo_anydesk?: string | null;
  activo_usuario_asignado?: string | null;
  placa_o_anydesk?: string | null;
  tecnico_asignado_id?: number | null;
  tecnico_nombre?: string | null;
  tecnico_correo?: string | null;
  solucion_aplicada?: string | null;
  mantenimiento_id?: number | null;
  calificacion?: number | null;
  comentario_calificacion?: string | null;
  fecha_asignacion?: string | null;
  fecha_primera_respuesta?: string | null;
  fecha_resolucion?: string | null;
  fecha_cierre?: string | null;
  created_at: string;
  updated_at: string;
  total_mensajes?: number;
  total_eventos?: number;
  notificaciones_no_leidas?: number;
  ultima_notificacion_estado?: string | null;
  ultima_notificacion_mensaje?: string | null;
  ultima_notificacion_fecha?: string | null;
}

export interface TicketMensaje {
  id: number;
  ticket_id: number;
  autor_tipo: 'SOLICITANTE' | 'TECNICO' | 'SISTEMA';
  autor_usuario_id?: number | null;
  autor_nombre: string;
  mensaje: string;
  es_interno?: boolean;
  created_at: string;
}

export interface TicketEvento {
  id: number;
  ticket_id: number;
  tipo_evento: TicketEventoTipo;
  titulo: string;
  detalle?: string | null;
  valor_anterior?: string | null;
  valor_nuevo?: string | null;
  actor_tipo: 'SOLICITANTE' | 'TECNICO' | 'ADMIN' | 'SISTEMA';
  actor_usuario_id?: number | null;
  actor_nombre: string;
  es_interno?: boolean;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface TicketNotificacion {
  id: number;
  ticket_id: number;
  tipo: string;
  canal: string;
  destinatario_nombre: string;
  destinatario_correo?: string | null;
  asunto: string;
  mensaje: string;
  estado_anterior?: string | null;
  estado_nuevo: string;
  estado_envio: 'PENDIENTE' | 'ENVIADO' | 'FALLIDO' | 'SOLO_PORTAL' | string;
  proveedor_id?: string | null;
  error_detalle?: string | null;
  leida_en_portal: boolean;
  fecha_lectura?: string | null;
  enviado_at?: string | null;
  created_at: string;
}

export interface TicketDetalle {
  ticket: TicketSoporte;
  mensajes: TicketMensaje[];
  eventos: TicketEvento[];
  notificaciones?: TicketNotificacion[];
}

export interface TicketKpis {
  resumen: {
    nuevos: number;
    asignados: number;
    en_proceso: number;
    esperando_usuario: number;
    resueltos: number;
    cerrados: number;
    cancelados: number;
    abiertos_total: number;
    sin_asignar: number;
    criticos_abiertos: number;
    mis_tickets_abiertos: number;
    promedio_primera_respuesta_min: number | null;
    promedio_resolucion_min: number | null;
  };
  por_categoria: { categoria: TicketCategoria; total: number }[];
  por_prioridad: { prioridad: TicketPrioridad; total: number }[];
  recientes: TicketSoporte[];
  sla_horas: Record<TicketPrioridad, number>;
}

export interface TicketFilters {
  estado?: string;
  prioridad?: string;
  categoria?: string;
  area?: string;
  sede_id?: number;
  tecnico_asignado_id?: number;
  sin_asignar?: 'true' | 'false';
  search?: string;
  page?: number;
  limit?: number;
}

export interface SedePublica {
  id: number;
  nombre: string;
  tipo: string;
  ciudad?: string;
}

export interface ActivoSedeItem {
  origen: 'SEDE' | 'PDV';
  id: number;
  etiqueta: string;
  placa?: string | null;
  anydesk?: string | null;
}

export interface TecnicoUsuario {
  id: number;
  correo: string;
  nombre_completo: string;
  rol: 'ADMIN' | 'TECNICO';
}
