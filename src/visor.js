import * as THREE from 'three'

const MAX = 3000, CAMPOS = ['x', 'y', 'z', 'w', 'h', 'd', 'rx', 'ry', 'rz']

/** Visor 3D de productos: recibe piezas (cajas) y las anima hasta su lugar. Solo dibuja cuando algo cambia. */
export function crearVisor(lienzo, { calmo, alTocar }) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true })
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFSoftShadowMap
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(26, 1, 0.1, 200)
  escena.add(new THREE.HemisphereLight(0xffffff, 0xcfd2d6, 2.1))
  const sol = new THREE.DirectionalLight(0xffffff, 2)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  sol.shadow.normalBias = 0.02
  escena.add(sol, sol.target)
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 }))
  piso.receiveShadow = true
  escena.add(piso)
  const malla = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX)
  malla.castShadow = malla.receiveShadow = true
  malla.frustumCulled = false
  malla.count = 0
  escena.add(malla)

  let piezas = [], ancho = 1, alto = 1, giro = -0.55, giroMeta = -0.55, extra = 0, extraMeta = 0, visible = false, pendiente = 0, previo = 0
  const foco = { x: 0, y: 1, z: 0, r: 3, h: 2 }, meta = { ...foco }
  const o = new THREE.Object3D(), color = new THREE.Color()

  function poner(nuevas, { otro }) {
    const antes = new Map(otro ? [] : piezas.map((p) => [p.k, p]))
    let techo = 0
    const min = [1e9, 1e9], max = [-1e9, -1e9]
    for (const p of nuevas) {
      techo = Math.max(techo, p.y + p.h / 2)
      min[0] = Math.min(min[0], p.x - p.w / 2); max[0] = Math.max(max[0], p.x + p.w / 2)
      min[1] = Math.min(min[1], p.z - p.d / 2); max[1] = Math.max(max[1], p.z + p.d / 2)
    }
    piezas = nuevas.slice(0, MAX).map((p) => {
      const a = antes.get(p.k)
      const ya = calmo ? { ...p } : a ? a.ya : { ...p, y: p.y + 1.2 + techo * 0.25, w: p.w * 0.01, h: p.h * 0.01, d: p.d * 0.01 }
      return { ...p, ya, espera: a || calmo ? 0 : (p.y / techo) * (otro ? 0.7 : 0.25) + ((p.x - min[0]) / (max[0] - min[0] || 1)) * (otro ? 0.25 : 0) }
    })
    piezas.forEach((p, i) => malla.setColorAt(i, color.set(p.color)))
    malla.count = piezas.length
    malla.instanceColor.needsUpdate = true
    Object.assign(meta, { x: (min[0] + max[0]) / 2, z: (min[1] + max[1]) / 2, y: techo / 2, h: techo, r: Math.hypot(max[0] - min[0], max[1] - min[1]) / 2 })
    if (otro) { Object.assign(foco, meta); giroMeta = -0.55; giro = calmo ? giroMeta : -1.1 }
    const s = meta.r + techo
    Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 6 })
    sol.shadow.camera.updateProjectionMatrix()
    sol.target.position.set(meta.x, 0, meta.z)
    sol.position.set(meta.x + s * 0.7, s * 2, meta.z + s * 1.3)
    despertar()
  }

  function cuadro(ms) {
    pendiente = 0
    const dt = Math.min(0.04, (ms - previo) / 1000 || 0.016)
    previo = ms
    let mueve = false
    const k = calmo ? 1 : 1 - Math.exp(-8 * dt)
    for (const c in foco) { foco[c] += (meta[c] - foco[c]) * k; if (Math.abs(meta[c] - foco[c]) > 0.002) mueve = true }
    giro += (giroMeta - giro) * k
    extra += (extraMeta - extra) * k * .6
    if (Math.abs(extraMeta - extra) > 0.001) mueve = true
    if (Math.abs(giroMeta - giro) > 0.001) mueve = true

    piezas.forEach((p, i) => {
      if (p.espera > 0) { p.espera -= dt; mueve = true }
      else for (const c of CAMPOS) {
        const falta = p[c] - p.ya[c]
        if (Math.abs(falta) > 0.0008) { p.ya[c] += falta * k; mueve = true } else p.ya[c] = p[c]
      }
      const a = p.ya, oculto = p.espera > 0 ? 0 : 1
      o.position.set(a.x, a.y, a.z); o.rotation.set(a.rx, a.ry, a.rz); o.scale.set(a.w * oculto, a.h * oculto, a.d * oculto)
      o.updateMatrix()
      malla.setMatrixAt(i, o.matrix)
    })
    malla.instanceMatrix.needsUpdate = true

    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)), sube = 0.3
    const dist = Math.max((foco.h * 0.68) / tan, (foco.r * 1.08) / (tan * camara.aspect)) + foco.r * 0.55
    camara.position.set(foco.x + Math.sin(-giro - extra) * Math.cos(sube) * dist, foco.y + Math.sin(sube) * dist, foco.z + Math.cos(giro + extra) * Math.cos(sube) * dist)
    camara.lookAt(foco.x, foco.y, foco.z)
    render.render(escena, camara)
    if (mueve && visible) despertar()
  }
  function despertar() { if (!pendiente && visible) pendiente = requestAnimationFrame(cuadro) }

  new ResizeObserver(() => {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight
    if (!ancho || !alto) return
    render.setPixelRatio(Math.min(devicePixelRatio, 2))
    render.setSize(ancho, alto, false)
    camara.aspect = ancho / alto
    camara.updateProjectionMatrix()
    despertar()
  }).observe(lienzo)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; previo = performance.now(); despertar() }).observe(lienzo)

  // Arrastrar gira; un toque corto acciona la pieza (puertas, carros).
  const rayo = new THREE.Raycaster(), v2 = new THREE.Vector2()
  const pieza = (e) => {
    const r = lienzo.getBoundingClientRect()
    rayo.setFromCamera(v2.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camara)
    malla.computeBoundingSphere()
    return piezas[rayo.intersectObject(malla)[0]?.instanceId]
  }
  let baja = null
  lienzo.addEventListener('pointerdown', (e) => { baja = { x: e.clientX, g: giroMeta, lejos: 0 }; lienzo.setPointerCapture(e.pointerId) })
  lienzo.addEventListener('pointermove', (e) => {
    if (!baja) return
    const dx = e.clientX - baja.x
    baja.lejos = Math.max(baja.lejos, Math.abs(dx))
    giroMeta = baja.g - (dx / ancho) * 3.6
    despertar()
  })
  lienzo.addEventListener('pointerup', (e) => { if (baja && baja.lejos < 6) { giroMeta = baja.g; const p = pieza(e); if (p) alTocar(p.k) } baja = null })
  lienzo.addEventListener('pointercancel', () => { baja = null })
  lienzo.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 0.25, ArrowRight: -0.25 }[e.key]
    if (d) { giroMeta += d; e.preventDefault(); despertar() }
  })
  /** Giro leve que acompaña al mouse, de -1 a 1. */
  const mirar = (x) => { if (!calmo) { extraMeta = x * 0.3; despertar() } }
  return { poner, mirar }
}
