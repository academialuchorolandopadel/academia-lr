// src/utils/importarPretemporada.js
//
// Lee la planilla de pretemporada (.xlsx descargado de Google Sheets: Archivo → Descargar →
// Microsoft Excel) y arma el resumen de cada participante para guardarlo en la app.
// Sin librerías: un .xlsx es un .zip con XML adentro; se descomprime con DecompressionStream
// (lo tienen los navegadores actuales) y se lee el XML con expresiones simples.
//
// Formato esperado = "Pretemporada 2027 – Planillas" / "Pretemporada 2026 – Transcripción":
//   Participantes (fila 4 = títulos, desde la 5 una persona por fila)
//   Tests inicio / Tests final (misma fila que en Participantes, columnas fijas)
// Se usan los intentos cargados a mano, no las fórmulas: la app calcula el mejor de cada test.

// ─── Zip mínimo ───────────────────────────────────────────────────────────────
const u16 = (b, i) => b[i] | (b[i + 1] << 8)
const u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0

async function inflar(bytes) {
  const ds = new DecompressionStream("deflate-raw")
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer()
  return new Uint8Array(buf)
}

// Devuelve { "xl/workbook.xml": "<xml…>", … } con los archivos de texto del zip
export async function leerZip(arrayBuffer) {
  const b = new Uint8Array(arrayBuffer)
  // Fin del directorio central: firma 0x06054b50, buscada desde el final
  let fin = -1
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) {
    if (u32(b, i) === 0x06054b50) { fin = i; break }
  }
  if (fin < 0) throw new Error("El archivo no es un .xlsx válido")
  const total = u16(b, fin + 10)
  let p = u32(b, fin + 16)
  const archivos = {}
  const dec = new TextDecoder("utf-8")
  for (let k = 0; k < total; k++) {
    if (u32(b, p) !== 0x02014b50) throw new Error("El archivo .xlsx está dañado")
    const metodo = u16(b, p + 10)
    const tamComp = u32(b, p + 20)
    const lnNombre = u16(b, p + 28), lnExtra = u16(b, p + 30), lnComent = u16(b, p + 32)
    const local = u32(b, p + 42)
    const nombre = dec.decode(b.subarray(p + 46, p + 46 + lnNombre))
    p += 46 + lnNombre + lnExtra + lnComent
    if (!/\.(xml|rels)$/.test(nombre)) continue
    const ini = local + 30 + u16(b, local + 26) + u16(b, local + 28)
    const datos = b.subarray(ini, ini + tamComp)
    const crudo = metodo === 0 ? datos : metodo === 8 ? await inflar(datos) : null
    if (crudo) archivos[nombre] = dec.decode(crudo)
  }
  return archivos
}

// ─── XML de Excel ─────────────────────────────────────────────────────────────
const desescapar = (s) => String(s)
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&amp;/g, "&")
const attr = (tag, nombre) => { const m = tag.match(new RegExp(`\\s${nombre}="([^"]*)"`)); return m ? m[1] : null }
const textos = (xml) => [...String(xml).matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => desescapar(m[1])).join("")

// "AB12" → { fila: 12, col: 28 }
const refCelda = (r) => {
  const m = /^([A-Z]+)(\d+)$/.exec(r || "")
  if (!m) return null
  let col = 0
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64)
  return { fila: Number(m[2]), col }
}
// "AB" → 28
export const colNum = (letras) => refCelda(`${letras}1`).col

// Devuelve { "Participantes": { 5: { 2: "Juan", … } }, … } (fila → columna → valor)
export async function leerXlsx(arrayBuffer) {
  const z = await leerZip(arrayBuffer)
  const wb = z["xl/workbook.xml"], rels = z["xl/_rels/workbook.xml.rels"]
  if (!wb || !rels) throw new Error("El archivo no es un .xlsx válido")
  const compartidos = z["xl/sharedStrings.xml"]
    ? [...z["xl/sharedStrings.xml"].matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textos(m[1]))
    : []
  const destinos = {}
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) destinos[attr(m[0], "Id")] = attr(m[0], "Target")
  const hojas = {}
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const nombre = desescapar(attr(m[0], "name"))
    let destino = destinos[attr(m[0], "r:id")] || ""
    destino = destino.startsWith("/") ? destino.slice(1) : `xl/${destino}`
    const xml = z[destino]
    if (!xml) continue
    const filas = {}
    for (const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const pos = refCelda(attr(c[0], "r"))
      if (!pos || !c[2]) continue
      const tipo = attr(c[0], "t")
      let valor = null
      if (tipo === "inlineStr") valor = textos(c[2])
      else {
        const v = /<v>([\s\S]*?)<\/v>/.exec(c[2])
        if (!v) continue
        valor = tipo === "s" ? compartidos[Number(v[1])] : tipo === "str" || tipo === "b" || tipo === "e" ? desescapar(v[1]) : Number(v[1])
      }
      if (valor === "" || valor == null) continue
      ;(filas[pos.fila] = filas[pos.fila] || {})[pos.col] = valor
    }
    hojas[nombre] = filas
  }
  return hojas
}

