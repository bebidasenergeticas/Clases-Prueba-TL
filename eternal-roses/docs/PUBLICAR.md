# Publicar gratis

Publicar la página una sola vez te permite crear enlaces de regalo que se abren en cualquier teléfono. Se sirve la carpeta `dist/`, que contiene:

- `index.html`: el estudio.
- `gift.html`: la página que ve quien recibe un enlace. No incluye el editor.

Las dedicatorias no se guardan en el sitio: van dentro de cada enlace. Lo que sí es público es el estudio, porque cualquiera con la dirección puede abrirlo.

## GitHub Pages, sin instalar nada

Con una cuenta gratuita de GitHub, el repositorio tiene que ser público.

1. Crea un repositorio nuevo y público, por ejemplo `rosas`.
2. En **Add file → Upload files**, sube el **contenido** de `dist/` (no la carpeta). `index.html` debe quedar en la raíz.
3. Abre **Settings → Pages**. En **Source** elige **Deploy from a branch**, luego la rama `main` y la carpeta `/ (root)`. Guarda.
4. En uno o dos minutos tu página estará en `https://TU-USUARIO.github.io/rosas/`.

Crea los enlaces desde esa dirección: el estudio detecta dónde está y no te pedirá nada más. Si prefieres seguir usando el archivo local, pega `https://TU-USUARIO.github.io/rosas/gift.html` en **Exportar → Enlace**.

## GitHub Pages, compilando en cada cambio

Si trabajas con el código, este flujo publica al actualizar `main`. No viene activado: guárdalo como `.github/workflows/pages.yml` en la raíz del repositorio y elige **GitHub Actions** como **Source** en Settings → Pages.

```yaml
name: Publicar Eternal Roses
on:
  push:
    branches: [main]
    paths: ['eternal-roses/**']
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  publicar:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.pages.outputs.page_url }}
    defaults:
      run:
        working-directory: eternal-roses
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: eternal-roses/dist
      - id: pages
        uses: actions/deploy-pages@v5
```

## Vercel

1. En Vercel elige **Add New → Project** e importa el repositorio.
2. En **Root Directory** presiona **Edit** y selecciona `eternal-roses`.
3. Comprueba que el comando de compilación sea `npm run build` y la carpeta de salida `dist`.
4. Presiona **Deploy**.

Revisa las condiciones vigentes del plan gratuito de Vercel si vas a usarlo con fines comerciales.

## Si algo no sale

| Qué ves | Por qué | Qué hacer |
|---|---|---|
| Error 404 | `index.html` quedó dentro de una subcarpeta | Sube el contenido de `dist/`, no la carpeta |
| "A este enlace le falta una parte" | La aplicación de mensajes cortó el enlace | Vuelve a copiarlo completo, o usa el video |
| El enlace no abre en otro equipo | Se creó con una dirección local | Publica la página y crea el enlace desde ahí |
