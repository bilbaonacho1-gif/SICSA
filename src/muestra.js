// Muestra 3D de productos en la página principal. "Ver fotos reales" lleva a /productos.
import { PRODUCTOS } from './productos.js'
import { $, calmo, crear, urlFoto, listaDeProductos } from './dom.js'

const valores = Object.fromEntries(PRODUCTOS.map((p) => [p.id, Object.fromEntries(p.opciones.map((o) => [o.id, o.valor]))]))
const tope = (o, v) => (typeof o.max === 'function' ? o.max(v) : o.max)
let actual, visor = null, controles = []
const marcar = listaDeProductos((p) => { if (p !== actual) ficha(p) })

function cambiar(v) {
  for (const o of actual.opciones) v[o.id] = Math.min(tope(o, v), Math.max(o.min, v[o.id]))
  valores[actual.id] = v
  refrescar(false)
}

function ficha(p) {
  actual = p
  marcar(p)
  $('p-nombre').textContent = p.nombre
  $('p-texto').textContent = p.texto
  $('ayuda').textContent = `${p.ayuda ?? ''} Arrastrá para girar.`.trim()
  $('visor').setAttribute('aria-label', `${p.nombre} en 3D. Flechas izquierda y derecha para girar.`)
  $('entrar-producto').href = `/productos#${p.id}`
  Object.assign($('reemplazo'), { src: urlFoto(p, 0), alt: p.fotos[0] })
  controles = p.opciones.map((o) => {
    const sumar = (d) => cambiar({ ...valores[p.id], [o.id]: valores[p.id][o.id] + d })
    const menos = crear('button', { type: 'button', textContent: '−', onclick: () => sumar(-1), ariaLabel: `Menos: ${o.nombre}` })
    const mas = crear('button', { type: 'button', textContent: '+', onclick: () => sumar(1), ariaLabel: `Más: ${o.nombre}` })
    const n = crear('output')
    return { o, menos, mas, n, caja: crear('div', { className: 'control' }, crear('span', { textContent: o.nombre }), menos, n, mas) }
  })
  $('controles').replaceChildren(...controles.map((c) => c.caja))
  refrescar(true)
}

function refrescar(otro) {
  const v = valores[actual.id]
  for (const c of controles) {
    c.n.textContent = v[c.o.id]
    c.menos.disabled = v[c.o.id] <= c.o.min
    c.mas.disabled = v[c.o.id] >= tope(c.o, v)
  }
  $('cuenta').textContent = actual.cuenta(v)
  visor?.poner(actual.armar(v), { otro })
}

ficha(PRODUCTOS[0])

// El visor se descarga recién cuando la sección está por aparecer. Sin WebGL se ve una foto.
new IntersectionObserver(async ([e], ob) => {
  if (!e.isIntersecting) return
  ob.disconnect()
  try {
    const { crearVisor } = await import('./visor.js')
    visor = crearVisor($('visor'), { calmo, alTocar: (k) => { const v = actual.tocar?.(k, valores[actual.id]); if (v) cambiar(v) } })
    refrescar(true)
  } catch (err) {
    console.warn('Sin visor 3D', err)
    $('productos').classList.add('sin-visor')
    $('reemplazo').hidden = false
  }
}, { rootMargin: '60%' }).observe($('productos'))
