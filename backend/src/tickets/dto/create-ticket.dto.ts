import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  CORPORATE_EMAIL_REGEX,
  TicketCategoria,
  TicketPrioridad,
} from '../tickets.constants';

export class BaseCreateTicketDto {
  @IsString()
  @MinLength(4)
  @MaxLength(200)
  asunto: string;

  @IsString()
  @MinLength(8)
  descripcion: string;

  @IsEnum(TicketCategoria)
  categoria: TicketCategoria;

  @IsOptional()
  @IsEnum(TicketPrioridad)
  prioridad?: TicketPrioridad;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  solicitante_nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  solicitante_telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  solicitante_area?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sede_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  ubicacion_detalle?: string;

  @IsOptional()
  @IsIn(['SEDE', 'PDV'])
  origen_activo?: 'SEDE' | 'PDV';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  activo_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  placa_o_anydesk?: string;
}

export class CreatePublicTicketDto extends BaseCreateTicketDto {
  @IsEmail({}, { message: 'Ingresa un correo válido para recibir notificaciones del estado de tu ticket' })
  @Matches(CORPORATE_EMAIL_REGEX, {
    message: 'Solo se admiten correos corporativos con dominio @pollo-fiesta.com',
  })
  @MaxLength(150)
  solicitante_correo: string;
}

export class CreateInternalTicketDto extends BaseCreateTicketDto {
  @IsOptional()
  @ValidateIf((_, val) => val !== '' && val !== null && val !== undefined)
  @IsEmail({}, { message: 'El correo electrónico del solicitante no es válido' })
  @Matches(CORPORATE_EMAIL_REGEX, {
    message: 'Solo se admiten correos corporativos con dominio @pollo-fiesta.com',
  })
  @MaxLength(150)
  solicitante_correo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tecnico_asignado_id?: number;
}
