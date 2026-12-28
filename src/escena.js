import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/* ---------- El logo: seis piezas, en las coordenadas del isotipo original (px) ---------- */
const ROJO = 0xed1c24, CARMIN = 0xb62033, BORDO = 0x8c1a2d
const BASE_Y = 239, EJE_X = 128, ESCALA = 1 / 50, FONDO = 0.9
// Cada pieza cae y golpea en el segundo "t" (la derecha, un instante después que la izquierda).
const MITAD = [ // lado izquierdo; el derecho es su espejo
  { color: CARMIN, puntos: [[61.5, 157], [85.25, 198], [61.5, 239], [14, 239]], desde: [-2.5, 9, 1], giro: 0.5, t: 0.75, otro: 0.28, fuerza: 0.6 },
  { color: BORDO, puntos: [[85.25, 198], [109, 239], [61.5, 239]], desde: [1, 0, 13], giro: 0, t: 1.4, otro: 0.2, fuerza: 0.4 },
  { color: ROJO, puntos: [[128, 42], [128, 124], [85.25, 198], [61.5, 157]], desde: [-2, 10, 0], giro: 0.7, t: 2.15, otro: 0.45, fuerza: 1 },
]
const CAIDA = 0.55, LUCES = 2.75, NOCHE = 0x0f1115

const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const suave = (k) => k * k * (3 - 2 * k)
const mezcla = THREE.MathUtils.lerp

function crearLogo() {
  const grupo = new THREE.Group(), piezas = []
  for (const lado of [1, -1]) for (const def of MITAD) {
    const pts = def.puntos.map(([x, y]) => new THREE.Vector2((x - EJE_X) * ESCALA * lado, (BASE_Y - y) * ESCALA))
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: FONDO - 0.05, bevelThickness: 0.025, bevelSize: 0.025, bevelOffset: -0.025, bevelSegments: 2 })
    geo.computeBoundingBox()
    const c = geo.boundingBox.getCenter(new THREE.Vector3())
    geo.translate(-c.x, -c.y, -c.z)
    const acero = (color, brillo) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.7, emissive: color, emissiveIntensity: brillo, envMapIntensity: 0.55, fog: false })
    const malla = new THREE.Mesh(geo, [acero(def.color, 0.14), acero(new THREE.Color(def.color).multiplyScalar(0.7), 0.12)])
    malla.castShadow = true
    malla.userData = { casa: new THREE.Vector3(c.x, c.y, 0), desde: def.desde.map((v, i) => (i ? v : v * lado)), giro: def.giro * lado, t: def.t + (lado < 0 ? def.otro : 0), fuerza: def.fuerza, salto: 0, vel: 0 }
    grupo.add(malla)
    piezas.push(malla)
  }
  return { grupo, piezas }
}

/* ---------- Chispas y polvo de cada golpe (se calculan a partir del tiempo, sin guardar estado) ---------- */
function crearGolpes(piezas) {
  const POR = 46, POLVO = 9, G = 9
  const chispas = [], polvo = []
  const r = Math.random
  const lienzo = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = lienzo.getContext('2d')
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = grad; c.fillRect(0, 0, 64, 64)
  const mapa = new THREE.CanvasTexture(lienzo), grupo = new THREE.Group()

  for (const { userData: u } of piezas) {
    const abajo = u.casa.y < 1.5
    for (let i = 0; i < POR * u.fuerza; i++) {
      const a = r() * Math.PI * 2, v = 1.5 + r() * 5
      chispas.push({ t: u.t, vida: 0.35 + r() * 0.7, p: [u.casa.x + (r() - .5) * 0.8, abajo ? 0.05 : u.casa.y - 0.9 + r() * 0.5, 0.45], v: [Math.cos(a) * v, 1 + r() * 4.5, Math.abs(Math.sin(a)) * v * 0.8] })
    }
    for (let i = 0; i < POLVO; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, color: 0xb9b2a8, transparent: true, depthWrite: false, opacity: 0 }))
      s.userData = { t: u.t, x: u.casa.x, dx: (r() - .5) * 4.5, z: 0.6 + r() * 1.2, f: u.fuerza, y: 0.15 + r() * 0.3 }
      polvo.push(s); grupo.add(s)
    }
  }
  // Cada chispa es un trazo corto en la dirección en que viaja.
  const pos = new Float32Array(chispas.length * 6), col = new Float32Array(chispas.length * 6)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const trazos = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  trazos.frustumCulled = false
  grupo.add(trazos)

  return { grupo, mover(t) {
    grupo.visible = t < 6
    if (!grupo.visible) return
    chispas.forEach((s, i) => {
      const e = t - s.t, viva = e > 0 && e < s.vida, luz = viva ? 1 - e / s.vida : 0
      for (const [j, tt] of [[0, e], [3, Math.max(0, e - 0.035)]]) {
        const o = i * 6 + j
        pos[o] = s.p[0] + s.v[0] * tt; pos[o + 1] = Math.max(0.01, s.p[1] + s.v[1] * tt - G * tt * tt / 2); pos[o + 2] = s.p[2] + s.v[2] * tt
        col[o] = luz * 1.4; col[o + 1] = luz * 0.8; col[o + 2] = luz * luz * 0.45
      }
    })
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true
    for (const s of polvo) {
      const u = s.userData, e = (t - u.t) / 2.2
      s.visible = e > 0 && e < 1
      if (!s.visible) continue
      const k = 1 - (1 - e) ** 3
      s.position.set(u.x + u.dx * k, u.y + k * 0.35, u.z)
      s.scale.setScalar(0.5 + k * 2.6 * u.f)
      s.material.opacity = 0.2 * u.f * (1 - e) ** 1.5
    }
  } }
}

