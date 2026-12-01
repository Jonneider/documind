# DocuMind

**Asistente de documentos con RAG que corre entero en el navegador.** Sube un PDF, hazle preguntas en lenguaje natural y recibe respuestas con la cita del fragmento exacto. Sin backend, sin subir archivos y sin claves obligatorias.

[![CI](https://github.com/Jonneider/documind/actions/workflows/ci.yml/badge.svg)](https://github.com/Jonneider/documind/actions/workflows/ci.yml)
[![Deploy](https://github.com/Jonneider/documind/actions/workflows/deploy.yml/badge.svg)](https://github.com/Jonneider/documind/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-5eead4.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org)

**Demo:** [jonneider.github.io/documind](https://jonneider.github.io/documind/) — carga cuatro documentos de ejemplo y permite preguntar de inmediato.

![Biblioteca de DocuMind](docs/screenshots/01-biblioteca.png)

## Qué demuestra

- **RAG completo en el cliente:** extracción de PDF con pdf.js, fragmentación con solapamiento, embeddings, recuperación y generación de respuesta.
- **Búsqueda híbrida real:** similitud vectorial + BM25 Okapi, normalizadas y fusionadas con un peso configurable (`α`).
- **Dos motores de embeddings:** modelo semántico local (`all-MiniLM-L6-v2`, 384 dimensiones) con transformers.js, o *feature hashing* léxico determinista de 256 dimensiones como respaldo sin descargas.
- **Respuestas con citas:** cada idea enlaza al documento y al fragmento del que sale; la interfaz muestra la puntuación de recuperación y la cobertura de términos.
- **LLM opcional:** conecta cualquier API compatible con OpenAI; si falla o no está configurada, responde de forma extractiva.
- **Privacidad por diseño:** documentos, vectores y ajustes viven en IndexedDB. No hay servidor ni telemetría.
- **Calidad verificable:** 29 pruebas unitarias/integración y 8 pruebas de extremo a extremo en escritorio y móvil.

| Pregunta con citas | Detalle del documento |
| --- | --- |
| ![Chat](docs/screenshots/04-chat.png) | ![Detalle](docs/screenshots/03-detalle.png) |

| Ajustes | Móvil |
| --- | --- |
| ![Ajustes](docs/screenshots/05-ajustes.png) | ![Móvil](docs/screenshots/07-movil-chat.png) |

## Cómo funciona

```mermaid
flowchart LR
  A[PDF / TXT] -->|pdf.js| B[Texto]
  B -->|párrafos y oraciones| C[Fragmentos<br/>1100 car., solape 160]
  C -->|transformers.js o hashing| D[Vectores]
  C -->|tokenización| E[Índice BM25]
  Q[Pregunta] -->|mismo motor| F[Vector de consulta]
  F --> G{Fusión α}
  D --> G
  E --> G
  G --> H[Top-k fragmentos]
  H -->|extractivo| I[Respuesta + citas]
  H -->|opcional| J[LLM compatible OpenAI]
  J --> I
  I --> K[IndexedDB]
```

1. **Extrae.** pdf.js lee cada página; también se aceptan TXT, Markdown, CSV, JSON y LOG.
2. **Fragmenta.** Cortes en párrafo > oración > espacio, con solapamiento y sin partir palabras.
3. **Indexa.** Cada fragmento recibe un vector (modelo local o *feature hashing* con unigramas y bigramas).
4. **Recupera.** Se combinan coseno y BM25: `score = α · semántica + (1 − α) · léxica`.
5. **Responde.** Se eligen las oraciones con mayor cobertura de la pregunta, se ordenan por posición y se citan. Un encabezado suelto se une a la oración siguiente.

## Stack

| Capa | Tecnología |
| --- | --- |
| Interfaz | React 19, TypeScript estricto, Vite 8, Tailwind CSS 4 |
| Documentos | pdf.js (`pdfjs-dist`) |
| Embeddings | `@huggingface/transformers` 3 (all-MiniLM-L6-v2, q8) y hashing léxico propio |
| Recuperación | BM25 Okapi y coseno implementados en el proyecto |
| Persistencia | IndexedDB con `idb-keyval` |
| Validación | Zod 4 |
| Pruebas | Vitest + Testing Library, Playwright (escritorio y Pixel 7) |
| Iconos y tipografía | lucide-react, Inter Variable, JetBrains Mono |

## Puesta en marcha

Requiere **Node 22 o superior**.

```bash
npm install
npm run dev        # http://localhost:5176
```

Para ver la experiencia de demostración con documentos precargados:

```bash
# PowerShell
$env:VITE_DEMO='1'; npm run dev

# bash
VITE_DEMO=1 npm run dev
```

### Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 5176 |
| `npm run build` | Typecheck y build de producción |
| `npm run preview` | Sirve `dist/` en el puerto 5177 |
| `npm test` | Pruebas unitarias e integración con Vitest |
| `npm run e2e` | Build y pruebas Playwright en escritorio y móvil |
| `npm run screenshots` | Genera las capturas de `docs/screenshots` |
| `npm run typecheck` | `tsc --noEmit` |

## Pruebas

- **29 pruebas** de lógica, ranking y pipeline completo sobre los documentos de ejemplo (`src/lib/*.test.ts`).
- **8 pruebas E2E**: biblioteca, pregunta con cita, detalle con entidades y carga de un archivo nuevo, en escritorio y Pixel 7 (`e2e/documind.spec.ts`).
- El pipeline se prueba sin navegador: indexa los cuatro documentos reales y verifica que «plazo de pago» devuelva *15 días calendario*, que «mora» devuelva *2 % mensual* y que «mermas» apunte al manual del almacén.

```bash
npm test
npm run e2e
```

## Estructura

```
src/
  components/      Layout, Uploader, tarjetas, UI y toasts
  lib/
    pdf.ts         Extracción de PDF y texto
    chunk.ts       Fragmentación con solapamiento
    text.ts        Normalización, oraciones, keywords
    embed.ts       Feature hashing léxico y coseno
    model.ts       Carga perezosa del modelo con transformers.js
    bm25.ts        Índice y puntuación BM25
    hybrid.ts      Normalización y fusión de señales
    search.ts      Recuperación híbrida
    answer.ts      Respuesta extractiva con citas
    summarize.ts   Resumen extractivo tipo TextRank
    extract.ts     Entidades por patrones
    ingest.ts      Pipeline documento → fragmentos → vectores
    store.ts       Estado y persistencia en IndexedDB
  pages/           Biblioteca, documento, chat y ajustes
docs/
  arquitectura.md  Módulos, flujo y decisiones de diseño
  recuperacion.md  Matemática del ranking y evaluación
  despliegue.md    Publicación en GitHub Pages
  adr/             Registros de decisiones
e2e/               Pruebas Playwright
```

## Decisiones y límites

- **Sin backend.** El objetivo es demostrar el pipeline completo y la privacidad; el precio es que el trabajo pesado ocurre en el dispositivo.
- **El modelo es opcional.** Descarga ~23 MB (q8) la primera vez y se cachea. Sin él, el modo léxico funciona al instante y sin red.
- **PDF escaneados:** requieren OCR previo; pdf.js solo extrae texto embebido.
- **Mezcla de motores:** cada documento conserva el motor con el que se indexó. La consulta usa el modelo solo si hay documentos semánticos; los léxicos se omiten en ese modo y la interfaz lo advierte.
- **Clave del LLM:** si se configura, se guarda en IndexedDB y se envía únicamente al proveedor elegido. Para producción multiusuario haría falta un proxy del lado servidor.

Más detalle en [docs/arquitectura.md](docs/arquitectura.md) y [docs/recuperacion.md](docs/recuperacion.md).

## Autor

**Jonneider Almeida** — TSU en Análisis y Diseño de Sistemas.
[GitHub @Jonneider](https://github.com/Jonneider) · [Portafolio](https://github.com/Jonneider)

## Licencia

MIT © 2026 Jonneider Almeida. Ver [LICENSE](LICENSE).
