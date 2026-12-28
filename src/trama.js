// Trama del fondo: puntos como las perforaciones de un parante, que crecen y se tiñen cerca del mouse.
// Se usa con data-trama en cualquier bloque con posición. El color sale del texto del bloque.
const PASO = 36, RADIO = 170
let mx = -1e4, my = -1e4, pedido = 0
const bloques = [...document.querySelectorAll('[data-trama]')].map((el) => {
  const lienzo = document.createElement('canvas')
  lienzo.className = 'trama'
  lienzo.setAttribute('aria-hidden', 'true')
  el.prepend(lienzo)
  const b = { el, lienzo, c: lienzo.getContext('2d'), visible: false }
  new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio, 2)
    b.w = lienzo.clientWidth; b.h = lienzo.clientHeight
    lienzo.width = b.w * k; lienzo.height = b.h * k
    b.c.setTransform(k, 0, 0, k, 0, 0)
    pedir()
  }).observe(lienzo)
  new IntersectionObserver(([e]) => { b.visible = e.isIntersecting; pedir() }).observe(el)
  return b
})

function dibujar() {
  pedido = 0
  for (const { el, lienzo, c, w, h, visible } of bloques) {
    if (!visible || !w) continue
    const r = lienzo.getBoundingClientRect(), x0 = mx - r.left, y0 = my - r.top, estilo = getComputedStyle(el)
    const base = estilo.color, vivo = estilo.getPropertyValue('--vivo') || '#d9161e'
    c.clearRect(0, 0, w, h)
    for (let y = PASO / 2; y < h; y += PASO) for (let x = PASO / 2; x < w; x += PASO) {
      const k = Math.max(0, 1 - Math.hypot(x - x0, y - y0) / RADIO)
      c.globalAlpha = 0.13 + k * 0.75
      c.fillStyle = k ? vivo : base
      // Perforación: una ranura vertical que se estira con la cercanía.
      const an = 2 + k * 2, al = 4 + k * 12
      c.fillRect(x - an / 2, y - al / 2, an, al)
    }
  }
}
const pedir = () => { pedido ||= requestAnimationFrame(dibujar) }
addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; pedir() }, { passive: true })
addEventListener('scroll', pedir, { passive: true })
document.documentElement.addEventListener('pointerleave', () => { mx = my = -1e4; pedir() })
