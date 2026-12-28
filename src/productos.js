/* Los productos: textos (de los sitios de la empresa) y cómo se dibuja cada uno.
   armar(v) devuelve piezas: cajas de [ancho, alto, fondo] en metros, con una clave estable.
   Al cambiar una opción, las piezas con la misma clave se mueven y las nuevas bajan a su lugar. */
const VIGA = 0xed1c24, ACERO = 0x59616a, CHAPA = 0xb4bac0, CLARO = 0xd9dde0, MADERA = 0xb08a58, AMARILLO = 0xf2b705
const CAJAS = [0xc9a06a, 0xb98d55, 0xd8b684, 0xcdab7c]

const azar = (...n) => { const s = Math.sin(n.reduce((a, b, i) => a + b * (12.9898 + i * 37.719), 1)) * 43758.5453; return s - Math.floor(s) }
const cartel = (n, uno, varios) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : varios}`

function taller() {
  const piezas = []
  const p = (k, x, y, z, w, h, d, color, giro = {}) => piezas.push({ k, x, y, z, w, h, d, color, rx: 0, ry: 0, rz: 0, ...giro })
  return {
    piezas, p,
    bastidor(k, x, z, prof, alto) {
      for (const [i, dz] of [0, prof].entries()) {
        p(`${k}p${i}`, x, alto / 2, z + dz, 0.09, alto, 0.09, ACERO)
        p(`${k}b${i}`, x, 0.01, z + dz, 0.2, 0.02, 0.18, ACERO)
      }
      const n = Math.max(2, Math.round(alto / 1.1)), paso = (alto - 0.3) / n
      for (let i = 0; i < n; i++) p(`${k}d${i}`, x, 0.2 + paso * (i + 0.5), z + prof / 2, 0.035, Math.hypot(paso, prof), 0.035, ACERO, { rx: (i % 2 ? -1 : 1) * Math.atan2(prof, paso) })
    },
    pallet(k, x, y, z, semilla, alto = 0.95) {
      p(`${k}t`, x, y + 0.07, z, 1.1, 0.13, 1.1, MADERA)
      const h = alto * (0.8 + 0.2 * azar(semilla, 3))
      p(`${k}c`, x, y + 0.14 + h / 2, z, 1, h, 1, CAJAS[Math.floor(azar(semilla) * 4)])
    },
    escalera(k, x, z, alto, ancho) { // sube hacia -x y termina en x
      const n = Math.round(alto / 0.22), largo = alto * 0.95
      for (let i = 1; i < n; i++) p(`${k}e${i}`, x + largo * (1 - i / n), (alto * i) / n, z, 0.28, 0.04, ancho, CHAPA)
      for (const s of [-1, 1]) {
        p(`${k}l${s}`, x + largo / 2, alto / 2, z + (s * ancho) / 2, 0.06, Math.hypot(alto, largo), 0.05, ACERO, { rz: Math.atan2(largo, alto) })
        p(`${k}m${s}`, x + largo / 2, alto / 2 + 0.95, z + (s * ancho) / 2, 0.05, Math.hypot(alto, largo), 0.05, AMARILLO, { rz: Math.atan2(largo, alto) })
        p(`${k}q${s}`, x + largo, 0.5, z + (s * ancho) / 2, 0.05, 1, 0.05, AMARILLO)
      }
    },
    baranda(k, x1, z1, x2, z2, y) {
      const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.5))
      for (const h of [0.5, 1]) p(`${k}h${h}`, x1 + dx / 2, y + h, z1 + dz / 2, Math.abs(dx) + 0.05, 0.05, Math.abs(dz) + 0.05, AMARILLO)
      for (let i = 0; i <= n; i++) p(`${k}v${i}`, x1 + (dx * i) / n, y + 0.5, z1 + (dz * i) / n, 0.05, 1, 0.05, AMARILLO)
    },
  }
}

export const PRODUCTOS = [
  {
    id: 'selectivo', tono: '#bcd9ee', nombre: 'Rack selectivo',
    texto: 'Acceso directo a cada pallet. Para depósitos con muchos artículos y rotación permanente.',
    datos: ['Hasta 10 m de altura', '1.500 kg por pallet y 3.000 kg por nivel', 'Admite pasillos o entrepisos de 1 a 3 niveles'],
    fotos: ['Racks selectivos en un depósito de gran altura', 'Racks selectivos cargados con pallets', 'Montaje de racks selectivos'],
    opciones: [{ id: 'mod', nombre: 'Módulos', min: 1, max: 5, valor: 3 }, { id: 'niv', nombre: 'Niveles', min: 2, max: 5, valor: 3 }],
    cuenta: (v) => cartel(v.mod * v.niv * 2, 'posición de pallet', 'posiciones de pallet'),
    armar(v) {
      const t = taller(), A = 2.7, F = 1.05, N = 1.55
      for (let m = 0; m <= v.mod; m++) {
        t.bastidor(`m${m}`, m * A, 0, F, v.niv * N)
        t.p(`g${m}`, m * A, 0.2, F + 0.12, 0.16, 0.4, 0.05, AMARILLO)
      }
      for (let m = 0; m < v.mod; m++) for (let n = 0; n < v.niv; n++) {
        if (n) for (const z of [0, F]) t.p(`v${m}.${n}.${z}`, (m + 0.5) * A, n * N, z, A - 0.09, 0.13, 0.06, VIGA)
        for (const i of [0, 1]) t.pallet(`c${m}.${n}.${i}`, (m + 0.27 + i * 0.46) * A, n * N + (n ? 0.065 : 0), F / 2, m * 31 + n * 7 + i)
      }
      return t.piezas
    },
  },
  {
    id: 'pasarela', tono: '#ffd772', nombre: 'Rack con pasarela',
    texto: 'Suma pisos para circular dentro del mismo rack. Para guardar cajas y bultos de muchos tamaños y buscarlos a mano.',
    datos: ['Aprovecha toda la altura del depósito', 'Pasarelas en 1, 2 o 3 niveles', 'Acceso directo a cada unidad'],
    fotos: ['Rack con pasarela y entrepiso', 'Pasarela metálica entre racks', 'Rack con pasarela cargado'],
    opciones: [{ id: 'mod', nombre: 'Módulos', min: 1, max: 4, valor: 2 }, { id: 'niv', nombre: 'Pasarelas', min: 1, max: 3, valor: 1 }],
    cuenta: (v) => cartel(v.niv + 1, 'planta para trabajar', 'plantas para trabajar'),
    armar(v) {
      const t = taller(), A = 2.4, F = 0.8, P = 1.2, H = 2.3, L = v.mod * A
      for (const [f, z] of [[0, 0], [1, F + P]]) {
        for (let m = 0; m <= v.mod; m++) t.bastidor(`f${f}m${m}`, m * A, z, F, (v.niv + 1) * H)
        for (let m = 0; m < v.mod; m++) for (let e = 0; e < (v.niv + 1) * 3; e++) {
          const y = 0.12 + (e * H) / 3
          for (const dz of [0, F]) t.p(`f${f}v${m}.${e}.${dz}`, (m + 0.5) * A, y, z + dz, A - 0.09, 0.08, 0.05, VIGA)
          t.p(`f${f}s${m}.${e}`, (m + 0.5) * A, y + 0.03, z + F / 2, A - 0.1, 0.02, F - 0.05, CHAPA)
          for (let i = 0; i < 4; i++) {
            const s = f * 97 + m * 31 + e * 7 + i, h = 0.25 + azar(s) * 0.25
            if (azar(s, 5) > 0.15) t.p(`f${f}c${m}.${e}.${i}`, (m + 0.15 + i * 0.235) * A, y + 0.04 + h / 2, z + F / 2, 0.45, h, 0.55, CAJAS[Math.floor(azar(s, 2) * 4)])
          }
        }
      }
      for (let n = 1; n <= v.niv; n++) {
        t.p(`piso${n}`, L / 2, n * H, F + P / 2, L + 0.1, 0.06, P - 0.08, CLARO)
        t.baranda(`ba${n}`, 0, F + 0.05, 0, F + P - 0.05, n * H + 0.03)
        if (n > 1) t.baranda(`bb${n}`, L, F + 0.05, L, F + P - 0.05, n * H + 0.03)
      }
      t.escalera('esc', L + 0.05, F + P / 2, H, 0.9)
      return t.piezas
    },
  },
  {
    id: 'penetrable', tono: '#b9e3c6', nombre: 'Rack penetrable',
    texto: 'El autoelevador entra al rack, así que hacen falta menos pasillos. Para mercadería homogénea y de baja rotación.',
    datos: ['Pallets de hasta 3.000 kg', 'Un mismo producto por calle', 'Máximo aprovechamiento del espacio'],
    fotos: ['Interior de un rack penetrable', 'Rack penetrable en un depósito', 'Detalle del riel y la ménsula'],
    opciones: [{ id: 'cal', nombre: 'Calles', min: 1, max: 4, valor: 3 }, { id: 'fon', nombre: 'Pallets de fondo', min: 2, max: 6, valor: 4 }],
    cuenta: (v) => cartel(v.cal * v.fon * 3, 'pallet', 'pallets'),
    armar(v) {
      const t = taller(), A = 1.5, D = 1.2, N = 1.6, alto = 3 * N + 0.2, largo = v.fon * D
      for (let c = 0; c <= v.cal; c++) {
        for (let f = 0; f <= v.fon; f++) {
          t.p(`p${c}.${f}`, c * A, alto / 2, -f * D, 0.09, alto, 0.09, ACERO)
          if (f < v.fon) t.p(`d${c}.${f}`, c * A, alto / 2, -(f + 0.5) * D, 0.03, Math.hypot(alto * 0.8, D), 0.03, ACERO, { rx: (f % 2 ? -1 : 1) * Math.atan2(D, alto * 0.8) })
        }
        for (const n of [1, 2]) for (const s of [-1, 1]) {
          if ((c === 0 && s < 0) || (c === v.cal && s > 0)) continue
          t.p(`r${c}.${n}.${s}`, c * A + s * 0.14, n * N, -largo / 2, 0.1, 0.07, largo + 0.1, VIGA)
        }
        t.p(`g${c}`, c * A, 0.25, 0.1, 0.16, 0.5, 0.06, AMARILLO)
      }
      for (let f = 0; f <= v.fon; f++) t.p(`v${f}`, (v.cal * A) / 2, alto, -f * D, v.cal * A + 0.09, 0.12, 0.07, VIGA)
      for (let c = 0; c < v.cal; c++) for (let f = 0; f < v.fon; f++) for (let n = 0; n < 3; n++) t.pallet(`c${c}.${f}.${n}`, (c + 0.5) * A, n * N + (n ? 0.04 : 0), -(f + 0.5) * D, c * 5, 1.1)
      return t.piezas
    },
  },
  {
    id: 'estanteria', tono: '#ffc3a3', nombre: 'Estanterías',
    texto: 'Para carga manual y picking. Regulás la altura de cada estante según lo que guardes.',
    datos: ['Chapa laminada en frío, pintada al horno', 'Estantes de altura regulable', 'Se pueden combinar con entrepisos'],
    fotos: ['Estanterías metálicas en un depósito', 'Pasillo entre estanterías de gran altura', 'Estanterías cargadas con cajas'],
    opciones: [{ id: 'mod', nombre: 'Módulos', min: 1, max: 6, valor: 3 }, { id: 'est', nombre: 'Estantes', min: 3, max: 8, valor: 5 }],
    cuenta: (v) => cartel(v.mod * v.est, 'estante', 'estantes'),
    armar(v) {
      const t = taller(), A = 0.95, F = 0.45, H = 2.2, paso = (H - 0.12) / (v.est - 1)
      for (let m = 0; m <= v.mod; m++) for (const z of [0, F]) t.p(`p${m}.${z}`, m * A, H / 2, z, 0.045, H, 0.045, ACERO)
      for (const [i, x] of [0, v.mod * A].entries()) t.p(`l${i}`, x, H / 2, F / 2, 0.012, H - 0.05, F, CHAPA)
      for (let m = 0; m < v.mod; m++) for (let e = 0; e < v.est; e++) {
        const y = 0.08 + e * paso
        t.p(`e${m}.${e}`, (m + 0.5) * A, y, F / 2, A - 0.04, 0.035, F, CLARO)
        if (e < v.est - 1) for (let i = 0; i < 3; i++) {
          const s = m * 31 + e * 7 + i, h = (paso - 0.08) * (0.55 + azar(s) * 0.4)
          if (azar(s, 5) > 0.2) t.p(`c${m}.${e}.${i}`, (m + 0.2 + i * 0.3) * A, y + 0.02 + h / 2, F / 2, 0.25, h, 0.34, i === 1 && azar(s, 9) > 0.6 ? VIGA : CAJAS[Math.floor(azar(s, 2) * 4)])
        }
      }
      return t.piezas
    },
  },
  {
    id: 'entrepiso', tono: '#a9dfe0', nombre: 'Entrepisos',
    texto: 'Duplicá la superficie de tu depósito sin mudarte. Se desmontan por completo y son simples de armar.',
    datos: ['Hasta 3.000 kg por m²', 'Incluyen escaleras y barandas', 'Vigas primarias y secundarias normalizadas'],
    fotos: ['Entrepiso con escalera', 'Entrepiso cargado con mercadería', 'Estructura de un entrepiso en montaje'],
    opciones: [{ id: 'lar', nombre: 'Largo', min: 1, max: 4, valor: 2 }, { id: 'anc', nombre: 'Ancho', min: 1, max: 3, valor: 1 }],
    cuenta: (v) => `${v.lar * v.anc * 12} m² más en el modelo`,
    armar(v) {
      const t = taller(), A = 4, B = 3, H = 2.8, X = v.lar * A, Z = v.anc * B
      for (let i = 0; i <= v.lar; i++) for (let j = 0; j <= v.anc; j++) {
        t.p(`p${i}.${j}`, i * A, H / 2, j * B, 0.16, H, 0.16, ACERO)
        t.p(`b${i}.${j}`, i * A, 0.02, j * B, 0.36, 0.04, 0.36, ACERO)
      }
      for (let j = 0; j <= v.anc; j++) t.p(`v${j}`, X / 2, H - 0.13, j * B, X + 0.16, 0.26, 0.12, VIGA)
      for (let i = 0; i <= v.lar * 5; i++) t.p(`s${i}`, i * 0.8, H - 0.06, Z / 2, 0.07, 0.14, Z, ACERO)
      for (let i = 0; i < v.lar; i++) for (let j = 0; j < v.anc; j++) {
        t.p(`k${i}.${j}`, (i + 0.5) * A, H + 0.04, (j + 0.5) * B, A - 0.02, 0.06, B - 0.02, CLARO)
        for (const n of [0, 1]) if (azar(i, j, n) > 0.15) t.pallet(`c${i}.${j}.${n}`, (i + 0.28 + n * 0.4) * A, H + 0.07, (j + 0.42) * B, i * 9 + j * 5 + n)
      }
      const y = H + 0.07
      t.baranda('b1', 0, 0, X, 0, y); t.baranda('b2', 0, Z, X, Z, y); t.baranda('b3', 0, 0, 0, Z, y)
      if (Z > 1.2) t.baranda('b4', X, 0, X, Z - 1.1, y)
      t.escalera('esc', X + 0.05, Z - 0.55, H, 0.95)
      return t.piezas
    },
  },
  {
    id: 'carros', tono: '#d6cbf2', nombre: 'Carros móviles',
    texto: 'Estanterías sobre rieles que comparten un solo pasillo. Para archivos de estudios, bancos y empresas.',
    datos: ['Hasta 50% más de área de guardado', 'Manuales o con asistencia mecánica', 'Rieles de acero, sin mantenimiento'],
    fotos: ['Carros móviles de archivo', 'Carros móviles con volantes', 'Pasillo entre dos carros móviles'],
    ayuda: 'Tocá un carro para abrir el pasillo al lado.',
    opciones: [{ id: 'car', nombre: 'Carros', min: 3, max: 8, valor: 5 }, { id: 'pas', nombre: 'Pasillo', min: 1, max: (v) => v.car - 1, valor: 2 }],
    cuenta: (v) => `1 solo pasillo para ${v.car} carros`,
    tocar: (k, v) => { const c = /^k(\d+)/.exec(k); return c && { ...v, pas: Math.min(v.car - 1, +c[1] + 1 === v.pas ? Math.max(1, +c[1]) : +c[1] + 1) } },
    armar(v) {
      const t = taller(), D = 0.62, P = 0.95, H = 2.1, L = 2.4, total = v.car * D + P
      for (const z of [0.4, L - 0.4]) t.p(`r${z}`, total / 2, 0.015, z, total + 0.3, 0.03, 0.06, ACERO)
      for (let c = 0; c < v.car; c++) {
        const x = c * D + D / 2 + (c >= v.pas ? P : 0), k = `k${c}`
        t.p(`${k}base`, x, 0.09, L / 2, D - 0.04, 0.1, L, ACERO)
        t.p(`${k}f`, x, H / 2 + 0.12, L, D - 0.03, H, 0.03, CHAPA)
        t.p(`${k}a`, x, H / 2 + 0.12, 0, D - 0.03, H, 0.03, CHAPA)
        t.p(`${k}m`, x, H / 2 + 0.12, L / 2, 0.02, H, L, CHAPA)
        for (const g of [0, 1, 2]) t.p(`${k}v${g}`, x, 1.15, L + 0.06, 0.34, 0.035, 0.04, VIGA, { rz: 0.4 + (g * Math.PI) / 3 })
        for (let e = 0; e < 6; e++) {
          const y = 0.16 + e * 0.41
          t.p(`${k}e${e}`, x, y, L / 2, D - 0.05, 0.025, L - 0.04, CLARO)
          if (e < 5) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
            const q = c * 41 + e * 7 + i + s
            if (azar(q) > 0.12) t.p(`${k}c${e}.${s}.${i}`, x + s * 0.145, y + 0.17, 0.27 + i * 0.465, 0.24, 0.3, 0.4, azar(q, 4) > 0.85 ? VIGA : CAJAS[Math.floor(azar(q, 2) * 4)])
          }
        }
      }
      return t.piezas
    },
  },
  {
    id: 'lockers', tono: '#f3e27a', nombre: 'Lockers',
    texto: 'Guardarropas para uso constante en supermercados, colegios, gimnasios y oficinas.',
    datos: ['Chapa 18 en la base y 22 en la estructura', 'Esmalte horneado a 180 °C', 'Doble traba para candado; cerradura opcional'],
    fotos: ['Lockers con ventilación y candado', 'Lockers rojos de varias puertas', 'Lockers con visor'],
    ayuda: 'Tocá una puerta para abrirla.',
    opciones: [{ id: 'cue', nombre: 'Cuerpos', min: 1, max: 8, valor: 4 }, { id: 'pue', nombre: 'Puertas por cuerpo', min: 1, max: 4, valor: 2 }],
    cuenta: (v) => cartel(v.cue * v.pue, 'puerta', 'puertas'),
    tocar: (k, v) => { const c = /^d(\d+\.\d+)/.exec(k); return c && { ...v, abiertas: { ...v.abiertas, [c[1]]: !v.abiertas?.[c[1]] } } },
    armar(v) {
      const t = taller(), A = 0.36, F = 0.48, H = 1.75, B = 0.15, h = H / v.pue, L = v.cue * A
      t.p('fondo', L / 2, B + H / 2, 0, L, H, 0.015, CHAPA)
      for (let c = 0; c <= v.cue; c++) t.p(`l${c}`, c * A, B + H / 2, F / 2, 0.015, H, F, CHAPA)
      for (const [i, x] of [0.04, L - 0.04].entries()) for (const z of [0.05, F - 0.05]) t.p(`pata${i}.${z}`, x, B / 2, z, 0.05, B, 0.05, ACERO)
      for (let c = 0; c < v.cue; c++) for (let n = 0; n <= v.pue; n++) {
        t.p(`e${c}.${n}`, (c + 0.5) * A, B + n * h, F / 2, A, 0.015, F, CHAPA)
        if (n === v.pue) continue
        const k = `d${c}.${n}`, a = v.abiertas?.[`${c}.${n}`] ? 1.85 : 0, y0 = B + n * h
        const hoja = (kk, u, y, w, alto, d, color, fuera = 0) => t.p(k + kk, c * A + 0.008 + u * Math.cos(a) - fuera * Math.sin(a), y, F + u * Math.sin(a) + fuera * Math.cos(a), w, alto, d, color, { ry: -a })
        hoja('', (A - 0.016) / 2, y0 + h / 2, A - 0.022, h - 0.02, 0.018, VIGA)
        for (let r = 0; r < 3; r++) hoja(`r${r}`, A / 2 - 0.01, y0 + h - 0.09 - r * 0.028, 0.17, 0.009, 0.006, 0x8c1a2d, 0.011)
        hoja('t', A - 0.06, y0 + h * 0.5, 0.025, 0.07, 0.02, CLARO, 0.018)
      }
      return t.piezas
    },
  },
]
