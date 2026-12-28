import * as THREE from 'three'

/* ---------- El logo: seis piezas, en las coordenadas del isotipo original (px) ---------- */
const ROJO = 0xed1c24, CARMIN = 0xb62033, BORDO = 0x8c1a2d
const BASE_Y = 239, EJE_X = 128, ESCALA = 1 / 50, FONDO = 0.9
const MITAD = [ // lado izquierdo; el derecho es su espejo
  { color: CARMIN, puntos: [[61.5, 157], [85.25, 198], [61.5, 239], [14, 239]], desde: [-9, 0, 0], giro: 0, t: 0.2 },
  { color: BORDO, puntos: [[85.25, 198], [109, 239], [61.5, 239]], desde: [0, 0, 7], giro: 0, t: 0.75 },
  { color: ROJO, puntos: [[128, 42], [128.5, 42.9], [128.5, 124.9], [128, 124], [85.25, 198], [61.5, 157]], desde: [-1.2, 7, 0], giro: 0.5, t: 1.35 },
]
const DURA = 0.95

const tramo = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const suave = (k) => k * k * (3 - 2 * k)
const frena = (k) => 1 - (1 - k) ** 4
const mezcla = THREE.MathUtils.lerp

function crearLogo() {
  const grupo = new THREE.Group(), piezas = []
  for (const lado of [1, -1]) for (const def of MITAD) {
    const pts = def.puntos.map(([x, y]) => new THREE.Vector2((x - EJE_X) * ESCALA * lado, (BASE_Y - y) * ESCALA))
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: FONDO, bevelEnabled: false })
    geo.computeBoundingBox()
    const c = geo.boundingBox.getCenter(new THREE.Vector3())
    geo.translate(-c.x, -c.y, -c.z)
    // Las caras llevan el color exacto de la marca; los costados toman la luz.
    const malla = new THREE.Mesh(geo, [
      new THREE.MeshBasicMaterial({ color: def.color, fog: false }),
      new THREE.MeshLambertMaterial({ color: new THREE.Color(def.color).multiplyScalar(0.8), fog: false }),
    ])
    malla.castShadow = true
    malla.userData = { casa: new THREE.Vector3(c.x, c.y, 0), desde: def.desde.map((v, i) => (i ? v : v * lado)), giro: def.giro * lado, t: def.t + (lado < 0 ? 0.12 : 0), salto: 0, vel: 0 }
    grupo.add(malla)
    piezas.push(malla)
  }
  return { grupo, piezas }
}

/* ---------- El depósito: un pasillo de racks selectivos, con mallas instanciadas ---------- */
const PASILLO = 2.5, MODULO = 2.9, PROF = 1.1, NIVELES = [0.12, 2.0, 3.9, 5.8], ALTO = 7.4, Z0 = -9, MODULOS = 18

