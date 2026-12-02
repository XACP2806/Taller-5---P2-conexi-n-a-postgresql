import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Usuario, Rol } from './usuarios/entities/usuario.entity.js';
import { AppModule } from './app.module.js';
import { Foto } from './fotos/entities/foto.entity.js';
import { Album } from './albumes/entities/album.entity.js';
import { Etiqueta } from './fotos/entities/etiqueta.entity.js';

const app = await NestFactory.createApplicationContext(AppModule);

const ds = app.get(DataSource);

const usuariosRepo = ds.getRepository(Usuario);
const admin = await usuariosRepo.findOneBy({ email: 'admin@album.com' });
if (!admin) {
  await usuariosRepo.save({
    nombre: 'Administrador',
    email: 'admin@album.com',
    password: await bcrypt.hash('Admin12345', 10),
    rol: Rol.ADMIN,
  });
}

await ds.query(
  'TRUNCATE fotos_etiquetas, fotos, etiquetas, albumes RESTART IDENTITY CASCADE',
);

const albumes = await ds.getRepository(Album).save(
  ['Viajes', 'Guayaquil', 'Naturaleza'].map((nombre) => ({ nombre })),
);

const etiquetas = await ds.getRepository(Etiqueta).save(
  ['playa', 'ciudad', 'noche', 'cielo', 'montaña', 'río']
    .map((texto) => ({ texto })),
);

const azar = <T>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

for (let i = 1; i <= 20; i++) {
  await ds.getRepository(Foto).save({
    titulo: `Foto ${i}`,
    calificacion: Math.round(Math.random() * 50) / 10,
    ruta: `https://picsum.photos/id/${i * 10}/600/400`,
    album: azar(albumes),
    etiquetas: [...new Set([azar(etiquetas), azar(etiquetas)])],
  });
}

await app.close();