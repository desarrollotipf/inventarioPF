import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class TicketMailService implements OnModuleInit {
  private readonly logger = new Logger(TicketMailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private initialized = false;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const transporter = this.getTransporter();
    if (!transporter) return;
    try {
      await transporter.verify();
      this.logger.log('Conexión SMTP verificada correctamente.');
    } catch (err: any) {
      this.logger.error(`Error verificando conexión SMTP: ${err?.message || err}`);
    }
  }

  private getEnv(primary: string, alias?: string): string {
    return (
      this.configService.get<string>(primary) ||
      (alias ? this.configService.get<string>(alias) : '') ||
      process.env[primary] ||
      (alias ? process.env[alias] : '') ||
      ''
    ).trim();
  }

  private getFrontendUrl(): string {
    const raw = (
      this.getEnv('PORTAL_URL', 'FRONTEND_URL') || 'http://localhost:5173'
    ).replace(/\/+$/, '');
    return raw.endsWith('/solicitudes') ? raw.slice(0, -'/solicitudes'.length) : raw;
  }

  private getTransporter(): nodemailer.Transporter | null {
    if (this.initialized) return this.transporter;
    this.initialized = true;

    const host = this.getEnv('SMTP_HOST', 'MAIL_HOST');
    if (!host) {
      this.logger.warn(
        'SMTP_HOST/MAIL_HOST no configurado: las notificaciones por correo de tickets están deshabilitadas.',
      );
      return null;
    }

    const port = Number(this.getEnv('SMTP_PORT', 'MAIL_PORT') || 587);
    const secureRaw = this.getEnv('SMTP_SECURE', 'MAIL_SECURE').toLowerCase();
    const secure = secureRaw === 'true' || secureRaw === '1' || port === 465;
    const user = this.getEnv('SMTP_USER', 'MAIL_USER');
    const pass = this.getEnv('SMTP_PASS', 'MAIL_PASS');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS: !secure && port === 587,
      auth: user && pass ? { user, pass } : undefined,
      tls: {
        rejectUnauthorized: false,
      },
    });

    this.logger.log(`Transporter SMTP inicializado (${host}:${port}, secure=${secure}).`);
    return this.transporter;
  }

  private escapeHtml(value?: string | null): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private isValidEmail(email?: string | null): email is string {
    if (!email) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  private buildTemplate(options: {
    badgeText: string;
    badgeBg: string;
    badgeColor: string;
    title: string;
    intro: string;
    detailsHtml: string;
    ctaLabel?: string;
    ctaUrl?: string;
  }): string {
    const ctaBlock =
      options.ctaLabel && options.ctaUrl
        ? `<div style="margin-top:24px;text-align:center;">
             <a href="${this.escapeHtml(options.ctaUrl)}" style="display:inline-block;background:#DD1A2B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:10px;">
               ${this.escapeHtml(options.ctaLabel)}
             </a>
           </div>`
        : '';

    return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background:#F4F6FB;font-family:'Segoe UI',Arial,sans-serif;color:#141D3B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="height:5px;background:#DD1A2B;width:42%;"></td>
            <td style="height:5px;background:#F8C901;width:16%;"></td>
            <td style="height:5px;background:#1E2956;width:42%;"></td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px 16px 28px;border-bottom:1px solid #CBD5E1;">
        <p style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.06em;color:#52607A;text-transform:uppercase;">
          FIA • Pollo Fiesta S.A. — Mesa de Ayuda TI
        </p>
        <div style="margin-top:10px;">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:${options.badgeBg};color:${options.badgeColor};">
            ${this.escapeHtml(options.badgeText)}
          </span>
        </div>
        <h1 style="margin:12px 0 6px 0;font-size:20px;line-height:1.3;color:#141D3B;">
          ${this.escapeHtml(options.title)}
        </h1>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#334155;">
          ${options.intro}
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 28px 28px 28px;">
        ${options.detailsHtml}
        ${ctaBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px;background:#EEF2F8;border-top:1px solid #CBD5E1;font-size:11px;color:#52607A;text-align:center;">
        Notificación automática de la Suite de Sistemas TI • Pollo Fiesta S.A.
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  private async sendMailSafe(to: string, subject: string, html: string): Promise<void> {
    if (!this.isValidEmail(to)) {
      this.logger.warn(`Envío omitido: correo destino inválido ("${to}").`);
      return;
    }
    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.warn(`Envío omitido ("${subject}"): transporter SMTP no disponible.`);
      return;
    }

    const from =
      this.getEnv('SMTP_FROM', 'MAIL_FROM') ||
      this.getEnv('SMTP_USER', 'MAIL_USER') ||
      'no-reply@pollo-fiesta.com';

    try {
      const info = await transporter.sendMail({
        from,
        to: to.trim(),
        subject,
        html,
      });
      this.logger.log(`Correo enviado a ${to.trim()} (${subject}) [id=${info?.messageId || 'ok'}]`);
    } catch (err: any) {
      this.logger.error(
        `No se pudo enviar correo "${subject}" a ${to}: ${err?.message || err}`,
      );
    }
  }

  async sendTicketRecibido(data: {
    to?: string | null;
    codigo: string;
    asunto: string;
    categoria: string;
    solicitanteNombre: string;
  }): Promise<void> {
    if (!this.isValidEmail(data.to)) return;
    const url = `${this.getFrontendUrl()}/solicitudes?codigo=${encodeURIComponent(data.codigo)}`;
    const html = this.buildTemplate({
      badgeText: 'Solicitud Recibida',
      badgeBg: '#ECFDF5',
      badgeColor: '#047857',
      title: `Confirmación de radicación ${data.codigo}`,
      intro: `Hola <strong>${this.escapeHtml(data.solicitanteNombre)}</strong>, hemos recibido correctamente tu solicitud en Mesa de Ayuda TI.`,
      detailsHtml: `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F4F6FB;border:1px solid #CBD5E1;border-radius:10px;font-size:12px;">
          <tr><td style="color:#52607A;font-weight:700;width:140px;">Código de Ticket</td><td style="color:#1E2956;font-weight:800;">${this.escapeHtml(data.codigo)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Asunto</td><td style="color:#141D3B;font-weight:600;">${this.escapeHtml(data.asunto)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Categoría</td><td style="color:#334155;">${this.escapeHtml(data.categoria)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Estado inicial</td><td style="color:#1E3A8A;font-weight:700;">NUEVO</td></tr>
        </table>
      `,
      ctaLabel: 'Ver seguimiento y Línea de Vida',
      ctaUrl: url,
    });

    await this.sendMailSafe(
      data.to,
      `[FIA Mesa de Ayuda] Solicitud recibida: ${data.codigo}`,
      html,
    );
  }

  async sendTicketErrorRadicacion(data: {
    to?: string | null;
    solicitanteNombre?: string;
    asunto?: string;
    errorDetalle?: string;
  }): Promise<void> {
    if (!this.isValidEmail(data.to)) return;
    const url = `${this.getFrontendUrl()}/solicitudes`;
    const html = this.buildTemplate({
      badgeText: 'Error al Radicar',
      badgeBg: '#FEF2F2',
      badgeColor: '#B91C1C',
      title: 'No se pudo registrar tu solicitud TI',
      intro: `Hola <strong>${this.escapeHtml(data.solicitanteNombre || 'usuario')}</strong>, ocurrió un inconveniente al intentar radicar tu solicitud. Por favor vuelve a enviarla desde el Portal de Solicitudes.`,
      detailsHtml: `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;font-size:12px;">
          ${data.asunto ? `<tr><td style="color:#991B1B;font-weight:700;width:140px;">Asunto intentado</td><td style="color:#141D3B;">${this.escapeHtml(data.asunto)}</td></tr>` : ''}
          <tr><td style="color:#991B1B;font-weight:700;">Detalle</td><td style="color:#B91C1C;">${this.escapeHtml(data.errorDetalle || 'Error interno al procesar la solicitud.')}</td></tr>
        </table>
      `,
      ctaLabel: 'Volver a realizar solicitud',
      ctaUrl: url,
    });

    await this.sendMailSafe(
      data.to,
      '[FIA Mesa de Ayuda] Error al radicar tu solicitud — Por favor intenta nuevamente',
      html,
    );
  }

  async sendRespuestaTecnico(data: {
    to?: string | null;
    codigo: string;
    asunto: string;
    solicitanteNombre: string;
    tecnicoNombre: string;
    respuesta: string;
    estadoActual: string;
  }): Promise<void> {
    if (!this.isValidEmail(data.to)) return;
    const url = `${this.getFrontendUrl()}/solicitudes?codigo=${encodeURIComponent(data.codigo)}`;
    const html = this.buildTemplate({
      badgeText: `Respuesta Técnica • ${data.estadoActual}`,
      badgeBg: '#EFF6FF',
      badgeColor: '#1E3A8A',
      title: `Nueva respuesta en tu solicitud ${data.codigo}`,
      intro: `Hola <strong>${this.escapeHtml(data.solicitanteNombre)}</strong>, el técnico <strong>${this.escapeHtml(data.tecnicoNombre)}</strong> registró una actualización en tu caso.`,
      detailsHtml: `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F4F6FB;border:1px solid #CBD5E1;border-radius:10px;font-size:12px;">
          <tr><td style="color:#52607A;font-weight:700;width:140px;">Ticket</td><td style="color:#1E2956;font-weight:800;">${this.escapeHtml(data.codigo)} — ${this.escapeHtml(data.asunto)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Atendido por</td><td style="color:#141D3B;font-weight:600;">${this.escapeHtml(data.tecnicoNombre)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;vertical-align:top;">Respuesta</td><td style="color:#141D3B;white-space:pre-line;">${this.escapeHtml(data.respuesta)}</td></tr>
        </table>
      `,
      ctaLabel: 'Responder o ver Línea de Vida',
      ctaUrl: url,
    });

    await this.sendMailSafe(
      data.to,
      `[FIA Mesa de Ayuda] Respuesta del técnico en ${data.codigo}`,
      html,
    );
  }

  async sendTicketCerrado(data: {
    to?: string | null;
    codigo: string;
    asunto: string;
    solicitanteNombre: string;
    tecnicoNombre: string;
    estado: string;
    solucion?: string | null;
    respuestaTecnico?: string | null;
  }): Promise<void> {
    if (!this.isValidEmail(data.to)) return;
    const url = `${this.getFrontendUrl()}/solicitudes?codigo=${encodeURIComponent(data.codigo)}`;
    const html = this.buildTemplate({
      badgeText: `Caso ${data.estado}`,
      badgeBg: '#ECFDF5',
      badgeColor: '#047857',
      title: `Tu solicitud ${data.codigo} ha sido ${data.estado === 'CERRADO' ? 'cerrada' : 'resuelta'}`,
      intro: `Hola <strong>${this.escapeHtml(data.solicitanteNombre)}</strong>, te informamos el cierre/resolución de tu caso de soporte técnico.`,
      detailsHtml: `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F4F6FB;border:1px solid #CBD5E1;border-radius:10px;font-size:12px;">
          <tr><td style="color:#52607A;font-weight:700;width:140px;">Ticket</td><td style="color:#1E2956;font-weight:800;">${this.escapeHtml(data.codigo)} — ${this.escapeHtml(data.asunto)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Técnico que atendió</td><td style="color:#141D3B;font-weight:600;">${this.escapeHtml(data.tecnicoNombre)}</td></tr>
          ${data.solucion ? `<tr><td style="color:#52607A;font-weight:700;vertical-align:top;">Solución aplicada</td><td style="color:#047857;font-weight:600;white-space:pre-line;">${this.escapeHtml(data.solucion)}</td></tr>` : ''}
          ${data.respuestaTecnico ? `<tr><td style="color:#52607A;font-weight:700;vertical-align:top;">Respuesta del técnico</td><td style="color:#141D3B;white-space:pre-line;">${this.escapeHtml(data.respuestaTecnico)}</td></tr>` : ''}
        </table>
      `,
      ctaLabel: 'Confirmar cierre o calificar atención',
      ctaUrl: url,
    });

    await this.sendMailSafe(
      data.to,
      `[FIA Mesa de Ayuda] Solicitud ${data.codigo} — ${data.estado}`,
      html,
    );
  }

  async sendCambioEstadoTicket(data: {
    to?: string | null;
    codigo: string;
    asunto: string;
    solicitanteNombre: string;
    estadoAnteriorLabel?: string | null;
    estadoNuevoLabel: string;
    mensajeUsuario: string;
    tecnicoNombre?: string | null;
    sedeNombre?: string | null;
    contextoAdicional?: string | null;
    solucionAplicada?: string | null;
    esCreacion?: boolean;
  }): Promise<{ sent: boolean; messageId?: string | null; error?: string }> {
    if (!this.isValidEmail(data.to)) {
      return { sent: false, error: 'Correo del solicitante inválido o vacío' };
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      return { sent: false, error: 'Servidor SMTP no configurado' };
    }

    const from =
      this.getEnv('SMTP_FROM', 'MAIL_FROM') ||
      this.getEnv('SMTP_USER', 'MAIL_USER') ||
      'no-reply@pollo-fiesta.com';

    const url = `${this.getFrontendUrl()}/solicitudes?codigo=${encodeURIComponent(data.codigo)}`;
    const subject = data.esCreacion
      ? `[FIA Mesa de Ayuda] Solicitud recibida: ${data.codigo}`
      : `[FIA Mesa de Ayuda] ${data.codigo} — Estado actualizado a ${data.estadoNuevoLabel}`;

    const estadoRow = data.estadoAnteriorLabel
      ? `<span style="color:#52607A;">${this.escapeHtml(data.estadoAnteriorLabel)}</span> &rarr; <strong style="color:#1E2956;">${this.escapeHtml(data.estadoNuevoLabel)}</strong>`
      : `<strong style="color:#1E2956;">${this.escapeHtml(data.estadoNuevoLabel)}</strong>`;

    const html = this.buildTemplate({
      badgeText: data.esCreacion ? 'Solicitud Recibida' : `Estado • ${data.estadoNuevoLabel}`,
      badgeBg: data.esCreacion ? '#ECFDF5' : '#EFF6FF',
      badgeColor: data.esCreacion ? '#047857' : '#1E3A8A',
      title: data.esCreacion
        ? `Confirmación de radicación ${data.codigo}`
        : `Actualización de tu solicitud ${data.codigo}`,
      intro: `Hola <strong>${this.escapeHtml(data.solicitanteNombre)}</strong>, ${this.escapeHtml(data.mensajeUsuario)}`,
      detailsHtml: `
        <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F4F6FB;border:1px solid #CBD5E1;border-radius:10px;font-size:12px;">
          <tr><td style="color:#52607A;font-weight:700;width:140px;">Código de Ticket</td><td style="color:#1E2956;font-weight:800;">${this.escapeHtml(data.codigo)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Asunto</td><td style="color:#141D3B;font-weight:600;">${this.escapeHtml(data.asunto)}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Estado actual</td><td>${estadoRow}</td></tr>
          <tr><td style="color:#52607A;font-weight:700;">Técnico asignado</td><td style="color:#141D3B;font-weight:600;">${this.escapeHtml(data.tecnicoNombre || 'Pendiente por asignar')}</td></tr>
          ${data.sedeNombre ? `<tr><td style="color:#52607A;font-weight:700;">Sede / PDV</td><td style="color:#334155;">${this.escapeHtml(data.sedeNombre)}</td></tr>` : ''}
          ${data.contextoAdicional ? `<tr><td style="color:#52607A;font-weight:700;vertical-align:top;">Detalle</td><td style="color:#141D3B;white-space:pre-line;">${this.escapeHtml(data.contextoAdicional)}</td></tr>` : ''}
          ${data.solucionAplicada ? `<tr><td style="color:#52607A;font-weight:700;vertical-align:top;">Solución aplicada</td><td style="color:#047857;font-weight:600;white-space:pre-line;">${this.escapeHtml(data.solucionAplicada)}</td></tr>` : ''}
        </table>
      `,
      ctaLabel: 'Ver Estado y Línea de Vida',
      ctaUrl: url,
    });

    try {
      const info = await transporter.sendMail({
        from,
        to: data.to.trim(),
        subject,
        html,
      });

      if (
        Array.isArray(info?.rejected) &&
        info.rejected.length > 0 &&
        (!info?.accepted || info.accepted.length === 0)
      ) {
        return { sent: false, error: 'Destinatario rechazado por servidor SMTP' };
      }

      this.logger.log(`Correo de estado enviado a ${data.to.trim()} (${subject}) [id=${info?.messageId || 'ok'}]`);
      return { sent: true, messageId: info?.messageId || null };
    } catch (err: any) {
      const errMsg = String(err?.message || 'Error desconocido al enviar correo SMTP').slice(0, 400);
      this.logger.error(`No se pudo enviar correo "${subject}" a ${data.to}: ${errMsg}`);
      return { sent: false, error: errMsg };
    }
  }
}
