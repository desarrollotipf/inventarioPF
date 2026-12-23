import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  IsEmail,
} from 'class-validator';
import {
  CORPORATE_EMAIL_REGEX,
  TicketCategoria,
  TicketEstado,
  TicketPrioridad,
} from '../tickets.constants';

export class FilterTicketsDto {
  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  prioridad?: string;

  @IsOptional()
  @IsString()
  categoria?: string;

  @IsOptional()
  @IsString()
  area?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sede_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  tecnico_asignado_id?: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  sin_asignar?: 'true' | 'false';

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdateTicketGestionDto {
  @IsOptional()
  @IsEnum(TicketEstado)
  estado?: TicketEstado;

  @IsOptional()
  @IsEnum(TicketPrioridad)
  prioridad?: TicketPrioridad;

  @IsOptional()
  @IsEnum(TicketCategoria)
  categoria?: TicketCategoria;

  @IsOptional()
  @ValidateIf((_, val) => val !== null && val !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tecnico_asignado_id?: number | null;

  @IsOptional()
  @ValidateIf((_, val) => val !== null && val !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sede_id?: number | null;

  @IsOptional()
  @ValidateIf((_, val) => val !== null && val !== undefined)
  @IsIn(['SEDE', 'PDV'])
  origen_activo?: 'SEDE' | 'PDV' | null;

  @IsOptional()
  @ValidateIf((_, val) => val !== null && val !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  activo_id?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  placa_o_anydesk?: string;

  @IsOptional()
  @IsString()
  solucion_aplicada?: string;

  @IsOptional()
  @IsBoolean()
  registrar_mantenimiento?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  comentario_cambio?: string;

  @IsOptional()
  @ValidateIf((_, val) => val !== null && val !== undefined && val !== '')
  @IsEmail({}, { message: 'El correo del solicitante no es válido' })
  @Matches(CORPORATE_EMAIL_REGEX, {
    message: 'Solo se admiten correos corporativos con dominio @pollo-fiesta.com',
  })
  @MaxLength(150)
  solicitante_correo?: string | null;
}

export class AddInternalMessageDto {
  @IsString()
  @MinLength(2)
  mensaje: string;

  @IsOptional()
  @IsBoolean()
  es_interno?: boolean;

  @IsOptional()
  @IsEnum(TicketEstado)
  nuevo_estado?: TicketEstado;
}

export class AddPublicMessageDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  autor_nombre?: string;

  @IsString()
  @MinLength(2)
  mensaje: string;
}

export class ConfirmOrReopenPublicDto {
  @IsIn(['CONFIRMAR_CIERRE', 'REABRIR'])
  accion: 'CONFIRMAR_CIERRE' | 'REABRIR';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  calificacion?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comentario?: string;
}
