# Recuperación y ranking

Este documento describe cómo DocuMind convierte una pregunta en una lista de fragmentos y luego en una respuesta citada. Todo el cálculo ocurre en el navegador.

## 1. Normalización y tokenización

`tokenize` aplica estos pasos:

1. Minúsculas y eliminación de acentos (`NFD` + rango `U+0300–U+036F`).
2. Reemplazo de todo lo que no sea letra, dígito, espacio o guion por un espacio.
3. División por espacios y guiones.
4. Descarte de tokens de menos de 3 caracteres, de números puros y de una lista de palabras vacías en español e inglés (artículos, preposiciones, pronombres, auxiliares).

El resultado alimenta BM25, los embeddings léxicos, las palabras clave y la selección de oraciones. No hay *stemming* completo: la tolerancia morfológica se aplica solo al comparar oraciones en la respuesta.

## 2. BM25 Okapi

Para una consulta `Q` con términos `q_i` y un fragmento `D`:

```
score(D, Q) = Σ_i IDF(q_i) · [ f(q_i, D) · (k1 + 1) ] /
              [ f(q_i, D) + k1 · (1 − b + b · |D| / avgdl) ]

IDF(q_i) = ln(1 + (N − n(q_i) + 0.5) / (n(q_i) + 0.5))
```

- `N`: número de fragmentos.
- `n(q_i)`: fragmentos que contienen el término.
- `f`: frecuencia del término en el fragmento.
- `|D|`: tokens del fragmento; `avgdl`, la media.
- `k1 = 1.5` (saturación de frecuencia) y `b = 0.75` (normalización por longitud).

La implementación construye un `Map` de frecuencias de documento al indexar y calcula las puntuaciones de todos los fragmentos en una pasada.

## 3. Embeddings léxicos

Para cada token se calcula un hash FNV-1a de 32 bits:

```
vector[h % 256] += signo · peso
```

- `signo = +1` si el bit 8 del hash es 0; `−1` en caso contrario.
- Unigramas con peso 1; bigramas con peso 0,6.
- Al final se normaliza L2.

Es una variante de *feature hashing* / *hashing trick*: preserva similitud de términos y bigramas sin vocabulario explícito ni descargas, a costa de colisiones. Sirve como línea base determinista y como respaldo del modelo.

## 4. Similitud coseno

```
cos(a, b) = (a · b) / (‖a‖ · ‖b‖)
```

Los vectores ya están normalizados, así que el producto punto basta; aun así la función calcula ambas normas para tolerar vectores externos. Si alguna norma es cero, devuelve 0.

## 5. Fusión híbrida

Antes de combinar, cada lista se escala por min-max:

```
x' = (x − min) / (max − min)
```

Si todos los valores son iguales y positivos, se asigna 1; si son cero, 0.

```
score = α · semántica' + (1 − α) · léxica'
```

- `α = 1`: solo embeddings.
- `α = 0`: solo BM25.
- `α = 0.65`: valor predeterminado; prioriza semántica sin perder coincidencias exactas.

Se descartan puntuaciones menores que `0.001`, se ordena de mayor a menor y se corta en `topK` (6 por defecto).

### Alternativa: Reciprocal Rank Fusion

`reciprocalRankFusion` implementa RRF con `k = 60`:

```
score(d) = Σ_r 1 / (k + rank_r(d))
```

Es más robusta cuando las escalas no son comparables. Se incluye y se prueba, aunque la interfaz usa la fusión lineal porque permite exponer `α` como un control comprensible.

## 6. Selección de oraciones

La respuesta extractiva no usa un generador: elige y ordena oraciones reales.

1. Cada fragmento se divide en oraciones con reglas que respetan decimales (`1.250,50`), horas (`4:00 p. m.`), abreviaturas (`Dr.`, `C.A.`) y marcadores de lista (`1.`, `2.`).
2. Un encabezado de hasta 6 palabras se une a la oración siguiente. Si está al final del fragmento, se descarta: no responde nada.
3. Se cuenta la cobertura de términos de la consulta. La comparación tolera plurales y variantes por prefijo de 3–4 caracteres (`pago` ≈ `pagar`, `factura` ≈ `facturas`).
4. Solo sobreviven las oraciones con la cobertura máxima; así se evita rellenar con pasajes vagamente relacionados.
5. Se permiten dos oraciones por fragmento, cuatro en total y 720 caracteres.
6. Las oraciones se reordenan por documento y posición original para que la lectura sea natural.

La **cobertura** mostrada en la interfaz es la proporción de términos de la pregunta presentes en el texto final:

```
cobertura = |términos presentes| / |términos de la pregunta|
```

## 7. Ejemplo medido

Consulta: «¿Cuál es el plazo de pago de las facturas?» sobre los cuatro documentos de ejemplo.

| Documento | Fragmento | Score híbrido |
| --- | --- | --- |
| Política de facturación y cobranza | 1 | 1,00 |
| Contrato de servicios profesionales | 2 | 0,51 |
| Contrato de servicios profesionales | 1 | 0,51 |
| Política de facturación y cobranza | 2 | 0,40 |

Respuesta: «2. Plazo de pago. El cliente dispone de 15 días calendario para pagar desde la fecha de emisión. Forma de pago. El cliente dispone de 15 días calendario, contados desde la recepción de la factura, para transferir el monto a la cuenta indicada.»

Citas: política (fragmento 1) y contrato (fragmento 2).

## 8. Guía de ajuste

| Síntoma | Ajuste |
| --- | --- |
| Respuestas largas y dispersas | Bajar `topK` a 4–5 o subir `α` si el modelo está activo |
| No encuentra términos exactos (RIF, códigos) | Bajar `α` hacia 0,4 |
| Parafrasea y no coincide literalmente | Activar el modelo y subir `α` a 0,75–0,85 |
| Documentos muy cortos | `topK` 2–3 evita mezclar temas |
| Fragmentos irrelevantes en la cita | Revisar el fragmento; puede faltar contexto por el corte |

## 9. Límites conocidos

- Sin stemming completo ni sinónimos: el modo léxico falla con vocabulario muy distinto.
- Sin re-ranking: el orden final depende de la fusión, no de un cross-encoder.
- Búsqueda lineal: suficiente para cientos de fragmentos, no para millones.
- La selección extractiva puede incluir una oración adicional correcta pero redundante; el límite por fragmento y la cobertura máxima lo acotan.
- Los PDF escaneados no aportan texto y quedan fuera del pipeline.

## 10. Próximos pasos

- Índice HNSW en un worker para corpus grandes.
- Re-ranking con `ms-marco-MiniLM-L-6-v2` sobre los 20 mejores.
- Expansión de consulta con sinónimos y lematización.
- Evaluación automática con un conjunto de preguntas y respuestas por documento (precisión@k y cobertura).
