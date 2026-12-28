# SICSA

Web de Sistemas de Carga S.A. (SICSA). Vite y Three.js.

```bash
npm install
npm run dev
```

## Intro

- `src/escena.js`: el logo en 3D, el depósito y la cámara. `src/main.js`: el tiempo, el scroll y los botones.
- El logo se arma solo: cada pieza golpea en un segundo fijo (`MITAD`) y al final se prenden las luces. El scroll (o "Entrar") lleva la cámara por la abertura de la "A".
- **Video:** guardarlo como `src/media/intro.mp4` (H.264, apaisado, sin audio, idealmente menos de 8 MB).
  Se ve por la abertura de la "A" y al cruzarla llena la pantalla. Sin ese archivo se entra al depósito en 3D.
- Con "reducir movimiento" activado no hay vuelo de cámara, y sin WebGL queda una versión simple.

## Productos

- `src/productos.js`: textos, datos, opciones y el dibujo 3D de cada producto (cajas en metros).
- `src/visor.js`: el visor que anima las piezas. `src/catalogo.js`: la sección. Fotos en `src/fotos/`.
