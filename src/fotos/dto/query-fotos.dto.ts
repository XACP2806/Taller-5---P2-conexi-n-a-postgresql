import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryFotosDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'El valor debe ser un número' })
  @Min(0, { message: 'El valor no puede ser menor que 0' })
  @Max(5, { message: 'El valor no puede ser mayor que 5' })
  min: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'El valor debe ser un número' })
  @Min(0, { message: 'El valor no puede ser menor que 0' })
  @Max(5, { message: 'El valor no puede ser mayor que 5' })
  max: number = 5;

  @IsOptional()
  @IsString({ message: 'El valor debe ser texto' })
  q?: string;

  @IsOptional()
  @IsString({ message: 'El valor debe ser texto' })
  etiqueta?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'orden debe ser asc o desc' })
  orden?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El valor debe ser un número entero' })
  @Min(1, { message: 'El valor debe ser como mínimo 1' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El valor debe ser un número entero' })
  @Min(1, { message: 'El valor debe ser como mínimo 1' })
  @Max(50, { message: 'El límite no puede ser mayor que 50' })
  limit: number = 10;
}