// ─── Pretemporada ─────────────────────────────────────────────────────────────
// Número de una celda: acepta 2.61, "2,61", "2.61". Vacío, texto o ≤ 0 → null (0 no es un resultado).
export const numero = (v) => {
  if (v == null || v === "") return null
  const n = typeof v === "number" ? v : Number(String(v).trim().replace(",", "."))
  return Number.isFinite(n) && n > 0 ? n : null
}
const red = (n, dec) => n == null ? null : Math.round(n * 10 ** dec) / 10 ** dec
const mejor = (vals, fn) => { const v = vals.map(numero).filter(x => x != null); return v.length ? fn(...v) : null }
// Fuerza máxima estimada (Brzycki): carga × 36 / (37 − reps). Confiable hasta ~10 reps.
const brzycki = (carga, reps) => {
  const c = numero(carga), r = numero(reps)
  return c != null && r != null && r < 37 ? red(c * 36 / (37 - r), 1) : null
}
const normal = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()
export const mismoNombre = (a, b) => normal(a) !== "" && normal(a) === normal(b)

// Una fila de "Tests inicio" / "Tests final" → mejores marcas (columnas fijas de la planilla)
function testsDeFila(f = {}) {
  const c = (l) => f[colNum(l)]
  const alcance = numero(c("N"))
  const salto = (a, b) => { const m = mejor([c(a), c(b)], Math.max); return m != null && alcance != null && m > alcance ? red(m - alcance, 1) : null }
  const t = {
    t505i:  red(mejor([c("D"), c("E")], Math.min), 2),
    t505d:  red(mejor([c("G"), c("H")], Math.min), 2),
    sprint: red(mejor([c("K"), c("L")], Math.min), 2),
    svSin:  salto("O", "P"),
    svCon:  salto("R", "S"),
    sh:     red(mejor([c("V"), c("W")], Math.max), 1),
    lp:     red(mejor([c("Y"), c("Z")], Math.max), 2),
    lri:    red(mejor([c("AB"), c("AC")], Math.max), 2),
    lrd:    red(mejor([c("AE"), c("AF")], Math.max), 2),
    yoyo:   red(numero(c("AJ")), 0),
    sent:   brzycki(c("AK"), c("AL")),
    press:  brzycki(c("AO"), c("AP")),
  }
  const nivel = c("AI")
  if (nivel != null && String(nivel).trim() !== "") t.yoyoNivel = String(nivel).trim().replace(",", ".")
  Object.keys(t).forEach(k => { if (t[k] == null) delete t[k] })
  return t
}

// Hojas leídas → lista de participantes con sus datos y tests de inicio y final
export function parsePretemporada(hojas) {
  const P = hojas["Participantes"], TI = hojas["Tests inicio"], TF = hojas["Tests final"]
  if (!P || !TI || !TF) throw new Error("Faltan pestañas: tiene que tener 'Participantes', 'Tests inicio' y 'Tests final'")
  const cabTests = String((TI[3] || {})[colNum("D")] || "")
  if (!cabTests.startsWith("5-0-5")) throw new Error("Las columnas de 'Tests inicio' no coinciden con la planilla de pretemporada")
  const cab = P[4] || {}
  const colDe = (texto) => { const e = Object.entries(cab).find(([, v]) => normal(v).startsWith(normal(texto))); return e ? Number(e[0]) : null }
  const cols = {
    nombre: colDe("Nombre"), grupo: colDe("Grupo"), sexo: colDe("Sexo"), edad: colDe("Edad"),
    categoria: colDe("Categoría"), alumno: colDe("Alumno"), pesoIni: colDe("Peso inicio"),
    pesoFin: colDe("Peso final"), altura: colDe("Altura"),
  }
  if (!cols.nombre) throw new Error("No encontré la columna 'Nombre' en 'Participantes'")
  const filas = Object.keys(P).map(Number).filter(n => n >= 5).sort((a, b) => a - b)
  const out = []
  for (const n of filas) {
    const f = P[n]
    const nombre = String(f[cols.nombre] || "").trim()
    if (!nombre) continue
    const val = (k) => cols[k] ? f[cols[k]] : null
    const alumno = val("alumno")
    out.push({
      fila: n, nombre,
      grupo: val("grupo") ? String(val("grupo")) : "",
      sexo: val("sexo") ? String(val("sexo")) : "",
      edad: numero(val("edad")),
      categoria: val("categoria") != null ? String(val("categoria")) : "",
      alumno: alumno == null ? null : /^s/i.test(String(alumno).trim()),
      peso: { inicio: numero(val("pesoIni")), final: numero(val("pesoFin")) },
      altura: numero(val("altura")),
      inicio: testsDeFila(TI[n]),
      final: testsDeFila(TF[n]),
    })
  }
  return out
}

// Registro que se guarda en el alumno/participante (uno por año; reimportar el mismo año lo reemplaza)
export const registroPretemporada = (anio, p) => ({
  anio, grupo: p.grupo, categoria: p.categoria, edad: p.edad,
  peso: p.peso, altura: p.altura, inicio: p.inicio, final: p.final,
})