/* ---------- El depósito: un pasillo de racks selectivos, con mallas instanciadas ---------- */
const PASILLO = 2.5, MODULO = 2.9, PROF = 1.1, NIVELES = [0.12, 2.0, 3.9, 5.8], ALTO = 7.4, Z0 = -9, MODULOS = 18
const HILERAS = [[PASILLO, MODULOS], [PASILLO + 1.35, 5], [PASILLO + 6.6, 5], [PASILLO + 7.95, 4], [PASILLO + 13.2, 4]]

// Las luces se prenden de a tramos hacia el fondo: lo que está más allá de "frente" queda en penumbra.
const frente = { value: 0 }
function conLuces(material, base = 0.07) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.frente = frente
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFondo;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 enMundo = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        enMundo = instanceMatrix * enMundo;
      #endif
      vFondo = -(modelMatrix * enMundo).z;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFondo; uniform float frente;').replace('#include <opaque_fragment>', `
      float hilera = floor((vFondo - 6.) / 5.8) * 5.8;
      outgoingLight *= vFondo < 6. ? 1. : mix(${base.toFixed(2)}, 1., smoothstep(hilera, hilera + 1.2, frente));
      #include <opaque_fragment>`)
  }
  return material
}

function crearDeposito() {
  const g = new THREE.Group()
  const cubo = new THREE.BoxGeometry(1, 1, 1)
  const listas = { parante: [], viga: [], tarima: [], caja: [], protector: [], linea: [], lampara: [] }
  let s = 7
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647) // siempre el mismo depósito
  const poner = (lista, x, y, z, a, b, c, color) => listas[lista].push([x, y, z, a, b, c, color])
  const CAJAS = [0xc9a06a, 0xb98d55, 0xd8b684, 0xe9e9e6, 0xdfe3e6]

  // El pasillo principal y, a los costados, más hileras (menos profundas: solo se ven de frente).
  for (const lado of [-1, 1]) for (const [PASILLO, MODULOS] of HILERAS) for (let m = 0; m <= MODULOS; m++) {
    const z = Z0 - m * MODULO
    for (const dx of [0, PROF]) {
      poner('parante', lado * (PASILLO + dx), ALTO / 2, z, 0.1, ALTO, 0.1)
    }
    for (let y = 0.5; y < ALTO; y += 0.95) poner('parante', lado * (PASILLO + PROF / 2), y, z, PROF, 0.05, 0.05)
    poner('protector', lado * (PASILLO - 0.1), 0.22, z, 0.1, 0.44, 0.2)
    if (m === MODULOS) continue
    const zc = z - MODULO / 2
    NIVELES.forEach((y, n) => {
      if (n) for (const dx of [0, PROF]) poner('viga', lado * (PASILLO + dx), y, zc, 0.07, 0.15, MODULO - 0.1)
      for (const dz of [-0.68, 0.68]) {
        if (azar() < 0.1) continue
        const alto = 0.85 + azar() * 0.55, base = y + (n ? 0.08 : -0.12)
        poner('tarima', lado * (PASILLO + PROF / 2), base + 0.07, zc + dz, 1.12, 0.12, 1.1)
        poner('caja', lado * (PASILLO + PROF / 2), base + 0.13 + alto / 2, zc + dz, 1.0, alto, 1.0, CAJAS[Math.floor(azar() * CAJAS.length)])
      }
    })
  }
  for (const lado of [-1, 1]) poner('linea', lado * (PASILLO - 0.35), 0.006, Z0 - (MODULOS * MODULO) / 2, 0.1, 0.01, MODULOS * MODULO)

  for (let m = 0; m < MODULOS; m += 2) for (const x of m < 6 ? [-7.6, -1.2, 1.2, 7.6] : [-1.2, 1.2]) poner('lampara', x, 7.9, Z0 - (m + 1) * MODULO, 0.28, 0.08, 3.4)

  const colores = { lampara: 0xfff3dc, parante: 0x4a5058, viga: ROJO, tarima: 0xa9814f, caja: 0xffffff, protector: 0xf2b705, linea: 0xf2b705 }
  const o = new THREE.Object3D(), col = new THREE.Color()
  for (const [nombre, items] of Object.entries(listas)) {
    const malla = new THREE.InstancedMesh(cubo, nombre === 'lampara' ? conLuces(new THREE.MeshBasicMaterial({ color: colores.lampara, fog: false }), 0.1) : conLuces(new THREE.MeshLambertMaterial({ color: colores[nombre] })), items.length)
    items.forEach(([x, y, z, a, b, c, color], i) => {
      o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix()
      malla.setMatrixAt(i, o.matrix)
      if (color) malla.setColorAt(i, col.set(color))
    })
    malla.castShadow = nombre !== 'linea' && nombre !== 'lampara'
    malla.receiveShadow = true
    malla.frustumCulled = false
    g.add(malla)
  }
  return g
}

