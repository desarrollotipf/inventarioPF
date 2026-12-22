import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { AuthenticatedUser } from '../auth/jwt-auth.guard';
import {
  TICKET_ESTADO_LABEL,
  TICKET_ESTADO_MENSAJE_USUARIO,
  TicketEstado,
  TicketEventoTipo,
} from './tickets.constants';
import { TicketMailService } from './ticket-mail.service';

export interface NotifyStatusChangeParams {
  ticketId: number;
  estadoAnterior: string | null;
  estadoNuevo: string;
  actorNombre: string;
  contextoAdicional?: string | null;
  esCreacion?: boolean;
}

const DEMO_SEED_EMAILS = new Set([
  'pdv.caja@pollofiesta.com',
  'laura.martinez@pollofiesta.com',
  'carlos.mendoza@pollofiesta.com',
]);

@Injectable()
export class TicketNotificationsService {
  private readonly logger = new Logger(TicketNotificationsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly ticketMailService: TicketMailService,
  ) {}

  private maskEmail(email?: string | null): string | null {
    if (!email) return null;
    const parts = email.split('@');
    if (parts.length !== 2) return email;
    const [local, domain] = parts;
    if (local.length <= 2) {
      return `${local[0] || '*'}***@${domain}`;
    }
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  }

  private sanitizeError(err: any): string {
    const msg = String(err?.message || 'Error desconocido en notificación');
    return msg.slice(0, 400);
  }

  private isSyntheticPlaceholderEmail(
    email?: string | null,
    isFallbackCreadorEmail = false,
  ): boolean {
    if (!email) return false;
    const clean = email.trim().toLowerCase();
    if (DEMO_SEED_EMAILS.has(clean)) return true;
    if (isFallbackCreadorEmail && clean.endsWith('@pollofiesta.com')) return true;
    return false;
  }

