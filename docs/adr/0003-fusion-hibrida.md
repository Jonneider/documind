# ADR 0003 — Fusión lineal de coseno y BM25

- **Estado:** aceptado
- **Fecha:** 2026-11-22

## Contexto

La recuperación híbrida necesita combinar dos señales con escalas distintas: la similitud coseno, acotada entre −1 y 1, y BM25, sin cota superior y dependiente de la longitud del corpus. Hay dos estrategias habituales: fusión lineal con pesos o Reciprocal Rank Fusion (RRF).

## Decisión

Usar fusión lineal sobre señales normalizadas por min-max:

```
score = α · semántica' + (1 − α) · léxica'
```

`α` es configurable (0–1) con valor predeterminado 0,65. Se implementa además `reciprocalRankFusion` con `k = 60`, disponible y probado, pero no expuesto en la interfaz.

## Consecuencias

**A favor**

- `α` es un control comprensible y explicable: el usuario ve de inmediato cuánto pesa cada señal.
- La normalización min-max hace comparables las escalas sin calibrar parámetros por corpus.
- Permite mostrar puntuaciones con sentido («0,87») en la lista de fuentes.

**En contra**

- Min-max depende del conjunto recuperado: un documento fuera de la lista no influye, y un valor atípico comprime al resto.
- RRF es más robusta cuando las distribuciones cambian mucho entre consultas.

## Alternativas descartadas

| Alternativa | Motivo |
| --- | --- |
| Solo RRF | Muy robusta, pero oculta el peso de cada señal y devuelve puntuaciones poco intuitivas para la UI. |
| Suma sin normalizar | BM25 domina siempre por escala. |
| Aprendizaje de pesos | No hay datos etiquetados suficientes para justificarlo. |

RRF queda como alternativa documentada y probada, lista para activarse si se detectan sesgos por consulta.
