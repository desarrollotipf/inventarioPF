import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface AuthenticatedUser {
  id: number;
  correo: string;
  nombre: string;
  rol: 'ADMIN' | 'TECNICO' | 'AUDITOR' | 'SOLICITANTE';
  acceso_completo: boolean;
  portal_rol?: string | null;
  area?: string | null;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de autenticación requerido');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Token de autenticación inválido');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      const accesoCompleto =
        typeof payload.acceso_completo === 'boolean'
          ? payload.acceso_completo
          : payload.rol === 'ADMIN' || payload.rol === 'TECNICO';

      request.user = {
        id: payload.sub,
        correo: payload.correo,
        nombre: payload.nombre,
        rol: payload.rol,
        acceso_completo: accesoCompleto,
        portal_rol: payload.portal_rol ?? null,
        area: payload.area ?? null,
      } as AuthenticatedUser;
      return true;
    } catch {
      throw new UnauthorizedException('Sesión expirada o token inválido');
    }
  }
}

@Injectable()
export class SistemasAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (!request.user?.acceso_completo) {
      throw new ForbiddenException(
        'Acceso restringido: solo Admin Global o Admin de Área de Sistemas.',
      );
    }
    return true;
  }
}