  async notifyStatusChange(params: NotifyStatusChangeParams): Promise<void> {
    try {
      const ticketRes = await this.db.query(
        `SELECT
          t.id,
          t.codigo,
          t.asunto,
          t.estado,
          t.solicitante_nombre,
          t.solicitante_correo,
          t.solucion_aplicada,
          s.nombre AS sede_nombre,
          u.nombre_completo AS tecnico_nombre,
          cu.correo AS creador_correo
        FROM tickets_soporte t
        LEFT JOIN sedes s ON t.sede_id = s.id
        LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
        LEFT JOIN usuarios_sistema cu ON t.creado_por_usuario_id = cu.id
        WHERE t.id = $1`,
        [params.ticketId],
      );

      if (ticketRes.rows.length === 0) return;
      const ticket = ticketRes.rows[0];

      const explicitEmail = (ticket.solicitante_correo || '').trim();
      const fallbackEmail = (ticket.creador_correo || '').trim();
      const destinatarioCorreo = explicitEmail || fallbackEmail || null;
      const isFallback = !explicitEmail && Boolean(fallbackEmail);

      const labelNuevo =
        TICKET_ESTADO_LABEL[params.estadoNuevo as TicketEstado] || params.estadoNuevo;
      const labelAnterior = params.estadoAnterior
        ? TICKET_ESTADO_LABEL[params.estadoAnterior as TicketEstado] || params.estadoAnterior
        : null;

      const mensajeBase =
        TICKET_ESTADO_MENSAJE_USUARIO[params.estadoNuevo as TicketEstado] ||
        `El estado de tu solicitud cambió a ${labelNuevo}.`;

      const asuntoEmail = params.esCreacion
        ? `[${ticket.codigo}] Solicitud radicada: ${ticket.asunto}`
        : `[${ticket.codigo}] Estado actualizado a ${labelNuevo} — ${ticket.asunto}`;

      const isPlaceholder = this.isSyntheticPlaceholderEmail(destinatarioCorreo, isFallback);
      const canSendEmail = Boolean(destinatarioCorreo && !isPlaceholder);
      const canalInicial = canSendEmail ? 'EMAIL_Y_PORTAL' : 'PORTAL';

      const insRes = await this.db.query(
        `INSERT INTO tickets_notificaciones (
          ticket_id, tipo, canal, destinatario_nombre, destinatario_correo,
          asunto, mensaje, estado_anterior, estado_nuevo, estado_envio
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDIENTE')
        RETURNING id`,
        [
          ticket.id,
          params.esCreacion ? 'CREACION_TICKET' : 'CAMBIO_ESTADO',
          canalInicial,
          ticket.solicitante_nombre,
          destinatarioCorreo,
          asuntoEmail,
          mensajeBase,
          params.estadoAnterior,
          params.estadoNuevo,
        ],
      );
      const notifId = insRes.rows[0].id;

      let estadoEnvio = 'SOLO_PORTAL';
      let detalleEvento = `Notificación disponible en el portal para ${ticket.solicitante_nombre} (sin correo registrado).`;

      if (destinatarioCorreo && isPlaceholder) {
        const placeholderReason =
          'Correo de demostración (actualiza el correo del solicitante para envío SMTP real)';
        await this.db.query(
          `UPDATE tickets_notificaciones
           SET estado_envio = 'SOLO_PORTAL', canal = 'PORTAL', error_detalle = $1
           WHERE id = $2`,
          [placeholderReason, notifId],
        );
        detalleEvento = `Notificación publicada en el portal (${placeholderReason}).`;
      } else if (destinatarioCorreo) {
        const mailResult = await this.ticketMailService.sendCambioEstadoTicket({
          to: destinatarioCorreo,
          codigo: ticket.codigo,
          asunto: ticket.asunto,
          solicitanteNombre: ticket.solicitante_nombre,
          estadoAnteriorLabel: labelAnterior,
          estadoNuevoLabel: labelNuevo,
          mensajeUsuario: mensajeBase,
          tecnicoNombre: ticket.tecnico_nombre || null,
          sedeNombre: ticket.sede_nombre || null,
          contextoAdicional: params.contextoAdicional || null,
          solucionAplicada:
            params.estadoNuevo === TicketEstado.RESUELTO ? ticket.solucion_aplicada || null : null,
          esCreacion: params.esCreacion,
        });

        if (mailResult.sent) {
          estadoEnvio = 'ENVIADO';
          await this.db.query(
            `UPDATE tickets_notificaciones
             SET estado_envio = 'ENVIADO', proveedor_id = $1, enviado_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [mailResult.messageId || null, notifId],
          );
          detalleEvento = `Correo enviado a ${destinatarioCorreo} y publicado en portal.`;
        } else {
          estadoEnvio = 'FALLIDO';
          const errClean = mailResult.error || 'Error SMTP desconocido';
          await this.db.query(
            `UPDATE tickets_notificaciones
             SET estado_envio = 'FALLIDO', error_detalle = $1
             WHERE id = $2`,
            [errClean, notifId],
          );
          detalleEvento = `Notificación publicada en portal; falló el correo a ${destinatarioCorreo}.`;
        }
      } else {
        await this.db.query(
          `UPDATE tickets_notificaciones SET estado_envio = 'SOLO_PORTAL', canal = 'PORTAL' WHERE id = $1`,
          [notifId],
        );
      }

      await this.db.query(
        `INSERT INTO tickets_eventos (
          ticket_id, tipo_evento, titulo, detalle, valor_anterior, valor_nuevo,
          actor_tipo, actor_nombre, es_interno, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, 'SISTEMA', 'Sistema de Notificaciones', false, $7::jsonb)`,
        [
          ticket.id,
          TicketEventoTipo.NOTIFICACION_ESTADO,
          `Solicitante notificado (${labelNuevo})`,
          detalleEvento,
          params.estadoAnterior,
          params.estadoNuevo,
          JSON.stringify({ notificacion_id: notifId, estado_envio: estadoEnvio }),
        ],
      );
    } catch (err: any) {
      this.logger.error(
        `Error inesperado notificando ticket ${params.ticketId}: ${this.sanitizeError(err)}`,
      );
    }
  }

  async resendNotification(ticketId: number, notificacionId: number, user: AuthenticatedUser) {
    if (user.rol !== 'ADMIN' && user.rol !== 'TECNICO') {
      throw new ForbiddenException('El perfil Auditor es de solo lectura en soporte técnico');
    }

    const notifRes = await this.db.query(
      `SELECT n.*, t.codigo, t.asunto AS ticket_asunto, t.solicitante_nombre, t.solicitante_correo,
              t.solucion_aplicada, s.nombre AS sede_nombre, u.nombre_completo AS tecnico_nombre
       FROM tickets_notificaciones n
       INNER JOIN tickets_soporte t ON t.id = n.ticket_id
       LEFT JOIN sedes s ON t.sede_id = s.id
       LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
       WHERE n.id = $1 AND n.ticket_id = $2`,
      [notificacionId, ticketId],
    );

    if (notifRes.rows.length === 0) {
      throw new NotFoundException(`Notificación #${notificacionId} no encontrada para este ticket`);
    }

    const row = notifRes.rows[0];
    const destinatarioCorreo =
      (row.solicitante_correo || '').trim() || (row.destinatario_correo || '').trim() || null;

    if (!destinatarioCorreo) {
      return { ok: false, estado_envio: 'SOLO_PORTAL', message: 'El ticket no tiene correo del solicitante' };
    }

    if (this.isSyntheticPlaceholderEmail(destinatarioCorreo, false)) {
      const placeholderReason =
        'Correo de demostración (actualiza el correo del solicitante para envío SMTP real)';
      await this.db.query(
        `UPDATE tickets_notificaciones
         SET canal = 'PORTAL', estado_envio = 'SOLO_PORTAL', error_detalle = $1
         WHERE id = $2`,
        [placeholderReason, notificacionId],
      );
      return { ok: false, estado_envio: 'SOLO_PORTAL', message: placeholderReason };
    }

    const labelNuevo =
      TICKET_ESTADO_LABEL[row.estado_nuevo as TicketEstado] || row.estado_nuevo;
    const labelAnterior = row.estado_anterior
      ? TICKET_ESTADO_LABEL[row.estado_anterior as TicketEstado] || row.estado_anterior
      : null;

    const mailResult = await this.ticketMailService.sendCambioEstadoTicket({
      to: destinatarioCorreo,
      codigo: row.codigo,
      asunto: row.ticket_asunto,
      solicitanteNombre: row.solicitante_nombre,
      estadoAnteriorLabel: labelAnterior,
      estadoNuevoLabel: labelNuevo,
      mensajeUsuario: row.mensaje,
      tecnicoNombre: row.tecnico_nombre || null,
      sedeNombre: row.sede_nombre || null,
      solucionAplicada:
        row.estado_nuevo === TicketEstado.RESUELTO ? row.solucion_aplicada || null : null,
      esCreacion: row.tipo === 'CREACION_TICKET',
    });

    if (mailResult.sent) {
      await this.db.query(
        `UPDATE tickets_notificaciones
         SET canal = 'EMAIL_Y_PORTAL',
             destinatario_correo = $1,
             estado_envio = 'ENVIADO',
             proveedor_id = $2,
             error_detalle = NULL,
             enviado_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [destinatarioCorreo, mailResult.messageId || null, notificacionId],
      );

      await this.db.query(
        `INSERT INTO tickets_eventos (
          ticket_id, tipo_evento, titulo, detalle, actor_tipo, actor_usuario_id, actor_nombre, es_interno
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, false)`,
        [
          ticketId,
          TicketEventoTipo.NOTIFICACION_ESTADO,
          `Notificación reenviada (${labelNuevo})`,
          `Reenvío manual realizado a ${destinatarioCorreo}.`,
          user.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO',
          user.id,
          user.nombre,
        ],
      );

      return { ok: true, estado_envio: 'ENVIADO' };
    }

    const errClean = mailResult.error || 'Error SMTP desconocido';
    await this.db.query(
      `UPDATE tickets_notificaciones
       SET destinatario_correo = $1, estado_envio = 'FALLIDO', error_detalle = $2
       WHERE id = $3`,
      [destinatarioCorreo, errClean, notificacionId],
    );
    return { ok: false, estado_envio: 'FALLIDO', error: errClean };
  }

  async markPortalRead(codigo: string) {
    const raw = (codigo || '').trim().toUpperCase();
    const clean = /^\d+$/.test(raw)
      ? `TKT-${raw.padStart(4, '0')}`
      : raw.replace(/^TKT-\d{4}-/, 'TKT-');
    const ticketRes = await this.db.query(
      `SELECT id FROM tickets_soporte WHERE UPPER(TRIM(codigo)) = UPPER($1)`,
      [clean],
    );
    if (ticketRes.rows.length === 0) {
      throw new NotFoundException(`Ticket "${clean}" no encontrado`);
    }
    const ticketId = ticketRes.rows[0].id;
    const updRes = await this.db.query(
      `UPDATE tickets_notificaciones
       SET leida_en_portal = true, fecha_lectura = CURRENT_TIMESTAMP
       WHERE ticket_id = $1 AND leida_en_portal = false`,
      [ticketId],
    );
    return { ok: true, actualizadas: updRes.rowCount || 0 };
  }

  async getForTicketInternal(ticketId: number) {
    const res = await this.db.query(
      `SELECT * FROM tickets_notificaciones
       WHERE ticket_id = $1
       ORDER BY created_at DESC, id DESC`,
      [ticketId],
    );
    return res.rows;
  }

  async getForTicketPublic(ticketId: number) {
    const res = await this.db.query(
      `SELECT id, ticket_id, tipo, canal, destinatario_nombre, destinatario_correo,
              asunto, mensaje, estado_anterior, estado_nuevo, estado_envio,
              leida_en_portal, fecha_lectura, enviado_at, created_at
       FROM tickets_notificaciones
       WHERE ticket_id = $1
       ORDER BY created_at DESC, id DESC`,
      [ticketId],
    );
    return res.rows.map((r) => ({
      ...r,
      destinatario_correo: this.maskEmail(r.destinatario_correo),
    }));
  }
}
