import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSolicitudDto {
  @IsOptional()
  @IsString()
  @IsIn(['nueva', 'en_revision', 'cotizada', 'descartada'])
  estado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;
}