function crearDeposito() {
  const g = new THREE.Group()
  const cubo = new THREE.BoxGeometry(1, 1, 1)
  const listas = { parante: [], viga: [], tarima: [], caja: [], protector: [], linea: [] }
  let s = 7
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647) // siempre el mismo depósito
  const poner = (lista, x, y, z, a, b, c, color) => listas[lista].push([x, y, z, a, b, c, color])
  const CAJAS = [0xc9a06a, 0xb98d55, 0xd8b684, 0xe9e9e6, 0xdfe3e6]

  for (const lado of [-1, 1]) for (let m = 0; m <= MODULOS; m++) {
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

  const colores = { parante: 0x4a5058, viga: ROJO, tarima: 0xa9814f, caja: 0xffffff, protector: 0xf2b705, linea: 0xf2b705 }
  const o = new THREE.Object3D(), col = new THREE.Color()
  for (const [nombre, items] of Object.entries(listas)) {
    const malla = new THREE.InstancedMesh(cubo, new THREE.MeshLambertMaterial({ color: colores[nombre] }), items.length)
    items.forEach(([x, y, z, a, b, c, color], i) => {
      o.position.set(x, y, z); o.scale.set(a, b, c); o.updateMatrix()
      malla.setMatrixAt(i, o.matrix)
      if (color) malla.setColorAt(i, col.set(color))
    })
    malla.castShadow = nombre !== 'linea'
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
      gl_FragColor = vec4(mix(vec3(1.), texture2D(mapa, uv + .5).rgb, ver), 1.);
    }`
  const forma = new THREE.Shape(ABERTURA.map(([x, y]) => new THREE.Vector2((x - EJE_X) * ESCALA, (BASE_Y - y) * ESCALA)))
  const hueco = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.ShaderMaterial({
    uniforms, fragmentShader, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  }))
  hueco.position.z = -FONDO / 2
  const entera = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false,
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
  escena.background = new THREE.Color(0xffffff)
  escena.fog = new THREE.Fog(0xffffff, 10, 20)
  const camara = new THREE.PerspectiveCamera(32, 1, 0.05, 90)

  escena.add(new THREE.HemisphereLight(0xffffff, 0xd9d4d0, 2.1))
  const sol = new THREE.DirectionalLight(0xffffff, 1.9)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 12, bottom: -12, near: 1, far: 50 })
  sol.shadow.radius = 5
  sol.shadow.normalBias = 0.03
  escena.add(sol, sol.target)

  const pisoColor = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const plano = new THREE.PlaneGeometry(140, 180).rotateX(-Math.PI / 2)
  const piso = new THREE.Mesh(plano, pisoColor)
  const sombra = new THREE.Mesh(plano, new THREE.ShadowMaterial({ opacity: 0.2 }))
  piso.position.set(0, -0.004, -40)
  sombra.position.set(0, 0.002, -40)
  sombra.receiveShadow = true
  escena.add(piso, sombra)

  const { grupo: logo, piezas } = crearLogo()
  const deposito = crearDeposito()
  escena.add(logo, deposito)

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

  function encuadrar(p) {
    // p = 0: logo de frente. ~0.5: la cámara cruza la abertura de la "A". 1: dentro del pasillo.
    const k = suave(p)
    const z = mezcla(dist, -7.5, k)
    const cerca = 1 - tramo(z, 0, dist) // 0 lejos, 1 en la abertura
    const y = z > 0 ? mezcla(1.95, 0.95, suave(cerca)) : mezcla(0.95, 1.9, suave(tramo(-z, 0.6, 7)))
    camara.position.set(vista.x * 0.35 * tramo(p, .8, 1), y, z)
    camara.rotation.set(vista.y * 0.03 * tramo(p, .8, 1), -vista.x * 0.09 * Math.min(1, camara.aspect) * tramo(p, .8, 1), 0)
    camara.setViewOffset(ancho, alto, 0, corrido * (1 - suave(tramo(p, 0, .35))), ancho, alto)
    camara.updateMatrixWorld()
  }

  function medir() {
    ancho = lienzo.clientWidth
    alto = lienzo.clientHeight
    render.setPixelRatio(Math.min(devicePixelRatio, 2))
    render.setSize(ancho, alto, false)
    camara.aspect = ancho / alto
    if (ventana) render.getDrawingBufferSize(ventana.uniforms.pantalla.value)
    // El logo ocupa ~42% del alto, o ~62% del ancho en pantallas angostas.
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))
    dist = Math.max(3.94 / (0.42 * 2 * tan), 4.56 / (0.62 * 2 * tan * camara.aspect)) + FONDO / 2
    corrido = alto * 0.1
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

    const armado = t > 2.6, quieto = 1 - tramo(p, 0, .25)
    encuadrar(p)
    // Golpe seco cuando encastran las vigas.
    const golpe = t > 2.3 && t < 2.8 && !calmo ? Math.sin((t - 2.3) * 55) * Math.exp(-(t - 2.3) * 11) * 0.035 : 0
    camara.position.y += golpe

    logo.visible = camara.position.z > -FONDO
    logo.rotation.set(-vista.y * 0.14 * quieto, vista.x * 0.5 * quieto * tramo(t, 2.3, 3), 0)

    let tocada = null
    if (armado && puntero.dentro && p < 0.05 && !calmo) {
      rayo.setFromCamera(v2.set(puntero.x, puntero.y), camara)
      tocada = rayo.intersectObjects(piezas)[0]?.object
    }
    for (const m of piezas) {
      const u = m.userData, k = calmo ? 1 : frena(tramo(t, u.t, u.t + DURA)), r = 1 - k
      u.vel += ((m === tocada ? 0.75 : 0) - u.salto) * 170 * dt
      u.vel *= Math.exp(-13 * dt)
      u.salto += u.vel * dt
      m.position.set(u.casa.x + u.desde[0] * r, u.casa.y + u.desde[1] * r, u.casa.z + u.desde[2] * r + u.salto * quieto)
      m.rotation.z = u.giro * r
      m.visible = calmo || t > u.t
    }

    // La niebla blanca tapa el depósito hasta que se cruza la "A".
    const abre = suave(tramo(p, .22, .8))
    escena.fog.near = mezcla(dist + 1, 8, abre)
    escena.fog.far = mezcla(dist + 7, 52, abre)
    deposito.visible = abre > 0 && !ventana
    if (ventana) {
      ventana.uniforms.ver.value = calmo ? 1 : suave(tramo(t, 2.5, 3.6))
      ventana.hueco.visible = calmo || t > 2.4
      ventana.entera.visible = camara.position.z < -FONDO / 2 + 0.08
    }
    pisoColor.color.setRGB(1, 1, 1).lerp(new THREE.Color(0xd5d8db), abre)

    const zs = Math.min(0, camara.position.z - 9)
    sol.target.position.set(0, 0, zs)
    sol.position.set(-5, 15, zs + 10)
    render.render(escena, camara)
  }

  return { medir, pieDelLogo, dibujar, ponerVideo }
}
