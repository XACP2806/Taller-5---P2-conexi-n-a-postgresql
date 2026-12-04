import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { NestFactory } from '@nestjs/core';import request from 'supertest';
import { AppModule } from '../dist/app.module.js';import { configurarApp } from '../dist/app.setup.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { INestApplication } from '@nestjs/common';
describe('API de fotos e2e',()=>{
 let app:INestApplication;let token:string;let fotoId:number|undefined;
 beforeAll(async()=>{app=await NestFactory.create(AppModule,{logger:false});configurarApp(app);await app.init();const res=await request(app.getHttpServer()).post('/api/auth/login').send({email:'admin@album.com',password:'Admin12345'}).expect(200);token=res.body.access_token;expect(token).toBeTruthy();},30000);
 afterAll(async()=>{if(fotoId)await request(app.getHttpServer()).delete('/api/fotos/'+fotoId).auth(token,{type:'bearer'});await app?.close();});
 it('foto inexistente: 404',()=>request(app.getHttpServer()).get('/api/fotos/2147483647').auth(token,{type:'bearer'}).expect(404));
 it('sin token: 401',()=>request(app.getHttpServer()).post('/api/fotos').send({}).expect(401));
 it('datos inválidos: 400',()=>request(app.getHttpServer()).post('/api/fotos').auth(token,{type:'bearer'}).send({titulo:'',calificacion:9,ruta:'no-es-url'}).expect(400));
 it('listado paginado: 200',async()=>{const r=await request(app.getHttpServer()).get('/api/fotos?page=1&limit=2').auth(token,{type:'bearer'}).expect(200);expect(r.body.page).toBe(1);expect(r.body.data.length).toBeLessThanOrEqual(2);});
 it('crear y eliminar: 201 y 204',async()=>{const r=await request(app.getHttpServer()).post('/api/fotos').auth(token,{type:'bearer'}).send({titulo:'Temporal e2e',calificacion:4,ruta:'https://example.com/foto.jpg'}).expect(201);fotoId=r.body.id;await request(app.getHttpServer()).delete('/api/fotos/'+fotoId).auth(token,{type:'bearer'}).expect(204);fotoId=undefined;});
 it('Swagger documenta DTOs y autenticación',()=>{const doc=SwaggerModule.createDocument(app,new DocumentBuilder().addBearerAuth().build());expect(doc.paths['/api/fotos']).toBeDefined();expect(doc.components?.schemas?.CreateFotoDto).toBeDefined();});
});