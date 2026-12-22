import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
import { AuthenticatedUser } from '../auth/jwt-auth.guard';
import {
  SLA_HORAS_POR_PRIORIDAD,
  TicketCanal,
  TicketEstado,
  TicketEventoTipo,
  TicketPrioridad,
} from './tickets.constants';
import { CreateInternalTicketDto, CreatePublicTicketDto } from './dto/create-ticket.dto';
import {
  AddInternalMessageDto,
  AddPublicMessageDto,
  ConfirmOrReopenPublicDto,
  FilterTicketsDto,
  UpdateTicketGestionDto,
} from './dto/update-ticket.dto';
import { TicketMailService } from './ticket-mail.service';
import { TicketNotificationsService } from './ticket-notifications.service';

interface InsertEventoInput {
  ticketId: number;
  tipoEvento: TicketEventoTipo;
  titulo: string;
  detalle?: string | null;
  valorAnterior?: string | null;
  valorNuevo?: string | null;
  actorTipo: 'SOLICITANTE' | 'TECNICO' | 'ADMIN' | 'SISTEMA';
  actorUsuarioId?: number | null;
  actorNombre: string;
  esInterno?: boolean;
  metadata?: Record<string, any>;
}

@Injectable()
export class TicketsService implements OnModuleInit {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly ticketMailService: TicketMailService,
    private readonly ticketNotifications: TicketNotificationsService,
  ) {}

  async onModuleInit() {
    try {
      await this.db.query(`
        CREATE SEQUENCE IF NOT EXISTS "InventariosTI".tickets_codigo_seq START WITH 1 INCREMENT BY 1;

        CREATE TABLE IF NOT EXISTS "InventariosTI".tickets_soporte (
          id SERIAL PRIMARY KEY,
          codigo VARCHAR(25) NOT NULL UNIQUE,
          asunto VARCHAR(200) NOT NULL,
          descripcion TEXT NOT NULL,
          categoria VARCHAR(50) NOT NULL DEFAULT 'OTRO',
          prioridad VARCHAR(20) NOT NULL DEFAULT 'MEDIA',
          estado VARCHAR(30) NOT NULL DEFAULT 'NUEVO',
          canal_ingreso VARCHAR(30) NOT NULL DEFAULT 'PORTAL_PUBLICO',
          solicitante_nombre VARCHAR(150) NOT NULL,
          solicitante_correo VARCHAR(150),
          solicitante_telefono VARCHAR(50),
          solicitante_area VARCHAR(150),
          creado_por_usuario_id INT REFERENCES "InventariosTI".usuarios_sistema(id) ON DELETE SET NULL,
          sede_id INT REFERENCES "InventariosTI".sedes(id) ON DELETE SET NULL,
          ubicacion_detalle VARCHAR(200),
          origen_activo VARCHAR(20),
          activo_id INT,
          placa_o_anydesk VARCHAR(100),
          tecnico_asignado_id INT REFERENCES "InventariosTI".usuarios_sistema(id) ON DELETE SET NULL,
          solucion_aplicada TEXT,
          mantenimiento_id INT REFERENCES "InventariosTI".mantenimientos(id) ON DELETE SET NULL,
          calificacion INT CHECK (calificacion IS NULL OR (calificacion >= 1 AND calificacion <= 5)),
          comentario_calificacion TEXT,
          fecha_asignacion TIMESTAMP,
          fecha_primera_respuesta TIMESTAMP,
          fecha_resolucion TIMESTAMP,
          fecha_cierre TIMESTAMP,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS "InventariosTI".tickets_mensajes (
          id SERIAL PRIMARY KEY,
          ticket_id INT NOT NULL REFERENCES "InventariosTI".tickets_soporte(id) ON DELETE CASCADE,
          autor_tipo VARCHAR(20) NOT NULL,
          autor_usuario_id INT REFERENCES "InventariosTI".usuarios_sistema(id) ON DELETE SET NULL,
          autor_nombre VARCHAR(150) NOT NULL,
          mensaje TEXT NOT NULL,
          es_interno BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS "InventariosTI".tickets_eventos (
          id SERIAL PRIMARY KEY,
          ticket_id INT NOT NULL REFERENCES "InventariosTI".tickets_soporte(id) ON DELETE CASCADE,
          tipo_evento VARCHAR(40) NOT NULL,
          titulo VARCHAR(200) NOT NULL,
          detalle TEXT,
          valor_anterior VARCHAR(150),
          valor_nuevo VARCHAR(150),
          actor_tipo VARCHAR(20) NOT NULL,
          actor_usuario_id INT REFERENCES "InventariosTI".usuarios_sistema(id) ON DELETE SET NULL,
          actor_nombre VARCHAR(150) NOT NULL,
          es_interno BOOLEAN NOT NULL DEFAULT false,
          metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        UPDATE "InventariosTI".tickets_soporte
        SET codigo = REGEXP_REPLACE(codigo, '^TKT-\d{4}-', 'TKT-')
        WHERE codigo ~ '^TKT-\d{4}-';
      `);
    } catch (err: any) {
      this.logger.warn(`No se pudo verificar DDL inicial de tickets: ${err.message}`);
    }
  }

  private normalizeCodigo(raw: string): string {
    const clean = (raw || '').trim().toUpperCase();
    if (!clean) return '';
    if (/^\d+$/.test(clean)) {
      return `TKT-${clean.padStart(4, '0')}`;
    }
    return clean.replace(/^TKT-\d{4}-/, 'TKT-');
  }

  private assertCanManageSupport(user: AuthenticatedUser) {
    if (user.rol !== 'ADMIN' && user.rol !== 'TECNICO') {
      throw new ForbiddenException('El perfil Auditor es de solo lectura en soporte técnico');
    }
  }

  private async withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  private async registrarEvento(client: PoolClient, input: InsertEventoInput) {
    await client.query(
      `INSERT INTO tickets_eventos (
        ticket_id, tipo_evento, titulo, detalle, valor_anterior, valor_nuevo,
        actor_tipo, actor_usuario_id, actor_nombre, es_interno, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)`,
      [
        input.ticketId,
        input.tipoEvento,
        input.titulo,
        input.detalle ?? null,
        input.valorAnterior ?? null,
        input.valorNuevo ?? null,
        input.actorTipo,
        input.actorUsuarioId ?? null,
        input.actorNombre,
        input.esInterno ?? false,
        JSON.stringify(input.metadata ?? {}),
      ],
    );
  }

  private async resolveUsuarioNombre(client: PoolClient, userId?: number | null): Promise<string | null> {
    if (!userId) return null;
    const res = await client.query(
      'SELECT id, nombre_completo FROM usuarios_sistema WHERE id = $1',
      [userId],
    );
    if (res.rows.length === 0) {
      throw new BadRequestException(`El usuario técnico con ID ${userId} no existe`);
    }
    return res.rows[0].nombre_completo;
  }

  private async resolveActivoEtiqueta(
    client: PoolClient,
    origen?: string | null,
    activoId?: number | null,
  ): Promise<string | null> {
    if (!origen || !activoId) return null;
    if (origen === 'SEDE') {
      const res = await client.query(
        'SELECT nombre_computo, modelo_computo, placa_sistemas FROM inventario_sedes WHERE id = $1',
        [activoId],
      );
      if (res.rows.length === 0) {
        throw new BadRequestException(`El equipo de Sede con ID ${activoId} no existe`);
      }
      const row = res.rows[0];
      return `${row.nombre_computo || row.modelo_computo || 'Equipo TI'}${row.placa_sistemas ? ` (${row.placa_sistemas})` : ''}`;
    }
    if (origen === 'PDV') {
      const res = await client.query(
        'SELECT pdv_nombre, pc_placa FROM equipos_pdv WHERE id = $1',
        [activoId],
      );
      if (res.rows.length === 0) {
        throw new BadRequestException(`El PDV con ID ${activoId} no existe`);
      }
      const row = res.rows[0];
      return `${row.pdv_nombre}${row.pc_placa ? ` (${row.pc_placa})` : ''}`;
    }
    return null;
  }

  async getTecnicos() {
    const res = await this.db.query(`
      SELECT id, correo, nombre_completo, rol
      FROM usuarios_sistema
      WHERE activo = true AND rol IN ('ADMIN', 'TECNICO')
      ORDER BY CASE WHEN rol = 'TECNICO' THEN 0 ELSE 1 END, nombre_completo ASC
    `);
    return res.rows;
  }

  async getKpis(currentUserId?: number) {
    const countsRes = await this.db.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE estado = 'NUEVO')::int AS nuevos,
        COUNT(*) FILTER (WHERE estado = 'ASIGNADO')::int AS asignados,
        COUNT(*) FILTER (WHERE estado = 'EN_PROCESO')::int AS en_proceso,
        COUNT(*) FILTER (WHERE estado = 'ESPERANDO_USUARIO')::int AS esperando_usuario,
        COUNT(*) FILTER (WHERE estado = 'RESUELTO')::int AS resueltos,
        COUNT(*) FILTER (WHERE estado = 'CERRADO')::int AS cerrados,
        COUNT(*) FILTER (WHERE estado = 'CANCELADO')::int AS cancelados,
        COUNT(*) FILTER (WHERE estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO'))::int AS abiertos_total,
        COUNT(*) FILTER (WHERE tecnico_asignado_id IS NULL AND estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO'))::int AS sin_asignar,
        COUNT(*) FILTER (WHERE prioridad = 'CRITICA' AND estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO'))::int AS criticos_abiertos,
        COUNT(*) FILTER (WHERE tecnico_asignado_id = $1 AND estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO'))::int AS mis_tickets_abiertos,
        ROUND(AVG(EXTRACT(EPOCH FROM (fecha_primera_respuesta - created_at)) / 60.0) FILTER (WHERE fecha_primera_respuesta IS NOT NULL))::int AS promedio_primera_respuesta_min,
        ROUND(AVG(EXTRACT(EPOCH FROM (fecha_resolucion - created_at)) / 60.0) FILTER (WHERE fecha_resolucion IS NOT NULL))::int AS promedio_resolucion_min
      FROM tickets_soporte
    `,
      [currentUserId || 0],
    );

    const categoriasRes = await this.db.query(`
      SELECT categoria, COUNT(*)::int AS total
      FROM tickets_soporte
      GROUP BY categoria
      ORDER BY total DESC
    `);

    const prioridadesRes = await this.db.query(`
      SELECT prioridad, COUNT(*)::int AS total
      FROM tickets_soporte
      GROUP BY prioridad
      ORDER BY total DESC
    `);

    const recientesRes = await this.db.query(`
      SELECT
        t.id,
        t.codigo,
        t.asunto,
        t.categoria,
        t.prioridad,
        t.estado,
        t.solicitante_nombre,
        t.created_at,
        t.updated_at,
        s.nombre AS sede_nombre,
        u.nombre_completo AS tecnico_nombre
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
      ORDER BY t.created_at DESC
      LIMIT 6
    `);

    return {
      resumen: countsRes.rows[0],
      por_categoria: categoriasRes.rows,
      por_prioridad: prioridadesRes.rows,
      recientes: recientesRes.rows,
      sla_horas: SLA_HORAS_POR_PRIORIDAD,
    };
  }

  async getAreas(): Promise<string[]> {
    try {
      const res = await this.db.query(`
        SELECT DISTINCT TRIM(nombre) AS area
        FROM rrhh.area
        WHERE estado = true AND nombre IS NOT NULL AND TRIM(nombre) <> ''
        ORDER BY area ASC
      `);
      if (res.rows.length > 0) {
        return res.rows.map((r: any) => r.area);
      }
    } catch {
      // Respaldo si el esquema rrhh no está disponible en el entorno actual
    }

    const fallback = await this.db.query(`
      SELECT DISTINCT TRIM(solicitante_area) AS area
      FROM tickets_soporte
      WHERE solicitante_area IS NOT NULL AND TRIM(solicitante_area) <> ''
      ORDER BY area ASC
    `);
    return fallback.rows.map((r: any) => r.area);
  }

  async findAll(filters: FilterTicketsDto, currentUserId?: number) {
    const page = filters.page ? Math.max(1, Number(filters.page)) : 1;
    const limit = filters.limit ? Math.min(100, Math.max(1, Number(filters.limit))) : 20;
    const offset = (page - 1) * limit;

    const conditions: string[] = ['1=1'];
    const params: any[] = [];

    if (filters.estado) {
      if (filters.estado === 'ACTIVOS') {
        conditions.push(`t.estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO')`);
      } else if (filters.estado === 'CERRADOS_RESUELTOS') {
        conditions.push(`t.estado IN ('RESUELTO', 'CERRADO', 'CANCELADO')`);
      } else {
        params.push(filters.estado);
        conditions.push(`t.estado = $${params.length}`);
      }
    }

    if (filters.prioridad) {
      params.push(filters.prioridad);
      conditions.push(`t.prioridad = $${params.length}`);
    }

    if (filters.categoria) {
      params.push(filters.categoria);
      conditions.push(`t.categoria = $${params.length}`);
    }

    if (filters.area && filters.area.trim()) {
      params.push(filters.area.trim());
      conditions.push(`LOWER(TRIM(COALESCE(t.solicitante_area, ''))) = LOWER(TRIM($${params.length}))`);
    }

    if (filters.sede_id) {
      params.push(Number(filters.sede_id));
      conditions.push(`t.sede_id = $${params.length}`);
    }

    if (filters.tecnico_asignado_id) {
      params.push(Number(filters.tecnico_asignado_id));
      conditions.push(`t.tecnico_asignado_id = $${params.length}`);
    } else if (filters.sin_asignar === 'true') {
      conditions.push(`t.tecnico_asignado_id IS NULL`);
    }

    if (filters.search && filters.search.trim()) {
      params.push(`%${filters.search.trim()}%`);
      const idx = params.length;
      conditions.push(`(
        t.codigo ILIKE $${idx} OR
        t.asunto ILIKE $${idx} OR
        t.solicitante_nombre ILIKE $${idx} OR
        COALESCE(t.solicitante_correo, '') ILIKE $${idx} OR
        COALESCE(t.solicitante_area, '') ILIKE $${idx} OR
        COALESCE(t.placa_o_anydesk, '') ILIKE $${idx} OR
        COALESCE(s.nombre, '') ILIKE $${idx}
      )`);
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await this.db.query(
      `SELECT COUNT(t.id)::int AS total
       FROM tickets_soporte t
       LEFT JOIN sedes s ON t.sede_id = s.id
       WHERE ${whereClause}`,
      params,
    );
    const total = countRes.rows[0]?.total || 0;

    const dataParams = [...params, limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const dataRes = await this.db.query(
      `
      SELECT
        t.*,
        s.nombre AS sede_nombre,
        s.tipo AS sede_tipo,
        s.ciudad AS sede_ciudad,
        u.nombre_completo AS tecnico_nombre,
        u.correo AS tecnico_correo,
        COALESCE(inv.nombre_computo, pdv.pdv_nombre) AS activo_nombre,
        COALESCE(inv.placa_sistemas, inv.placa_inventario, pdv.pc_placa) AS activo_placa,
        (SELECT COUNT(*)::int FROM tickets_mensajes tm WHERE tm.ticket_id = t.id) AS total_mensajes,
        (SELECT COUNT(*)::int FROM tickets_eventos te WHERE te.ticket_id = t.id) AS total_eventos
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
      LEFT JOIN inventario_sedes inv ON t.origen_activo = 'SEDE' AND t.activo_id = inv.id
      LEFT JOIN equipos_pdv pdv ON t.origen_activo = 'PDV' AND t.activo_id = pdv.id
      WHERE ${whereClause}
      ORDER BY
        CASE WHEN t.estado IN ('NUEVO', 'ASIGNADO', 'EN_PROCESO', 'ESPERANDO_USUARIO') THEN 0 ELSE 1 END ASC,
        CASE t.prioridad
          WHEN 'CRITICA' THEN 1
          WHEN 'ALTA' THEN 2
          WHEN 'MEDIA' THEN 3
          ELSE 4
        END ASC,
        t.created_at DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `,
      dataParams,
    );

    return {
      data: dataRes.rows,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        currentUserId: currentUserId || null,
      },
    };
  }

  async findOneInternal(id: number) {
    const ticketRes = await this.db.query(
      `
      SELECT
        t.*,
        s.nombre AS sede_nombre,
        s.tipo AS sede_tipo,
        s.ciudad AS sede_ciudad,
        s.direccion AS sede_direccion,
        u.nombre_completo AS tecnico_nombre,
        u.correo AS tecnico_correo,
        cu.nombre_completo AS creado_por_nombre,
        COALESCE(inv.nombre_computo, pdv.pdv_nombre) AS activo_nombre,
        COALESCE(inv.modelo_computo, pdv.pc_modelo) AS activo_modelo,
        COALESCE(inv.placa_sistemas, inv.placa_inventario, pdv.pc_placa) AS activo_placa,
        COALESCE(inv.id_anydesk, pdv.anydesk) AS activo_anydesk,
        inv.usuario_asignado AS activo_usuario_asignado
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
      LEFT JOIN usuarios_sistema cu ON t.creado_por_usuario_id = cu.id
      LEFT JOIN inventario_sedes inv ON t.origen_activo = 'SEDE' AND t.activo_id = inv.id
      LEFT JOIN equipos_pdv pdv ON t.origen_activo = 'PDV' AND t.activo_id = pdv.id
      WHERE t.id = $1
    `,
      [id],
    );

    if (ticketRes.rows.length === 0) {
      throw new NotFoundException(`Ticket con ID ${id} no encontrado`);
    }

    const mensajesRes = await this.db.query(
      `SELECT * FROM tickets_mensajes WHERE ticket_id = $1 ORDER BY created_at ASC, id ASC`,
      [id],
    );

    const eventosRes = await this.db.query(
      `SELECT * FROM tickets_eventos WHERE ticket_id = $1 ORDER BY created_at ASC, id ASC`,
      [id],
    );

    const notificaciones = await this.ticketNotifications.getForTicketInternal(id);

    return {
      ticket: ticketRes.rows[0],
      mensajes: mensajesRes.rows,
      eventos: eventosRes.rows,
      notificaciones,
    };
  }

  async createPublic(dto: CreatePublicTicketDto, actorUser: AuthenticatedUser | null = null) {
    try {
      return await this.createTicketCore(dto, TicketCanal.PORTAL_PUBLICO, actorUser);
    } catch (err: any) {
      if (dto?.solicitante_correo) {
        void this.ticketMailService.sendTicketErrorRadicacion({
          to: dto.solicitante_correo,
          solicitanteNombre: dto.solicitante_nombre,
          asunto: dto.asunto,
          errorDetalle: err?.message,
        });
      }
      throw err;
    }
  }

  async getMisSolicitudes(user: AuthenticatedUser) {
    const res = await this.db.query(
      `
      SELECT
        t.id,
        t.codigo,
        t.asunto,
        t.categoria,
        t.prioridad,
        t.estado,
        t.solicitante_nombre,
        t.solicitante_correo,
        t.created_at,
        t.updated_at,
        s.nombre AS sede_nombre,
        (SELECT COUNT(*)::int FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id AND tn.leida_en_portal = false) AS notificaciones_no_leidas,
        (SELECT tn.estado_nuevo FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_estado,
        (SELECT tn.mensaje FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_mensaje,
        (SELECT tn.created_at FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_fecha
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      WHERE t.creado_por_usuario_id = $1
         OR ($2 <> '' AND LOWER(COALESCE(t.solicitante_correo, '')) = LOWER($2))
         OR ($3 <> '' AND LOWER(COALESCE(t.solicitante_nombre, '')) = LOWER($3))
      ORDER BY t.created_at DESC
      LIMIT 100
      `,
      [user.id, (user.correo || '').trim(), (user.nombre || '').trim()],
    );
    return res.rows;
  }

  async createInternal(dto: CreateInternalTicketDto, user: AuthenticatedUser) {
    this.assertCanManageSupport(user);
    return this.createTicketCore(dto, TicketCanal.CONSOLA_TI, user, dto.tecnico_asignado_id);
  }

  private async createTicketCore(
    dto: CreatePublicTicketDto | CreateInternalTicketDto,
    canal: TicketCanal,
    actorUser: AuthenticatedUser | null,
    tecnicoAsignadoId?: number,
  ) {
    const ticket = await this.withTransaction(async (client) => {
      const tecnicoNombre = tecnicoAsignadoId
        ? await this.resolveUsuarioNombre(client, tecnicoAsignadoId)
        : null;
      const activoEtiqueta = await this.resolveActivoEtiqueta(client, dto.origen_activo, dto.activo_id);

      const estadoInicial = tecnicoAsignadoId ? TicketEstado.ASIGNADO : TicketEstado.NUEVO;
      const prioridad = dto.prioridad || TicketPrioridad.MEDIA;

      const insRes = await client.query(
        `INSERT INTO tickets_soporte (
          codigo, asunto, descripcion, categoria, prioridad, estado, canal_ingreso,
          solicitante_nombre, solicitante_correo, solicitante_telefono, solicitante_area,
          creado_por_usuario_id, sede_id, ubicacion_detalle,
          origen_activo, activo_id, placa_o_anydesk,
          tecnico_asignado_id, fecha_asignacion
        ) VALUES (
          'TKT-' || LPAD(nextval('"InventariosTI".tickets_codigo_seq')::TEXT, 4, '0'),
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10,
          $11, $12, $13,
          $14, $15, $16,
          $17, $18
        ) RETURNING *`,
        [
          dto.asunto.trim(),
          dto.descripcion.trim(),
          dto.categoria,
          prioridad,
          estadoInicial,
          canal,
          dto.solicitante_nombre.trim(),
          dto.solicitante_correo?.trim() || null,
          dto.solicitante_telefono?.trim() || null,
          dto.solicitante_area?.trim() || null,
          actorUser?.id ?? null,
          dto.sede_id ?? null,
          dto.ubicacion_detalle?.trim() || null,
          dto.origen_activo ?? null,
          dto.activo_id ?? null,
          dto.placa_o_anydesk?.trim() || null,
          tecnicoAsignadoId ?? null,
          tecnicoAsignadoId ? new Date() : null,
        ],
      );

      const ticket = insRes.rows[0];

      await this.registrarEvento(client, {
        ticketId: ticket.id,
        tipoEvento: TicketEventoTipo.CREADO,
        titulo:
          canal === TicketCanal.PORTAL_PUBLICO
            ? `Solicitud radicada por ${dto.solicitante_nombre.trim()}`
            : `Ticket registrado en Consola TI por ${actorUser?.nombre || 'Soporte TI'}`,
        detalle:
          canal === TicketCanal.PORTAL_PUBLICO
            ? `Canal: Portal Público • Prioridad: ${prioridad}`
            : `Solicitante: ${dto.solicitante_nombre.trim()} • Prioridad: ${prioridad}`,
        valorNuevo: TicketEstado.NUEVO,
        actorTipo: actorUser ? (actorUser.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO') : 'SOLICITANTE',
        actorUsuarioId: actorUser?.id ?? null,
        actorNombre: actorUser?.nombre || dto.solicitante_nombre.trim(),
        esInterno: false,
      });

      if (activoEtiqueta) {
        await this.registrarEvento(client, {
          ticketId: ticket.id,
          tipoEvento: TicketEventoTipo.ACTIVO_VINCULADO,
          titulo: 'Activo tecnológico vinculado',
          detalle: `Origen ${dto.origen_activo}: ${activoEtiqueta}`,
          valorNuevo: activoEtiqueta,
          actorTipo: 'SISTEMA',
          actorNombre: 'Sistema TI',
          esInterno: false,
        });
      }

      if (tecnicoAsignadoId && tecnicoNombre) {
        await this.registrarEvento(client, {
          ticketId: ticket.id,
          tipoEvento: TicketEventoTipo.ASIGNADO,
          titulo: `Ticket asignado a ${tecnicoNombre}`,
          detalle: 'Asignación realizada al radicar el ticket.',
          valorAnterior: 'Sin asignar',
          valorNuevo: tecnicoNombre,
          actorTipo: actorUser?.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO',
          actorUsuarioId: actorUser?.id ?? null,
          actorNombre: actorUser?.nombre || 'Soporte TI',
          esInterno: false,
        });
      }

      return ticket;
    });

    await this.ticketNotifications.notifyStatusChange({
      ticketId: ticket.id,
      estadoAnterior: null,
      estadoNuevo: ticket.estado,
      actorNombre: actorUser?.nombre || dto.solicitante_nombre.trim(),
      esCreacion: true,
    });

    return ticket;
  }

  async assignToMe(id: number, user: AuthenticatedUser) {
    this.assertCanManageSupport(user);

    const statusChange = await this.withTransaction(async (client) => {
      const currentRes = await client.query('SELECT * FROM tickets_soporte WHERE id = $1 FOR UPDATE', [id]);
      if (currentRes.rows.length === 0) {
        throw new NotFoundException(`Ticket ID ${id} no encontrado`);
      }
      const current = currentRes.rows[0];
      const prevTecnicoNombre = await this.resolveUsuarioNombre(client, current.tecnico_asignado_id);

      const nextEstado =
        current.estado === TicketEstado.NUEVO ? TicketEstado.ASIGNADO : current.estado;

      await client.query(
        `UPDATE tickets_soporte SET
          tecnico_asignado_id = $1,
          estado = $2,
          fecha_asignacion = COALESCE(fecha_asignacion, CURRENT_TIMESTAMP),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $3`,
        [user.id, nextEstado, id],
      );

      if (current.tecnico_asignado_id !== user.id) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: current.tecnico_asignado_id
            ? TicketEventoTipo.REASIGNADO
            : TicketEventoTipo.ASIGNADO,
          titulo: current.tecnico_asignado_id
            ? `Ticket reasignado a ${user.nombre}`
            : `Ticket tomado por ${user.nombre}`,
          detalle: 'Auto-asignación desde la Mesa de Ayuda.',
          valorAnterior: prevTecnicoNombre || 'Sin asignar',
          valorNuevo: user.nombre,
          actorTipo: user.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO',
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      if (nextEstado !== current.estado) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.CAMBIO_ESTADO,
          titulo: `Estado actualizado a ${nextEstado}`,
          valorAnterior: current.estado,
          valorNuevo: nextEstado,
          actorTipo: user.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO',
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      return { changed: nextEstado !== current.estado, prev: current.estado, next: nextEstado };
    });

    if (statusChange.changed) {
      await this.ticketNotifications.notifyStatusChange({
        ticketId: id,
        estadoAnterior: statusChange.prev,
        estadoNuevo: statusChange.next,
        actorNombre: user.nombre,
      });
    }

    return this.findOneInternal(id);
  }

  async updateGestion(id: number, dto: UpdateTicketGestionDto, user: AuthenticatedUser) {
    this.assertCanManageSupport(user);

    const statusChange = await this.withTransaction(async (client) => {
      const currentRes = await client.query('SELECT * FROM tickets_soporte WHERE id = $1 FOR UPDATE', [id]);
      if (currentRes.rows.length === 0) {
        throw new NotFoundException(`Ticket ID ${id} no encontrado`);
      }
      const current = currentRes.rows[0];

      const actorTipo = user.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO';
      const nextTecnicoId =
        dto.tecnico_asignado_id !== undefined ? dto.tecnico_asignado_id : current.tecnico_asignado_id;
      const nextPrioridad = dto.prioridad ?? current.prioridad;
      const nextCategoria = dto.categoria ?? current.categoria;
      const nextSedeId = dto.sede_id !== undefined ? dto.sede_id : current.sede_id;
      const nextOrigenActivo =
        dto.origen_activo !== undefined ? dto.origen_activo : current.origen_activo;
      const nextActivoId = dto.activo_id !== undefined ? dto.activo_id : current.activo_id;
      const nextPlacaAnydesk =
        dto.placa_o_anydesk !== undefined ? dto.placa_o_anydesk : current.placa_o_anydesk;
      const nextSolucion =
        dto.solucion_aplicada !== undefined ? dto.solucion_aplicada : current.solucion_aplicada;
      const nextSolicitanteCorreo =
        dto.solicitante_correo !== undefined
          ? dto.solicitante_correo?.trim() || null
          : current.solicitante_correo;

      let nextEstado = dto.estado ?? current.estado;
      if (
        !dto.estado &&
        current.estado === TicketEstado.NUEVO &&
        nextTecnicoId &&
        nextTecnicoId !== current.tecnico_asignado_id
      ) {
        nextEstado = TicketEstado.ASIGNADO;
      }

      if (nextEstado === TicketEstado.RESUELTO && (!nextSolucion || !nextSolucion.trim())) {
        throw new BadRequestException(
          'Debes registrar la solución aplicada para marcar el ticket como RESUELTO',
        );
      }

      const prevTecnicoNombre = await this.resolveUsuarioNombre(client, current.tecnico_asignado_id);
      const nextTecnicoNombre = await this.resolveUsuarioNombre(client, nextTecnicoId);

      const activoChanged =
        (dto.origen_activo !== undefined || dto.activo_id !== undefined) &&
        (nextOrigenActivo !== current.origen_activo || nextActivoId !== current.activo_id);
      const nextActivoEtiqueta = activoChanged
        ? await this.resolveActivoEtiqueta(client, nextOrigenActivo, nextActivoId)
        : null;

      const setPrimeraRespuesta =
        nextEstado === TicketEstado.EN_PROCESO ||
        nextEstado === TicketEstado.ESPERANDO_USUARIO ||
        nextEstado === TicketEstado.RESUELTO;

      const setResolucion =
        nextEstado === TicketEstado.RESUELTO || nextEstado === TicketEstado.CERRADO;
      const setCierre = nextEstado === TicketEstado.CERRADO;

      await client.query(
        `UPDATE tickets_soporte SET
          estado = $1,
          prioridad = $2,
          categoria = $3,
          tecnico_asignado_id = $4,
          sede_id = $5,
          origen_activo = $6,
          activo_id = $7,
          placa_o_anydesk = $8,
          solucion_aplicada = $9,
          solicitante_correo = $10,
          fecha_asignacion = CASE WHEN $4::int IS NOT NULL THEN COALESCE(fecha_asignacion, CURRENT_TIMESTAMP) ELSE fecha_asignacion END,
          fecha_primera_respuesta = CASE WHEN $11::boolean THEN COALESCE(fecha_primera_respuesta, CURRENT_TIMESTAMP) ELSE fecha_primera_respuesta END,
          fecha_resolucion = CASE WHEN $12::boolean THEN COALESCE(fecha_resolucion, CURRENT_TIMESTAMP) ELSE fecha_resolucion END,
          fecha_cierre = CASE WHEN $13::boolean THEN COALESCE(fecha_cierre, CURRENT_TIMESTAMP) ELSE fecha_cierre END,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $14`,
        [
          nextEstado,
          nextPrioridad,
          nextCategoria,
          nextTecnicoId ?? null,
          nextSedeId ?? null,
          nextOrigenActivo ?? null,
          nextActivoId ?? null,
          nextPlacaAnydesk ?? null,
          nextSolucion ?? null,
          nextSolicitanteCorreo ?? null,
          setPrimeraRespuesta,
          setResolucion,
          setCierre,
          id,
        ],
      );

      // Eventos granulares en Línea de Vida
      if (nextTecnicoId !== current.tecnico_asignado_id) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: current.tecnico_asignado_id
            ? TicketEventoTipo.REASIGNADO
            : TicketEventoTipo.ASIGNADO,
          titulo: nextTecnicoNombre
            ? current.tecnico_asignado_id
              ? `Ticket reasignado a ${nextTecnicoNombre}`
              : `Ticket asignado a ${nextTecnicoNombre}`
            : 'Ticket desasignado',
          detalle: dto.comentario_cambio || null,
          valorAnterior: prevTecnicoNombre || 'Sin asignar',
          valorNuevo: nextTecnicoNombre || 'Sin asignar',
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      if (nextPrioridad !== current.prioridad) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.CAMBIO_PRIORIDAD,
          titulo: `Prioridad actualizada a ${nextPrioridad}`,
          detalle: dto.comentario_cambio || null,
          valorAnterior: current.prioridad,
          valorNuevo: nextPrioridad,
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      if (activoChanged) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.ACTIVO_VINCULADO,
          titulo: nextActivoEtiqueta
            ? `Activo vinculado: ${nextActivoEtiqueta}`
            : 'Desvinculación de activo',
          valorNuevo: nextActivoEtiqueta || 'Ninguno',
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      if (
        dto.solucion_aplicada !== undefined &&
        dto.solucion_aplicada.trim() !== (current.solucion_aplicada || '').trim() &&
        dto.solucion_aplicada.trim().length > 0
      ) {
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.SOLUCION_REGISTRADA,
          titulo: 'Solución técnica documentada',
          detalle: dto.solucion_aplicada.trim(),
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      if (nextEstado !== current.estado) {
        const esReapertura =
          (current.estado === TicketEstado.RESUELTO || current.estado === TicketEstado.CERRADO) &&
          nextEstado === TicketEstado.EN_PROCESO;

        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: esReapertura ? TicketEventoTipo.REABIERTO : TicketEventoTipo.CAMBIO_ESTADO,
          titulo: esReapertura
            ? 'Ticket reabierto para nueva revisión'
            : `Estado actualizado a ${nextEstado}`,
          detalle: dto.comentario_cambio || null,
          valorAnterior: current.estado,
          valorNuevo: nextEstado,
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });
      }

      // Registro automático en Mantenimientos si aplica
      if (
        dto.registrar_mantenimiento === true &&
        !current.mantenimiento_id &&
        nextOrigenActivo &&
        nextActivoId
      ) {
        const descMant = `[Ticket ${current.codigo}] ${current.asunto}${
          nextSolucion ? ` — Solución: ${nextSolucion.trim()}` : ''
        }`;
        const mantRes = await client.query(
          `INSERT INTO mantenimientos (
            origen, registro_id, tipo, descripcion, tecnico_responsable,
            estado, fecha_programada, fecha_realizado
          ) VALUES ($1, $2, 'CORRECTIVO', $3, $4, 'FINALIZADO', $5, CURRENT_TIMESTAMP)
          RETURNING id`,
          [
            nextOrigenActivo,
            nextActivoId,
            descMant,
            nextTecnicoNombre || user.nombre,
            current.created_at,
          ],
        );
        const mantId = mantRes.rows[0].id;
        await client.query(`UPDATE tickets_soporte SET mantenimiento_id = $1 WHERE id = $2`, [
          mantId,
          id,
        ]);
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.MANTENIMIENTO_VINCULADO,
          titulo: `Intervención registrada en Mantenimientos (#${mantId})`,
          detalle: descMant,
          valorNuevo: `Mantenimiento #${mantId}`,
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
          metadata: { mantenimiento_id: mantId },
        });
      }

      return {
        changed: String(nextEstado).trim().toUpperCase() !== String(current.estado).trim().toUpperCase(),
        prev: current.estado,
        next: nextEstado,
        contexto: dto.comentario_cambio || (nextEstado === TicketEstado.RESUELTO ? nextSolucion : null),
      };
    });

    if (statusChange.changed) {
      await this.ticketNotifications.notifyStatusChange({
        ticketId: id,
        estadoAnterior: statusChange.prev,
        estadoNuevo: statusChange.next,
        actorNombre: user.nombre,
        contextoAdicional: statusChange.contexto,
      });
    }

    return this.findOneInternal(id);
  }

  async addInternalMessage(id: number, dto: AddInternalMessageDto, user: AuthenticatedUser) {
    this.assertCanManageSupport(user);

    const statusChange = await this.withTransaction(async (client) => {
      const currentRes = await client.query('SELECT * FROM tickets_soporte WHERE id = $1 FOR UPDATE', [id]);
      if (currentRes.rows.length === 0) {
        throw new NotFoundException(`Ticket ID ${id} no encontrado`);
      }
      const current = currentRes.rows[0];
      const esInterno = Boolean(dto.es_interno);
      const actorTipo = user.rol === 'ADMIN' ? 'ADMIN' : 'TECNICO';

      await client.query(
        `INSERT INTO tickets_mensajes (
          ticket_id, autor_tipo, autor_usuario_id, autor_nombre, mensaje, es_interno
        ) VALUES ($1, 'TECNICO', $2, $3, $4, $5)`,
        [id, user.id, user.nombre, dto.mensaje.trim(), esInterno],
      );

      if (esInterno) {
        await client.query(`UPDATE tickets_soporte SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [id]);
        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.NOTA_INTERNA,
          titulo: `Nota interna registrada por ${user.nombre}`,
          detalle: dto.mensaje.trim(),
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: true,
        });
        return { changed: false, prev: current.estado, next: current.estado };
      } else {
        let nextEstado = dto.nuevo_estado ?? current.estado;
        if (
          !dto.nuevo_estado &&
          (current.estado === TicketEstado.NUEVO || current.estado === TicketEstado.ASIGNADO)
        ) {
          nextEstado = TicketEstado.EN_PROCESO;
        }

        const nextTecnicoId = current.tecnico_asignado_id ?? user.id;

        if (nextEstado === TicketEstado.RESUELTO && !current.solucion_aplicada) {
          throw new BadRequestException(
            'Registra primero la solución aplicada en el panel de gestión antes de marcar como RESUELTO',
          );
        }

        await client.query(
          `UPDATE tickets_soporte SET
            tecnico_asignado_id = $1,
            estado = $2::varchar,
            fecha_asignacion = COALESCE(fecha_asignacion, CURRENT_TIMESTAMP),
            fecha_primera_respuesta = COALESCE(fecha_primera_respuesta, CURRENT_TIMESTAMP),
            fecha_resolucion = CASE WHEN $2::varchar IN ('RESUELTO', 'CERRADO') THEN COALESCE(fecha_resolucion, CURRENT_TIMESTAMP) ELSE fecha_resolucion END,
            fecha_cierre = CASE WHEN $2::varchar = 'CERRADO' THEN COALESCE(fecha_cierre, CURRENT_TIMESTAMP) ELSE fecha_cierre END,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $3`,
          [nextTecnicoId, nextEstado, id],
        );

        if (!current.tecnico_asignado_id) {
          await this.registrarEvento(client, {
            ticketId: id,
            tipoEvento: TicketEventoTipo.ASIGNADO,
            titulo: `Ticket asignado automáticamente a ${user.nombre}`,
            valorAnterior: 'Sin asignar',
            valorNuevo: user.nombre,
            actorTipo,
            actorUsuarioId: user.id,
            actorNombre: user.nombre,
            esInterno: false,
          });
        }

        if (nextEstado !== current.estado) {
          await this.registrarEvento(client, {
            ticketId: id,
            tipoEvento: TicketEventoTipo.CAMBIO_ESTADO,
            titulo: `Estado actualizado a ${nextEstado}`,
            valorAnterior: current.estado,
            valorNuevo: nextEstado,
            actorTipo,
            actorUsuarioId: user.id,
            actorNombre: user.nombre,
            esInterno: false,
          });
        }

        await this.registrarEvento(client, {
          ticketId: id,
          tipoEvento: TicketEventoTipo.RESPUESTA_SOPORTE,
          titulo: `Respuesta enviada por ${user.nombre}`,
          detalle: dto.mensaje.trim(),
          actorTipo,
          actorUsuarioId: user.id,
          actorNombre: user.nombre,
          esInterno: false,
        });

        return { changed: nextEstado !== current.estado, prev: current.estado, next: nextEstado };
      }
    });

    if (statusChange.changed) {
      await this.ticketNotifications.notifyStatusChange({
        ticketId: id,
        estadoAnterior: statusChange.prev,
        estadoNuevo: statusChange.next,
        actorNombre: user.nombre,
        contextoAdicional: dto.mensaje.trim(),
      });
    }

    const detalle = await this.findOneInternal(id);
    const t = detalle?.ticket;
    if (!dto.es_interno && !statusChange.changed && t?.solicitante_correo) {
      void this.ticketMailService.sendRespuestaTecnico({
        to: t.solicitante_correo,
        codigo: t.codigo,
        asunto: t.asunto,
        solicitanteNombre: t.solicitante_nombre,
        tecnicoNombre: user.nombre,
        respuesta: dto.mensaje.trim(),
        estadoActual: t.estado,
      });
    }

    return detalle;
  }

  // ==================== PORTAL PÚBLICO ====================

  async getPublicSedes() {
    const res = await this.db.query(`
      SELECT id, nombre, tipo, ciudad
      FROM sedes
      WHERE activo = true
      ORDER BY CASE WHEN tipo = 'PDV' THEN 1 ELSE 0 END, nombre ASC
    `);
    return res.rows;
  }

  async getActivosPorSede(sedeId: number) {
    if (!sedeId || Number.isNaN(sedeId)) return [];

    const sedesInv = await this.db.query(
      `SELECT id, nombre_computo, modelo_computo, placa_sistemas, placa_inventario, id_anydesk, usuario_asignado
       FROM inventario_sedes
       WHERE sede_id = $1
         AND (COALESCE(ubicacion_fisica, '') NOT ILIKE '%pdv%' AND COALESCE(proceso_oficina, '') NOT ILIKE '%pdv%')
       ORDER BY nombre_computo ASC NULLS LAST, id ASC`,
      [sedeId],
    );

    const pdvInv = await this.db.query(
      `SELECT id, pdv_nombre, pc_modelo, pc_placa, anydesk
       FROM equipos_pdv
       WHERE sede_id = $1
       ORDER BY numero ASC NULLS LAST, id ASC`,
      [sedeId],
    );

    const result: any[] = [];
    for (const eq of sedesInv.rows) {
      const placa = eq.placa_sistemas || eq.placa_inventario || '';
      result.push({
        origen: 'SEDE',
        id: eq.id,
        etiqueta: `${eq.nombre_computo || eq.modelo_computo || 'Equipo TI'}${eq.usuario_asignado ? ` — ${eq.usuario_asignado}` : ''}${placa ? ` [Placa ${placa}]` : ''}`,
        placa: placa || null,
        anydesk: eq.id_anydesk || null,
      });
    }

    for (const pdv of pdvInv.rows) {
      result.push({
        origen: 'PDV',
        id: pdv.id,
        etiqueta: `${pdv.pdv_nombre}${pdv.pc_modelo ? ` — ${pdv.pc_modelo}` : ''}${pdv.pc_placa ? ` [Placa ${pdv.pc_placa}]` : ''}`,
        placa: pdv.pc_placa || null,
        anydesk: pdv.anydesk || null,
      });
    }

    return result;
  }

  async searchPublicByContacto(termino: string) {
    const rawClean = (termino || '').trim();
    if (!rawClean) return [];
    const normalizedCode = rawClean.includes('@') ? rawClean : this.normalizeCodigo(rawClean);

    const res = await this.db.query(
      `
      SELECT
        t.codigo,
        t.asunto,
        t.categoria,
        t.prioridad,
        t.estado,
        t.solicitante_nombre,
        t.created_at,
        t.updated_at,
        s.nombre AS sede_nombre,
        (SELECT COUNT(*)::int FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id AND tn.leida_en_portal = false) AS notificaciones_no_leidas,
        (SELECT tn.estado_nuevo FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_estado,
        (SELECT tn.mensaje FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_mensaje,
        (SELECT tn.created_at FROM tickets_notificaciones tn WHERE tn.ticket_id = t.id ORDER BY tn.created_at DESC, tn.id DESC LIMIT 1) AS ultima_notificacion_fecha
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      WHERE UPPER(t.codigo) = UPPER($1)
         OR LOWER(COALESCE(t.solicitante_correo, '')) = LOWER($2)
      ORDER BY t.created_at DESC
      LIMIT 15
    `,
      [normalizedCode, rawClean],
    );

    return res.rows;
  }

  async trackPublicByCodigo(codigo: string) {
    const clean = this.normalizeCodigo(codigo);
    if (!clean) {
      throw new BadRequestException('Debes indicar el código del ticket');
    }

    const res = await this.db.query(
      `
      SELECT
        t.id,
        t.codigo,
        t.asunto,
        t.descripcion,
        t.categoria,
        t.prioridad,
        t.estado,
        t.canal_ingreso,
        t.solicitante_nombre,
        t.solicitante_area,
        t.ubicacion_detalle,
        t.placa_o_anydesk,
        t.solucion_aplicada,
        t.calificacion,
        t.comentario_calificacion,
        t.fecha_asignacion,
        t.fecha_primera_respuesta,
        t.fecha_resolucion,
        t.fecha_cierre,
        t.created_at,
        t.updated_at,
        s.nombre AS sede_nombre,
        s.ciudad AS sede_ciudad,
        u.nombre_completo AS tecnico_nombre
      FROM tickets_soporte t
      LEFT JOIN sedes s ON t.sede_id = s.id
      LEFT JOIN usuarios_sistema u ON t.tecnico_asignado_id = u.id
      WHERE UPPER(TRIM(t.codigo)) = UPPER($1)
    `,
      [clean],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`No se encontró ninguna solicitud con el código "${clean}"`);
    }

    const ticket = res.rows[0];

    const mensajesRes = await this.db.query(
      `SELECT id, ticket_id, autor_tipo, autor_nombre, mensaje, created_at
       FROM tickets_mensajes
       WHERE ticket_id = $1 AND es_interno = false
       ORDER BY created_at ASC, id ASC`,
      [ticket.id],
    );

    const eventosRes = await this.db.query(
      `SELECT id, ticket_id, tipo_evento, titulo, detalle, valor_anterior, valor_nuevo, actor_tipo, actor_nombre, created_at
       FROM tickets_eventos
       WHERE ticket_id = $1 AND es_interno = false
       ORDER BY created_at ASC, id ASC`,
      [ticket.id],
    );

    const notificaciones = await this.ticketNotifications.getForTicketPublic(ticket.id);

    return {
      ticket,
      mensajes: mensajesRes.rows,
      eventos: eventosRes.rows,
      notificaciones,
    };
  }

  async addPublicMessage(codigo: string, dto: AddPublicMessageDto) {
    const clean = this.normalizeCodigo(codigo);
    const statusChange = await this.withTransaction(async (client) => {
      const ticketRes = await client.query(
        'SELECT * FROM tickets_soporte WHERE UPPER(TRIM(codigo)) = UPPER($1) FOR UPDATE',
        [clean],
      );
      if (ticketRes.rows.length === 0) {
        throw new NotFoundException(`Ticket "${clean}" no encontrado`);
      }
      const ticket = ticketRes.rows[0];

      if (ticket.estado === TicketEstado.CERRADO || ticket.estado === TicketEstado.CANCELADO) {
        throw new BadRequestException('No es posible comentar en una solicitud cerrada o cancelada');
      }

      const autorNombre = dto.autor_nombre?.trim() || ticket.solicitante_nombre;

      await client.query(
        `INSERT INTO tickets_mensajes (
          ticket_id, autor_tipo, autor_nombre, mensaje, es_interno
        ) VALUES ($1, 'SOLICITANTE', $2, $3, false)`,
        [ticket.id, autorNombre, dto.mensaje.trim()],
      );

      let nextEstado = ticket.estado;
      if (ticket.estado === TicketEstado.ESPERANDO_USUARIO) {
        nextEstado = TicketEstado.EN_PROCESO;
      }

      await client.query(
        `UPDATE tickets_soporte SET estado = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [nextEstado, ticket.id],
      );

      if (nextEstado !== ticket.estado) {
        await this.registrarEvento(client, {
          ticketId: ticket.id,
          tipoEvento: TicketEventoTipo.CAMBIO_ESTADO,
          titulo: `Estado actualizado a ${nextEstado}`,
          detalle: 'El solicitante respondió y el ticket retomó atención.',
          valorAnterior: ticket.estado,
          valorNuevo: nextEstado,
          actorTipo: 'SISTEMA',
          actorNombre: 'Sistema TI',
          esInterno: false,
        });
      }

      await this.registrarEvento(client, {
        ticketId: ticket.id,
        tipoEvento: TicketEventoTipo.RESPUESTA_SOLICITANTE,
        titulo: `Respuesta del solicitante (${autorNombre})`,
        detalle: dto.mensaje.trim(),
        actorTipo: 'SOLICITANTE',
        actorNombre: autorNombre,
        esInterno: false,
      });

      return {
        ticketId: ticket.id,
        changed: nextEstado !== ticket.estado,
        prev: ticket.estado,
        next: nextEstado,
        actorNombre: autorNombre,
      };
    });

    if (statusChange.changed) {
      await this.ticketNotifications.notifyStatusChange({
        ticketId: statusChange.ticketId,
        estadoAnterior: statusChange.prev,
        estadoNuevo: statusChange.next,
        actorNombre: statusChange.actorNombre,
      });
    }

    return this.trackPublicByCodigo(clean);
  }

  async confirmOrReopenPublic(codigo: string, dto: ConfirmOrReopenPublicDto) {
    const clean = this.normalizeCodigo(codigo);
    const statusChange = await this.withTransaction(async (client) => {
      const ticketRes = await client.query(
        'SELECT * FROM tickets_soporte WHERE UPPER(TRIM(codigo)) = UPPER($1) FOR UPDATE',
        [clean],
      );
      if (ticketRes.rows.length === 0) {
        throw new NotFoundException(`Ticket "${clean}" no encontrado`);
      }
      const ticket = ticketRes.rows[0];

      if (dto.accion === 'CONFIRMAR_CIERRE') {
        if (ticket.estado !== TicketEstado.RESUELTO) {
          throw new BadRequestException('Solo se puede confirmar el cierre de un ticket en estado RESUELTO');
        }

        await client.query(
          `UPDATE tickets_soporte SET
            estado = 'CERRADO',
            calificacion = COALESCE($1, calificacion),
            comentario_calificacion = COALESCE($2, comentario_calificacion),
            fecha_cierre = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $3`,
          [dto.calificacion ?? null, dto.comentario?.trim() || null, ticket.id],
        );

        if (dto.calificacion) {
          await this.registrarEvento(client, {
            ticketId: ticket.id,
            tipoEvento: TicketEventoTipo.CALIFICADO,
            titulo: `Atención calificada con ${dto.calificacion}/5 estrellas`,
            detalle: dto.comentario?.trim() || null,
            valorNuevo: `${dto.calificacion}/5`,
            actorTipo: 'SOLICITANTE',
            actorNombre: ticket.solicitante_nombre,
            esInterno: false,
          });
        }

        await this.registrarEvento(client, {
          ticketId: ticket.id,
          tipoEvento: TicketEventoTipo.CAMBIO_ESTADO,
          titulo: 'Cierre confirmado por el solicitante',
          detalle: dto.comentario?.trim() || 'El solicitante validó la solución y cerró la solicitud.',
          valorAnterior: ticket.estado,
          valorNuevo: TicketEstado.CERRADO,
          actorTipo: 'SOLICITANTE',
          actorNombre: ticket.solicitante_nombre,
          esInterno: false,
        });

        return {
          ticketId: ticket.id,
          prev: ticket.estado,
          next: TicketEstado.CERRADO,
          actorNombre: ticket.solicitante_nombre,
          contexto: dto.comentario?.trim() || null,
        };
      } else {
        if (ticket.estado !== TicketEstado.RESUELTO && ticket.estado !== TicketEstado.CERRADO) {
          throw new BadRequestException('Solo es posible reabrir tickets resueltos o cerrados');
        }

        const motivo = dto.comentario?.trim() || 'El solicitante indicó que el incidente persiste.';

        await client.query(
          `UPDATE tickets_soporte SET
            estado = 'EN_PROCESO',
            fecha_cierre = NULL,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $1`,
          [ticket.id],
        );

        await client.query(
          `INSERT INTO tickets_mensajes (
            ticket_id, autor_tipo, autor_nombre, mensaje, es_interno
          ) VALUES ($1, 'SOLICITANTE', $2, $3, false)`,
          [ticket.id, ticket.solicitante_nombre, `[Solicitud Reabierta] ${motivo}`],
        );

        await this.registrarEvento(client, {
          ticketId: ticket.id,
          tipoEvento: TicketEventoTipo.REABIERTO,
          titulo: 'Ticket reabierto por el solicitante',
          detalle: motivo,
          valorAnterior: ticket.estado,
          valorNuevo: TicketEstado.EN_PROCESO,
          actorTipo: 'SOLICITANTE',
          actorNombre: ticket.solicitante_nombre,
          esInterno: false,
        });

        return {
          ticketId: ticket.id,
          prev: ticket.estado,
          next: TicketEstado.EN_PROCESO,
          actorNombre: ticket.solicitante_nombre,
          contexto: motivo,
        };
      }
    });

    await this.ticketNotifications.notifyStatusChange({
      ticketId: statusChange.ticketId,
      estadoAnterior: statusChange.prev,
      estadoNuevo: statusChange.next,
      actorNombre: statusChange.actorNombre,
      contextoAdicional: statusChange.contexto,
    });

    return this.trackPublicByCodigo(clean);
  }
}
