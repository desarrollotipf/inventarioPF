const fs = require('fs');
const path = require('path');
const { Pool } = require(path.join(__dirname, '..', 'backend', 'node_modules', 'pg'));
require(path.join(__dirname, '..', 'backend', 'node_modules', 'dotenv')).config({
  path: path.join(__dirname, '..', 'backend', '.env'),
});

async function runMigration() {
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET search_path TO "InventariosTI", public;');

    const sqlPath = path.join(__dirname, 'migration_suite_tickets.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await client.query(sql);

    const countRes = await client.query('SELECT COUNT(*)::int AS total FROM "InventariosTI".tickets_soporte');
    const existingCount = countRes.rows[0]?.total || 0;

    if (existingCount === 0) {
      const tecnicoRes = await client.query(
        `SELECT id, nombre_completo FROM "InventariosTI".usuarios_sistema WHERE rol = 'TECNICO' AND activo = true ORDER BY id ASC LIMIT 1`
      );
      const adminRes = await client.query(
        `SELECT id, nombre_completo FROM "InventariosTI".usuarios_sistema WHERE rol = 'ADMIN' AND activo = true ORDER BY id ASC LIMIT 1`
      );
      const tecnico = tecnicoRes.rows[0] || adminRes.rows[0] || null;

      const pdvSedeRes = await client.query(
        `SELECT p.id AS pdv_id, p.pdv_nombre, p.sede_id, p.pc_placa, p.anydesk
         FROM "InventariosTI".equipos_pdv p
         ORDER BY p.id ASC LIMIT 1`
      );
      const pdvRow = pdvSedeRes.rows[0] || null;

      const sedeAdminRes = await client.query(
        `SELECT id, nombre FROM "InventariosTI".sedes WHERE tipo != 'PDV' AND activo = true ORDER BY id ASC LIMIT 1`
      );
      const sedeAdmin = sedeAdminRes.rows[0] || null;

      const equipoSedeRes = await client.query(
        `SELECT id, nombre_computo, placa_sistemas, sede_id, usuario_asignado, proceso_oficina
         FROM "InventariosTI".inventario_sedes
         WHERE (COALESCE(ubicacion_fisica, '') NOT ILIKE '%pdv%')
         ORDER BY id ASC LIMIT 1`
      );
      const equipoSede = equipoSedeRes.rows[0] || null;

      // Ticket 1: NUEVO desde PDV (POS_CAJA / ALTA)
      const cod1Res = await client.query(
        `SELECT 'TKT-' || LPAD(nextval('"InventariosTI".tickets_codigo_seq')::TEXT, 4, '0') AS codigo`
      );
      const cod1 = cod1Res.rows[0].codigo;
      const t1 = await client.query(
        `INSERT INTO "InventariosTI".tickets_soporte (
          codigo, asunto, descripcion, categoria, prioridad, estado, canal_ingreso,
          solicitante_nombre, solicitante_correo, solicitante_telefono, solicitante_area,
          sede_id, ubicacion_detalle, origen_activo, activo_id, placa_o_anydesk,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, 'POS_CAJA', 'ALTA', 'NUEVO', 'PORTAL_PUBLICO',
          $4, $5, $6, 'Punto de Venta',
          $7, $8, $9, $10, $11,
          CURRENT_TIMESTAMP - INTERVAL '25 minutes', CURRENT_TIMESTAMP - INTERVAL '25 minutes'
        ) RETURNING id`,
        [
          cod1,
          'Impresora térmica POS no imprime tirilla en caja principal',
          'Al facturar la impresora enciende el LED naranja de error y no corta el papel. Se reinició pero persiste.',
          'Administrador PDV',
          'pdv.caja@pollofiesta.com',
          '3105550101',
          pdvRow?.sede_id || null,
          pdvRow ? `Caja 1 - ${pdvRow.pdv_nombre}` : 'Caja Principal PDV',
          pdvRow ? 'PDV' : null,
          pdvRow ? pdvRow.pdv_id : null,
          pdvRow?.anydesk || pdvRow?.pc_placa || null,
        ]
      );
      const t1Id = t1.rows[0].id;
      await client.query(
        `INSERT INTO "InventariosTI".tickets_eventos (
          ticket_id, tipo_evento, titulo, detalle, actor_tipo, actor_nombre, es_interno, created_at
        ) VALUES ($1, 'CREADO', $2, $3, 'SOLICITANTE', 'Administrador PDV', false, CURRENT_TIMESTAMP - INTERVAL '25 minutes')`,
        [t1Id, 'Solicitud radicada por Administrador PDV', 'Radicación desde Portal Público de Solicitudes TI']
      );
      if (pdvRow) {
        await client.query(
          `INSERT INTO "InventariosTI".tickets_eventos (
            ticket_id, tipo_evento, titulo, detalle, valor_nuevo, actor_tipo, actor_nombre, es_interno, created_at
          ) VALUES ($1, 'ACTIVO_VINCULADO', 'Activo vinculado al ticket', $2, $3, 'SISTEMA', 'Sistema TI', false, CURRENT_TIMESTAMP - INTERVAL '25 minutes')`,
          [t1Id, `PDV asociado: ${pdvRow.pdv_nombre}`, pdvRow.pdv_nombre]
        );
      }

      // Ticket 2: EN_PROCESO (REDES_INTERNET / CRITICA) con respuesta pública + nota interna
      const cod2Res = await client.query(
        `SELECT 'TKT-' || LPAD(nextval('"InventariosTI".tickets_codigo_seq')::TEXT, 4, '0') AS codigo`
      );
      const cod2 = cod2Res.rows[0].codigo;
      const t2 = await client.query(
        `INSERT INTO "InventariosTI".tickets_soporte (
          codigo, asunto, descripcion, categoria, prioridad, estado, canal_ingreso,
          solicitante_nombre, solicitante_correo, solicitante_telefono, solicitante_area,
          sede_id, ubicacion_detalle, tecnico_asignado_id,
          fecha_asignacion, fecha_primera_respuesta, created_at, updated_at
        ) VALUES (
          $1, $2, $3, 'REDES_INTERNET', 'CRITICA', 'EN_PROCESO', 'PORTAL_PUBLICO',
          $4, $5, $6, 'Facturación y Cartera',
          $7, 'Piso 2 - Oficina Contable', $8,
          CURRENT_TIMESTAMP - INTERVAL '2 hours 40 minutes',
          CURRENT_TIMESTAMP - INTERVAL '2 hours 25 minutes',
          CURRENT_TIMESTAMP - INTERVAL '3 hours',
          CURRENT_TIMESTAMP - INTERVAL '1 hour'
        ) RETURNING id`,
        [
          cod2,
          'Intermitencia grave en enlace de red y caída de ERP en contabilidad',
          'Los equipos del área de facturación pierden conexión cada 3 minutos con el servidor central.',
          'Laura Martínez',
          'laura.martinez@pollofiesta.com',
          'Ext. 204',
          sedeAdmin?.id || null,
          tecnico?.id || null,
        ]
      );
      const t2Id = t2.rows[0].id;
      const tecName = tecnico?.nombre_completo || 'Técnico Soporte TI';

      await client.query(
        `INSERT INTO "InventariosTI".tickets_mensajes (
          ticket_id, autor_tipo, autor_usuario_id, autor_nombre, mensaje, es_interno, created_at
        ) VALUES
        ($1, 'TECNICO', $2, $3, 'Estamos revisando el switch del piso 2 y validando pérdida de paquetes con el proveedor de enlace.', false, CURRENT_TIMESTAMP - INTERVAL '2 hours 25 minutes'),
        ($1, 'TECNICO', $2, $3, 'Nota interna: Puerto 14 del switch principal reporta CRC errors. Se programa cambio de patchcord en ventana inmediata.', true, CURRENT_TIMESTAMP - INTERVAL '1 hour')`,
        [t2Id, tecnico?.id || null, tecName]
      );

      await client.query(
        `INSERT INTO "InventariosTI".tickets_eventos (
          ticket_id, tipo_evento, titulo, detalle, valor_anterior, valor_nuevo, actor_tipo, actor_usuario_id, actor_nombre, es_interno, created_at
        ) VALUES
        ($1, 'CREADO', 'Solicitud radicada por Laura Martínez', 'Incidente crítico de conectividad en área de Facturación.', NULL, 'NUEVO', 'SOLICITANTE', NULL, 'Laura Martínez', false, CURRENT_TIMESTAMP - INTERVAL '3 hours'),
        ($1, 'ASIGNADO', 'Ticket asignado a soporte técnico', 'Asignación prioritaria por severidad crítica.', 'Sin asignar', $3, 'ADMIN', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '2 hours 40 minutes'),
        ($1, 'CAMBIO_ESTADO', 'Estado actualizado a EN_PROCESO', 'Inicio de diagnóstico de red.', 'ASIGNADO', 'EN_PROCESO', 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '2 hours 35 minutes'),
        ($1, 'RESPUESTA_SOPORTE', 'Respuesta enviada al solicitante', 'Estamos revisando el switch del piso 2 y validando pérdida de paquetes con el proveedor de enlace.', NULL, NULL, 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '2 hours 25 minutes'),
        ($1, 'NOTA_INTERNA', 'Nota interna registrada por soporte', 'Puerto 14 del switch principal reporta CRC errors. Se programa cambio de patchcord.', NULL, NULL, 'TECNICO', $2, $3, true, CURRENT_TIMESTAMP - INTERVAL '1 hour')`,
        [t2Id, tecnico?.id || null, tecName]
      );

      // Ticket 3: RESUELTO vinculado a inventario_sedes con línea de vida completa
      const cod3Res = await client.query(
        `SELECT 'TKT-' || LPAD(nextval('"InventariosTI".tickets_codigo_seq')::TEXT, 4, '0') AS codigo`
      );
      const cod3 = cod3Res.rows[0].codigo;
      const t3 = await client.query(
        `INSERT INTO "InventariosTI".tickets_soporte (
          codigo, asunto, descripcion, categoria, prioridad, estado, canal_ingreso,
          solicitante_nombre, solicitante_correo, solicitante_area,
          sede_id, origen_activo, activo_id, placa_o_anydesk,
          tecnico_asignado_id, solucion_aplicada,
          fecha_asignacion, fecha_primera_respuesta, fecha_resolucion, created_at, updated_at
        ) VALUES (
          $1, $2, $3, 'HARDWARE', 'MEDIA', 'RESUELTO', 'CONSOLA_TI',
          $4, $5, $6,
          $7, $8, $9, $10,
          $11, $12,
          CURRENT_TIMESTAMP - INTERVAL '1 day 4 hours',
          CURRENT_TIMESTAMP - INTERVAL '1 day 3 hours 45 minutes',
          CURRENT_TIMESTAMP - INTERVAL '1 day 2 hours',
          CURRENT_TIMESTAMP - INTERVAL '1 day 5 hours',
          CURRENT_TIMESTAMP - INTERVAL '1 day 2 hours'
        ) RETURNING id`,
        [
          cod3,
          'Lentitud extrema al abrir hojas de cálculo pesadas y reinicios esporádicos',
          'El equipo tarda más de 4 minutos en iniciar sesión y se congela con Excel.',
          equipoSede?.usuario_asignado || 'Carlos Mendoza',
          'carlos.mendoza@pollofiesta.com',
          equipoSede?.proceso_oficina || 'Administración',
          equipoSede?.sede_id || sedeAdmin?.id || null,
          equipoSede ? 'SEDE' : null,
          equipoSede ? equipoSede.id : null,
          equipoSede?.placa_sistemas || null,
          tecnico?.id || null,
          'Se realizó limpieza de archivos temporales, actualización de controladores y optimización de arranque. Equipo operando estable.',
        ]
      );
      const t3Id = t3.rows[0].id;

      await client.query(
        `INSERT INTO "InventariosTI".tickets_mensajes (
          ticket_id, autor_tipo, autor_usuario_id, autor_nombre, mensaje, es_interno, created_at
        ) VALUES
        ($1, 'TECNICO', $2, $3, 'Nos conectamos por AnyDesk para revisar consumo de disco y procesos en segundo plano.', false, CURRENT_TIMESTAMP - INTERVAL '1 day 3 hours 45 minutes'),
        ($1, 'SOLICITANTE', NULL, $4, 'Gracias, quedo atento para validar cuando terminen las pruebas.', false, CURRENT_TIMESTAMP - INTERVAL '1 day 3 hours 10 minutes'),
        ($1, 'TECNICO', $2, $3, 'Intervención finalizada. Por favor confirma si el equipo ya responde con normalidad.', false, CURRENT_TIMESTAMP - INTERVAL '1 day 2 hours')`,
        [t3Id, tecnico?.id || null, tecName, equipoSede?.usuario_asignado || 'Carlos Mendoza']
      );

      await client.query(
        `INSERT INTO "InventariosTI".tickets_eventos (
          ticket_id, tipo_evento, titulo, detalle, valor_anterior, valor_nuevo, actor_tipo, actor_usuario_id, actor_nombre, es_interno, created_at
        ) VALUES
        ($1, 'CREADO', 'Ticket registrado desde Consola TI', 'Reporte telefónico de lentitud en estación de trabajo.', NULL, 'NUEVO', 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '1 day 5 hours'),
        ($1, 'ASIGNADO', 'Ticket asignado a soporte técnico', 'Asignado para atención remota.', 'Sin asignar', $3, 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '1 day 4 hours'),
        ($1, 'RESPUESTA_SOPORTE', 'Primera respuesta de soporte', 'Nos conectamos por AnyDesk para revisar consumo de disco y procesos.', NULL, NULL, 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '1 day 3 hours 45 minutes'),
        ($1, 'RESPUESTA_SOLICITANTE', 'Respuesta del solicitante', 'Gracias, quedo atento para validar cuando terminen las pruebas.', NULL, NULL, 'SOLICITANTE', NULL, $4, false, CURRENT_TIMESTAMP - INTERVAL '1 day 3 hours 10 minutes'),
        ($1, 'SOLUCION_REGISTRADA', 'Solución técnica documentada', 'Limpieza de temporales, actualización de controladores y optimización de arranque.', NULL, NULL, 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '1 day 2 hours'),
        ($1, 'CAMBIO_ESTADO', 'Ticket marcado como RESUELTO', 'Caso resuelto pendiente de confirmación del usuario.', 'EN_PROCESO', 'RESUELTO', 'TECNICO', $2, $3, false, CURRENT_TIMESTAMP - INTERVAL '1 day 2 hours')`,
        [t3Id, tecnico?.id || null, tecName, equipoSede?.usuario_asignado || 'Carlos Mendoza']
      );

      console.log(`Seeded 3 initial tickets: ${cod1}, ${cod2}, ${cod3}`);
    } else {
      console.log(`tickets_soporte already has ${existingCount} rows; skipping seed.`);
    }

    await client.query('COMMIT');
    console.log('Migration suite tickets completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
