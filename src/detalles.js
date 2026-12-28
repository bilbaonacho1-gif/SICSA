// Detalles del fondo: piezas del logo y cajitas que flotan y se corren cuando pasa el mouse.
// Se usan con data-detalles="color color color" en cualquier bloque con posición.
import { calmo } from './dom.js'

const FORMAS = [
  ['0 0 133 156', 'M66.5 0 133 115 109 156 66.5 82 24 156 0 115z'], // la punta de la A
  ['0 0 72 82', 'M47.5 0 71 41 47.5 82H0z'], // una pata
  ['0 0 48 41', 'M24 0 48 41H0z'],
  ['0 0 60 52', 'M0 0h24v14h12V0h24v52H0z'], // una caja
]
// Lugar (en %), tamaño (px), forma. Van contra los bordes para no molestar al texto.
const LUGARES = [[46, 13, 58, 0], [16, 84, 38, 3], [33, 12, 28, 2], [44, 88, 44, 1], [60, 8, 34, 3], [70, 90, 30, 2], [82, 10, 46, 1], [94, 28, 66, 0], [96, 76, 34, 3], [1, 90, 40, 1], [57, 70, 26, 2], [31, 76, 24, 0]]
const NS = 'http://www.w3.org/2000/svg'
const bloques = []
let mx = -1e4, my = -1e4

for (const el of document.querySelectorAll('[data-detalles]')) {
  const colores = el.dataset.detalles.split(' ')
  const capa = document.createElement('div')
  capa.className = 'detalles'
  capa.setAttribute('aria-hidden', 'true')
  const piezas = LUGARES.map(([x, y, t, f], i) => {
    const s = document.createElementNS(NS, 'svg'), c = document.createElementNS(NS, 'path')
    s.setAttribute('viewBox', FORMAS[f][0]); c.setAttribute('d', FORMAS[f][1]); c.setAttribute('fill', colores[i % colores.length])
    s.append(c)
    s.style.cssText = `left:${x}%;top:${y}%;width:${t}px;rotate:${(i * 47) % 60 - 30}deg`
    capa.append(s)
    return { s, i, t, x: 0, y: 0, vx: 0, vy: 0 }
  })
  el.prepend(capa)
  const b = { el, piezas, visible: false }
  bloques.push(b)
  new IntersectionObserver(([e]) => { b.visible = e.isIntersecting; if (b.visible) arrancar() }).observe(el)
}

let andando = 0
const arrancar = () => { if (!andando && !calmo) andando = requestAnimationFrame(cuadro) }
function cuadro(ms) {
  andando = 0
  for (const { el, piezas, visible } of bloques) {
    if (!visible) continue
    const r = el.getBoundingClientRect()
    for (const p of piezas) {
      const [px, py] = LUGARES[p.i]
      const dx = r.left + (px / 100) * r.width + p.t / 2 + p.x - mx, dy = r.top + (py / 100) * r.height + p.t / 2 + p.y - my
      const d = Math.hypot(dx, dy) || 1, empuje = Math.max(0, 1 - d / 190) * 3.2
      p.vx = (p.vx + (dx / d) * empuje - p.x * 0.012) * 0.92
      p.vy = (p.vy + (dy / d) * empuje - p.y * 0.012) * 0.92
      p.x += p.vx; p.y += p.vy
      const t = ms / 1000 + p.i * 1.7
      p.s.style.transform = `translate(${p.x + Math.sin(t * 0.5) * 9}px, ${p.y + Math.cos(t * 0.4) * 12}px) rotate(${p.x * 0.5 + Math.sin(t * 0.3) * 10}deg)`
    }
  }
  if (bloques.some((b) => b.visible)) arrancar()
}
addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY }, { passive: true })
document.documentElement.addEventListener('pointerleave', () => { mx = my = -1e4 })
