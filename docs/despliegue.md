# Despliegue

DocuMind es una aplicación estática: el build genera HTML, CSS, JS y assets en `dist/`. No necesita servidor ni base de datos.

## 1. Build local

```bash
npm ci
npm run build
npm run preview
```

El build incluye `tsc --noEmit` antes de Vite, así que un error de tipos rompe la compilación.

## 2. Variables de entorno

| Variable | Efecto | Predeterminado |
| --- | --- | --- |
| `VITE_BASE` | Ruta pública del sitio. Debe empezar y terminar con `/`. | `/` |
| `VITE_DEMO` | `1` carga los cuatro documentos de ejemplo y muestra el banner de demo. | `0` |

Se pueden definir en `.env`, `.env.local` o en el entorno del proceso. `vite.config.ts` lee `VITE_BASE` para el `base` y el router usa `import.meta.env.BASE_URL`.

Ejemplo para GitHub Pages en un repositorio llamado `documind`:

```bash
VITE_BASE=/documind/ VITE_DEMO=1 npm run build
```

En PowerShell:

```powershell
$env:VITE_BASE='/documind/'; $env:VITE_DEMO='1'; npm run build
```

## 3. GitHub Pages

El repositorio incluye `.github/workflows/deploy.yml`, que se ejecuta en cada push a `main`:

1. Instala dependencias con `npm ci`.
2. Compila con `VITE_BASE=/documind/` y `VITE_DEMO=1`.
3. Copia `dist/index.html` a `dist/404.html` para que las rutas del router (`/chat`, `/settings`, `/doc/:id`) funcionen al recargar.
4. Publica `dist/` con `actions/deploy-pages`.

Pasos manuales la primera vez:

1. Subir el repositorio a GitHub como `documind`.
2. Ir a **Settings → Pages** y elegir **GitHub Actions** como origen.
3. Ejecutar el workflow **Deploy** (o hacer push a `main`).
4. Abrir `https://<usuario>.github.io/documind/`.

### Dominio propio

Si se usa un dominio propio o un repositorio de usuario (`usuario.github.io`), `VITE_BASE` debe ser `/`. Ajusta el workflow o define la variable en **Settings → Secrets and variables → Actions → Variables**.

## 4. Otras plataformas

| Plataforma | Configuración |
| --- | --- |
| Netlify | Build `npm run build`, publish `dist`, variable `VITE_DEMO=1` |
| Vercel | Framework Vite, output `dist`, misma variable |
| Cloudflare Pages | Build `npm run build`, output `dist` |

En plataformas con reescritura SPA no hace falta el `404.html`; en GitHub Pages sí.

## 5. Modelo y wasm

- El modelo `Xenova/all-MiniLM-L6-v2` se descarga desde Hugging Face la primera vez que se activa y queda en la caché del navegador.
- El runtime wasm de ONNX se sirve desde `cdn.jsdelivr.net` (`onnxruntime-web@1.21.0`). Esto evita depender de la ruta del bundle al cambiar de host.
- El build incluye una copia del wasm de ONNX (~21 MB) que **no se descarga** en la carga normal; solo se usa si se elimina la configuración de `wasmPaths`. Si el tamaño del artefacto importa, se puede borrar `dist/assets/ort-wasm-*.wasm` antes de publicar, porque el runtime apunta al CDN.
- La demo funciona sin el modelo: los documentos de ejemplo se indexan con embeddings léxicos.

## 6. Verificación posterior al despliegue

1. Abrir la portada: deben aparecer los cuatro documentos de ejemplo y la insignia «Demo».
2. Entrar en **Preguntar**, lanzar «¿Cuál es el plazo de pago de las facturas?» y comprobar que la respuesta cita la política y el contrato.
3. Recargar `/#/` no aplica; probar `/chat` directamente para validar el `404.html`.
4. Subir un PDF propio, esperar la indexación y consultarlo.
5. En **Ajustes**, mover `top-k` y `α`, recargar y comprobar que se conservan.
6. Opcional: descargar el modelo y verificar que un documento nuevo queda con la etiqueta «semántico».

## 7. Solución de problemas

| Problema | Causa probable | Solución |
| --- | --- | --- |
| Pantalla en blanco en Pages | `VITE_BASE` incorrecto | Debe coincidir con el nombre del repositorio |
| 404 al recargar una ruta | Falta `404.html` | El workflow ya lo copia; verifica el paso |
| El modelo no carga | Red o CDN bloqueado | Usa el modo léxico; revisa la consola |
| «No se pudo extraer texto» | PDF escaneado | Aplica OCR antes de subirlo |
| Los datos desaparecen | Navegación privada o limpieza de datos | IndexedDB no persiste en ese contexto |

## 8. Seguridad

No hay secretos en el build. La clave del LLM, si se configura, se guarda solo en IndexedDB del usuario y se envía al proveedor elegido. Para un producto multiusuario, mueve esa llamada a un backend que custodie la clave.
