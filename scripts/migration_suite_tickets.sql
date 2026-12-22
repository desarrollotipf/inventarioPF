-- =========================================================================
-- MIGRACIÓN SUITE DE SISTEMAS TI - MESA DE AYUDA / TICKETS CON LÍNEA DE VIDA
-- Esquema: "InventariosTI" (idempotente y aditiva)
-- =========================================================================

CREATE SCHEMA IF NOT EXISTS "InventariosTI";

CREATE SEQUENCE IF NOT EXISTS "InventariosTI".tickets_codigo_seq
  START WITH 1
  INCREMENT BY 1;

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

CREATE INDEX IF NOT EXISTS idx_tickets_codigo
  ON "InventariosTI".tickets_soporte (codigo);

CREATE INDEX IF NOT EXISTS idx_tickets_estado_prioridad
  ON "InventariosTI".tickets_soporte (estado, prioridad);

CREATE INDEX IF NOT EXISTS idx_tickets_tecnico
  ON "InventariosTI".tickets_soporte (tecnico_asignado_id);

CREATE INDEX IF NOT EXISTS idx_tickets_sede
  ON "InventariosTI".tickets_soporte (sede_id);

CREATE INDEX IF NOT EXISTS idx_tickets_correo_lower
  ON "InventariosTI".tickets_soporte (LOWER(solicitante_correo));

CREATE INDEX IF NOT EXISTS idx_tickets_activo
  ON "InventariosTI".tickets_soporte (origen_activo, activo_id);

CREATE INDEX IF NOT EXISTS idx_tickets_mensajes_ticket_created
  ON "InventariosTI".tickets_mensajes (ticket_id, created_at);

CREATE INDEX IF NOT EXISTS idx_tickets_eventos_ticket_created
  ON "InventariosTI".tickets_eventos (ticket_id, created_at);
