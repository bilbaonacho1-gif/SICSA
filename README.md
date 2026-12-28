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

## Páginas

- `index.html`: intro, Quiénes somos (amarillo), clientes (verde petróleo), Productos en 3D (color por producto), Personal (celeste) y Contacto (rojo).
- `productos.html` (`/productos`): fotos reales y datos. `/productos#lockers` abre un producto directo.

## Movimiento

- `src/recorrido.js`: lo que avanza con el scroll (la foto que se abre por la A, el autoelevador) y lo que sigue al mouse.
- `src/detalles.js`: piezas flotantes del fondo. Se agregan a cualquier bloque con `data-detalles="color color color"`.
- Con "reducir movimiento" activado en el dispositivo, las piezas y las cajas quedan quietas.

## Productos

- `src/productos.js`: textos, datos, color de fondo (`tono`), opciones y el dibujo 3D de cada producto (cajas en metros).
- `src/muestra.js` y `src/visor.js`: la muestra 3D. `src/catalogo.js`: la página de fotos (`src/fotos/`, tres por producto).

## Pendiente

- Video de la intro: `src/media/intro.mp4` (se usa solo si existe). Fotos del personal: en `index.html`, sección `#personal`.
- El formulario de contacto abre WhatsApp o el mail con el mensaje armado; no guarda datos.
