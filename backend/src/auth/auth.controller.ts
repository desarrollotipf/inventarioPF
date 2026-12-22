import { Controller, Post, Get, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() body: { correo: string; password: string }) {
    return this.authService.login(body.correo, body.password);
  }

  @Post('portal-sso')
  loginWithPortalFia(
    @Body() body: { userId?: number; ott?: string; portalAccessToken?: string },
  ) {
    return this.authService.loginWithPortalFia(body);
  }

  @Get('usuarios')
  getUsuarios() {
    return this.authService.getUsuarios();
  }
}