/* ---------- El video: se ve por la abertura de la "A" y, al cruzarla, llena la pantalla ---------- */
const ABERTURA = [[128, 124], [170.75, 198], [147, 239], [109, 239], [85.25, 198]]

function crearVentana(video) {
  const textura = new THREE.VideoTexture(video)
  const uniforms = { mapa: { value: textura }, pantalla: { value: new THREE.Vector2(1, 1) }, proporcion: { value: 16 / 9 }, ver: { value: 0 } }
  // El video se ubica en coordenadas de pantalla (como "background-size: cover"): la "A" es una ventana.
  const fragmentShader = `
    uniform sampler2D mapa; uniform vec2 pantalla; uniform float proporcion, ver;
    void main() {
      vec2 uv = gl_FragCoord.xy / pantalla - .5;
      float a = pantalla.x / pantalla.y;
      uv *= a > proporcion ? vec2(1., proporcion / a) : vec2(a / proporcion, 1.);
      gl_FragColor = vec4(mix(vec3(.06, .066, .08), texture2D(mapa, uv + .5).rgb, ver), 1.);
    }`
  const forma = new THREE.Shape(ABERTURA.map(([x, y]) => new THREE.Vector2((x - EJE_X) * ESCALA, (BASE_Y - y) * ESCALA)))
  const hueco = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.ShaderMaterial({
    uniforms, fragmentShader, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  }))
  hueco.position.z = -FONDO / 2
  const entera = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false, transparent: true, // transparente: se dibuja al final, sobre el piso
  }))
  entera.frustumCulled = false
  entera.renderOrder = 10
  return { hueco, entera, uniforms }
}

