import { PRODUCTOS } from './productos.js'

const FOTOS = import.meta.glob('./fotos/*.webp', { query: '?url', import: 'default', eager: true })

export const $ = (id) => document.getElementById(id)
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
export const crear = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e }
export const urlFoto = (p, i) => FOTOS[`./fotos/${p.id}-${i + 1}.webp`]

/** Lista de productos en #lista. Devuelve una función que marca el elegido. */
export function listaDeProductos(alElegir, contenido = (p) => [p.nombre]) {
  const botones = PRODUCTOS.map((p) => crear('button', { type: 'button', onclick: () => alElegir(p) }, ...contenido(p)))
  $('lista').append(...botones)
  return (p) => PRODUCTOS.forEach((q, i) => {
    botones[i].setAttribute('aria-pressed', p === q)
    // En el celular la lista se desliza: se centra el elegido sin mover la página.
    if (p === q) $('lista').scrollTo({ left: botones[i].offsetLeft - ($('lista').clientWidth - botones[i].offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' })
  })
}
