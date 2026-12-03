import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class SolicitudItemDto {
  /** kit = kit del catálogo de la web, producto = equipo suelto del catálogo técnico */
  @IsString()
  @IsIn(['kit', 'producto'])
  tipo!: 'kit' | 'producto';

  /** id del kit (uuid) o id del producto del catálogo maestro */
  @IsString()
  @IsNotEmpty()
  refId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  sku?: string;

  @IsInt()
  @Min(1)
  cantidad!: number;

  /** Origen del catálogo maestro (idExterno) para poder cotizar después */
  @IsOptional()
  @IsString()
  fuente?: string;

  @IsOptional()
  @IsInt()
  productId?: number;

  @IsOptional()
  @IsString()
  imagenUrl?: string;
}

export class CreateSolicitudDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  telefono!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  email?: string;

  /** hogar | negocio | exterior | otro */
  @IsString()
  @IsIn(['hogar', 'negocio', 'exterior', 'otro'])
  tipoLugar!: string;

  @IsOptional()
  @IsBoolean()
  tieneWifi?: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  zona!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  mensaje?: string;

  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => SolicitudItemDto)
  items!: SolicitudItemDto[];
}
