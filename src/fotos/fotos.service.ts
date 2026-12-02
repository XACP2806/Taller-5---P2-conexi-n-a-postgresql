import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, ILike, In, Repository } from 'typeorm';
import { Rol } from '../usuarios/entities/usuario.entity.js';
import type { UsuarioAutenticado } from '../auth/decorators.js';
import { Foto } from './entities/foto.entity.js';

import { Etiqueta } from './entities/etiqueta.entity.js';
import type { CreateFotoDto } from './dto/create-foto.dto.js';
import type { UpdateFotoDto } from './dto/update-foto.dto.js';
import type { QueryFotosDto } from './dto/query-fotos.dto.js';

@Injectable()
export class FotosService {
  constructor(
    @InjectRepository(Foto)
    private readonly fotosRepo: Repository<Foto>,
    @InjectRepository(Etiqueta)
    private readonly etiquetasRepo: Repository<Etiqueta>,
  ) {}

  // PASO 23: Consultar fotos con filtros y paginación
  async findAll({ min, max, q, etiqueta, orden, page, limit }: QueryFotosDto) {
    if (orden !== undefined && orden !== 'asc' && orden !== 'desc') {
      throw new BadRequestException('orden debe ser asc o desc');
    }

    const [data, total] = await this.fotosRepo.findAndCount({
      where: {
        calificacion: Between(min, max),
        ...(q && { titulo: ILike(`%${q}%`) }),
        ...(etiqueta && { etiquetas: { texto: etiqueta } }),
      },
      relations: { etiquetas: true, album: true, autor: true },
      relationLoadStrategy: 'query',
      order: orden
        ? { calificacion: orden === 'asc' ? 'ASC' : 'DESC', id: 'ASC' }
        : { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total, page, limit };
  }

  // Consultar una foto por ID, incluyendo sus relaciones
  async findOne(id: number): Promise<Foto> {
    const foto = await this.fotosRepo.findOne({
      where: { id },
      relations: { album: true, etiquetas: true, autor: true },
    });

    if (!foto) {
      throw new NotFoundException(`Foto ${id} no encontrada`);
    }

    return foto;
  }

  async create({ albumId, etiquetas, ...datos }: CreateFotoDto, autorId: number): Promise<Foto> {
    const foto = this.fotosRepo.create({
      ...datos,
      autor: { id: autorId },
      album: albumId ? { id: albumId } : null,
      etiquetas: await this.buscarOCrearEtiquetas(etiquetas ?? []),
    });
    const guardada = await this.fotosRepo.save(foto);
    return this.findOne(guardada.id);
  }

  private async buscarOCrearEtiquetas(textos: string[] = []): Promise<Etiqueta[]> {
    const limpios = [...new Set(textos.map((t) => t.trim().toLowerCase()))];
    const existentes = await this.etiquetasRepo.findBy({ texto: In(limpios) });
    const nuevas = limpios
      .filter((t) => !existentes.some((e) => e.texto === t))
      .map((texto) => this.etiquetasRepo.create({ texto }));
    return [...existentes, ...(await this.etiquetasRepo.save(nuevas))];
  }

  async update(id: number, { albumId, etiquetas, ...datos }: UpdateFotoDto, usuario: UsuarioAutenticado): Promise<Foto> {
    const foto = await this.findOne(id);
    if (usuario.rol !== Rol.ADMIN && foto.autor?.id !== usuario.sub) {
      throw new ForbiddenException('Solo el autor o un administrador puede editar esta foto');
    }
    Object.assign(foto, datos);
    if (albumId !== undefined) {
      foto.album = albumId === null ? null : { id: albumId } as Foto['album'];
    }
    if (etiquetas) foto.etiquetas = await this.buscarOCrearEtiquetas(etiquetas);
    await this.fotosRepo.save(foto);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const foto = await this.findOne(id);
    await this.fotosRepo.remove(foto);
  }
}
