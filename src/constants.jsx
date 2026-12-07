// src/constants.jsx
// Colores, datos estáticos, helpers y LogoLR compartidos entre componentes

// ─── Paleta (panel del profe) ─────────────────────────────────────────────────
// Usa la identidad de marca: navy de fondo, crema para acentos y texto chico
// ("gold" ahora es crema por contraste), bronce en fondos/bordes de lo destacado.
// Paleta anterior, por si hay que volver atrás:
//   bg:"#0f1a2e" bgDark:"#0a1428" bgCard:"#132038" border:"#1e3a5f"
//   gold:"#c9a44a" goldLight:"#e0b86a" goldBg:"rgba(201,164,74,0.10)" goldBorder:"rgba(201,164,74,0.30)"
//   textSub:"#8a9bb5" textMuted:"#3d5a7a"
// Ajuste para leer con sol (antes: border:"#1D3D66" textSub:"#B8A98F" textMuted:"#8494AD")
export const B = {
  bg:"#09203E", bgDark:"#061830", bgCard:"#0E2A4F", border:"#3A6699",
  gold:"#E4CFAB", goldLight:"#F2E6CF", goldBg:"rgba(160,109,35,0.14)", goldBorder:"rgba(160,109,35,0.50)",
  bronce:"#A06D23",
  text:"#ffffff", textSub:"#CFC2A8", textMuted:"#B0A795",
  danger:"#dc2626", dangerBg:"rgba(220,38,38,0.08)", dangerBorder:"rgba(220,38,38,0.30)",
  warningBg:"rgba(217,119,6,0.08)", warningBorder:"rgba(217,119,6,0.30)",
  infoBg:"rgba(59,130,246,0.08)", infoBorder:"rgba(59,130,246,0.30)",
}

// ─── Identidad visual Academia LR (la misma de los flyers de Instagram) ──────
// Se usa en la vista del alumno. El panel del profe sigue con la paleta B.
// Regla de marca: el bronce sobre navy tiene poco contraste → solo en números
// y títulos grandes (24px o más), rellenos y líneas. El texto chico va en crema o blanco.
export const LR = {
  navy:"#09203E", navyDark:"#061830", card:"#0E2A4F", border:"#3A6699",
  bronce:"#A06D23", bronceBg:"rgba(160,109,35,0.14)", bronceBorder:"rgba(160,109,35,0.50)",
  crema:"#E4CFAB",
  text:"#ffffff", textSub:"#CFC2A8", textMuted:"#B0A795",
}

// ─── Logo ─────────────────────────────────────────────────────────────────────
export function LogoLR({ size = 40 }) {
  return (
    <img src={`${import.meta.env.BASE_URL}lr-mark.png`} alt="LR"
      width={size} height={size} style={{display:"block",objectFit:"contain"}}/>
  )
}

// Fecha "YYYY-MM-DD" → "DD/MM/YYYY"
// Temas/objetivos de clase por defecto (editables desde la app)
// Niveles de la escala de logros (acumulativos: se guarda 0..4 por habilidad)
export const NIVELES       = ["Introducción","Dominio","Perfeccionamiento","Máster"]
export const NIVELES_CORTO = ["Intro","Dom","Perf","Máster"]

// id estable a partir del nombre (para no perder progreso al renombrar un tema)
export const slugId = (s) => String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")
export const genId  = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2,5)

// Temas por defecto (editables). Cada uno: { id, nombre, eje }
export const TEMAS_DEFAULT = [
  { id:"volea",            nombre:"Volea",            eje:"" },
  { id:"bandeja",          nombre:"Bandeja",          eje:"" },
  { id:"vibora",           nombre:"Víbora",           eje:"" },
  { id:"salida-de-pared",  nombre:"Salida de pared",  eje:"" },
  { id:"globo",            nombre:"Globo",            eje:"" },
  { id:"remate",           nombre:"Remate",           eje:"" },
  { id:"dejada",           nombre:"Dejada",           eje:"" },
  { id:"saque",            nombre:"Saque",            eje:"" },
  { id:"resto",            nombre:"Resto",            eje:"" },
  { id:"tactica-de-pareja",nombre:"Táctica de pareja",eje:"" },
  { id:"posicionamiento",  nombre:"Posicionamiento",  eje:"" },
  { id:"fisico",           nombre:"Físico",           eje:"" },
]

// Convierte cualquier lista guardada (strings viejos u objetos) a objetos {id,nombre,eje}
export const normalizeTemas = (arr) => (arr||[]).map(t => {
  if (typeof t === "string") return { id: slugId(t) || genId(), nombre: t, eje: "", subs: [] }
  const gid = t.id || slugId(t.nombre) || genId()
  const subs = (t.subs || []).map(sub => typeof sub === "string"
    ? { id: gid + "__" + (slugId(sub) || genId()), nombre: sub }
    : { id: sub.id || gid + "__" + (slugId(sub.nombre) || genId()), nombre: sub.nombre || "" })
    .filter(sub => sub.nombre)
  return { id: gid, nombre: t.nombre || "", eje: t.eje || "", subs }
}).filter(t => t.nombre)