/* ---------- Escena ---------- */
export function crearEscena(lienzo, { calmo }) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true })
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFSoftShadowMap

  const escena = new THREE.Scene()
  escena.background = new THREE.Color(NOCHE)
  escena.fog = new THREE.Fog(NOCHE, 10, 60)
  const camara = new THREE.PerspectiveCamera(32, 1, 0.05, 110)
  const pmrem = new THREE.PMREMGenerator(render)
  const reflejos = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  escena.add(new THREE.HemisphereLight(0xe8eefc, 0x5a4a3c, 1.1))
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.1) // las lámparas del techo
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 12, bottom: -12, near: 1, far: 50 })
  sol.shadow.radius = 5
  sol.shadow.normalBias = 0.03
  escena.add(sol, sol.target)
  // Reflector sobre el logo, con borde suave que se ve en el piso.
  const foco = new THREE.SpotLight(0xffffff, 2.6, 0, 0.3, 0.8, 0)
  foco.position.set(-6, 13, 13)
  foco.target.position.set(0, 1.4, 0)
  foco.castShadow = true
  foco.shadow.mapSize.set(1024, 1024)
  foco.shadow.normalBias = 0.03
  escena.add(foco, foco.target)
  // Contraluz: recorta el logo cuando se prende el depósito.
  const contraluz = new THREE.PointLight(0xffd9a8, 0, 0, 0)
  contraluz.position.set(0, 6.5, -5)
  escena.add(contraluz)

  // Piso de hormigón pulido: apenas transparente, deja ver el logo espejado debajo.
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(140, 180).rotateX(-Math.PI / 2),
    conLuces(new THREE.MeshStandardMaterial({ color: 0x33363c, roughness: 0.62, transparent: true, opacity: 0.86 }), 0.12))
  piso.position.z = -40
  piso.receiveShadow = true
  escena.add(piso)

  const { grupo: logo, piezas } = crearLogo()
  const deposito = crearDeposito()
  const golpes = crearGolpes(piezas)
  escena.add(logo, deposito, golpes.grupo)
  const espejo = new THREE.Group()
  espejo.scale.y = -1
  for (const m of piezas) {
    for (const mat of m.material) mat.envMap = reflejos
    m.receiveShadow = true
    const e = new THREE.Mesh(m.geometry, m.material)
    m.userData.espejo = e
    espejo.add(e)
  }
  escena.add(espejo)

  let ventana = null
  function ponerVideo(video) {
    ventana = crearVentana(video)
    ventana.uniforms.proporcion.value = video.videoWidth / video.videoHeight || 16 / 9
    render.getDrawingBufferSize(ventana.uniforms.pantalla.value)
    logo.add(ventana.hueco)
    escena.add(ventana.entera)
  }

  let ancho = 1, alto = 1, dist = 12, corrido = 0
  const puntero = { x: 0, y: 0, dentro: false }, vista = { x: 0, y: 0 }
  const rayo = new THREE.Raycaster(), v2 = new THREE.Vector2()

  const mover = (e) => {
    puntero.x = (e.clientX / innerWidth) * 2 - 1
    puntero.y = -((e.clientY / innerHeight) * 2 - 1)
    puntero.dentro = true
  }
  addEventListener('pointermove', mover)
  addEventListener('pointerdown', mover)
  document.documentElement.addEventListener('pointerleave', () => { puntero.dentro = false; puntero.x = puntero.y = 0 })
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { puntero.dentro = false; puntero.x = puntero.y = 0 } })

  function encuadrar(p, llegada = 1) {
    // p = 0: logo de frente. ~0.5: la cámara cruza la abertura de la "A". 1: dentro del pasillo.
    // llegada: durante el armado la cámara arranca encima de las piezas y retrocede.
    const k = suave(p)
    const z = mezcla(dist * mezcla(0.55, 1, llegada), -7.5, k)
    const cerca = 1 - tramo(z, 0, dist)
    const y = z > 0 ? mezcla(1.15, 0.95, suave(cerca)) : mezcla(0.95, 1.9, suave(tramo(-z, 0.6, 7)))
    camara.position.set(vista.x * 0.35 * tramo(p, .8, 1), y, z)
    camara.rotation.set(vista.y * 0.03 * tramo(p, .8, 1), -vista.x * 0.09 * Math.min(1, camara.aspect) * tramo(p, .8, 1), 0)
    camara.setViewOffset(ancho, alto, 0, corrido * (1 - suave(tramo(p, 0, .35))) * mezcla(0.4, 1, llegada), ancho, alto)
    camara.updateMatrixWorld()
  }

  function medir() {
    ancho = lienzo.clientWidth
    alto = lienzo.clientHeight
    render.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    render.setSize(ancho, alto, false)
    camara.aspect = ancho / alto
    if (ventana) render.getDrawingBufferSize(ventana.uniforms.pantalla.value)
    // El logo ocupa la mitad del alto, o casi 3/4 del ancho en pantallas angostas.
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))
    dist = Math.max(3.94 / (0.48 * 2 * tan), 4.56 / (0.72 * 2 * tan * camara.aspect)) + FONDO / 2
    corrido = alto * 0.105 - (alto * 0.5) * Math.max(0, (dist * tan * 0.5 - 2) / (dist * tan)) // el horizonte baja para dejar lugar al nombre
    encuadrar(0)
  }

  /** Dónde queda en pantalla la base del logo, para apoyar el nombre abajo. */
  function pieDelLogo() {
    encuadrar(0)
    const a = new THREE.Vector3(-2.28, 0, FONDO / 2).project(camara), b = new THREE.Vector3(2.28, 0, FONDO / 2).project(camara)
    return { y: ((1 - a.y) / 2) * alto, ancho: ((b.x - a.x) / 2) * ancho }
  }

  let previo = 0
  function dibujar(t, p) {
    const ahora = performance.now(), dt = Math.min(0.033, (ahora - previo) / 1000)
    previo = ahora
    vista.x += (puntero.x - vista.x) * 0.07
    vista.y += (puntero.y - vista.y) * 0.07

    const armado = t > 2.8, quieto = 1 - tramo(p, 0, .25)
    encuadrar(p, calmo ? 1 : suave(tramo(t, 0.5, 3.6)))
    // Cada golpe sacude la cámara.
    if (t < 5 && !calmo) for (const { userData: u } of piezas) {
      const e = t - u.t
      if (e > 0 && e < 0.7) {
        const f = u.fuerza * Math.exp(-e * 8)
        camara.position.y += Math.sin(e * 58) * f * 0.09
        camara.position.x += Math.sin(e * 47 + 1) * f * 0.05
        camara.rotation.z += Math.sin(e * 41) * f * 0.012
      }
    }

    logo.visible = camara.position.z > -FONDO
    logo.rotation.set(-vista.y * 0.1 * quieto, vista.x * 0.5 * quieto * tramo(t, 2.7, 3.6), 0)

    let tocada = null
    if (armado && puntero.dentro && p < 0.05 && !calmo) {
      rayo.setFromCamera(v2.set(puntero.x, puntero.y), camara)
      tocada = rayo.intersectObjects(piezas)[0]?.object
    }
    for (const m of piezas) {
      const u = m.userData, k = calmo ? 1 : tramo(t, u.t - CAIDA, u.t), r = 1 - k ** 3
      u.vel += ((m === tocada ? 0.75 : 0) - u.salto) * 170 * dt
      u.vel *= Math.exp(-13 * dt)
      u.salto += u.vel * dt
      m.position.set(u.casa.x + u.desde[0] * r, u.casa.y + u.desde[1] * r, u.casa.z + u.desde[2] * r + u.salto * quieto)
      m.rotation.z = u.giro * r
      m.visible = calmo || t > u.t - CAIDA
      // Al golpear, la pieza se enciende un instante.
      const e = t - u.t
      m.material[0].emissiveIntensity = 0.14 + (e > 0 && !calmo ? 0.9 * Math.exp(-e * 6) : 0)
      u.espejo.position.copy(m.position); u.espejo.rotation.copy(m.rotation); u.espejo.visible = m.visible
    }
    espejo.rotation.set(-logo.rotation.x, logo.rotation.y, 0)
    espejo.visible = logo.visible
    golpes.mover(calmo ? 99 : t)

    // Se prende el depósito, hilera por hilera.
    const luz = calmo ? 1 : tramo(t, LUCES, LUCES + 2)
    frente.value = luz * 70
    contraluz.intensity = 0.7 * tramo(luz, 0, .15)
    escena.fog.near = mezcla(dist, 8, suave(p))
    escena.fog.far = mezcla(dist + 44, 56, suave(p))
    if (ventana) {
      ventana.uniforms.ver.value = calmo ? 1 : suave(tramo(t, 2.75, 3.8))
      ventana.hueco.visible = calmo || t > 2.7
      ventana.entera.visible = camara.position.z < -FONDO / 2 + 0.08
    }

    const zs = Math.min(-6, camara.position.z - 9)
    sol.target.position.set(0, 0, zs)
    sol.position.set(-5, 15, zs + 10)
    render.render(escena, camara)
  }

  return { medir, pieDelLogo, dibujar, ponerVideo }
}
