# Arquitectura de DocuMind

## 1. Objetivo y restricciones

DocuMind demuestra un pipeline RAG (Retrieval-Augmented Generation) completo sin backend. Las restricciones que guían el diseño:

- **Privacidad:** el texto de los documentos no debe salir del navegador.
- **Despliegue estático:** debe funcionar en GitHub Pages, sin procesos del servidor.
- **Degradación elegante:** sin red o sin modelo semántico, la aplicación sigue siendo útil.
- **Citas verificables:** toda afirmación debe poder rastrearse hasta un fragmento concreto.

El costo de estas restricciones es que el trabajo pesado (parseo, embeddings, búsqueda) ocurre en el dispositivo del usuario y compite por el hilo principal.

## 2. Vista de módulos

| Módulo | Responsabilidad | Depende de |
| --- | --- | --- |
| `lib/pdf.ts` | Extraer texto de PDF y archivos planos; mensajes de error legibles | pdfjs-dist |
| `lib/text.ts` | Normalizar, tokenizar sin acentos, dividir oraciones, keywords | — |
| `lib/chunk.ts` | Fragmentar con solapamiento y fronteras naturales | text |
| `lib/embed.ts` | Hashing léxico determinista, normalización L2, coseno | text |
| `lib/model.ts` | Cargar all-MiniLM-L6-v2 con transformers.js y vectorizar lotes | transformers |
| `lib/bm25.ts` | Índice BM25 Okapi y puntuación de consultas | text |
| `lib/hybrid.ts` | Normalización min-max y fusión de señales; RRF opcional | — |
| `lib/search.ts` | Recuperación híbrida sobre fragmentos ya vectorizados | bm25, embed, hybrid |
| `lib/answer.ts` | Selección de oraciones y citas; umbral de cobertura | text, types |
| `lib/ingest.ts` | Orquesta extracción → fragmentos → vectores → documento | chunk, embed, model, summarize, extract |
| `lib/store.ts` | Estado global, suscripción y persistencia | idb-keyval, settings |
| `lib/llm.ts` | Cliente opcional para APIs compatibles con OpenAI | — |
| `pages/*` | Biblioteca, detalle, chat y ajustes | componentes, store |

La lógica de recuperación **no depende de React**: se puede ejecutar en pruebas, en un worker o en un script de evaluación.

## 3. Flujo de ingesta

```mermaid
sequenceDiagram
  participant U as Usuario
  participant UI as Uploader
  participant P as pdf.ts
  participant I as ingest.ts
  participant E as embed/model
  participant S as store
  participant DB as IndexedDB

  U->>UI: suelta un PDF
  UI->>P: extractText(file)
  P-->>UI: { text, pages }
  UI->>I: buildDocument(source, useModel)
  I->>I: chunkText(max 1100, overlap 160)
  I->>E: vectorizar fragmentos (lotes de 8)
  E-->>I: number[][]
  I->>I: resumen, keywords y entidades
  I-->>UI: { document, chunks }
  UI->>S: addDocument()
  S->>DB: set('documind:workspace:v1', snapshot)
```

Detalles relevantes:

- La extracción se hace página a página y se destruye el documento al terminar para liberar memoria.
- Si el modelo falla, `buildDocument` cae a embeddings léxicos y devuelve un `warning` que la interfaz muestra como aviso.
- Un documento con menos de 12 palabras se rechaza con un mensaje que sugiere OCR.
- El título se deriva del nombre del archivo, con separadores convertidos en espacios.

## 4. Flujo de consulta

```mermaid
sequenceDiagram
  participant C as ChatPage
  participant Q as query.ts
  participant S as search.ts
  participant A as answer.ts
  participant L as llm (opcional)

  C->>Q: embedQuery(pregunta, modo)
  Q-->>C: vector + modo efectivo
  C->>S: searchChunks(pregunta, vector, fragmentos)
  S-->>C: top-k con score, semántica y BM25
  C->>A: buildExtractiveAnswer(pregunta, hits)
  A-->>C: texto, citas, cobertura
  alt LLM configurado
    C->>L: answerWithLlm(pregunta, hits)
    L-->>C: texto redactado (o error → fallback)
  end
  C->>C: renderiza respuesta, fuentes y tiempos
```

El modo de consulta se decide en tiempo de ejecución: si el usuario activó el modelo **y** existen documentos indexados con él, se usa el modelo; en caso contrario, léxico. Los documentos del otro espacio vectorial se excluyen de la búsqueda y la interfaz avisa cuántos quedaron fuera.

## 5. Estado y persistencia

Un único registro en IndexedDB:

```ts
interface PersistedWorkspace {
  documents: DocumentRecord[]  // metadatos, texto, resumen, entidades
  chunks: StoredChunk[]        // texto + vector + offsets
  settings: Settings           // topK, alpha, useModel, LLM
}
```