// Aplana golpes + subs en una lista de "unidades de habilidad" con nivel propio
export const flattenSkills = (temas = []) => temas.flatMap(t => [
  { id: t.id, nombre: t.nombre, golpe: t.nombre, base: true },
  ...(t.subs || []).map(sub => ({ id: sub.id, nombre: sub.nombre, golpe: t.nombre, base: false })),
])
// Progreso total (nivel 0..4 por unidad)
export const progresoTotal = (habil = {}, temas = []) => {
  const u = flattenSkills(temas)
  const done = u.reduce((a, s) => a + (habil[s.id] || 0), 0)
  const total = u.length * 4
  return { done, total, pct: total ? Math.round(done / total * 100) : 0 }
}

export const fmtFechaCorta = (f) => f ? `${String(f).slice(8,10)}/${String(f).slice(5,7)}/${String(f).slice(0,4)}` : "Sin fecha"

// ─── Tipos de clase y capacidad ──────────────────────────────────────────────
export const CAP_TIPO   = { individual: 1, pareja: 2, grupal: 4 }
export const TIPO_LABEL = { individual: "Individual", pareja: "Pareja", grupal: "Grupal" }

// ─── StatCard (tarjeta de métrica, opcionalmente clickeable) ──────────────────
export function StatCard({ label, value, sub, icon, color, onClick }) {
  const c = color || B.gold
  return (
    <div onClick={onClick} style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,padding:"16px 18px",flex:1,minWidth:120,cursor:onClick?"pointer":"default"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{fontSize:10,color:B.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:1}}>{label}</div>
          <div style={{fontSize:26,fontWeight:700,color:B.text,lineHeight:1}}>{value}</div>
          {sub && <div style={{fontSize:11,color:c,marginTop:4}}>{sub}</div>}
        </div>
        {icon && <span style={{fontSize:20}}>{icon}</span>}
      </div>
      {onClick && <div style={{fontSize:9,color:B.textMuted,marginTop:8,letterSpacing:0.5}}>ver detalle ›</div>}
    </div>
  )
}

// ─── Constantes ───────────────────────────────────────────────────────────────
export const PROFE_PIN = "9999"
// Email del profe (lo vas a crear en Firebase Auth). NO es secreto, podés editarlo.
export const PROFE_EMAIL = "Luchorolandoacademia@gmail.com"

export const AT = {
  P: { bg:"#052e16", border:"#16a34a", text:"#4ade80", label:"Presente",      icon:"✓" },
  I: { bg:"#450a0a", border:"#dc2626", text:"#f87171", label:"Injustificada", icon:"✗" },
  X: { bg:"#422006", border:"#d97706", text:"#fbbf24", label:"A reprogramar", icon:"↺" },
  R: { bg:"#172554", border:"#2563eb", text:"#60a5fa", label:"Recuperada",    icon:"↩" },
}

export const NOTE_STYLE = {
  danger:  { bg:B.dangerBg,  border:B.dangerBorder,  text:"#f87171" },
  warning: { bg:B.warningBg, border:B.warningBorder, text:"#fbbf24" },
  info:    { bg:B.infoBg,    border:B.infoBorder,    text:"#93c5fd" },
  ok:      { bg:B.goldBg,    border:B.goldBorder,    text:B.gold    },
}

export const DIAS_KEYS  = ["lunes","martes","miercoles","jueves","viernes","sabado"]
export const DIAS_LABEL = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"]

// Meses en orden de calendario (para pagos dinámicos)
export const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio",
                      "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"]

// Ingresos reales 2026 (desde planilla)
// Registro de profes por UID de Firebase. rol: "head" (ve todo) | "profe" (ve lo suyo)
export const COACHES = {
  "I5oMaQdW2SOfiI5jdusptFTwcSv1": { nombre: "Lucho Rolando", rol: "head" },
  "nafSoCibj9YX0lUSyWXZR6CLVfi2": { nombre: "Lautaro Gaseli", rol: "profe" },
}
// UID del head coach (dueño por defecto de los alumnos existentes)
export const HEAD_UID = Object.keys(COACHES).find(u => COACHES[u].rol === "head")

export const coachDe = (uid) => ({
  uid,
  nombre: (COACHES[uid] && COACHES[uid].nombre) || "Profe",
  rol:    (COACHES[uid] && COACHES[uid].rol)    || "profe",
})

export const INCOME_DATA = [
  { mes:"Ene", total:6150000,  profe:4305000,  cancha:1845000 },
  { mes:"Feb", total:12265000, profe:8585500,  cancha:3679500 },
  { mes:"Mar", total:13465000, profe:9425500,  cancha:4039500 },
  { mes:"Abr", total:14850000, profe:10395000, cancha:4455000 },
  { mes:"May", total:12515000, profe:8760500,  cancha:2878450 },
  { mes:"Jun", total:7860000,  profe:5502000,  cancha:2358000 },
]

// ─── Años ─────────────────────────────────────────────────────────────────────
// La app arrancó en 2026 guardando la asistencia como "DD/MM" (sin año) y algunos
// pagos viejos sin fecha. TODO lo que no tiene año es de 2026: se completa al leerlo.
// Desde dic. 2026 la asistencia se guarda "DD/MM/AAAA" y los pagos siempre con fecha ISO.
export const ANIO_SIN_DATO = 2026
export const anioActual = () => new Date().getFullYear()

