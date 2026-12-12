# Clases-Prueba-TL
Prueba clases

## Una pequeña gran aventura — mini cortometraje 2.5D (Remotion)

Video: `out/una-pequena-gran-aventura-4k.mp4` (3840×2160, 30 fps, 20 s, H.264 + AAC).

### Técnica
Animación 2.5D sobre la ilustración original (`public/referencia.jpg`): cada parte del cuerpo
(cabeza, orejas, cola, manos, binoculares, boca) es una copia de los píxeles originales con una
máscara elíptica difuminada, que se rota o escala desde un pivote anatómico. Así los personajes
conservan su identidad visual. Los párpados se dibujan con el color del pelaje.
Encima van: cámara con push-in y pull-back, parallax de primer plano, follaje desenfocado
(profundidad de campo), polen, hojas cayendo, pájaros, rayos de sol, sombras de contacto y viñeta.

### Uso
```bash
npm install
pip install numpy scipy
npm run audio    # genera public/audio.wav (música y efectos 100 % sintetizados)
npm run studio   # vista previa
npm run render   # MP4 4K
```
`remotion.config.ts` apunta a la Chromium preinstalada del contenedor; ajústalo o bórralo en otra máquina.
