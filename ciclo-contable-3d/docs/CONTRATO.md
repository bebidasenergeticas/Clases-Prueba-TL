# Contrato de trabajo entre especialistas

Proyecto: `/workspace/Clases-Prueba-TL/ciclo-contable-3d` (Vite + React 19 + TypeScript + React Three Fiber 9 + three 0.187 + GSAP).
Todo lo visible va en español de México, para principiantes. Prioridades: espectacularidad visual, precisión contable, comprensión.

## Idea visual
Una maqueta de porcelana, cristal y metal sobre un disco de grafito, fotografiada como producto (Apple) y con el encanto de una miniatura de Pixar.
El ciclo es literalmente un anillo de 8 estaciones; la novena (ERP) emerge del centro.
Un periodo contable dura "un día": la escena 1 es una mañana blanca y limpia; la luz avanza; la 8 cierra al anochecer; la 9 es el ecosistema digital nocturno.
Paleta (`src/kit/paleta.ts`): azul eléctrico, blanco, grafito, esmeralda. El tono codifica: AZUL = Debe / naturaleza deudora, ESMERALDA = Haber / naturaleza acreedora. Rojo solo para descuadre, ámbar solo para aviso, latón solo en monedas.
Prohibido: neón sobre negro, morados, tarjetas repetidas, decoración sin propósito.

## Geometría (`src/kit/ciudad.ts`)
Disco radio 36; estaciones a R=24 cada 45°. En cada estación el marco local tiene +z hacia afuera (cámara), +x a la derecha.
Edificio centrado en z=-5, máx. 10 de ancho (x), 6 de fondo (z de -8 a -2), 8 de alto. Plaza libre x∈[-7,7], z∈[-1.5,5]: ahí actúan las escenas.
Canal luminoso (canaleta en el piso donde viaja la cápsula) en anillo de radio 29.5. Zona central libre hasta radio 13 para el núcleo ERP.

## Propiedad de archivos (no tocar lo ajeno)
- Arquitecto (sesión principal): `src/main.tsx`, `src/estado`, `src/kit`, `src/escenas`, `vite.config.ts`, `package.json`.
- Artista 3D: `blender/`, `modelos/`.
- WebGL: `src/mundo/`.
- Contadora: `src/motor/`, `src/contenido/`, `pruebas/`.
- UX/UI: `src/ui/`.
Nadie hace commits ni push; nadie instala dependencias sin avisar en su informe final.

## Reloj
El estado de toda animación es función pura del tiempo de escena (`reloj.t`, segundos), para poder pausar, retroceder y grabar video. Nada de `Math.random()` en el cuadro, ni acumuladores: usa hash de índice y `reloj`/tiempo recibido.
