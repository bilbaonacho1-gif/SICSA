import { crearEscena } from './escena.js'

const $ = (id) => document.getElementById(id)
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
const viaje = $('viaje'), marca = $('marca'), entrar = $('entrar'), nav = $('nav'), portada = $('portada'), falta = $('falta')
const FIN_ARMADO = 3.1 // segundos: cuando el logo ya está armado y aparece el nombre

// Si existe src/media/intro.mp4, se usa ese video; si no, se entra al depósito en 3D.
const [archivoVideo] = Object.values(import.meta.glob('./media/intro.mp4', { query: '?url', import: 'default', eager: true }))

function cargarVideo(url, listo) {
  const v = Object.assign(document.createElement('video'), { src: url, muted: true, loop: true, playsInline: true, preload: 'auto' })
  v.setAttribute('playsinline', '')
  v.addEventListener('loadeddata', () => listo(v), { once: true })
  if (calmo) return
  const arrancar = () => v.play().catch(() => addEventListener('pointerdown', arrancar, { once: true }))
  arrancar()
}

const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const mostrar = (el, v) => { el.style.opacity = v; el.style.visibility = v > 0.01 ? 'visible' : 'hidden' }

let escena
try { escena = crearEscena($('lienzo'), { calmo }) } catch (e) { console.warn('Sin WebGL, versión simple', e) }

if (!escena) { document.body.classList.add('sin3d'); nav.classList.remove('escondido') }
else {
  if (archivoVideo) cargarVideo(archivoVideo, (v) => { escena.ponerVideo(v); document.body.classList.add('con-video') })

  let inicio = null, avance = 0, animScroll = 0
  const largo = () => viaje.offsetHeight - innerHeight
  const meta = () => tramo(scrollY, 0, largo())

  const ubicarMarca = () => {
    escena.medir()
    const { y, ancho } = escena.pieDelLogo()
    marca.style.width = `${ancho * 1.2}px`
    marca.style.top = `${y + ancho * 0.07}px`
  }
  addEventListener('resize', ubicarMarca)
  ubicarMarca()

  const cortar = () => cancelAnimationFrame(animScroll)
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, cortar, { passive: true })

  entrar.addEventListener('click', () => {
    cortar()
    if (calmo) return scrollTo(0, largo())
    const desde = scrollY, t0 = performance.now()
    const paso = (t) => {
      const k = tramo(t - t0, 0, 3600)
      scrollTo(0, desde + (largo() - desde) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2))
      if (k < 1) animScroll = requestAnimationFrame(paso)
    }
    animScroll = requestAnimationFrame(paso)
  })

  $('repetir').addEventListener('click', (e) => {
    e.preventDefault() // en la principal, el logo vuelve a mostrar la intro
    cortar()
    scrollTo(0, 0)
    avance = 0
    inicio = null
    document.body.classList.remove('armado')
  })

  const cuadro = (ms) => {
    // Si se recarga a mitad del recorrido, el logo ya aparece armado.
    if (inicio === null) { inicio = calmo || scrollY > 40 ? ms - 1e5 : ms; if (scrollY > 40) avance = meta() }
    const t = (ms - inicio) / 1000
    if (t > FIN_ARMADO || scrollY > 40) document.body.classList.add('armado')

    avance = calmo ? (meta() > .5 ? 1 : 0) : avance + (meta() - avance) * .12
    if (Math.abs(meta() - avance) < .0004) avance = meta()

    mostrar(marca, 1 - tramo(avance, .01, .1))
    mostrar(entrar, tramo(t, FIN_ARMADO + .5, FIN_ARMADO + 1) * (1 - tramo(avance, .01, .08)))
    mostrar(falta, archivoVideo ? 0 : tramo(avance, .5, .62))
    nav.classList.toggle('escondido', avance < .85 && scrollY < largo())
    mostrar(portada, tramo(avance, .82, .98))
    if (scrollY < viaje.offsetHeight) escena.dibujar(scrollY > 40 ? Math.max(t, 1e3) : t, avance)
    requestAnimationFrame(cuadro)
  }
  // Se espera la tipografía para que el nombre no cambie de letra a mitad de la intro.
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(cuadro))
}
