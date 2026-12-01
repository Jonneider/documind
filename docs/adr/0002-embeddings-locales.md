# ADR 0002 — Embeddings léxicos por defecto y modelo opcional

- **Estado:** aceptado
- **Fecha:** 2026-11-21

## Contexto

Un RAG serio se asocia a embeddings semánticos. La opción obvia era cargar `all-MiniLM-L6-v2` con transformers.js desde el inicio. Sin embargo, el modelo cuantizado pesa alrededor de 23 MB y el runtime de ONNX otros 20 MB; en una demo pública eso significa una primera carga lenta, dependencia de CDN y fallos en redes restringidas.

## Decisión

Implementar dos motores:

1. **Léxico (predeterminado):** *feature hashing* FNV-1a sobre 256 dimensiones, con unigramas y bigramas, normalizado L2. Determinista, sin descargas.
2. **Semántico (opcional):** `Xenova/all-MiniLM-L6-v2` q8 con transformers.js, cargado solo cuando el usuario lo activa.

Cada documento guarda el motor con el que fue indexado. La consulta usa el modelo únicamente si hay documentos semánticos y el usuario lo habilitó.

## Consecuencias

**A favor**

- La demo responde en menos de un segundo desde la primera visita.
- El pipeline completo es verificable en pruebas sin red.
- El modo semántico queda como mejora explícita y medible.

**En contra**

- Dos espacios vectoriales conviven; mezclar documentos exige reindexar.
- El modo léxico no captura sinónimos ni paráfrasis lejanas.
- Hay que explicar la diferencia en la interfaz para no confundir al usuario.

## Alternativas descartadas

| Alternativa | Motivo |
| --- | --- |
| Solo modelo semántico | Primera carga de ~43 MB y dependencia total de la red. |
| Solo API de embeddings (OpenAI) | Requiere clave y envía el texto a un tercero. |
| TF-IDF puro | Más simple, pero no demuestra el concepto de espacio vectorial ni permite comparar con coseno. |

El hashing conserva la propiedad didáctica —vectores, coseno, colisiones— sin el costo de un modelo.
