# ADR 0004 — Respuesta extractiva por defecto, LLM opcional

- **Estado:** aceptado
- **Fecha:** 2026-11-23

## Contexto

«RAG» suele implicar un modelo generativo que redacta la respuesta. Pero un LLM exige una clave, tiene costo por consulta, alucina y no puede garantizar que lo afirmado esté en los documentos. La demo debía funcionar sin configuración y sin exponer claves.

## Decisión

La respuesta predeterminada es **extractiva**: se seleccionan oraciones reales de los fragmentos recuperados, se ordenan por posición y se citan. El LLM es una capa opcional sobre la misma recuperación, configurable con cualquier API compatible con OpenAI.

Reglas de la selección extractiva:

- Cobertura máxima de términos de la consulta, con tolerancia a plurales y variantes por prefijo.
- Un encabezado corto se une a la oración siguiente; si queda al final del fragmento, se descarta.
- Máximo dos oraciones por fragmento, cuatro en total y 720 caracteres.
- Si no hay coincidencias, se dice explícitamente en lugar de inventar.

## Consecuencias

**A favor**

- Cero configuración: la demo responde desde el primer segundo.
- Toda afirmación es rastreable a un fragmento concreto.
- Sin costo, sin latencia de red y sin fuga de datos.
- El fallback del LLM es trivial: si falla, ya existe una respuesta válida.

**En contra**

- El texto puede sonar entrecortado y repetir ideas entre documentos.
- No sintetiza ni reformula; no responde preguntas que requieran inferencia.
- La calidad depende de la fragmentación.

## Alternativas descartadas

| Alternativa | Motivo |
| --- | --- |
| Solo LLM | Requiere clave, cuesta y puede alucinar; la demo quedaría inservible sin configuración. |
| Modelo generativo pequeño en el navegador | Descarga de cientos de MB y latencia alta incluso en equipos potentes. |
| Respuesta puramente por ranking (mostrar fragmentos) | Correcta, pero no demuestra la construcción de una respuesta. |

La interfaz etiqueta el origen de cada respuesta («extractiva» o «modelo») para que la diferencia sea visible y honesta.
