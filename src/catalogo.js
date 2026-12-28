// Página de productos: fotos reales y datos. La dirección recuerda el producto (/productos#lockers).
import { PRODUCTOS } from './productos.js'
import { $, crear, urlFoto, listaDeProductos } from './dom.js'

let actual
const marcar = listaDeProductos((p) => { history.replaceState(null, '', `#${p.id}`); ficha(p) })

function foto(i) {
  Object.assign($('foto'), { src: urlFoto(actual, i), alt: actual.fotos[i] })
  ;[...$('minis').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j))
}

function ficha(p) {
  actual = p
  marcar(p)
  $('catalogo').style.setProperty('--fondo', p.tono)
  document.title = `${p.nombre} · SICSA`
  $('p-nombre').textContent = p.nombre
  $('p-texto').textContent = p.texto
  $('p-datos').replaceChildren(...p.datos.map((d) => crear('li', { textContent: d })))
  $('pedir').href = `/?producto=${p.id}#contacto`
  $('minis').replaceChildren(...p.fotos.map((alt, i) => crear('button', { type: 'button', ariaLabel: `Ver foto: ${alt}`, onclick: () => foto(i) },
    crear('img', { src: urlFoto(p, i), alt: '', width: 750, height: 500 }))))
  foto(0)
}

const deLaDireccion = () => ficha(PRODUCTOS.find((p) => `#${p.id}` === location.hash) ?? PRODUCTOS[0])
addEventListener('hashchange', deLaDireccion)
deLaDireccion()
