# Manifiesto de modelos (Blender → `modelos/ciudad.glb`)

Un solo `.blend` y un solo `.glb`. Cada modelo es un nodo RAÍZ con el nombre exacto de abajo, con su origen en el centro de la base (z=0) y su frente hacia **-Y de Blender** (que en three queda **+Z**). Unidades = unidades de escena. En el GLB los nodos raíz van en el origen aunque en el .blend estén acomodados como ciudad.
Sin texturas ni imágenes: solo materiales por nombre (three los reemplaza por su biblioteca PBR). Normales suaves y biseles reales. Presupuesto total: ≤ 220 mil triángulos y ≤ 6 MB.
Une la geometría estática de cada modelo en un solo objeto por modelo (con varios materiales); solo quedan separadas las partes móviles indicadas, como hijos, con su pivote en el eje de giro.

## Materiales (nombres exactos)
`porcelana` (blanco satinado), `blanco`, `grafito`, `grafitoMedio`, `acero` (metal cepillado claro), `cromo`, `azul` (eléctrico, laca), `azulProfundo`, `azulClaro`, `esmeralda`, `esmeraldaProfunda`, `esmeraldaClara`, `laton`, `vidrio` (cristal claro), `vidrioAzul`, `ventana` (se enciende de noche), `luzAzul`, `luzBlanca`, `luzVerde`, `luzRoja` (emisivos), `papel`, `carton`, `madera` (clara), `hoja` (follaje), `piel`, `piel2`, `cabello`, `cabelloCano`, `tela` (blanca), `telaAzul`, `telaGrafito`, `telaVerde`, `goma` (negro mate). Los valores PBR están en `src/kit/materiales.ts`.

## Edificios (≤ 10 ancho × 6 fondo × 8 alto; siluetas MUY distintas entre sí; detalle de maqueta premium)
1. `tienda`: tienda de barrio mexicana "Comercial Don Beto". Fachada con toldo de franjas azul/blanco, gran vitrina con estantes y mercancía, puerta, marquesina para el rótulo (el texto lo pone three: deja una placa plana de 5×0.9 centrada a y≈5.2 de altura, cara frontal en z≈+2.6 local de three), macetas, papel picado azul/blanco/esmeralda, cornisa, azotea con tinaco y tendedero. Alto ~6.5.
2. `analisis`: laboratorio de documentos. Cuerpo de vidrio y porcelana con una enorme lente/anillo de escaneo integrado en la fachada. Alto ~6.5.
3. `diario`: edificio que parece un gran libro abierto de pie, con lomo metálico y páginas (losas) de porcelana. Las dos páginas frontales lisas (three escribe encima), ~4×4.6 cada una, casi planas, centradas en x=±2.2, y≈3.6, cara frontal en z≈+1.6 de three.
4. `mayor`: archivo de losas apiladas y giradas (como el icono de capas), con cajoneras en la planta baja. Alto ~8.
5. `balanza`: observatorio con cúpula y pórtico de columnas; cúpula con ranura de vidrio. Alto ~7.
6. `ajustes`: taller con techo de dientes de sierra, vitrales, engranes grandes en la fachada (hijos móviles `ajustes_engrane1`, `ajustes_engrane2`, giran en el eje Z de three y sus dientes engranan), chimenea. Alto ~6.
7. `estados`: tres torres esbeltas de vidrio y acero de alturas distintas, tipo Paseo de la Reforma, con corona iluminada. Alto 8.
8. `cierre`: bóveda bancaria. Bloque de grafito y acero con gran puerta circular (hijo móvil `cierre_puerta`, bisagra vertical a la izquierda) y un resplandor de amanecer dentro. Alto ~6.5.
9. `nucleo`: núcleo ERP. Torre hexagonal de vidrio y metal de 9 de alto y radio ≤3, con anillos (`nucleo_anillo1`, `nucleo_anillo2`, hijos que giran en Y) y un prisma interior luminoso (`nucleo_prisma`). Debe ser la pieza más espectacular.

