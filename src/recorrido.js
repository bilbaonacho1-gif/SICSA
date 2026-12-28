// Las secciones que se mueven con el scroll: la foto que se abre por la A, el autoelevador y la caja de contacto.
import { $, calmo, crear } from './dom.js'

const tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const parte = (x, a, b) => tope((x - a) / (b - a))
const suave = (x) => x * x * (3 - 2 * x)
const avance = (el) => { const r = el.getBoundingClientRect(); return { p: tope(-r.top / (r.height - innerHeight)), cerca: r.top < innerHeight && r.bottom > 0 } }

// ---------- Quiénes somos ----------
const palabras = $('frase').textContent.split(' ').map((t) => crear('span', { textContent: t }))
$('frase').replaceChildren(...palabras.flatMap((p) => [p, ' ']))
const LOGO = [[128, 42], [242, 239], [147, 239], [170.75, 198], [128, 124], [85.25, 198], [109, 239], [14, 239]]

function nosotros(p) {
  const leido = parte(p, 0.02, 0.42) * palabras.length
  palabras.forEach((s, i) => { s.style.opacity = 0.28 + 0.72 * tope(leido - i) })
  // La silueta del logo crece hasta que la foto ocupa toda la pantalla.
  const W = innerWidth, H = $('ventana').offsetHeight, ancho = W > 860, k = suave(parte(p, 0.45, 0.85))
  const e0 = ancho ? Math.min((W * 0.36) / 228, (H * 0.62) / 197) : Math.min((W * 0.6) / 228, (H * 0.34) / 197)
  const e = e0 * (Math.hypot(W, H) / 22 / e0) ** k
  const eje = 100 // punto macizo de la A: hacia ahí se entra
  const cx = (ancho ? W * 0.78 : W * 0.5) * (1 - k) + W * 0.5 * k
  const cy = (ancho ? H * 0.54 - (140 - eje) * e0 : H * 0.78 - (140 - eje) * e0) * (1 - k) + H * 0.5 * k
  $('ventana').style.clipPath = k === 1 ? 'none' : `polygon(${LOGO.map(([x, y]) => `${cx + (x - 128) * e}px ${cy + (y - eje) * e}px`).join(',')})`
  $('frase').style.translate = `0 ${-parte(p, 0.45, 0.62) * 60}px`
  $('frase').style.opacity = 1 - parte(p, 0.45, 0.6)
  const q = suave(parte(p, 0.78, 0.92))
  $('promesa').style.opacity = q
  $('promesa').style.translate = `0 ${(1 - q) * 50}px`
}

// ---------- Personal ----------
const NIVEL = [430, 310, 190, 70], areas = [...$('areas').children]
const irA = (i) => {
  const s = $('personal'), largo = s.offsetHeight - innerHeight
  scrollTo({ top: s.offsetTop + largo * ((i + 0.72) / 4), behavior: calmo ? 'auto' : 'smooth' })
}
const niveles = areas.map((a, i) => crear('button', { type: 'button', textContent: i + 1, ariaLabel: a.querySelector('h3').textContent, onclick: () => irA(i) }))
$('niveles').append(...niveles)
let vaiven = 0, vaivenMeta = 0, activa = -1

function personal(p) {
  const u = Math.min(p * 4, 3.999), i = Math.floor(u), f = u - i
  const y = i ? NIVEL[i - 1] + (NIVEL[i] - NIVEL[i - 1]) * suave(parte(f, 0.05, 0.45)) : NIVEL[0]
  vaiven += (vaivenMeta - vaiven) * 0.1
  const x = calmo ? 0 : vaiven * (1 - parte(f, 0.3, 0.45) + parte(f, 0.75, 0.95))
  $('carretilla').setAttribute('transform', `translate(${x} 0)`)
  $('horquilla').setAttribute('transform', `translate(0 ${y})`)
  areas.forEach((a, n) => {
    const b = $(`bulto${n}`), entra = suave(parte(u - n, 0.48, 0.72))
    b.setAttribute('visibility', u >= n ? 'visible' : 'hidden')
    b.setAttribute('transform', `translate(${262 + entra * 158 + (n === i ? x * (1 - entra) : 0)} ${n === i ? y : NIVEL[n]})`)
  })
  if (i !== activa) {
    activa = i
    areas.forEach((a, n) => a.classList.toggle('activa', n === i))
    niveles.forEach((b, n) => b.setAttribute('aria-current', n === i))
  }
}

// ---------- Mouse ----------
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calmo) return
  const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1
  vaivenMeta = Math.min(0, x * 34 - 20)
  $('ventana').firstElementChild.style.translate = `${-x * 1.6}% ${-y * 1.6}%`
  $('caja').style.transform = $('caja').matches(':focus-within') ? '' : `perspective(1100px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`
}, { passive: true })
$('caja').addEventListener('focusin', () => { $('caja').style.transform = '' })

// ---------- Cajas de clientes: se repiten para que la fila no tenga fin ----------
for (const v of document.querySelectorAll('.viga')) {
  const ul = v.firstElementChild
  if (!calmo) for (let i = 0; i < 3; i++) { const c = ul.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('img').forEach((m) => { m.alt = '' }); v.append(c) }
}

const cuadro = () => {
  const a = avance($('nosotros')), b = avance($('personal'))
  if (a.cerca) nosotros(a.p)
  if (b.cerca) personal(b.p)
  requestAnimationFrame(cuadro)
}
nosotros(0); personal(0)
requestAnimationFrame(cuadro)
