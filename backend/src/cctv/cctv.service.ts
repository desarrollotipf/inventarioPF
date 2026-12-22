import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CctvService {
  constructor(private readonly db: DatabaseService) {}

  async getCircuitoBySede(sedeId: number) {
    try {
      const pdvRes = await this.db.query('SELECT * FROM equipos_pdv WHERE sede_id = $1 OR id = $1', [sedeId]);
      const pdv = pdvRes.rows[0];

      const canalesRes = await this.db.query(
        'SELECT * FROM pdv_circuitos_cctv WHERE sede_id = $1 ORDER BY numero_canal ASC',
        [sedeId]
      );

      return {
        pdv: pdv || null,
        dvrs: pdv?.dvr ? [{ id: pdv.id, modelo: pdv.dvr, dvr: pdv.dvr, camaras: pdv.camaras }] : [],
        canales: canalesRes.rows || [],
      };
    } catch {
      return { pdv: null, dvrs: [], canales: [] };
    }
  }

  async getCanales(sedeTipo?: string, sedeId?: number, search?: string) {
    try {
      let query = `
        SELECT 
          c.id,
          c.sede_id,
          s.nombre as sede_nombre,
          s.tipo as sede_tipo,
          s.ciudad as sede_ciudad,
          c.dvr_equipo_id,
          c.camara_equipo_id,
          c.numero_canal,
          c.nombre_camara,
          c.ubicacion_en_pdv as ubicacion,
          c.tipo_camara,
          c.resolucion,
          c.estado_senal,
          c.observaciones,
          c.created_at
        FROM pdv_circuitos_cctv c
        LEFT JOIN sedes s ON s.id = c.sede_id
        WHERE 1=1
      `;
      const params: any[] = [];

      if (sedeTipo && sedeTipo !== 'ALL') {
        params.push(sedeTipo);
        query += ` AND s.tipo = $${params.length}`;
      }

      if (sedeId) {
        params.push(sedeId);
        query += ` AND c.sede_id = $${params.length}`;
      }

      if (search) {
        params.push(`%${search}%`);
        query += ` AND (
          c.nombre_camara ILIKE $${params.length} OR
          c.ubicacion_en_pdv ILIKE $${params.length} OR
          s.nombre ILIKE $${params.length} OR
          c.tipo_camara ILIKE $${params.length}
        )`;
      }

      query += ` ORDER BY s.nombre ASC, c.numero_canal ASC`;

      const res = await this.db.query(query, params);
      return res.rows;
    } catch (e) {
      console.error('Error getCanales:', e);
      return [];
    }
  }

  async createCanal(dto: any) {
    const res = await this.db.query(`
      INSERT INTO pdv_circuitos_cctv (
        sede_id, dvr_equipo_id, camara_equipo_id, numero_canal, nombre_camara,
        ubicacion_en_pdv, tipo_camara, resolucion, estado_senal, observaciones
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      ) RETURNING *
    `, [
      dto.sede_id,
      dto.dvr_equipo_id || null,
      dto.camara_equipo_id || null,
      dto.numero_canal || 1,
      dto.nombre_camara || `Cámara Canal ${dto.numero_canal || 1}`,
      dto.ubicacion || dto.ubicacion_en_pdv || '',
      dto.tipo_camara || 'Domo',
      dto.resolucion || '1080p Full HD',
      dto.estado_senal || 'ONLINE',
      dto.observaciones || '',
    ]);
    return res.rows[0];
  }

  async updateCanal(id: number, dto: any) {
    const res = await this.db.query(`
      UPDATE pdv_circuitos_cctv SET
        sede_id = COALESCE($1, sede_id),
        numero_canal = COALESCE($2, numero_canal),
        nombre_camara = COALESCE($3, nombre_camara),
        ubicacion_en_pdv = COALESCE($4, ubicacion_en_pdv),
        tipo_camara = COALESCE($5, tipo_camara),
        resolucion = COALESCE($6, resolucion),
        estado_senal = COALESCE($7, estado_senal),
        observaciones = COALESCE($8, observaciones)
      WHERE id = $9
      RETURNING *
    `, [
      dto.sede_id || null,
      dto.numero_canal || null,
      dto.nombre_camara || null,
      dto.ubicacion || dto.ubicacion_en_pdv || null,
      dto.tipo_camara || null,
      dto.resolucion || null,
      dto.estado_senal || null,
      dto.observaciones || null,
      id,
    ]);
    return res.rows[0];
  }

  async createOrUpdateCanal(sedeId: number, dto: any) {
    if (dto.id) {
      const res = await this.db.query(`
        UPDATE pdv_circuitos_cctv SET
          dvr_equipo_id = $1,
          camara_equipo_id = $2,
          numero_canal = $3,
          nombre_camara = $4,
          ubicacion_en_pdv = $5,
          tipo_camara = $6,
          resolucion = $7,
          estado_senal = $8,
          observaciones = $9
        WHERE id = $10 AND sede_id = $11
        RETURNING *
      `, [
        dto.dvr_equipo_id || null,
        dto.camara_equipo_id || null,
        dto.numero_canal,
        dto.nombre_camara,
        dto.ubicacion_en_pdv || '',
        dto.tipo_camara || 'Domo',
        dto.resolucion || '1080p Full HD',
        dto.estado_senal || 'ONLINE',
        dto.observaciones || '',
        dto.id,
        sedeId,
      ]);
      return res.rows[0];
    } else {
      const res = await this.db.query(`
        INSERT INTO pdv_circuitos_cctv (
          sede_id, dvr_equipo_id, camara_equipo_id, numero_canal, nombre_camara,
          ubicacion_en_pdv, tipo_camara, resolucion, estado_senal, observaciones
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
        ) RETURNING *
      `, [
        sedeId,
        dto.dvr_equipo_id || null,
        dto.camara_equipo_id || null,
        dto.numero_canal,
        dto.nombre_camara || `Cámara Canal ${dto.numero_canal}`,
        dto.ubicacion_en_pdv || '',
        dto.tipo_camara || 'Domo',
        dto.resolucion || '1080p Full HD',
        dto.estado_senal || 'ONLINE',
        dto.observaciones || '',
      ]);
      return res.rows[0];
    }
  }

  async deleteCanal(id: number) {
    const res = await this.db.query('DELETE FROM pdv_circuitos_cctv WHERE id = $1 RETURNING *', [id]);
    if (res.rows.length === 0) {
      throw new NotFoundException(`Canal CCTV con ID ${id} no encontrado`);
    }
    return { success: true, message: 'Canal de CCTV eliminado' };
  }
}
