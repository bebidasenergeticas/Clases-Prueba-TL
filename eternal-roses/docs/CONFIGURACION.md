# Referencia de configuración

<!-- Generado con `npm run docs`. No lo edites a mano. -->

Toda la apariencia de un ramo cabe en un objeto. Puedes usarlo en un archivo JSON (Exportar → Proyecto → Abrir archivo JSON), en la consola (`eternalRoses.change({ … })`) o desde código (`engine.setConfig({ … })`).

Sólo hace falta escribir lo que cambia: lo demás toma el valor predeterminado. Los valores fuera de rango se ajustan y los campos desconocidos se ignoran.

## Flores

| Campo | En el estudio | Acepta | Predeterminado |
|---|---|---|---|
| `flowerType` | Tipo de flor | `rose` (Rosa), `tulip` (Tulipán) | `rose` |
| `flowerCount` | Cantidad | de 1 a 100, paso 1 | `24` |
| `petalsPerFlower` | Pétalos por flor | de 5 a 60, paso 1 | `42` |
| `flowerSize` | Tamaño | de 0.6 a 1.5, paso 0.01 | `1` |
| `openness` | Apertura | de 0 a 1, paso 0.01 | `0.62` |
| `primaryColor` | Principal | color `#RRGGBB` | `#C1121F` |
| `secondaryColor` | Profundo | color `#RRGGBB` | `#780000` |
| `petalEdgeColor` | Borde de los pétalos | color `#RRGGBB` | `#F08080` |
| `colorVariation` | Variación entre flores | de 0 a 1, paso 0.01 | `0.25` |
| `flowerColors` | Color de cada flor | objeto `{ "número de flor": "#RRGGBB" }`; la primera es `0` | `{}` |
| `stemHeight` | Altura | de 0.7 a 1.4, paso 0.01 | `1` |
| `flowerTilt` | Orientación hacia afuera | de 0 a 1.2, paso 0.01 | `0.85` |
| `density` | Densidad | de 0.6 a 1.5, paso 0.01 | `1` |
| `seed` | Semilla | de 1 a 9999, paso 1 | `2027` |
| `leafAmount` | Hojas | de 0 a 1, paso 0.01 | `0.55` |
| `leafColor` | Color de las hojas | color `#RRGGBB` | `#294936` |
| `stemColor` | Color de los tallos | color `#RRGGBB` | `#183D25` |
| `fillerAmount` | Florecitas de relleno | de 0 a 1, paso 0.01 | `0` |
| `fillerColor` | Color del relleno | color `#RRGGBB` | `#F3E3B8` |

## Envoltorio

| Campo | En el estudio | Acepta | Predeterminado |
|---|---|---|---|
| `showWrapper` | Mostrar envoltorio | `true` o `false` | `true` |
| `wrapperColor` | Color | color `#RRGGBB` | `#151515` |
| `wrapperMaterial` | Material | `silk` (Seda), `satin` (Satén), `matte` (Papel mate), `kraft` (Kraft), `velvet` (Terciopelo), `foil` (Lámina metálica), `organza` (Organza) | `silk` |
| `wrapperTexture` | Textura | `none` (Lisa), `linen` (Lino), `pinstripe` (Raya fina), `dots` (Lunares), `damask` (Damasco) | `none` |
| `wrapperLayers` | Capas | de 1 a 5, paso 1 | `3` |
| `wrapperOpenness` | Apertura | de 0 a 1, paso 0.01 | `0.5` |
| `wrapperSize` | Tamaño | de 0.7 a 1.3, paso 0.01 | `1` |
| `wrapperTransparency` | Transparencia | de 0 a 0.85, paso 0.01 | `0` |
| `wrapperTrim` | Filo metálico | de 0 a 1, paso 0.01 | `0.8` |
| `wrapperTrimColor` | Color del filo | color `#RRGGBB` | `#D4AF37` |
| `showRibbon` | Mostrar moño | `true` o `false` | `true` |
| `ribbonColor` | Color | color `#RRGGBB` | `#D4AF37` |
| `ribbonMaterial` | Material | `satin` (Satén), `silk` (Seda), `velvet` (Terciopelo), `metallic` (Metálico), `matte` (Algodón) | `satin` |
| `ribbonSize` | Tamaño | de 0.6 a 1.6, paso 0.01 | `1` |

## Escena

