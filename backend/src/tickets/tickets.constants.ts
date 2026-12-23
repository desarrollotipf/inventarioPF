export enum TicketEstado {
  NUEVO = 'NUEVO',
  ASIGNADO = 'ASIGNADO',
  EN_PROCESO = 'EN_PROCESO',
  ESPERANDO_USUARIO = 'ESPERANDO_USUARIO',
  RESUELTO = 'RESUELTO',
  CERRADO = 'CERRADO',
  CANCELADO = 'CANCELADO',
}

export enum TicketPrioridad {
  BAJA = 'BAJA',
  MEDIA = 'MEDIA',
  ALTA = 'ALTA',
  CRITICA = 'CRITICA',
}

export enum TicketCategoria {
  HARDWARE = 'HARDWARE',
  SOFTWARE = 'SOFTWARE',
  REDES_INTERNET = 'REDES_INTERNET',
  POS_CAJA = 'POS_CAJA',
  IMPRESORAS_BASCULAS = 'IMPRESORAS_BASCULAS',
  CCTV = 'CCTV',
  ACCESOS_CUENTAS = 'ACCESOS_CUENTAS',
  OTRO = 'OTRO',
}

export enum TicketCanal {
  PORTAL_PUBLICO = 'PORTAL_PUBLICO',
  CONSOLA_TI = 'CONSOLA_TI',
}

export enum TicketEventoTipo {
  CREADO = 'CREADO',
  ASIGNADO = 'ASIGNADO',
  REASIGNADO = 'REASIGNADO',
  CAMBIO_ESTADO = 'CAMBIO_ESTADO',
  CAMBIO_PRIORIDAD = 'CAMBIO_PRIORIDAD',
  RESPUESTA_SOPORTE = 'RESPUESTA_SOPORTE',
  RESPUESTA_SOLICITANTE = 'RESPUESTA_SOLICITANTE',
  NOTA_INTERNA = 'NOTA_INTERNA',
  ACTIVO_VINCULADO = 'ACTIVO_VINCULADO',
  SOLUCION_REGISTRADA = 'SOLUCION_REGISTRADA',
  MANTENIMIENTO_VINCULADO = 'MANTENIMIENTO_VINCULADO',
  CALIFICADO = 'CALIFICADO',
  REABIERTO = 'REABIERTO',
  NOTIFICACION_ESTADO = 'NOTIFICACION_ESTADO',
}

export const ALLOWED_TICKET_EMAIL_DOMAIN = '@pollo-fiesta.com';
export const CORPORATE_EMAIL_REGEX = /^[^\s@]+@pollo-fiesta\.com$/i;

export const TICKET_ESTADO_LABEL: Record<TicketEstado, string> = {
  [TicketEstado.NUEVO]: 'Nuevo (Radicado)',
  [TicketEstado.ASIGNADO]: 'Asignado a Técnico',
  [TicketEstado.EN_PROCESO]: 'En Proceso de Atención',
  [TicketEstado.ESPERANDO_USUARIO]: 'Esperando Tu Respuesta',
  [TicketEstado.RESUELTO]: 'Resuelto (Pendiente Confirmación)',
  [TicketEstado.CERRADO]: 'Cerrado',
  [TicketEstado.CANCELADO]: 'Cancelado',
};

export const TICKET_ESTADO_MENSAJE_USUARIO: Record<TicketEstado, string> = {
  [TicketEstado.NUEVO]:
    'Tu solicitud fue radicada correctamente en la Mesa de Ayuda TI y está pendiente de asignación.',
  [TicketEstado.ASIGNADO]:
    'Un técnico de soporte TI ha sido asignado a tu solicitud y pronto iniciará la revisión.',
  [TicketEstado.EN_PROCESO]:
    'El equipo de Soporte TI está atendiendo activamente tu solicitud.',
  [TicketEstado.ESPERANDO_USUARIO]:
    'Soporte TI requiere información adicional o una validación de tu parte para continuar.',
  [TicketEstado.RESUELTO]:
    'Soporte TI ha registrado una solución para tu caso. Por favor valida el funcionamiento y confirma el cierre en el portal.',
  [TicketEstado.CERRADO]:
    'Tu solicitud ha quedado cerrada. Gracias por utilizar la Mesa de Ayuda TI.',
  [TicketEstado.CANCELADO]:
    'Tu solicitud ha sido cancelada.',
};

export const SLA_HORAS_POR_PRIORIDAD: Record<TicketPrioridad, number> = {
  [TicketPrioridad.CRITICA]: 2,
  [TicketPrioridad.ALTA]: 4,
  [TicketPrioridad.MEDIA]: 8,
  [TicketPrioridad.BAJA]: 24,
};
