-- =========================================================================
-- MIGRACIÓN NOTIFICACIONES DE CAMBIO DE ESTADO DE TICKETS
-- Esquema: "InventariosTI" (idempotente y aditiva)
-- =========================================================================

CREATE SCHEMA IF NOT EXISTS "InventariosTI";

CREATE TABLE IF NOT EXISTS "InventariosTI".tickets_notificaciones (
  id SERIAL PRIMARY KEY,
  ticket_id INT NOT NULL REFERENCES "InventariosTI".tickets_soporte(id) ON DELETE CASCADE,
  tipo VARCHAR(40) NOT NULL DEFAULT 'CAMBIO_ESTADO',
  canal VARCHAR(30) NOT NULL DEFAULT 'EMAIL_Y_PORTAL',
  destinatario_nombre VARCHAR(150) NOT NULL,
  destinatario_correo VARCHAR(150),
  asunto VARCHAR(255) NOT NULL,
  mensaje TEXT NOT NULL,
  estado_anterior VARCHAR(30),
  estado_nuevo VARCHAR(30) NOT NULL,
  estado_envio VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
  proveedor_id VARCHAR(200),
  error_detalle TEXT,
  leida_en_portal BOOLEAN NOT NULL DEFAULT false,
  fecha_lectura TIMESTAMP,
  enviado_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tickets_notif_ticket_created
  ON "InventariosTI".tickets_notificaciones (ticket_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tickets_notif_leida
  ON "InventariosTI".tickets_notificaciones (ticket_id, leida_en_portal);