| Campo | En el estudio | Acepta | Predeterminado |
|---|---|---|---|
| `renderMode` | Acabado | `diamond` (Diamantes), `realistic` (Realista), `sculpture` (Escultura), `stardust` (Polvo de estrellas) | `diamond` |
| `diamondStyle` | Engaste | `gems` (Gemas en 3D), `mosaic` (Lienzo de diamantes) | `gems` |
| `gemDensity` | Finura de las gemas | de 0.5 a 1.6, paso 0.05 | `1` |
| `sparkle` | Destellos | de 0 a 1.5, paso 0.01 | `0.8` |
| `sculptureMetal` | Metal | `gold` (Oro), `silver` (Plata), `roseGold` (Oro rosa), `tinted` (Color de la flor) | `gold` |
| `bloomIntensity` | Resplandor | de 0 a 1.5, paso 0.01 | `0.65` |
| `backgroundColor` | Fondo | color `#RRGGBB` | `#050505` |
| `backgroundGlow` | Resplandor del fondo | color `#RRGGBB` | `#1E140B` |
| `backgroundGradient` | Gradiente | de 0 a 1, paso 0.01 | `0.6` |
| `lightIntensity` | Intensidad de la luz | de 0.3 a 2, paso 0.01 | `1` |
| `lightColor` | Luz principal | color `#RRGGBB` | `#FFF1E4` |
| `rimColor` | Contraluz | color `#RRGGBB` | `#FFD3A6` |
| `lightRays` | Haces de luz | de 0 a 1.5, paso 0.01 | `0.5` |
| `particleCount` | Densidad | de 0 a 8000, paso 50 | `2500` |
| `particleSize` | Tamaño | de 0.4 a 2.5, paso 0.01 | `1` |
| `particleColor` | Color | color `#RRGGBB` | `#E9C46A` |
| `rotationMode` | Movimiento | `turn` (Vuelta completa), `sway` (Vaivén), `still` (Quieto) | `turn` |
| `rotationSpeed` | Velocidad de rotación | de 0 a 1, paso 0.01 | `0.15` |
| `animationSpeed` | Velocidad de la animación | de 0.25 a 2, paso 0.05 | `1` |
| `animationDuration` | Duración de la secuencia | de 8 a 40, paso 1 | `18` |
| `cameraAngle` | Ángulo de cámara | de -180 a 180, paso 1 | `0` |
| `cameraElevation` | Altura de cámara | de -10 a 70, paso 1 | `20` |
| `zoom` | Zoom | de 0.6 a 2.6, paso 0.01 | `1` |
| `quality` | Calidad | `auto` (Automática), `low` (Baja), `medium` (Media), `high` (Alta), `ultra` (Ultra) | `auto` |

## Dedicatoria

| Campo | En el estudio | Acepta | Predeterminado |
|---|---|---|---|
| `openingMessage` | Mensaje de apertura | texto de hasta 90 caracteres | `He creado algo especial para ti.` |
| `recipient` | Para | texto de hasta 60 caracteres | vacío |
| `dedication` | Dedicatoria | texto de hasta 420 caracteres | `Para alguien extraordinario.` |
| `sender` | De | texto de hasta 60 caracteres | vacío |
| `signature` | Firma | texto de hasta 60 caracteres | vacío |
| `date` | Fecha | fecha `AAAA-MM-DD`, o vacío | vacío |
| `textFont` | Letra | `bodoni` (Bodoni), `cormorant` (Cormorant), `pinyon` (Caligrafía), `jost` (Moderna) | `bodoni` |
| `textColor` | Color | color `#RRGGBB` | `#F4EDE0` |
| `textSize` | Tamaño | de 0.6 a 1.8, paso 0.01 | `1` |
| `textPosition` | Posición | `auto` (Automática), `bottom` (Abajo), `top` (Arriba), `left` (Izquierda), `right` (Derecha), `center` (Centro) | `auto` |
| `textAnimation` | Entrada | `letters` (Letra por letra), `typewriter` (Escritura), `fade` (Desvanecido), `light` (Barrido de luz) | `letters` |

## Efectos

| Campo | En el estudio | Acepta | Predeterminado |
|---|---|---|---|
| `showParticles` | Polvo de luz | `true` o `false` | `true` |
| `showFloatingPetals` | Pétalos flotando | `true` o `false` | `true` |
| `showGlints` | Destellos dorados | `true` o `false` | `true` |
| `showHearts` | Corazones de luz | `true` o `false` | `false` |
| `showStars` | Estrellas | `true` o `false` | `false` |
| `showConstellations` | Constelaciones | `true` o `false` | `false` |
| `showCounter` | Mostrar contador | `true` o `false` | `false` |
| `counterDate` | Fecha especial | fecha `AAAA-MM-DD`, o vacío | vacío |
| `counterLabel` | Texto del contador | texto de hasta 60 caracteres | `Juntos desde hace` |
| `showMusic` | Música | `true` o `false` | `false` |
| `musicSource` | Pista | `musicbox` (Caja de música), `file` (Mi archivo) | `musicbox` |
| `musicVolume` | Volumen | de 0 a 1, paso 0.01 | `0.7` |
| `musicSync` | La luz sigue la música | `true` o `false` | `true` |
| `showBrand` | Firma “Eternal Roses” en el regalo | `true` o `false` | `false` |