- `store.ts` mantiene el estado en memoria y notifica a React con `useSyncExternalStore`.
- Cada mutación reescribe el snapshot completo. Es aceptable para decenas de documentos; para miles habría que pasar a tablas por documento.
- Si IndexedDB no está disponible (modo privado, cuota), la sesión continúa en memoria y la persistencia falla en silencio.
- La configuración guardada se valida con Zod al hidratar; valores corruptos caen a los predeterminados.

## 6. Embeddings

### Modo léxico (predeterminado)

- Tokenización sin acentos ni palabras vacías.
- Unigramas con peso 1 y bigramas con peso 0,6.
- *Feature hashing* FNV-1a de 32 bits sobre 256 dimensiones, con signo derivado del bit 8.
- Vector normalizado L2.

Ventajas: determinista, instantáneo, sin descargas y funciona sin conexión. Límite: no captura sinonimia («vehículo» ≠ «carro»).

### Modo semántico (opcional)

- `Xenova/all-MiniLM-L6-v2` cuantizado (q8), 384 dimensiones.
- Carga perezosa con transformers.js; el runtime wasm se sirve desde jsDelivr y el modelo se cachea en el navegador.
- *Mean pooling* y normalización L2 los aplica el propio pipeline.
- Lotes de 8 textos para no bloquear ni disparar el uso de memoria.

## 7. Recuperación

La explicación matemática y los valores de ajuste están en [recuperacion.md](recuperacion.md). En resumen:

1. Se filtran los fragmentos por los documentos activos y por el modo de embedding.
2. Se calcula coseno contra la consulta y BM25 sobre el texto.
3. Ambas señales se normalizan por min-max y se combinan: `α · sem + (1−α) · lex`.
4. Se ordena, se descartan puntuaciones casi nulas y se corta en `topK` (2–12).

## 8. Respuesta

`buildExtractiveAnswer` puntúa oraciones por cobertura de términos, con tolerancia a plurales y variantes verbales por prefijo. Reglas:

- Los encabezados cortos («2. Plazo de pago.») se unen a la oración siguiente; si el encabezado queda al final de un fragmento, se descarta.
- Solo se conservan las oraciones con la máxima cobertura encontrada.
- Se permiten como máximo dos oraciones por fragmento y 720 caracteres de respuesta.
- Las oraciones se reordenan según el documento y su posición original.
- La cobertura se calcula sobre el texto final, no sobre los pasajes recuperados.

Con LLM activo, se envían únicamente los fragmentos recuperados y la pregunta. El mensaje de sistema obliga a citar con `[n]` y a no inventar. Cualquier error del proveedor degrada a la respuesta extractiva y se informa en la interfaz.

## 9. Errores y degradación

| Situación | Comportamiento |
| --- | --- |
| PDF cifrado o inválido | Mensaje específico, el documento no se añade |
| PDF escaneado sin texto | Se rechaza y se sugiere OCR |
| Modelo no disponible | Indexación léxica + aviso |
| IndexedDB no disponible | Sesión en memoria |
| Proveedor LLM caído | Respuesta extractiva + nota |
| Sin documentos en el modo activo | Mensaje accionable, no una respuesta vacía |

## 10. Rendimiento

- Extracción y embeddings corren en el hilo principal; por eso se procesan de a un archivo y en lotes.
- La búsqueda es lineal sobre los fragmentos (decenas o cientos): suficiente para el alcance de la demo. Para corpus mayores haría falta un índice vectorial (HNSW) y mover la ingesta a un Web Worker.
- La respuesta típica tarda menos de 20 ms en el modo léxico, medido en las pruebas E2E.

## 11. Seguridad y privacidad

- No hay endpoints propios ni analítica.
- La clave del LLM se guarda en IndexedDB y se envía solo al `baseUrl` configurado. La interfaz advierte que un despliegue multiusuario requeriría un proxy.
- El contenido de los documentos se renderiza como texto, nunca como HTML, lo que evita inyección.
- Las URL de fuentes son internas (`/doc/:id`), no enlaces externos.

## 12. Accesibilidad

- Navegación por teclado en formularios, sliders y botones; `aria-pressed` en filtros y `role="switch"` en el LLM.
- Mensajes de estado con `aria-live` para la conversación y los toasts.
- Contraste alto sobre fondo oscuro y foco visible de 2 px.
- Etiquetas explícitas en los controles de configuración.

## 13. Pruebas

- **Unitarias:** tokenización, oraciones, fragmentación, BM25, embeddings, fusión, entidades, resumen y respuesta.
- **Integración:** se indexan los cuatro documentos de ejemplo con el pipeline real y se comprueban respuestas concretas.
- **E2E:** Playwright recorre biblioteca, chat, detalle y carga de archivo en escritorio y Pixel 7. El servidor de prueba compila con `VITE_DEMO=1` para sembrar los ejemplos.

## 14. Extensiones naturales

- Web Worker para ingesta y búsqueda.
- Índice HNSW y persistencia por documento.
- Reindexación masiva al cambiar de motor.
- OCR con tesseract.js para PDF escaneados.
- Re-ranking con un cross-encoder pequeño.
- Exportación del espacio y sincronización opcional cifrada.
