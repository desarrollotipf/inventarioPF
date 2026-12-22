import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtAuthGuard, SistemasAccessGuard } from './jwt-auth.guard';

@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'PolloFiestaInventariosSecretKey2026Secure',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, SistemasAccessGuard],
  exports: [AuthService, JwtAuthGuard, SistemasAccessGuard, JwtModule],
})
export class AuthModule {}
