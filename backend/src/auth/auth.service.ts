import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

export interface PortalFiaUserPayload {
  id: number;
  username: string;
  email?: string | null;
  rol?: string | null;
  area?: string | null;
  cargo?: string | null;
  nombre?: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  private getPortalApiUrl() {
    return (
      process.env.PORTAL_FIA_API_URL ||
      'https://portal-login-backend-d9hhdshme0hsagdc.brazilsouth-01.azurewebsites.net'
    );
  }

  private isAreaSistemas(area?: string | null): boolean {
    const normalized = (area || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase();
    if (!normalized) return false;
    return (
      normalized.includes('SISTEMA') ||
      normalized.includes('TECNOLOGIA') ||
      normalized.includes('INFORMATICA') ||
      normalized === 'TI' ||
      /\bTI\b/.test(normalized)
    );
  }

  private hasPortalFullAccess(portalRol?: string | null, area?: string | null): boolean {
    const r = (portalRol || '').trim().toUpperCase();
    if (r === 'ADMIN_GLOBAL' || r === 'SUPERADMIN') return true;
    if (r === 'ADMIN_AREA' && this.isAreaSistemas(area)) return true;
    return false;
  }

  private async provisionAndSignPortalUser(
    portalUser: PortalFiaUserPayload,
    portalAccessToken = '',
  ) {
    if (!portalUser?.id && !portalUser?.username) {
      throw new UnauthorizedException('Sesión del Portal FIA inválida o expirada');
    }

    const correo = (portalUser.email || `${portalUser.username}@pollofiesta.com`).trim().toLowerCase();
    const nombreCompleto = (portalUser.nombre || portalUser.username || correo).trim();
    const accesoCompleto = this.hasPortalFullAccess(portalUser.rol, portalUser.area);
    const rol = accesoCompleto ? 'ADMIN' : 'SOLICITANTE';

    const userRes = await this.db.query(
      'SELECT * FROM usuarios_sistema WHERE LOWER(correo) = LOWER($1)',
      [correo],
    );

    let localUser = userRes.rows[0];
    if (!localUser) {
      const randomHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      const insertRes = await this.db.query(
        `INSERT INTO usuarios_sistema (correo, nombre_completo, password_hash, rol, activo)
         VALUES ($1, $2, $3, $4, true)
         RETURNING *`,
        [correo, nombreCompleto, randomHash, rol],
      );
      localUser = insertRes.rows[0];
    } else if (!localUser.activo) {
      throw new UnauthorizedException('Usuario inactivo en Suite Sistemas TI');
    } else if (localUser.rol !== rol || localUser.nombre_completo !== nombreCompleto) {
      const updRes = await this.db.query(
        `UPDATE usuarios_sistema
         SET rol = $1, nombre_completo = $2
         WHERE id = $3
         RETURNING *`,
        [rol, nombreCompleto, localUser.id],
      );
      localUser = updRes.rows[0];
    }

    const payload = {
      sub: localUser.id,
      correo: localUser.correo,
      nombre: localUser.nombre_completo,
      rol: localUser.rol,
      acceso_completo: accesoCompleto,
      portal_rol: portalUser.rol ?? null,
      area: portalUser.area ?? null,
    };

    const token = this.jwtService.sign(payload);
    return {
      accessToken: token,
      token,
      user: {
        id: localUser.id,
        correo: localUser.correo,
        nombre: localUser.nombre_completo,
        nombre_completo: localUser.nombre_completo,
        rol: localUser.rol,
        acceso_completo: accesoCompleto,
        portal_rol: portalUser.rol ?? null,
        area: portalUser.area ?? null,
      },
      portalUser,
      portalAccessToken,
    };
  }

  async login(correo: string, passwordPlain: string) {
    const identifier = (correo || '').trim();
    if (!identifier || !passwordPlain) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const userRes = await this.db.query(
      'SELECT * FROM usuarios_sistema WHERE LOWER(correo) = LOWER($1) AND activo = true',
      [identifier],
    );

    if (userRes.rows.length > 0) {
      const user = userRes.rows[0];
      const isMatch = await bcrypt.compare(passwordPlain, user.password_hash);
      if (isMatch) {
        const accesoCompleto = user.rol === 'ADMIN' || user.rol === 'TECNICO';
        const payload = {
          sub: user.id,
          correo: user.correo,
          nombre: user.nombre_completo,
          rol: user.rol,
          acceso_completo: accesoCompleto,
        };

        const token = this.jwtService.sign(payload);
        return {
          accessToken: token,
          token,
          user: {
            id: user.id,
            correo: user.correo,
            nombre: user.nombre_completo,
            nombre_completo: user.nombre_completo,
            rol: user.rol,
            acceso_completo: accesoCompleto,
          },
        };
      }
    }

    // Respaldo: autenticar contra Portal FIA (loginMaster) por username o documento
    const portalRes = await fetch(`${this.getPortalApiUrl()}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: identifier, password: passwordPlain }),
    }).catch(() => null);

    if (portalRes && portalRes.ok) {
      const data = (await portalRes.json()) as {
        accessToken?: string;
        user?: PortalFiaUserPayload;
      };
      if (data?.user) {
        return this.provisionAndSignPortalUser(data.user, data.accessToken || '');
      }
    }

    throw new UnauthorizedException('Credenciales inválidas');
  }

  async getUsuarios() {
    const res = await this.db.query('SELECT id, correo, nombre_completo, rol, activo, created_at FROM usuarios_sistema ORDER BY id ASC');
    return res.rows;
  }

  async loginWithPortalFia(input: {
    userId?: number;
    ott?: string;
    portalAccessToken?: string;
  }) {
    const portalApiUrl = this.getPortalApiUrl();

    let portalUser: PortalFiaUserPayload | null = null;
    let portalAccessToken = input.portalAccessToken || '';

    if (input.userId && input.ott) {
      const res = await fetch(`${portalApiUrl}/api/auth/ott/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: Number(input.userId), ott: input.ott }),
      }).catch(() => null);

      if (!res || !res.ok) {
        throw new UnauthorizedException('Sesión del Portal FIA inválida o expirada');
      }

      const data = (await res.json()) as {
        accessToken?: string;
        user?: PortalFiaUserPayload;
      };
      if (!data?.user) {
        throw new UnauthorizedException('Sesión del Portal FIA inválida o expirada');
      }
      portalUser = data.user;
      portalAccessToken = data.accessToken || '';
    } else if (input.portalAccessToken) {
      const res = await fetch(`${portalApiUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${input.portalAccessToken}` },
      }).catch(() => null);

      if (!res || !res.ok) {
        throw new UnauthorizedException('Sesión del Portal FIA inválida o expirada');
      }
      portalUser = (await res.json()) as PortalFiaUserPayload;
    } else {
      throw new UnauthorizedException('Se requiere autenticación mediante el Portal FIA');
    }

    return this.provisionAndSignPortalUser(portalUser, portalAccessToken);
  }
}
