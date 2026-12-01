# ADR 0001 — RAG completamente en el navegador

- **Estado:** aceptado
- **Fecha:** 2026-11-20

## Contexto

El proyecto debía demostrar un pipeline de recuperación aumentada (RAG) real y, a la vez, publicarse como demo estática en GitHub Pages. Un backend con índice vectorial implicaría hosting, base de datos, claves y costos recurrentes. Además, el caso de uso natural —documentos privados de una persona o un equipo pequeño— se beneficia de que el contenido no salga del dispositivo.

## Decisión

Ejecutar extracción, fragmentación, embeddings, recuperación y respuesta en el navegador. Persistir todo en IndexedDB. No incluir servidor propio.

## Consecuencias

**A favor**

- Privacidad verificable: no hay endpoints que reciban el texto.
- Despliegue gratuito y trivial (estático).
- Demuestra dominio del pipeline completo, no solo de una interfaz.

**En contra**

- El costo de cómputo recae en el dispositivo del usuario.
- El corpus está limitado por memoria y cuota de IndexedDB.
- Sin backend no hay multiusuario, permisos ni auditoría.

## Alternativas descartadas

| Alternativa | Motivo |
| --- | --- |
| FastAPI + Qdrant + pgvector | Excelente para producción, pero exige infraestructura que la demo no puede costear. |
| Supabase con pgvector | Menos código, pero vuelve a subir los documentos a un tercero. |
| Worker + WASM desde el inicio | Mejora el rendimiento, pero multiplica la complejidad antes de validar el pipeline. |

La migración natural, si el producto crece, es mover ingesta y búsqueda a un Web Worker y luego a un servicio dedicado.
