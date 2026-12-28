import { PRODUCTOS } from './productos.js'

const $ = (id) => document.getElementById(id)
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
const FOTOS = import.meta.glob('./fotos/*.webp', { query: '?url', import: 'default', eager: true })
const MAIL = 'info@sistemasdecargas.com.ar'

const valores = Object.fromEntries(PRODUCTOS.map((p) => [p.id, Object.fromEntries(p.opciones.map((o) => [o.id, o.valor]))]))
let actual = PRODUCTOS[0], visor = null, en3d = false
const usados = new Set() // productos que la persona modificó en 3D: solo esos llevan la configuración en el mail

const crear = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e }
const tope = (o, v) => (typeof o.max === 'function' ? o.max(v) : o.max)

const botones = PRODUCTOS.map((p) => {
  const b = crear('button', { type: 'button', textContent: p.nombre })
  b.addEventListener('click', () => { if (p !== actual) { actual = p; ficha(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calmo ? 'auto' : 'smooth' }) } })
  $('lista').append(b)
  return b
})

function cambiar(v) {
  for (const o of actual.opciones) v[o.id] = Math.min(tope(o, v), Math.max(o.min, v[o.id]))
  valores[actual.id] = v
  usados.add(actual.id)
  refrescar(false)
}

let controles = []
function ficha() {
  PRODUCTOS.forEach((p, i) => botones[i].setAttribute('aria-pressed', p === actual))
  $('p-nombre').textContent = actual.nombre
  $('p-texto').textContent = actual.texto
  $('p-datos').replaceChildren(...actual.datos.map((d) => crear('li', { textContent: d })))
  $('ayuda').textContent = `${actual.ayuda ?? ''} Arrastrá para girar.`.trim()
  $('visor').setAttribute('aria-label', `${actual.nombre} en 3D. Flechas izquierda y derecha para girar.`)
  const minis = actual.fotos.map((alt, i) => crear('button', { type: 'button', ariaLabel: `Ver foto: ${alt}`, onclick: () => foto(i) },
    crear('img', { src: FOTOS[`./fotos/${actual.id}-${i + 1}.webp`], alt: '', width: 750, height: 500, loading: 'lazy' })))
  $('minis').replaceChildren(...minis)
  foto(0)
  controles = actual.opciones.map((o) => {
    const sumar = (d) => cambiar({ ...valores[actual.id], [o.id]: valores[actual.id][o.id] + d })
    const menos = crear('button', { type: 'button', textContent: '−', onclick: () => sumar(-1), ariaLabel: `Menos: ${o.nombre}` })
    const mas = crear('button', { type: 'button', textContent: '+', onclick: () => sumar(1), ariaLabel: `Más: ${o.nombre}` })
    const n = crear('output')
    return { o, menos, mas, n, caja: crear('div', { className: 'control' }, crear('span', { textContent: o.nombre }), menos, n, mas) }
  })
  $('controles').replaceChildren(...controles.map((c) => c.caja))
  refrescar(true)
}

function foto(i) {
  Object.assign($('foto'), { src: FOTOS[`./fotos/${actual.id}-${i + 1}.webp`], alt: actual.fotos[i] })
  ;[...$('minis').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j))
}

function modo(v) {
  en3d = v
  $('productos').classList.toggle('en-3d', v)
  $('cambio').textContent = v ? 'Volver a las fotos' : 'Armalo en 3D'
}

function refrescar(otro) {
  const v = valores[actual.id]
  for (const c of controles) {
    c.n.textContent = v[c.o.id]
    c.menos.disabled = v[c.o.id] <= c.o.min
    c.mas.disabled = v[c.o.id] >= tope(c.o, v)
  }
  $('cuenta').textContent = actual.cuenta(v)
  const detalle = actual.opciones.filter((o) => o.id !== 'pas').map((o) => `${o.nombre}: ${v[o.id]}`).join('\n')
  $('pedir').href = `mailto:${MAIL}?subject=${encodeURIComponent(`Presupuesto: ${actual.nombre}`)}&body=${encodeURIComponent(`Hola, quiero un presupuesto de ${actual.nombre.toLowerCase()}.\n\n${usados.has(actual.id) ? `Lo que armé en la web:\n${detalle}\n\n` : ''}Medidas de mi depósito:\nNombre y empresa:\nTeléfono:\n`)}`
  visor?.poner(actual.armar(v), { otro })
}

ficha()
modo(false)

// El visor 3D se descarga recién la primera vez que alguien lo pide.
$('cambio').addEventListener('click', async () => {
  modo(!en3d)
  if (!en3d || visor) return
  try {
    const { crearVisor } = await import('./visor.js')
    visor ??= crearVisor($('visor'), { calmo, alTocar: (k) => { const v = actual.tocar?.(k, valores[actual.id]); if (v) cambiar(v) } })
    refrescar(true)
  } catch (err) {
    console.warn('Sin visor 3D', err)
    modo(false)
    $('cambio').hidden = true
  }
})