// "07/04" → "07/04/2026" · "07/04/2027" queda igual
export const conAnio = (f) => {
  const p = String(f || "").split("/")
  return `${p[0] || ""}/${p[1] || ""}/${p[2] || ANIO_SIN_DATO}`
}
export const partesFecha = (f) => {
  const [d, m, y] = conAnio(f).split("/").map(Number)
  return { d: d || 0, m: m || 0, y: y || ANIO_SIN_DATO }
}
export const anioDe = (f) => partesFecha(f).y
// Para mostrar en lugares chicos: "07/04/2027" → "07/04"
export const fCorta = (f) => String(f || "").slice(0, 5)
// Date → "DD/MM/AAAA" (formato con el que se guarda la asistencia)
export const fechaDe = (dt) =>
  `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}/${dt.getFullYear()}`

// Pagos: año y mes (0–11). Los viejos sin fecha son de 2026 y usan su campo "mes".
export const anioPago = (p) => (p && p.fecha) ? Number(String(p.fecha).slice(0,4)) : ANIO_SIN_DATO
export const mesPago  = (p) => (p && p.fecha) ? Number(String(p.fecha).slice(5,7)) - 1 : MESES.indexOf(p && p.mes)

// Años con algún dato (pagos o asistencia) + el actual, del más nuevo al más viejo
export const aniosConDatos = (students = []) => {
  const set = new Set([anioActual()])
  students.forEach(s => {
    ;(s.pagosDetalle || []).forEach(p => set.add(anioPago(p)))
    ;(s.asistencia || []).forEach(a => set.add(anioDe(a.f)))
  })
  return [...set].filter(Boolean).sort((a, b) => b - a)
}

// Concepto de un pago. "clases" suma clases al paquete; "pretemporada" nunca suma clases
// (es la inscripción a la pretemporada) y se puede cobrar también a participantes.
// Los pagos viejos no tienen concepto: son de clases.
export const CONCEPTOS_PAGO = [
  { id:"clases",       nombre:"Clases" },
  { id:"pretemporada", nombre:"Pretemporada" },
]
export const esPagoPretemp = (p) => !!p && p.concepto === "pretemporada"

// Ingresos mensuales por profe: seed histórico (Ene–Jun 2026, solo head) + automático desde pagos.
// total = todo lo cobrado = profe (clases) + cancha + pretemp (pretemporada).
const MESES_CORTO = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"]
export const ingresosMensuales = (students = [], year, conSeed = false) => {
  const auto = {}, pret = {}
  students.forEach(s => (s.pagosDetalle || []).forEach(p => {
    if (p.fecha && Number(String(p.fecha).slice(0,4)) === year) {
      const mi = Number(String(p.fecha).slice(5,7)) - 1
      auto[mi] = (auto[mi] || 0) + (p.monto || 0)
      if (esPagoPretemp(p)) pret[mi] = (pret[mi] || 0) + (p.monto || 0)
    }
  }))
  const seed = {}
  // La planilla vieja es de 2026: no se mezcla con ningún otro año
  if (conSeed && year === ANIO_SIN_DATO) INCOME_DATA.forEach((m, i) => { seed[i] = m })
  const out = []
  for (let i = 0; i < 12; i++) {
    if (seed[i]) out.push({ mes: MESES_CORTO[i], total: seed[i].total, profe: seed[i].profe, cancha: seed[i].cancha, pretemp: 0 })
    else if (auto[i] > 0) out.push({ mes: MESES_CORTO[i], total: auto[i], profe: auto[i] - (pret[i] || 0), cancha: 0, pretemp: pret[i] || 0 })
  }
  return out
}

export const PLANES = [
  { code:"U", nombre:"Clase Única", clases:1,  individual:100000, pareja:150000 },
  { code:"C", nombre:"4 Clases",   clases:4,  individual:380000, pareja:600000 },
  { code:"O", nombre:"8 Clases",   clases:8,  individual:650000, pareja:1100000, popular:true },
  { code:"D", nombre:"12 Clases",  clases:12, individual:950000, pareja:1440000 },
]

