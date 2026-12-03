import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class PatchPublicoDto {
  @IsOptional()
  @IsBoolean()
  visibleEnWeb?: boolean;

  @IsOptional()
  @IsBoolean()
  recomendado?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  beneficios?: string[];
}