## Utilería
- `moneda`: peso estilizado, radio 0.32, grosor 0.11, acostada (eje vertical), anillo exterior `laton`, centro `acero`, canto estriado, signo $ en relieve en ambas caras. ≤ 700 triángulos (se instancia por cientos). SIN escudo nacional.
- `factura`: hoja de 1.7×2.3 de pie, frente a +Z de three, ligeramente curva, esquina doblada, material `papel`, cara frontal lisa. Origen en su centro.
- `capsula`: vehículo de cristal que levita por el canal, ~2.2 de largo (x), base cromada con luz azul inferior; interior vacío de ~1.4.
- `mercancia`: caja de cartón con cinta azul, 0.9³, detallada.
- `balanza_romana`: balanza de brazos de 5.5 de ancho y 4.6 de alto. Base+columna (raíz), hijo `balanza_viga` (pivote en el fulcro, gira en Z de three), y como hijos de la viga `balanza_plato_izq` y `balanza_plato_der` (pivote en el punto de suspensión). Platos de radio 1.25 a ~2.4 bajo la suspensión, con varillas. Metal cepillado y vidrio. Pieza protagonista.
- `contenedor`: cilindro de vidrio con base y tapa metálicas, radio 0.95, alto 2.6; interior hueco; hijo `contenedor_tapa`.
- `cuenta_t`: base 2.6 (x) × 1.3 (z) y una T metálica vertical detrás (travesaño arriba a y≈2.6, poste al centro) que separa lado izquierdo y derecho. Superficie de la base a y=0.25.
- `columna_vidrio`: tubo de vidrio cuadrado de 1.8×1.8×6 con base y remate metálicos, interior hueco (piso a y=0.3).
- `registradora`: caja registradora miniatura con encanto, 1.3 de ancho.
- `mostrador`: 3.4×1.1×1.15 de alto.
- `equipo`: triciclo de reparto con caja (equipo de Don Beto), ~2.4 de largo.
- `medidor`: medidor de luz con bombilla encima (hijo `medidor_foco`), ~1.9 alto.
- `poliza_seguro`: carpeta con escudo sobre atril y 12 fichas de mes (hijo `seguro_mes`: una ficha separada), ~1.8 alto.
- `servicio`: caja entregada con etiqueta y campana de recepción, ~1.4 alto.
- `tornamesa`: plataforma circular radio 5.2, alto 0.35, canto metálico con luz azul.
- `puente`: puente hacia el siguiente periodo, 6 de largo en x, 2.2 de ancho, con arco luminoso en el extremo derecho.
- `lente_ia`: esfera de vidrio radio 0.9 con anillos finos (hijo `lente_anillo`) y núcleo luminoso.
- `sello`: sello de goma de autorización con mango torneado, ~0.9 alto.
- `modulo`: pabellón hexagonal de ERP, radio 1.5, alto 1.6, superficie superior plana de vidrio donde three coloca un icono.
- Iconos en relieve de pie, ~0.9 de alto: `ico_ventas` (etiqueta de precio), `ico_compras` (carrito), `ico_inventarios` (cajas apiladas), `ico_facturacion` (hoja con líneas), `ico_contabilidad` (libro abierto).
- Vegetación y mobiliario (se instancian, bajos en polígonos): `arbol1`, `arbol2`, `agave`, `farol` (con `luzBlanca`), `banca`, `buzon`.

## Personajes (miniaturas tipo Pixar: cabeza grande, cuerpo suave, manos simples, ~2.1 de alto; encantadores y dignos, sin caricatura étnica)
- `don_beto`: comerciante de unos 60 años, bigote canoso, delantal azul, camisa blanca, lentes.
- `clienta`: mujer joven, cabello recogido, blusa verde, pantalón grafito, bolsa de mandado.
- `contadora`: saco grafito, cabello corto, lentes, tableta en el brazo.
Partes móviles como hijos con pivote correcto: `<nombre>_cabeza`, `<nombre>_brazo_izq`, `<nombre>_brazo_der`, `<nombre>_pierna_izq`, `<nombre>_pierna_der`.
Animaciones de Blender (acciones con nombre exportadas en el GLB, 24 fps, transformaciones de las partes, ciclo perfecto): `clienta_caminar` (24 cuadros, sin desplazamiento), `clienta_reposo`, `don_beto_reposo`, `don_beto_entregar` (extiende ambos brazos y regresa, 48 cuadros), `contadora_reposo`, `contadora_sellar` (36 cuadros, brazo derecho baja y sube). También `nucleo_giro`.