export const SCHEDULE_SLOTS = [
  { hora:"9:00",  lunes:"",         martes:"Guada Rolon", miercoles:"",         jueves:"Guada Rolon", viernes:"Lucho R.", sabado:"" },
  { hora:"11:30", lunes:"",         martes:"",            miercoles:"Lucho R.", jueves:"",            viernes:"",         sabado:"" },
  { hora:"12:00", lunes:"Lucho R.", martes:"",            miercoles:"",         jueves:"",            viernes:"",         sabado:"" },
  { hora:"16:00", lunes:"",         martes:"",            miercoles:"",         jueves:"Lucho R.",    viernes:"",         sabado:"" },
  { hora:"18:00", lunes:"",         martes:"",            miercoles:"",         jueves:"",            viernes:"",         sabado:"" },
  { hora:"19:00", lunes:"",         martes:"",            miercoles:"",         jueves:"",            viernes:"",         sabado:"" },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
export const fmt = (n) =>
  n >= 1000000 ? `₲${(n / 1000000).toFixed(1)}M` : `₲${(n / 1000).toFixed(0)}K`

export const fmtFull = (n) =>
  "₲ " + new Intl.NumberFormat("es").format(n)

export const initials = (name) =>
  name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase()

export const avatarColor = (name) => {
  const c = ["#1d3a6e","#2d1b4e","#1a3a2e","#3a1a2a","#1a2a3a","#2a3a1a","#3a2a1a"]
  let h = 0
  for (let ch of name) h = (h * 31 + ch.charCodeAt(0)) & 0xffffffff
  return c[Math.abs(h) % c.length]
}

// Fecha de hoy en formato "DD/MM/AAAA" (desde dic. 2026 la asistencia lleva año)
export const hoyDDMM = () => fechaDe(new Date())

// Día de la semana corto a partir de "DD/MM/AAAA" (o "DD/MM" viejo = 2026)
export const diaCorto = (f) => {
  const { d, m, y } = partesFecha(f)
  const dias = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"]
  return dias[new Date(y, (m||1)-1, d||1).getDay()]
}

// Clave de orden cronológico (año, mes, día)
export const dateKey = (f) => {
  const { d, m, y } = partesFecha(f)
  return y * 10000 + m * 100 + d
}

// ─── Participantes y pretemporadas ────────────────────────────────────────────
// Un participante hace la pretemporada pero no es alumno de la academia: tiene PIN y portal
// (para ver sus resultados) pero no tiene paquete de clases, así que no aparece en asistencia,
// pagos, agenda, cancha ni en los avisos de paquete. Si después se hace alumno, se convierte
// y conserva su historial.
export const esParticipante = (s) => !!s && s.tipo === "participante"

// Tests de la pretemporada (mismo protocolo todos los años). menos = el valor más bajo es mejor.
export const TESTS_PRETEMP = [
  { id:"t505i",  nombre:"5-0-5 izquierda",          u:"s",  dec:2, menos:true },
  { id:"t505d",  nombre:"5-0-5 derecha",            u:"s",  dec:2, menos:true },
  { id:"sprint", nombre:"Sprint 20 m",              u:"s",  dec:2, menos:true },
  { id:"svSin",  nombre:"Salto vertical sin impulso", u:"cm", dec:0 },
  { id:"svCon",  nombre:"Salto vertical con impulso", u:"cm", dec:0 },
  { id:"sh",     nombre:"Salto horizontal",         u:"cm", dec:0 },
  { id:"lp",     nombre:"Lanzamiento de pecho",     u:"m",  dec:2 },
  { id:"lri",    nombre:"Lanz. rotacional izq.",    u:"m",  dec:2 },
  { id:"lrd",    nombre:"Lanz. rotacional der.",    u:"m",  dec:2 },
  { id:"yoyo",   nombre:"Yo-Yo IR1 (distancia)",    u:"m",  dec:0 },
  { id:"sent",   nombre:"Sentadilla (fuerza máx. est.)", u:"kg", dec:1 },
  { id:"press",  nombre:"Press militar (fuerza máx. est.)", u:"kg", dec:1 },
]
export const fmtTest = (t, v) => v == null ? "—" : `${Number(v).toFixed(t.dec).replace(".", ",")} ${t.u}`
// Cambio entre dos valores: { d (con signo), mejora: true/false/null }
export const cambioTest = (t, antes, ahora) => {
  if (antes == null || ahora == null) return null
  const d = Math.round((ahora - antes) * 10 ** t.dec) / 10 ** t.dec
  return { d, mejora: d === 0 ? null : (t.menos ? d < 0 : d > 0) }
}
export const fmtCambio = (t, c) => c == null ? "" : c.d === 0 ? "=" : `${c.d > 0 ? "+" : "−"}${Math.abs(c.d).toFixed(t.dec).replace(".", ",")}`

// ─── Paquetes ─────────────────────────────────────────────────────────────────
// Consumen clase del paquete: P (presente), I (faltó sin avisar), R (recuperada). X no.
export const consumeClase = (m) => m === "P" || m === "I" || m === "R"

// Situación del paquete en la clase de una fecha ("DD/MM/AAAA"), para avisarle al alumno ese día.
//   { tipo:"ultima" }          → la clase de esa fecha es la última que tiene paga
//   { tipo:"sinClases", debe } → ya no le quedaban clases; debe = clases sin pagar contando la de ese día si ya está marcada
//   null                        → todo bien
export const paqueteEnFecha = (s, f) => {
  const k = dateKey(f)
  const asis = s.asistencia || []
  const antes = asis.filter(a => consumeClase(a.m) && dateKey(a.f) < k).length
  const quedaban = (Number(s.abonadas) || 0) - antes
  if (quedaban === 1) return { tipo: "ultima" }
  if (quedaban <= 0) {
    const hoy = asis.some(a => a.f === f && consumeClase(a.m)) ? 1 : 0
    return { tipo: "sinClases", debe: hoy - quedaban }
  }
  return null
}

export const getNotifications = (s) => {
  const notes = []
  const disp  = s.abonadas - s.realizadas
  const recup = s.asistencia.filter(a => a.m === "X").length
  const ausen = s.asistencia.filter(a => a.m === "I").length

  if (disp < 0)
    notes.push({ type:"danger",  icon:"🚨", title:"Clases sin abonar",
      body:`Tomaste ${-disp} clase${disp<-1?"s":""} sin paquete. Hablá con el profe para renovar.` })
  else if (s.estado === "VENCIDO")
    notes.push({ type:"danger",  icon:"🚨", title:"Paquete terminado",
      body:"Usaste todas las clases de tu paquete. Hablá con el profe para renovar." })
  else if (disp <= 2 && disp > 0)
    notes.push({ type:"warning", icon:"⚠️", title:"Paquete por vencer",
      body:`Solo te quedan ${disp} clase${disp>1?"s":""} disponible${disp>1?"s":""}. ¡Renová pronto!` })
  else if (disp > 0)
    notes.push({ type:"ok",      icon:"🎾", title:"Clases disponibles",
      body:`Tenés ${disp} clases para usar. ¡A entrenar!` })

  if (recup > 0)
    notes.push({ type:"warning", icon:"📅", title:`${recup} clase${recup>1?"s":""} a reprogramar`,
      body:"Coordiná con el profe para recuperar tus clases pendientes." })
  if (ausen >= 2)
    notes.push({ type:"danger",  icon:"❗", title:"Ausencias injustificadas",
      body:`Tuviste ${ausen} ausencias sin aviso.` })
  if (notes.length === 0)
    notes.push({ type:"ok",      icon:"✅", title:"Todo en orden",
      body:"Tu cuenta está al día. ¡Seguí así!" })

  return notes
}

// ─── Evaluaciones trimestrales ───────────────────────────────────────────────
// Protocolo FIJO a propósito: si se cambia, las evaluaciones nuevas ya no se
// pueden comparar con las anteriores. Temporada: fin de abril, julio, octubre
// y mitad de diciembre. La primera de cada alumno es su evaluación inicial.
export const TESTS_DESPLAZ = [
  { id:"laterales",      nombre:"Laterales",        recorrido:"Pared lateral ↔ pared lateral" },
  { id:"shuffles",       nombre:"Shuffles",         recorrido:"Pared lateral ↔ pared lateral" },
  { id:"crossover",      nombre:"Cross over",       recorrido:"Pared lateral ↔ pared lateral" },
  { id:"adelante-atras", nombre:"Adelante / atrás", recorrido:"Red ↔ pared de fondo" },
]
export const PROTOCOLO_TESTS = "10 m ida y vuelta · 3 rondas · se cargan los 3 tiempos en segundos · cuenta el promedio · menos tiempo es mejor"

// Tests de acierto (dic. 2026): miden el % de aciertos, NO definen categoría (eso lo decide el profe).
// Neutral y ofensiva se registran por separado: el promedio solo esconde quién se cae bajo presión.
export const BOLAS_ACIERTO = 20
export const TESTS_ACIERTO = [
  { id:"smash", nombre:"Smash",           criterio:"Dirección · 3 objetivos, va al que pide el profe" },
  { id:"volea", nombre:"Volea",           criterio:"Control de la profundidad" },
  { id:"fondo", nombre:"Pegada de fondo", criterio:"Dirección y altura" },
  { id:"pared", nombre:"Salida de pared", criterio:"Dirección y altura" },
]
export const INTENSIDADES = [
  { id:"neutral",  nombre:"Neutral" },
  { id:"ofensivo", nombre:"Ofensiva" },
]
export const PROTOCOLO_ACIERTO = "1 ronda por golpe · 20 bolas neutrales y 20 ofensivas, siempre con la misma secuencia de lanzamiento · se cargan los aciertos de cada intensidad · más % es mejor"

// Aciertos (0–20) → % entero. null si no se cargó.
const aciertosOk = (n) => Number.isInteger(n) && n >= 0 && n <= BOLAS_ACIERTO
export const pctAcierto = (n) => aciertosOk(n) ? Math.round(n / BOLAS_ACIERTO * 100) : null
// Total del golpe: aciertos de las dos intensidades sobre 40 (o solo la que se cargó)
export const pctAciertoTotal = (d = {}) => {
  const v = INTENSIDADES.map(i => d[i.id]).filter(aciertosOk)
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / (v.length * BOLAS_ACIERTO) * 100) : null
}
export const fmtPct = (n) => n == null ? "—" : `${n}%`

// Fecha de hoy en formato ISO "YYYY-MM-DD" (con año, para soportar varias temporadas)
export const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`
}

// Nombre del período según la fecha de la evaluación
export const periodoEval = (iso) => {
  const y = String(iso || "").slice(0,4), m = Number(String(iso || "").slice(5,7))
  if (!y || !m) return ""
  if (m === 1)  return `Pretemporada ${y}`
  if (m <= 4)   return `1er trimestre ${y}`
  if (m <= 7)   return `2do trimestre ${y}`
  if (m <= 10)  return `3er trimestre ${y}`
  return `Cierre de temporada ${y}`
}

// Promedio de los tiempos cargados (ignora vacíos). null si no hay ninguno.
export const promedioTiempos = (arr = []) => {
  const v = (arr || []).map(Number).filter(x => Number.isFinite(x) && x > 0)
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) / 100 : null
}
export const fmtSeg = (n) => n == null ? "—" : `${n.toFixed(2).replace(".", ",")} s`

// ─── Grilla de categorización (Método Sistemático de Categorización F.A.P.) ──
// 4 golpes base × 4 cuantificadores. Cada valor es una categoría de 7ª a 2ª.
// Menor número = mejor nivel (bajar de 5,3 a 4,9 es mejorar).
export const GOLPES_CAT = [
  { id:"smash", nombre:"Smash (sobre cabeza)", factor:"Continuidad" },
  { id:"volea", nombre:"Volea",                factor:"Profundidad" },
  { id:"fondo", nombre:"Pegada de fondo",      factor:"Error" },
  { id:"pared", nombre:"Salida de pared",      factor:"Levantadas" },
]
export const CUANTIFICADORES = [
  { id:"aptitud",   nombre:"Aptitud de golpe-impacto" },
  { id:"direccion", nombre:"Capacidad de direccionamiento" },
  { id:"velocidad", nombre:"Cambios de velocidad" },
  { id:"factor",    nombre:"Factor específico" },
]
export const CATEGORIAS = [7, 6, 5, 4, 3, 2]

// Otros parámetros de la evaluación (escala 1 a 4)
export const PARAMS_EXTRA = [
  { id:"lectura",         nombre:"Lectura de pelota" },
  { id:"posicionamiento", nombre:"Posicionamiento y cierre de red" },
  { id:"decisiones",      nombre:"Toma de decisiones" },
  { id:"actitud",         nombre:"Actitud y concentración" },
]
export const ESCALA_EXTRA = ["Bajo", "Regular", "Bueno", "Muy bueno"]

// Descriptores del manual: qué hace un jugador de cada categoría en cada cuantificador
export const MANUAL_CAT = {
  smash: {
    7: { aptitud:"Pega plano. Muy ocasionalmente con sidespin, más por defecto que por efectividad.",
         direccion:"No dirige volitivamente a dos paredes ni a pared de fondo.",
         velocidad:"Sin variación. No tiene criterio para seleccionar el cambio de velocidad.",
         factor:"Continuidad: cada 4 golpes erra 3." },
    6: { aptitud:"Pega con sidespin además de plano.",
         direccion:"Intenta buscar dos paredes tanto plano como sidespin (sin lograrlo en alto porcentaje). Pega plano para traerla por pared de fondo (bajo porcentaje).",
         velocidad:"Cambia velocidad solo por tipo de golpe. El sidespin es más lento que el plano. No siempre acierta la elección.",
         factor:"Continuidad: cada 5 golpes 2 son malos. Los errores se dan al intentar cosas que puede imaginar pero no ejecutar." },
    5: { aptitud:"Impacta plano y con sidespin de un lado. Eventualmente busca sidespin contrario (resultado incierto).",
         direccion:"Busca las dos paredes. Dirige a los alambres e intenta sacarla de la cancha (no con buenos resultados).",
         velocidad:"Logra variación de velocidad con limitaciones, tanto con sidespin como plano.",
         factor:"Continuidad: cada 6 golpes 2 son malos. Error por apurar la definición." },
    4: { aptitud:"Pega con sidespin siempre del mismo lado, y también plano.",
         direccion:"Conscientemente busca las paredes eligiendo según conveniencia. Intenta sacar la pelota. Con sidespin busca las dos paredes.",
         velocidad:"Cambia velocidad por tipo de golpe (sidespin más lento). Cambia el impulso para traerla (plano).",
         factor:"Continuidad: ante inseguridad elige continuar flojo asegurando el tanto. De 6 golpes erra 1." },
    3: { aptitud:"Impacta plano y con sidespin logrando con mucha eficiencia el resultado buscado.",
         direccion:"Busca con facilidad las dos paredes eligiendo a voluntad cuál pegar primero. Dirige a alambres e intenta sacarla con éxito. Busca también el cuerpo del rival.",
         velocidad:"Cambia velocidades indistintamente por golpe o por impulso, tanto plano como sidespin.",
         factor:"Continuidad: es raro que erre un smash desde Zona II. De 7 golpes erra 1." },
    2: { aptitud:"Pega plano y sidespin indistintamente de ambos lados con gran maestría, tanto desde Zona II como Zona III con igual resultado.",
         direccion:"Varía dirección a discreción sin dificultad. Saca por alambres o pared de fondo aún cuando la pelota no le queda cómoda. Busca con intención el cuerpo del rival.",
         velocidad:"Cambia de velocidad según conveniencia siendo totalmente criterioso. Al cambiar velocidad es un gran estratega.",
         factor:"Continuidad: de 8 o 9 golpes erra 1. No arriesga pelotas porque sí, siempre construye el tanto." },
  },
  volea: {
    7: { aptitud:"Bloquea en Zona I tanto de drive como de revés. Puede intentar pegar plano de revés. Voleas con escasa profundidad y alto margen de error.",
         direccion:"No posee capacidad de direccionamiento.",
         velocidad:"La velocidad depende de la pelota que viene, no de la voluntad del jugador.",
         factor:"Profundidad: prácticamente no busca volitivamente la profundidad; puede salir profunda o no. Volea tanto desde Zona II como Zona I por deficiente lectura." },
    6: { aptitud:"Bloquea tanto de drive como de revés usando la fuerza del rival.",
         direccion:"Intenta buscar los alambres (no lo consigue en gran porcentaje). Con slice de revés suele buscar el medio. En volea alta la angula como si fuese smash.",
         velocidad:"Intenta realizar cambios de velocidad frecuentemente pero sin resultados óptimos.",
         factor:"Profundidad: busca conscientemente pelotas profundas pero no lo logra la mayoría de las veces." },
    5: { aptitud:"Impacta con slice de drive y de revés cuando desea. Usa el globo de volea para atacar (sin ser eficiente en la mayoría de los casos). La volea alta la pega con mucho slice.",
         direccion:"Busca alambres e intenta pelotas profundas de drive y de revés. En volea alta dirige al medio variando su velocidad.",
         velocidad:"Comienza a utilizar cambios de velocidad de drive y de revés (plano y slice).",
         factor:"Profundidad: trata de que la pelota pique en Zona III pero no lo logra en gran mayoría." },
    4: { aptitud:"Bloquea solo cuando la pelota viene con gran velocidad y a muy corta distancia. El globo de volea lo usa de forma defensiva. La volea alta en Zona II la impacta plano y con potencia.",
         direccion:"Angula la pelota y busca los alambres. De revés impacta con slice buscando el medio. La volea alta la angula como un smash.",
         velocidad:"Busca deliberadamente diferentes ángulos, cambiando la velocidad de impulso de la pelota.",
         factor:"Profundidad: busca conscientemente pelotas profundas pero no lo logra en la totalidad de las veces." },
    3: { aptitud:"Impacta con slice de drive y revés cuando desea. Usa el globo de volea para atacar con buenos resultados. La volea alta la impacta con muy buen slice.",
         direccion:"Pegando plano puede direccionar para que vuelva al mismo campo. Con slice dirige a ángulos y alambres. En volea alta la dirige en gran porcentaje al medio.",
         velocidad:"Usa mucho el cambio de velocidad, jugando a voluntad la pelota corta con mucho slice. Tira corta a picar en Zona I.",
         factor:"Profundidad: juega profundo tanto plano como slice, sobre todo slice. Un 50% pican en Zona III." },
    2: { aptitud:"Pega plano y con slice de drive y de revés sin dificultad alguna, desde Zona I o Zona II con la misma eficacia.",
         direccion:"Direcciona de revés y de drive hacia alambres, angulada o al cuerpo del rival.",
         velocidad:"A voluntad, teniendo en cuenta la posición de los rivales para ganar el tanto. Ejecuta drop con muy buenos resultados.",
         factor:"Profundidad: de 8 o 9 golpes, 1 no es profundo." },
  },
  fondo: {
    7: { aptitud:"Golpea plano de drive. Levanta en globo de revés. Algunos pegan con slice de drive por deficiencia técnica.",
         direccion:"Sin direccionamiento de drive ni de revés. Los tiros paralelos tienen alto porcentaje de error.",
         velocidad:"Siempre fuerte, con pocos cambios de velocidad, más por defecto que por voluntad.",
         factor:"Error: grande, 4 a 1." },
    6: { aptitud:"Pega plano y fuerte de drive. Comienza a usar slice de drive. De revés levanta de globo por falta de dominio del golpe rasante.",
         direccion:"Buen direccionamiento dentro de sus limitaciones. El globo casi siempre cruzado.",
         velocidad:"Pega generalmente fuerte, no cambia la velocidad. Cuando tira rasante de revés le imprime menor velocidad por falta de habilidad.",
         factor:"Error: sigue siendo alto, 3 a 1. Se apura en la definición y pega todas con igual potencia." },
    5: { aptitud:"De drive y de revés impacta plano o con slice. Juega a media altura intentando cruzarla. Comienza a utilizar el paralelo.",
         direccion:"Dirige con igual facilidad hacia cualquier dirección. Globos cruzados o paralelos según la oportunidad.",
         velocidad:"Imprime velocidad o \"afloja\" de acuerdo a lo más conveniente.",
         factor:"Error: se reduce considerablemente al manejar velocidades; ante devoluciones con presión reduce la fuerza. 4 a 1." },
    4: { aptitud:"Impacta de drive y de revés plano o slice. De revés tanto rasante como en globo.",
         direccion:"Dirige paralelos, cruzados y al medio con buen direccionamiento. Los globos generalmente cruzados.",
         velocidad:"Cambia velocidades de drive y de revés (plano o slice).",
         factor:"Error: 6 a 1." },
    3: { aptitud:"Pega de drive o revés con slice o plano sin mayores dificultades.",
         direccion:"Direcciona a laterales buscando alambres y al medio. Tira pelotas muy rasantes para que el rival deba levantar. Globo a discreción, cruzado o paralelo, intentando que sea \"llovido\".",
         velocidad:"Cambia a voluntad de drive y de revés. Al medio fuerte y con potencia; a los laterales suave.",
         factor:"Error: 7 a 1." },
    2: { aptitud:"Pega plano o slice de drive y de revés con mucha habilidad.",
         direccion:"Direcciona hacia cualquier lado con igual maestría. Globo cruzado o paralelo a voluntad, \"llovido\" o al rincón. El sobrepique es totalmente direccionado.",
         velocidad:"Fuerte cuando es necesario de ambos lados, incluso al cuerpo del rival. Suave y muy rasante a los laterales para que el rival levante y contraatacar.",
         factor:"Error: disminuye a 8 o 9 a 1." },
  },
  pared: {
    7: { aptitud:"Habitualmente levanta en globo de drive y de revés. El contra pared de fondo lo usa de forma abusiva y con resultado incierto.",
         direccion:"No posee direccionamiento en drive, revés ni globo.",
         velocidad:"No posee habilidad para cambiar velocidades. Siempre impacta fuerte.",
         factor:"Levantadas: margen de error amplio por falta de habilidad." },
    6: { aptitud:"De drive impacta plano y de revés \"acompaña\" la pelota. El contra pared de fondo con factor de caída 5/2 le permite pegarlo con mayor confianza.",
         direccion:"De drive busca todas las direcciones; de revés básicamente el medio. Los globos intenta cruzarlos. Contra pared sin direccionamiento.",
         velocidad:"Comienza a variar la velocidad de revés y de drive.",
         factor:"Levantadas: comienza a levantar pelotas a muy baja altura, por lo general en globo o contra pared." },
    5: { aptitud:"De drive o revés sale de pared con slice. Usa con frecuencia la salida contra pared de fondo por lograr buen factor de caída (5/3).",
         direccion:"Busca todas las direcciones con gran porcentaje de acierto. De revés cambia el ángulo. Aún no direcciona el contra pared.",
         velocidad:"Cambia velocidad de drive y de revés, pegando plano o con slice.",
         factor:"Levantadas: levanta pelotas de baja altura de drive y de revés. Usa el globo en este golpe." },
    4: { aptitud:"Impacta de drive y de revés en forma rasante. Contra pared de fondo logra un factor de caída que le permite pegar con gran confianza.",
         direccion:"De drive busca todas las direcciones. De revés acentúa la pelota al medio. Globos cruzados y paralelos.",
         velocidad:"De drive y de revés impacta fuerte y \"aflojando\" hacia costados o al medio.",
         factor:"Levantadas: levanta pelotas a muy baja altura, por lo general con globos o contra pared, con buenos resultados." },
    3: { aptitud:"Impacta plano o con slice de drive y de revés.",
         direccion:"Muy buen direccionamiento de drive y de revés: busca alambres, ángulos y el medio. Globos paralelos y cruzados.",
         velocidad:"Cambia velocidades de drive y de revés, con manejo del slice.",
         factor:"Levantadas: a muy baja altura de drive y de revés, saliendo con globo o pelota rasante." },
    2: { aptitud:"Pega plano o con slice de drive y de revés sin dificultad.",
         direccion:"Direcciona sin dificultad a ángulos, alambres y medio en forma rasante. El globo, paralelo o cruzado y \"llovido\", dificulta la devolución.",
         velocidad:"Según las circunstancias, sin dificultad. Al medio más fuerte, a los laterales suave, incluso al cuerpo del rival.",
         factor:"Levantadas: levanta pelotas de muy baja altura saliendo sin problemas con rasantes o globos cruzados o paralelos." },
  },
}

// Promedio de categorías cargadas (ignora vacíos). null si no hay ninguna.
export const promCat = (vals = []) => {
  const v = (vals || []).map(Number).filter(x => Number.isFinite(x) && x >= 2 && x <= 7)
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null
}
export const catGolpe   = (ev, golpeId) => promCat(Object.values(((ev && ev.golpes) || {})[golpeId] || {}))
export const catGeneral = (ev) => promCat(GOLPES_CAT.map(g => catGolpe(ev, g.id)).filter(x => x != null))
export const fmtCat     = (n) => n == null ? "—" : `${n.toFixed(1).replace(".", ",")}ª`

// Compara una evaluación con la anterior: desplazamientos, golpes que subieron, % general y categoría
export const compararEval = (ev, prev, temas = []) => {
  const tests = TESTS_DESPLAZ.map(t => {
    const d  = (ev.desplaz || {})[t.id] || {}
    const dp = prev ? ((prev.desplaz || {})[t.id] || {}) : {}
    const prom = promedioTiempos(d.tiempos)
    const promPrev = prev ? promedioTiempos(dp.tiempos) : null
    return { ...t, nivel: d.nivel || 0, nivelPrev: prev ? (dp.nivel || 0) : null, prom, promPrev,
      delta: prom != null && promPrev != null ? Math.round((prom - promPrev) * 100) / 100 : null }
  })
  const subieron = prev ? flattenSkills(temas)
    .map(sk => ({ nombre: sk.base ? sk.nombre : `${sk.golpe} › ${sk.nombre}`,
                  antes: (prev.habilidades || {})[sk.id] || 0, ahora: (ev.habilidades || {})[sk.id] || 0 }))
    .filter(x => x.ahora > x.antes) : []
  const deltaPct = prev && typeof prev.pct === "number" && typeof ev.pct === "number" ? ev.pct - prev.pct : null
  const golpes = GOLPES_CAT.map(g => {
    const cat = catGolpe(ev, g.id), catPrev = prev ? catGolpe(prev, g.id) : null
    return { ...g, cat, catPrev, delta: cat != null && catPrev != null ? Math.round((cat - catPrev) * 10) / 10 : null }
  })
  const catGen = catGeneral(ev), catGenPrev = prev ? catGeneral(prev) : null
  // El cambio general se mide solo con los golpes evaluados en LAS DOS evaluaciones
  // (si no, sumar un golpe nuevo cambiaría el promedio sin que el jugador haya cambiado)
  const comunes = golpes.filter(g => g.cat != null && g.catPrev != null)
  const deltaCat = comunes.length
    ? Math.round((promCat(comunes.map(g => g.cat)) - promCat(comunes.map(g => g.catPrev))) * 10) / 10
    : null
  // Tests de acierto: % por intensidad y total, y cuánto cambió cada uno (más es mejor)
  const dif = (a, b) => a != null && b != null ? a - b : null
  const aciertos = TESTS_ACIERTO.map(t => {
    const d  = (ev.aciertos || {})[t.id] || {}
    const dp = prev ? ((prev.aciertos || {})[t.id] || {}) : {}
    const neutral = pctAcierto(d.neutral), ofensivo = pctAcierto(d.ofensivo), total = pctAciertoTotal(d)
    return { ...t, neutral, ofensivo, total,
      dNeutral: dif(neutral, prev ? pctAcierto(dp.neutral) : null),
      dOfensivo: dif(ofensivo, prev ? pctAcierto(dp.ofensivo) : null),
      dTotal: dif(total, prev ? pctAciertoTotal(dp) : null) }
  })
  return { tests, subieron, deltaPct, golpes, catGen, catGenPrev, deltaCat, aciertos }
}
