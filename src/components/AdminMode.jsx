// src/components/AdminMode.jsx
import { useState, useMemo, useEffect } from "react"
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts"
import {
  B, AT, LogoLR, INCOME_DATA, MESES, StatCard,
  DIAS_LABEL, hoyDDMM, dateKey, diaCorto, CAP_TIPO, TIPO_LABEL,
  fmt, fmtFull, fmtFechaCorta, initials, avatarColor, NIVELES, NIVELES_CORTO, progresoTotal, COACHES, HEAD_UID, ingresosMensuales,
  anioActual, anioPago, aniosConDatos, esParticipante,
  TESTS_DESPLAZ, PROTOCOLO_TESTS, TESTS_ACIERTO, INTENSIDADES, PROTOCOLO_ACIERTO, BOLAS_ACIERTO, pctAcierto, pctAciertoTotal, fmtPct, hoyISO, periodoEval, promedioTiempos, fmtSeg, compararEval, genId,
  GOLPES_CAT, CUANTIFICADORES, CATEGORIAS, PARAMS_EXTRA, ESCALA_EXTRA, MANUAL_CAT, promCat, catGeneral, fmtCat,
} from "../constants"
import { AdminDashboard } from "./AdminDashboard"
import { AdminConsejos } from "./AdminConsejos"
import { AdminDatos } from "./AdminDatos"
import { AdminCancha } from "./AdminCancha"
import { AdminAsistencia } from "./AdminAsistencia"
import { AdminPagos } from "./AdminPagos"
import { Pretemporadas, resumenPretemp } from "./Pretemporadas"
import { useBackClose } from "../hooks/useBackClose"
import { generarPdfEvaluacion, nombreArchivoEval } from "../utils/reporteEvaluacion"
import { entregarPdf, puedeCompartirArchivos } from "../utils/pdf"

const ADMIN_NAV = [
  { id:"dashboard",  label:"Dashboard",  emoji:"▦" },
  { id:"alumnos",    label:"Alumnos",    emoji:"◉" },
  { id:"asistencia", label:"Asistencia", emoji:"◈" },
  { id:"pagos",      label:"Pagos",      emoji:"◇" },
  { id:"agenda",     label:"Agenda",     emoji:"◻" },
  { id:"cancha",     label:"Cancha",     emoji:"▦" },
  { id:"ingresos",   label:"Ingresos",   emoji:"△" },
  { id:"planes",     label:"Planes",     emoji:"❖" },
  { id:"consejos",   label:"Consejos",   emoji:"💡" },
  { id:"datos",      label:"Datos",      emoji:"💾" },
]

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function AdminSidebar({ coach, active, onNav, onLogout }) {
  return (
    <div style={{width:200,background:B.bgDark,borderRight:`1px solid ${B.border}`,display:"flex",flexDirection:"column",flexShrink:0}}>
      <div style={{padding:"20px 16px",borderBottom:`1px solid ${B.border}`,display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
        <LogoLR size={44}/>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:12,fontWeight:700,color:B.gold,letterSpacing:2,textTransform:"uppercase"}}>Academia LR</div>
          <div style={{fontSize:10,color:B.textSub,marginTop:2}}>{coach?.nombre || "Profe"}</div>
          <div style={{display:"inline-block",marginTop:5,fontSize:8,fontWeight:800,textTransform:"uppercase",letterSpacing:1,padding:"3px 8px",borderRadius:10,
            ...(coach?.rol==="head"
              ? {background:B.goldBg,border:`1px solid ${B.goldBorder}`,color:B.gold}
              : {background:"rgba(96,165,250,.12)",border:"1px solid rgba(96,165,250,.4)",color:"#93b4f5"})}}>
            {coach?.rol==="head" ? "Head Coach" : "Profe"}
          </div>
        </div>
      </div>
      <nav style={{flex:1,padding:"10px 6px",display:"flex",flexDirection:"column",gap:2}}>
        {ADMIN_NAV.map(({ id, label, emoji }) => {
          const on = active === id
          return (
            <button key={id} onClick={() => onNav(id)}
              style={{display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,border:"none",cursor:"pointer",textAlign:"left",width:"100%",background:on?B.goldBg:"transparent",color:on?B.gold:B.textSub,fontWeight:on?600:400,fontSize:13,borderLeft:`2px solid ${on?B.gold:"transparent"}`,fontFamily:"'Segoe UI',sans-serif"}}>
              <span>{emoji}</span>{label}
            </button>
          )
        })}
      </nav>
      <div style={{padding:"12px 14px",borderTop:`1px solid ${B.border}`}}>
        <button onClick={onLogout}
          style={{width:"100%",padding:"8px",borderRadius:8,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:12,cursor:"pointer"}}>
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}

// ─── Alumnos ──────────────────────────────────────────────────────────────────
const VACIO = { nombre:"", pin:"", plan:"8 Clases", abonadas:"", email:"", tel:"", tipo:"alumno" }

// elegirTipo: al crear, se elige si es alumno de la academia o participante de pretemporada
function AlumnoForm({ inicial, titulo, onGuardar, onCancelar, error, planOpts = [], elegirTipo = false }) {
  const [f, setF] = useState(inicial)
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }))
  const part = f.tipo === "participante"
  const inp = {width:"100%",margin:"4px 0 10px",padding:"9px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:14,outline:"none"}
  const lbl = {fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1}
  const opt = (activo) => ({flex:1,padding:"9px 6px",borderRadius:8,border:`1px solid ${activo?B.gold:B.border}`,background:activo?B.goldBg:"transparent",color:activo?B.gold:B.textSub,fontSize:12,fontWeight:activo?700:400,cursor:"pointer"})
  return (
    <div>
      <div style={{fontSize:15,fontWeight:700,color:B.gold,marginBottom:14}}>{elegirTipo ? (part ? "Nuevo participante" : "Nuevo alumno") : titulo}</div>
      {elegirTipo && (
        <div style={{marginBottom:12}}>
          <div style={{display:"flex",gap:6}}>
            <button onClick={()=>set("tipo","alumno")} style={opt(!part)}>Alumno</button>
            <button onClick={()=>set("tipo","participante")} style={opt(part)}>Participante pretemporada</button>
          </div>
          {part && <div style={{fontSize:11,color:B.textSub,marginTop:6,lineHeight:1.4}}>Hace la pretemporada sin ser alumno: tiene PIN para ver sus resultados, pero no paquete de clases. Si después se hace alumno, lo convertís desde su ficha.</div>}
        </div>
      )}
      <label style={lbl}>Nombre</label>
      <input style={inp} value={f.nombre} onChange={e=>set("nombre",e.target.value)} placeholder="Nombre y apellido"/>
      <label style={lbl}>PIN (4 dígitos)</label>
      <input style={inp} value={f.pin} onChange={e=>set("pin",e.target.value)} inputMode="numeric" maxLength={4} placeholder="1234"/>
      {!part && <>
        <label style={lbl}>Plan</label>
        <select style={inp} value={f.plan} onChange={e=>set("plan",e.target.value)}>
          {planOpts.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <label style={lbl}>Clases abonadas</label>
        <input style={inp} type="number" inputMode="numeric" value={f.abonadas} onChange={e=>set("abonadas",e.target.value)} placeholder="0"/>
      </>}
      <label style={lbl}>Email (opcional)</label>
      <input style={inp} value={f.email} onChange={e=>set("email",e.target.value)} placeholder="—"/>
      <label style={lbl}>Teléfono (opcional)</label>
      <input style={inp} value={f.tel} onChange={e=>set("tel",e.target.value)} placeholder="—"/>
      {error && <div style={{fontSize:12,color:"#f87171",marginBottom:8}}>{error}</div>}
      <button onClick={()=>onGuardar(f)} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Guardar</button>
      <button onClick={onCancelar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cancelar</button>
    </div>
  )
}

// ─── Evaluación trimestral (formulario) ───────────────────────────────────────
function EvalForm({ s, temas = [], inicial, esPrimera, onGuardar, onCancelar }) {
  const [f, setF] = useState(() => inicial ? {
    fecha: inicial.fecha, tipo: inicial.tipo || "trimestral",
    desplaz: Object.fromEntries(TESTS_DESPLAZ.map(t => {
      const d = (inicial.desplaz || {})[t.id] || {}
      return [t.id, { nivel: d.nivel || 0, tiempos: [0,1,2].map(i => d.tiempos && d.tiempos[i] != null ? String(d.tiempos[i]).replace(".", ",") : "") }]
    })),
    aciertos: Object.fromEntries(TESTS_ACIERTO.map(t => {
      const d = (inicial.aciertos || {})[t.id] || {}
      return [t.id, Object.fromEntries(INTENSIDADES.map(i => [i.id, d[i.id] != null ? String(d[i.id]) : ""]))]
    })),
    golpes: JSON.parse(JSON.stringify(inicial.golpes || {})), extras: { ...(inicial.extras || {}) },
    fortalezas: inicial.fortalezas || "", mejorar: inicial.mejorar || "", objetivos: inicial.objetivos || "",
  } : {
    fecha: hoyISO(), tipo: esPrimera ? "inicial" : "trimestral",
    desplaz: Object.fromEntries(TESTS_DESPLAZ.map(t => [t.id, { nivel: 0, tiempos: ["","",""] }])),
    aciertos: Object.fromEntries(TESTS_ACIERTO.map(t => [t.id, { neutral: "", ofensivo: "" }])),
    golpes: {}, extras: {},
    fortalezas: "", mejorar: "", objetivos: "",
  })
  const [golpeAbierto, setGolpeAbierto] = useState(null)
  // Tocar la misma categoría otra vez la deja vacía (no observado)
  const setCat = (g, q, v) => setF(p => {
    const cur = (p.golpes[g] || {})[q]
    return { ...p, golpes: { ...p.golpes, [g]: { ...(p.golpes[g] || {}), [q]: cur === v ? null : v } } }
  })
  const setExtra = (k, v) => setF(p => ({ ...p, extras: { ...p.extras, [k]: p.extras[k] === v ? v - 1 : v } }))
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  const setTest = (id, patch) => setF(p => ({ ...p, desplaz: { ...p.desplaz, [id]: { ...p.desplaz[id], ...patch } } }))
  const setTiempo = (id, i, v) => setF(p => {
    const tiempos = [...p.desplaz[id].tiempos]; tiempos[i] = v
    return { ...p, desplaz: { ...p.desplaz, [id]: { ...p.desplaz[id], tiempos } } }
  })
  const setAcierto = (id, int, v) => setF(p => ({ ...p, aciertos: { ...p.aciertos, [id]: { ...p.aciertos[id], [int]: v.replace(/[^0-9]/g, "").slice(0, 2) } } }))
  // Aciertos: entero de 0 a 20; cualquier otra cosa queda sin cargar
  const entAcierto = (v) => { if (v === "" || v == null) return null; const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= BOLAS_ACIERTO ? n : null }
  const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null }
  // La foto del mapa se toma al crear; si se edita una evaluación vieja, se respeta su foto original
  const pctFoto = inicial ? (inicial.pct ?? 0) : progresoTotal(s.habilidades || {}, temas).pct

  const guardar = () => {
    const desplaz = Object.fromEntries(TESTS_DESPLAZ.map(t => [t.id, {
      nivel: f.desplaz[t.id].nivel || 0,
      tiempos: f.desplaz[t.id].tiempos.map(num),
    }]))
    onGuardar({
      id: inicial ? inicial.id : genId(),
      fecha: f.fecha || hoyISO(),
      tipo: f.tipo,
      habilidades: inicial ? (inicial.habilidades || {}) : { ...(s.habilidades || {}) },
      pct: pctFoto,
      desplaz,
      aciertos: Object.fromEntries(TESTS_ACIERTO.map(t => [t.id, Object.fromEntries(INTENSIDADES.map(i => [i.id, entAcierto(f.aciertos[t.id][i.id])]))])),
      golpes: Object.fromEntries(GOLPES_CAT.map(g => [g.id, Object.fromEntries(CUANTIFICADORES.map(q => [q.id, (f.golpes[g.id] || {})[q.id] ?? null]))])),
      extras: Object.fromEntries(PARAMS_EXTRA.map(p => [p.id, f.extras[p.id] || 0])),
      fortalezas: f.fortalezas.trim(), mejorar: f.mejorar.trim(), objetivos: f.objetivos.trim(),
    })
  }

  const lbl = {fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1,margin:"14px 0 6px"}
  const area = {width:"100%",padding:"9px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none",resize:"vertical",fontFamily:"inherit"}
  return (
    <div>
      <div style={{fontSize:15,fontWeight:700,color:B.gold}}>{inicial ? "Editar evaluación" : "Nueva evaluación"}</div>
      <div style={{fontSize:12,color:B.textSub,marginBottom:6}}>{s.nombre}</div>

      <div style={lbl}>Fecha</div>
      <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <input type="date" value={f.fecha} onChange={e=>set("fecha", e.target.value)}
          style={{padding:"8px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none",colorScheme:"dark"}}/>
        <span style={{fontSize:12,color:B.gold,fontWeight:600}}>{periodoEval(f.fecha)}</span>
      </div>

      <div style={lbl}>Tipo</div>
      <div style={{display:"flex",gap:6}}>
        {[["inicial","Inicial"],["trimestral","Trimestral"]].map(([v,l]) => {
          const on = f.tipo === v
          return <button key={v} onClick={()=>set("tipo", v)}
            style={{padding:"7px 14px",borderRadius:8,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:"transparent",color:on?B.gold:B.textSub,fontSize:12,fontWeight:on?700:400,cursor:"pointer"}}>{l}</button>
        })}
      </div>

      <div style={{marginTop:14,background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"9px 12px",fontSize:12,color:B.textSub}}>
        📸 {inicial ? "Mapa de habilidades guardado en esta evaluación" : "Se guarda el mapa de habilidades de hoy"}: <b style={{color:B.gold}}>{pctFoto}%</b>
      </div>

      <div style={lbl}>Golpes · categorización F.A.P.</div>
      <div style={{fontSize:11,color:B.textSub,marginBottom:8,lineHeight:1.4}}>Elegí la categoría de cada cuantificador (7ª a 2ª). Al elegir aparece la descripción del manual para comparar con lo que ves. Si no lo pudiste observar, dejalo vacío.</div>
      {GOLPES_CAT.map(g => {
        const vals = f.golpes[g.id] || {}
        const prom = promCat(Object.values(vals))
        const open = golpeAbierto === g.id
        return (
          <div key={g.id} style={{background:B.bg,border:`1px solid ${open?B.goldBorder:B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:8}}>
            <button onClick={()=>setGolpeAbierto(open ? null : g.id)}
              style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",padding:0,cursor:"pointer",textAlign:"left"}}>
              <span style={{fontSize:13,color:B.text,fontWeight:600}}>{g.nombre}</span>
              <span style={{fontSize:13,color:prom!=null?B.gold:B.textMuted,fontWeight:700}}>{fmtCat(prom)} {open?"▾":"▸"}</span>
            </button>
            {open && CUANTIFICADORES.map(q => {
              const v = vals[q.id]
              const desc = v ? ((MANUAL_CAT[g.id] || {})[v] || {})[q.id] : null
              return (
                <div key={q.id} style={{marginTop:10}}>
                  <div style={{fontSize:11,color:B.textSub,marginBottom:5}}>{q.id === "factor" ? `Factor específico: ${g.factor}` : q.nombre}</div>
                  <div style={{display:"flex",gap:4}}>
                    {CATEGORIAS.map(c => {
                      const on = v === c
                      return <button key={c} onClick={()=>setCat(g.id, q.id, c)}
                        style={{flex:1,height:32,borderRadius:6,cursor:"pointer",border:`1px solid ${on?B.gold:B.border}`,background:on?B.gold:"transparent",color:on?B.bgDark:B.textSub,fontSize:12,fontWeight:700}}>{c}ª</button>
                    })}
                  </div>
                  {desc && <div style={{fontSize:11,color:B.textSub,marginTop:5,lineHeight:1.45,background:B.bgCard,borderRadius:6,padding:"6px 8px"}}>{desc}</div>}
                </div>
              )
            })}
          </div>
        )
      })}
      <div style={{fontSize:12,color:B.text,fontWeight:600,textAlign:"right",marginBottom:4}}>
        Categoría general: <span style={{color:B.gold}}>{fmtCat(catGeneral({ golpes: f.golpes }))}</span>
      </div>

      <div style={lbl}>Desplazamientos</div>
      <div style={{fontSize:11,color:B.textSub,marginBottom:8,lineHeight:1.4}}>{PROTOCOLO_TESTS}</div>
      {TESTS_DESPLAZ.map(t => {
        const d = f.desplaz[t.id]
        const prom = promedioTiempos(d.tiempos.map(num))
        return (
          <div key={t.id} style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
              <div style={{minWidth:0}}>
                <div style={{fontSize:13,color:B.text,fontWeight:600}}>{t.nombre}</div>
                <div style={{fontSize:10,color:B.textSub}}>{t.recorrido}</div>
              </div>
              <div style={{display:"flex",gap:4}}>
                {[1,2,3,4].map(lvl => {
                  const on = d.nivel >= lvl
                  return <button key={lvl} title={NIVELES_CORTO[lvl-1]} onClick={()=>setTest(t.id, { nivel: d.nivel===lvl ? lvl-1 : lvl })}
                    style={{width:26,height:26,borderRadius:6,cursor:"pointer",border:`1px solid ${on?B.gold:B.border}`,background:on?B.gold:"transparent",color:on?B.bgDark:B.textSub,fontSize:10,fontWeight:700}}>{lvl}</button>
                })}
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:8}}>
              {[0,1,2].map(i => (
                <input key={i} value={d.tiempos[i]} onChange={e=>setTiempo(t.id, i, e.target.value)}
                  inputMode="decimal" placeholder={`R${i+1}`}
                  style={{width:62,padding:"8px 6px",textAlign:"center",background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:7,color:B.text,fontSize:14,outline:"none"}}/>
              ))}
              <span style={{marginLeft:"auto",fontSize:12,color:prom!=null?B.gold:B.textMuted,fontWeight:700}}>Prom. {fmtSeg(prom)}</span>
            </div>
          </div>
        )
      })}

      <div style={lbl}>Tests de acierto</div>
      <div style={{fontSize:11,color:B.textSub,marginBottom:8,lineHeight:1.4}}>{PROTOCOLO_ACIERTO}</div>
      {TESTS_ACIERTO.map(t => {
        const d = f.aciertos[t.id]
        const vals = Object.fromEntries(INTENSIDADES.map(i => [i.id, entAcierto(d[i.id])]))
        const total = pctAciertoTotal(vals)
        return (
          <div key={t.id} style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
              <div style={{minWidth:0}}>
                <div style={{fontSize:13,color:B.text,fontWeight:600}}>{t.nombre}</div>
                <div style={{fontSize:10,color:B.textSub}}>{t.criterio}</div>
              </div>
              <span style={{fontSize:12,color:total!=null?B.gold:B.textMuted,fontWeight:700,whiteSpace:"nowrap"}}>Total {fmtPct(total)}</span>
            </div>
            <div style={{display:"flex",gap:10,marginTop:8}}>
              {INTENSIDADES.map(i => {
                const malo = d[i.id] !== "" && vals[i.id] == null
                return (
                  <div key={i.id} style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:10,color:B.textSub,marginBottom:4}}>{i.nombre}</div>
                    <div style={{display:"flex",alignItems:"center",gap:5}}>
                      <input value={d[i.id]} onChange={e=>setAcierto(t.id, i.id, e.target.value)} inputMode="numeric" placeholder="—"
                        style={{width:48,padding:"8px 6px",textAlign:"center",background:B.bgCard,border:`1px solid ${malo?"#f87171":B.border}`,borderRadius:7,color:B.text,fontSize:14,outline:"none"}}/>
                      <span style={{fontSize:11,color:B.textSub}}>/{BOLAS_ACIERTO}</span>
                      <span style={{marginLeft:"auto",fontSize:12,color:malo?"#f87171":vals[i.id]!=null?B.text:B.textMuted,fontWeight:600}}>{malo ? `máx. ${BOLAS_ACIERTO}` : fmtPct(pctAcierto(vals[i.id]))}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      <div style={lbl}>Otros parámetros</div>
      {PARAMS_EXTRA.map(p => {
        const v = f.extras[p.id] || 0
        return (
          <div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,padding:"6px 0"}}>
            <div style={{minWidth:0}}>
              <div style={{fontSize:13,color:B.text}}>{p.nombre}</div>
              {v > 0 && <div style={{fontSize:10,color:B.gold}}>{ESCALA_EXTRA[v-1]}</div>}
            </div>
            <div style={{display:"flex",gap:4}}>
              {[1,2,3,4].map(lvl => {
                const on = v >= lvl
                return <button key={lvl} title={ESCALA_EXTRA[lvl-1]} onClick={()=>setExtra(p.id, lvl)}
                  style={{width:26,height:26,borderRadius:6,cursor:"pointer",border:`1px solid ${on?B.gold:B.border}`,background:on?B.gold:"transparent",color:on?B.bgDark:B.textSub,fontSize:10,fontWeight:700}}>{lvl}</button>
              })}
            </div>
          </div>
        )
      })}

      <div style={lbl}>Fortalezas</div>
      <textarea rows={2} value={f.fortalezas} onChange={e=>set("fortalezas", e.target.value)} placeholder="Lo que ya hace bien..." style={area}/>
      <div style={lbl}>A mejorar</div>
      <textarea rows={2} value={f.mejorar} onChange={e=>set("mejorar", e.target.value)} placeholder="Lo que más le cuesta hoy..." style={area}/>
      <div style={lbl}>Objetivos para el próximo trimestre</div>
      <textarea rows={2} value={f.objetivos} onChange={e=>set("objetivos", e.target.value)} placeholder="En qué nos vamos a enfocar..." style={area}/>

      <button onClick={guardar} style={{width:"100%",marginTop:16,padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Guardar evaluación</button>
      <button onClick={onCancelar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cancelar</button>
    </div>
  )
}

// Sección de la ficha que se pliega / despliega al tocar el título
function Plegable({ titulo, resumen, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:14}}>
      <button onClick={()=>setOpen(v=>!v)}
        style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",padding:0,cursor:"pointer",marginBottom:open?8:0}}>
        <span style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1}}>{titulo}</span>
        <span style={{fontSize:12,color:B.gold,fontWeight:700}}>{resumen} {open?"▾":"▸"}</span>
      </button>
      {open && children}
    </div>
  )
}

// Colores del historial de pretemporadas en el panel del profe
const PALETA_PRETEMP = { texto: B.text, sub: B.textSub, muted: B.textMuted, borde: B.border, acento: B.gold, acentoBorde: B.goldBorder, fondo: B.bg }

function Ficha({ s, temas = [], onSetHabilidad, onEditar, onArchivar, onBaja, onCerrar, onNuevaEval, onEditarEval, onBorrarEval, onConvertir }) {
  const part = esParticipante(s)   // participante de pretemporada: sin paquete ni asistencia
  const disp = s.abonadas - s.realizadas
  const cuenta = (m) => s.asistencia.filter(a => a.m === m).length
  const pagos = s.pagosDetalle || []
  const habil = s.habilidades || {}
  const progHab = progresoTotal(habil, temas)
  const [habOpen, setHabOpen] = useState(false)   // mapa de habilidades plegado por defecto
  // PDF de una evaluación para mandarle al alumno (en el celu abre "compartir": WhatsApp, etc.)
  const [pdfId, setPdfId] = useState(null)
  const pdfEval = async (ev, prev) => {
    if (pdfId) return
    setPdfId(ev.id)
    try {
      const profe = (COACHES[s.dueno || HEAD_UID] || {}).nombre || ""
      const blob = await generarPdfEvaluacion({ alumno: s, ev, prev, temas, profe, generado: new Date() }, `${import.meta.env.BASE_URL}lr-mark.png`)
      await entregarPdf(blob, nombreArchivoEval(s, ev), puedeCompartirArchivos() ? "compartir" : "descargar")
    } catch (e) {
      console.error("PDF evaluación:", e)
      alert("No se pudo generar el PDF. Probá de nuevo.")
    }
    setPdfId(null)
  }
  return (
    <div>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
        <div style={{width:46,height:46,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:700,color:"#fff"}}>{s.iniciales}</div>
        <div style={{flex:1}}>
          <div style={{fontSize:17,fontWeight:700,color:B.text}}>{s.nombre}</div>
          {part
            ? <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:"rgba(96,165,250,.12)",color:"#93b4f5",border:"1px solid rgba(96,165,250,.35)"}}>PARTICIPANTE PRETEMPORADA</span>
            : <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:s.estado==="OK"?B.goldBg:B.dangerBg,color:s.estado==="OK"?B.gold:"#f87171",border:`1px solid ${s.estado==="OK"?B.goldBorder:B.dangerBorder}`}}>{s.estado}</span>}
        </div>
        <button onClick={onCerrar} title="Cerrar"
          style={{width:34,height:34,flexShrink:0,borderRadius:"50%",border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:15,cursor:"pointer"}}>✕</button>
      </div>

      {!part && <div style={{display:"flex",gap:8,marginBottom:14}}>
        {[{n:s.abonadas,l:"Abonadas"},{n:s.realizadas,l:"Realizadas"},{n:disp,l:"Disponibles"}].map(({n,l})=>(
          <div key={l} style={{flex:1,background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 6px",textAlign:"center"}}>
            <div style={{fontSize:20,fontWeight:700,color:l==="Disponibles"?(disp<=2?"#fbbf24":B.gold):B.text}}>{n}</div>
            <div style={{fontSize:9,color:B.textSub,textTransform:"uppercase",letterSpacing:1,marginTop:2}}>{l}</div>
          </div>
        ))}
      </div>}

      <div style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:10,fontSize:12,color:B.textSub}}>
        {!part && <div style={{marginBottom:4}}>📋 Plan: <span style={{color:B.text}}>{s.plan}</span></div>}
        <div style={{marginBottom:4}}>🔑 PIN: <span style={{color:B.text}}>{s.pin}</span></div>
        {s.email && <div style={{marginBottom:4}}>📧 {s.email}</div>}
        {s.tel && <div>📱 {s.tel}</div>}
      </div>

      {!part && <div style={{display:"flex",gap:6,marginBottom:10}}>
        {["P","I","X","R"].map(k=>{const st=AT[k];return(
          <div key={k} style={{flex:1,background:st.bg,border:`1px solid ${st.border}`,borderRadius:8,padding:"8px 4px",textAlign:"center"}}>
            <div style={{fontSize:16,fontWeight:700,color:st.text}}>{cuenta(k)}</div>
            <div style={{fontSize:8,color:st.text,opacity:0.8,textTransform:"uppercase"}}>{st.label}</div>
          </div>
        )})}
      </div>}

      {pagos.length>0 && (
        <Plegable titulo="Paquetes / Pagos"
          resumen={`${pagos.length} · últ. ${fmtFechaCorta(pagos.map(p=>p.fecha||"").sort().slice(-1)[0])}`}>
          {pagos.map((pg,i)=>(
            <div key={pg.id||i} style={{paddingBottom:7,marginBottom:7,borderBottom:i<pagos.length-1?`1px solid ${B.border}`:"none"}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13}}>
                <span style={{color:B.text,fontWeight:600}}>{fmtFechaCorta(pg.fecha)}</span>
                <span style={{color:B.gold,fontWeight:700}}>{fmtFull(pg.monto)}</span>
              </div>
              <div style={{fontSize:11,color:B.textSub,marginTop:2}}>
                {pg.concepto==="pretemporada" ? "Pretemporada" : pg.clases!=null ? `${pg.clases} clase${pg.clases===1?"":"s"}` : "clases no especificadas"}{pg.mes?` · ${pg.mes} ${anioPago(pg)}`:""}
              </div>
            </div>
          ))}
        </Plegable>
      )}

      {!part && <Plegable titulo="Historial de asistencias" resumen={`${s.asistencia.length} registro${s.asistencia.length===1?"":"s"}`}>
        {s.asistencia.length===0 && <div style={{fontSize:12,color:B.textMuted}}>Sin registros aún.</div>}
        <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:180,overflowY:"auto"}}>
          {[...s.asistencia].reverse().map(({f,m},i)=>{const st=AT[m];return(
            <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 8px",borderRadius:7,background:st?`${st.bg}88`:B.bgCard,border:`1px solid ${st?st.border+"55":B.border}`}}>
              <span style={{fontSize:12,color:B.text}}>{diaCorto(f)} {f}</span>
              <span style={{fontSize:11,color:st?st.text:B.textMuted,fontWeight:600}}>{st?st.label:"—"}</span>
            </div>
          )})}
        </div>
      </Plegable>}
      {/* Pretemporadas (alumnos y participantes) */}
      {(s.pretemporadas || []).length > 0 && (
        <Plegable titulo="Pretemporadas" resumen={resumenPretemp(s.pretemporadas)}>
          <Pretemporadas lista={s.pretemporadas} c={PALETA_PRETEMP}/>
        </Plegable>
      )}
      {/* Evaluaciones trimestrales */}
      {onNuevaEval && !part && (() => {
        const evs = [...(s.evaluaciones || [])].sort((a,b) => String(a.fecha||"").localeCompare(String(b.fecha||"")))
        const ult = evs[evs.length-1]
        return (
          <Plegable titulo="Evaluaciones" resumen={evs.length ? `${evs.length} · últ. ${fmtFechaCorta(ult.fecha)}` : "ninguna"}>
            <button onClick={onNuevaEval}
              style={{width:"100%",padding:"9px",borderRadius:8,border:`1px solid ${B.goldBorder}`,background:B.goldBg,color:B.gold,fontSize:13,fontWeight:700,cursor:"pointer",marginBottom:evs.length?10:0}}>
              + Nueva evaluación
            </button>
            {[...evs].reverse().map(ev => {
              const i = evs.findIndex(x => x.id === ev.id)
              const c = compararEval(ev, i > 0 ? evs[i-1] : null, temas)
              return (
                <div key={ev.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderTop:`1px solid ${B.border}`}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,color:B.text,fontWeight:600}}>{periodoEval(ev.fecha)}{ev.tipo==="inicial" ? " · Inicial" : ""}</div>
                    <div style={{fontSize:11,color:B.textSub}}>
                      {fmtFechaCorta(ev.fecha)} · {ev.pct}%
                      {c.deltaPct != null && <span style={{color:c.deltaPct>0?"#4ade80":c.deltaPct<0?"#f87171":B.textSub,fontWeight:700}}> ({c.deltaPct>0?"+":""}{c.deltaPct})</span>}
                      {c.catGen != null && <> · Cat. {fmtCat(c.catGen)}</>}
                      {c.deltaCat != null && <span style={{color:c.deltaCat<0?"#4ade80":c.deltaCat>0?"#f87171":B.textSub,fontWeight:700}}> ({c.deltaCat>0?"+":""}{String(c.deltaCat).replace(".",",")})</span>}
                    </div>
                  </div>
                  <button onClick={()=>pdfEval(ev, i > 0 ? evs[i-1] : null)} disabled={!!pdfId} title="PDF para el alumno"
                    style={{padding:"5px 9px",borderRadius:7,border:`1px solid ${B.goldBorder}`,background:B.goldBg,color:B.gold,fontSize:11,fontWeight:700,cursor:pdfId?"default":"pointer",opacity:pdfId&&pdfId!==ev.id?0.5:1}}>{pdfId===ev.id ? "…" : "PDF"}</button>
                  <button onClick={()=>onEditarEval(ev)} style={{padding:"5px 10px",borderRadius:7,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:11,cursor:"pointer"}}>Editar</button>
                  <button onClick={()=>onBorrarEval(ev)} style={{background:"transparent",border:"none",color:B.textMuted,cursor:"pointer",fontSize:14}}>🗑</button>
                </div>
              )
            })}
          </Plegable>
        )
      })()}

      {/* Mapa de habilidades: al final, plegado (se abre al tocar) */}
      {temas.length>0 && onSetHabilidad && (() => {
        const Pips = ({ skillId }) => {
          const niv = habil[skillId] || 0
          return (
            <div style={{display:"flex",gap:4}}>
              {[1,2,3,4].map(lvl => {
                const on = niv>=lvl
                return <button key={lvl} title={NIVELES_CORTO[lvl-1]}
                  onClick={()=>onSetHabilidad(s.id, skillId, niv===lvl?lvl-1:lvl)}
                  style={{width:22,height:22,borderRadius:6,cursor:"pointer",border:`1px solid ${on?B.gold:B.border}`,background:on?B.gold:"transparent",color:on?B.bgDark:B.textSub,fontSize:9,fontWeight:700}}>{lvl}</button>
              })}
            </div>
          )
        }
        return (
          <div style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px",marginBottom:14}}>
            <button onClick={()=>setHabOpen(v=>!v)}
              style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",padding:0,cursor:"pointer",marginBottom:habOpen?8:0}}>
              <span style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1}}>Mapa de habilidades</span>
              <span style={{fontSize:12,color:B.gold,fontWeight:700}}>{progHab.pct}% {habOpen?"▾":"▸"}</span>
            </button>
            {habOpen && (<>
            {temas.map(t => (
              <div key={t.id} style={{marginBottom:6}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"3px 0"}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,color:B.text,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.nombre}</div>
                    {(habil[t.id]||0)>0 && <div style={{fontSize:10,color:B.gold,marginTop:1}}>{NIVELES[(habil[t.id])-1]}</div>}
                  </div>
                  <Pips skillId={t.id}/>
                </div>
                {(t.subs||[]).map(sub => (
                  <div key={sub.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"3px 0 3px 12px"}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:11,color:B.textSub,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>› {sub.nombre}</div>
                      {(habil[sub.id]||0)>0 && <div style={{fontSize:9,color:B.gold,marginTop:1}}>{NIVELES[(habil[sub.id])-1]}</div>}
                    </div>
                    <Pips skillId={sub.id}/>
                  </div>
                ))}
              </div>
            ))}
            <div style={{fontSize:9,color:B.textMuted,marginTop:8}}>1 Intro · 2 Dominio · 3 Perf · 4 Máster · tocá para subir o bajar</div>
            </>)}
          </div>
        )
      })()}

      {part && onConvertir && (
        <button onClick={onConvertir} style={{width:"100%",marginBottom:8,padding:"11px",borderRadius:9,border:`1px solid ${B.goldBorder}`,background:B.goldBg,color:B.gold,fontSize:14,fontWeight:700,cursor:"pointer"}}>Se hizo alumno · convertir</button>
      )}
      <button onClick={onEditar} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Editar</button>
      <button onClick={onArchivar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:B.bgCard,color:B.textSub,fontSize:13,fontWeight:600,cursor:"pointer"}}>{s.archivado ? "Desarchivar (volvió)" : "Archivar (dejó de venir)"}</button>
      <button onClick={onBaja} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.dangerBorder}`,background:B.dangerBg,color:"#f87171",fontSize:13,fontWeight:600,cursor:"pointer"}}>Dar de baja</button>
      <button onClick={onCerrar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cerrar</button>
    </div>
  )
}

function AdminAlumnos({ students, temas = [], onAdd, onUpdate, onDelete, onSetHabilidad, onSaveEvaluaciones, planNames = [], showDueno = false, duenoNombre = () => "" }) {
  const [search, setSearch]   = useState("")
  const [filter, setFilter]   = useState("Vigentes")
  const [selId, setSelId]     = useState(null)
  const [editing, setEditing] = useState(false)
  const [adding, setAdding]   = useState(false)
  const [err, setErr]         = useState("")
  const [evalEdit, setEvalEdit] = useState(null)   // null | "nueva" | evaluación a editar

  const filtered = useMemo(() => students.filter(s => {
    if (!s.nombre.toLowerCase().includes(search.toLowerCase())) return false
    if (filter === "Archivados") return s.archivado
    if (s.archivado) return false
    if (filter === "Participantes") return esParticipante(s)
    if (esParticipante(s)) return false
    if (filter === "OK")      return s.estado === "OK"
    if (filter === "Vencido") return s.estado === "VENCIDO"
    return true // Vigentes
  }), [students, search, filter])

  const nVig = students.filter(s => !s.archivado && !esParticipante(s)).length
  const nArch = students.filter(s => s.archivado).length
  const nPart = students.filter(s => !s.archivado && esParticipante(s)).length

  const sel = students.find(s => s.id === selId) || null

  const cerrarTodo = () => { setSelId(null); setEditing(false); setAdding(false); setErr(""); setEvalEdit(null) }

  // Botón atrás del celu: desde "Editar" vuelve a la ficha; desde la ficha la cierra
  useBackClose(!!(sel || adding), cerrarTodo)
  useBackClose(!!(sel && editing), () => setEditing(false))
  useBackClose(!!(sel && evalEdit), () => setEvalEdit(null))

  const guardarEval = (ev) => {
    const lista = sel.evaluaciones || []
    const next = lista.some(x => x.id === ev.id) ? lista.map(x => x.id === ev.id ? ev : x) : [...lista, ev]
    onSaveEvaluaciones(sel.id, next)
    setEvalEdit(null)
  }
  const borrarEval = (ev) => {
    if (window.confirm(`¿Borrar la evaluación del ${fmtFechaCorta(ev.fecha)}? No se puede deshacer.`))
      onSaveEvaluaciones(sel.id, (sel.evaluaciones || []).filter(x => x.id !== ev.id))
  }

  const guardarNuevo = async (f) => {
    const r = await onAdd(f)
    if (r && r.ok) cerrarTodo(); else setErr((r && r.msg) || "Error")
  }
  const guardarEdit = (f) => {
    const nombre = (f.nombre || "").trim() || sel.nombre
    onUpdate(selId, st => ({
      ...st,
      nombre,
      iniciales: nombre.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase(),
      pin: f.pin, plan: f.plan, abonadas: Number(f.abonadas)||0,
      email: f.email, tel: f.tel,
    }))
    setEditing(false)
  }
  const convertir = () => {
    if (sel && window.confirm(`¿${sel.nombre} se hizo alumno? Pasa a la lista de alumnos con su historial de pretemporada. Después cargale el paquete en Pagos.`)) {
      onUpdate(sel.id, st => ({ ...st, tipo: "alumno", plan: st.plan === "—" ? "8 Clases" : st.plan }))
    }
  }
  const archivar = () => {
    if (sel) { onUpdate(sel.id, st => ({ ...st, archivado: !st.archivado })); cerrarTodo() }
  }
  const darDeBaja = () => {
    if (sel && window.confirm(`¿Dar de baja a ${sel.nombre}? Se borran todos sus datos y no se puede deshacer.`)) {
      onDelete(sel.id); cerrarTodo()
    }
  }

  return (
    <div style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,flexWrap:"wrap",gap:10}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Alumnos</h1>
          <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>{nVig} vigentes{nPart ? ` · ${nPart} participantes` : ""} · {nArch} archivados · tocá uno para ver su ficha</p>
        </div>
        <button onClick={()=>{ setAdding(true); setErr("") }}
          style={{padding:"9px 16px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
          + Agregar
        </button>
      </div>
      <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Buscar..."
          style={{flex:"1 1 150px",padding:"8px 12px",background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}/>
        {["Vigentes","OK","Vencido", ...(nPart ? ["Participantes"] : []), "Archivados"].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{padding:"7px 12px",borderRadius:8,border:`1px solid ${filter===f?B.gold:B.border}`,background:filter===f?B.goldBg:B.bgCard,color:filter===f?B.gold:B.textSub,cursor:"pointer",fontSize:12,fontWeight:filter===f?600:400}}>
            {f}
          </button>
        ))}
      </div>
      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${B.border}`}}>
              {["Alumno","Estado","Abonadas","Realizadas","Dif.","Plan"].map(h => (
                <th key={h} style={{padding:"10px 12px",textAlign:"left",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((s,i) => {
              const diff = s.abonadas - s.realizadas
              return (
                <tr key={s.id} onClick={()=>{ setSelId(s.id); setEditing(false) }}
                  style={{borderBottom:i<filtered.length-1?`1px solid ${B.border}`:"none",cursor:"pointer"}}
                  onMouseEnter={e=>e.currentTarget.style.background=B.bg}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{padding:"10px 12px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{width:28,height:28,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:B.gold,border:`1px solid ${B.border}`}}>{s.iniciales}</div>
                      <div style={{minWidth:0}}>
                        <div style={{fontSize:12,color:B.text,fontWeight:500}}>{s.nombre}</div>
                        {temas.length>0 && (() => {
                          const pct = progresoTotal(s.habilidades || {}, temas).pct
                          return (
                            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
                              <div style={{width:60,height:4,borderRadius:2,background:B.border,overflow:"hidden"}}>
                                <div style={{width:`${pct}%`,height:"100%",background:B.gold}}/>
                              </div>
                              <span style={{fontSize:10,color:pct>0?B.gold:B.textMuted,fontWeight:600}}>{pct}%</span>
                            </div>
                          )
                        })()}
                      </div>
                      {showDueno && <span style={{fontSize:8,fontWeight:700,textTransform:"uppercase",letterSpacing:.5,padding:"2px 7px",borderRadius:12,background:"rgba(96,165,250,.12)",border:"1px solid rgba(96,165,250,.35)",color:"#93b4f5",whiteSpace:"nowrap"}}>{duenoNombre(s.dueno)}</span>}
                    </div>
                  </td>
                  <td style={{padding:"10px 12px"}}>
                    {esParticipante(s)
                      ? <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:"rgba(96,165,250,.12)",color:"#93b4f5",border:"1px solid rgba(96,165,250,.35)"}}>PRETEMP.</span>
                      : <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:s.estado==="OK"?B.goldBg:B.dangerBg,color:s.estado==="OK"?B.gold:"#f87171",border:`1px solid ${s.estado==="OK"?B.goldBorder:B.dangerBorder}`}}>{s.estado}</span>}
                  </td>
                  <td style={{padding:"10px 12px",fontSize:12,color:B.text}}>{s.abonadas}</td>
                  <td style={{padding:"10px 12px",fontSize:12,color:B.text}}>{s.realizadas}</td>
                  <td style={{padding:"10px 12px"}}>
                    <span style={{fontSize:12,fontWeight:600,color:diff>0?B.gold:diff<0?"#f87171":B.textSub}}>{diff>0?`+${diff}`:diff}</span>
                  </td>
                  <td style={{padding:"10px 12px",fontSize:11,color:B.textSub}}>{s.plan}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {(sel || adding) && (
        <div onClick={cerrarTodo}
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:22,width:"100%",maxWidth:380,maxHeight:"88vh",overflowY:"auto"}}>
            {adding && (
              <AlumnoForm inicial={{ ...VACIO, tipo: filter === "Participantes" ? "participante" : "alumno" }} elegirTipo error={err} planOpts={planNames}
                onGuardar={guardarNuevo} onCancelar={cerrarTodo}/>
            )}
            {sel && editing && (
              <AlumnoForm titulo={esParticipante(sel) ? "Editar participante" : "Editar alumno"} planOpts={planNames}
                inicial={{nombre:sel.nombre,pin:sel.pin,plan:sel.plan,abonadas:String(sel.abonadas),email:sel.email||"",tel:sel.tel||"",tipo:sel.tipo||"alumno"}}
                onGuardar={guardarEdit} onCancelar={()=>setEditing(false)}/>
            )}
            {sel && !editing && evalEdit && (
              <EvalForm s={sel} temas={temas} inicial={evalEdit === "nueva" ? null : evalEdit}
                esPrimera={(sel.evaluaciones || []).length === 0}
                onGuardar={guardarEval} onCancelar={()=>setEvalEdit(null)}/>
            )}
            {sel && !editing && !evalEdit && (
              <Ficha s={sel} temas={temas} onSetHabilidad={onSetHabilidad} onEditar={()=>setEditing(true)} onArchivar={archivar} onBaja={darDeBaja} onCerrar={cerrarTodo} onConvertir={convertir}
                onNuevaEval={onSaveEvaluaciones ? ()=>setEvalEdit("nueva") : null} onEditarEval={(ev)=>setEvalEdit(ev)} onBorrarEval={borrarEval}/>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Agenda (editable) ────────────────────────────────────────────────────────
const toMin = (h) => { const [hh, mm] = String(h).split(":").map(Number); return hh*60 + (mm||0) }

function AdminAgenda({ schedule, students, onSave, numCanchas = 6 }) {
  const [sel, setSel]           = useState(null)   // {dia, hora} celda en edición
  const [nuevaHora, setNuevaHora] = useState("")
  const [qPicker, setQPicker]   = useState("")
  const [copiado, setCopiado]   = useState(false)
  useBackClose(!!sel, () => setSel(null))

  const horas = [...(schedule.horas || [])].sort((a,b) => toMin(a) - toMin(b))
  const asign = schedule.asign || {}
  const activos = students.filter(s => !s.archivado)  // OK y vencidos; solo se ocultan los archivados
  const keyOf = (dia, hora) => `${dia}|${hora}`
  const tipos = schedule.tipos || {}
  const capDe = (k) => CAP_TIPO[tipos[k]] || 0
  // Cancha habitual de cada turno (se usa por defecto en Asistencia y en el reporte de cancha)
  const canchas = schedule.canchas || {}
  const setCanchaHabitual = (dia, hora, valor) => {
    const k = keyOf(dia, hora)
    const next = { ...canchas }
    if (valor) next[k] = valor; else delete next[k]
    onSave({ ...schedule, canchas: next })
  }
  const setTipo = (dia, hora, tipo) => {
    const k = keyOf(dia, hora)
    const next = { ...tipos }
    if (tipo) next[k] = tipo; else delete next[k]
    onSave({ ...schedule, tipos: next })
  }

  const toggle = (dia, hora, nombre) => {
    const k = keyOf(dia, hora)
    const cur = asign[k] || []
    const next = cur.includes(nombre) ? cur.filter(n => n !== nombre) : [...cur, nombre]
    const nextAsign = { ...asign }
    if (next.length === 0) delete nextAsign[k]; else nextAsign[k] = next
    onSave({ ...schedule, asign: nextAsign })
  }

  const addHora = () => {
    const h = nuevaHora.trim()
    if (!h || horas.includes(h)) { setNuevaHora(""); return }
    onSave({ ...schedule, horas: [...horas, h] })
    setNuevaHora("")
  }

  const removeHora = (h) => {
    if (!window.confirm(`¿Eliminar el horario ${h} y sus asignaciones?`)) return
    const nextAsign = { ...asign }
    const nextTipos = { ...tipos }
    const nextCanchas = { ...canchas }
    DIAS_LABEL.forEach(d => { delete nextAsign[keyOf(d, h)]; delete nextTipos[keyOf(d, h)]; delete nextCanchas[keyOf(d, h)] })
    onSave({ ...schedule, horas: horas.filter(x => x !== h), asign: nextAsign, tipos: nextTipos, canchas: nextCanchas })
  }

  const copiarDisponibles = () => {
    const LBL = { individual: "Individual", pareja: "Dual", grupal: "Grupal" }
    const lineas = []
    DIAS_LABEL.forEach(dia => {
      const libresDia = []
      horas.forEach(h => {
        const k = keyOf(dia, h)
        if (!tipos[k]) return
        const libres = capDe(k) - (asign[k] || []).length
        if (libres > 0) libresDia.push(`${h} · ${LBL[tipos[k]] || tipos[k]} (${libres} libre${libres===1?"":"s"})`)
      })
      if (libresDia.length) lineas.push(`*${dia}*: ${libresDia.join(", ")}`)
    })
    const texto = lineas.length
      ? `🎾 *Horarios disponibles* 🎾\n\n${lineas.join("\n")}`
      : "Por ahora no hay horarios disponibles."
    try {
      navigator.clipboard.writeText(texto)
      setCopiado(true); setTimeout(() => setCopiado(false), 2000)
    } catch (e) {
      window.prompt("Copiá el texto:", texto)
    }
  }

  return (
    <div style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12,marginBottom:16,flexWrap:"wrap"}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Agenda semanal</h1>
          <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>Tocá una celda para elegir el tipo y asignar alumnos</p>
        </div>
        <button onClick={copiarDisponibles}
          style={{padding:"9px 14px",borderRadius:9,border:`1px solid ${B.goldBorder}`,background:copiado?B.gold:"transparent",color:copiado?B.bgDark:B.gold,fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
          {copiado ? "✓ Copiado" : "📋 Copiar horarios disponibles"}
        </button>
      </div>

      {/* Agregar horario */}
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
        <input value={nuevaHora} onChange={e=>setNuevaHora(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter") addHora() }}
          placeholder="Nuevo horario (ej 17:30)"
          style={{padding:"8px 12px",background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none",width:180}}/>
        <button onClick={addHora}
          style={{padding:"8px 14px",borderRadius:8,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
          + Agregar horario
        </button>
      </div>

      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:640}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${B.border}`}}>
              <th style={{padding:"10px 12px",textAlign:"left",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase",width:70}}>Hora</th>
              {DIAS_LABEL.map(d => (
                <th key={d} style={{padding:"10px 8px",textAlign:"center",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase"}}>{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {horas.map((h, i) => (
              <tr key={h} style={{borderBottom:i<horas.length-1?`1px solid ${B.border}`:"none"}}>
                <td style={{padding:"8px 12px",fontSize:11,color:B.textSub,whiteSpace:"nowrap"}}>
                  {h}
                  <button onClick={()=>removeHora(h)} title="Eliminar horario"
                    style={{marginLeft:6,background:"transparent",border:"none",color:B.textMuted,cursor:"pointer",fontSize:12}}>✕</button>
                </td>
                {DIAS_LABEL.map(d => {
                  const lista = asign[keyOf(d,h)] || []
                  return (
                    <td key={d} onClick={()=>{ setSel({dia:d,hora:h}); setQPicker("") }}
                      style={{padding:"6px 6px",textAlign:"center",cursor:"pointer",verticalAlign:"top",minWidth:90}}>
                      <div style={{display:"flex",flexDirection:"column",gap:3,minHeight:30}}>
                        {tipos[keyOf(d,h)] && (
                          <div style={{fontSize:8,fontWeight:700,color:lista.length>=CAP_TIPO[tipos[keyOf(d,h)]]?"#f87171":B.gold,textTransform:"uppercase",letterSpacing:0.3}}>
                            {TIPO_LABEL[tipos[keyOf(d,h)]]} {lista.length}/{CAP_TIPO[tipos[keyOf(d,h)]]}{canchas[keyOf(d,h)] ? ` · C${canchas[keyOf(d,h)]}` : ""}
                          </div>
                        )}
                        {lista.map(n => (
                          <div key={n} style={{background:avatarColor(n),borderRadius:6,padding:"3px 6px",fontSize:10,color:"#fff",fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{n}</div>
                        ))}
                        {lista.length===0 && <div style={{fontSize:14,color:B.textMuted}}>+</div>}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal selector de alumnos */}
      {sel && (
        <div onClick={()=>setSel(null)}
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:20,width:"100%",maxWidth:360,maxHeight:"80vh",display:"flex",flexDirection:"column"}}>
            <div style={{fontSize:14,fontWeight:700,color:B.gold,marginBottom:8}}>{sel.dia} · {sel.hora}</div>
            <div style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>Tipo de clase</div>
            <div style={{display:"flex",gap:6,marginBottom:8,flexWrap:"wrap"}}>
              {["individual","pareja","grupal"].map(t => {
                const on = tipos[keyOf(sel.dia,sel.hora)] === t
                return (
                  <button key={t} onClick={()=>setTipo(sel.dia,sel.hora,t)}
                    style={{padding:"6px 10px",borderRadius:7,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:B.bgCard,color:on?B.gold:B.textSub,fontSize:11,fontWeight:on?700:400,cursor:"pointer"}}>
                    {TIPO_LABEL[t]} ({CAP_TIPO[t]})
                  </button>
                )
              })}
              {tipos[keyOf(sel.dia,sel.hora)] && (
                <button onClick={()=>setTipo(sel.dia,sel.hora,null)}
                  style={{padding:"6px 10px",borderRadius:7,border:`1px solid ${B.border}`,background:"transparent",color:B.textMuted,fontSize:11,cursor:"pointer"}}>Sin tipo</button>
              )}
            </div>
            {tipos[keyOf(sel.dia,sel.hora)] && (() => {
              const cnt = (asign[keyOf(sel.dia,sel.hora)]||[]).length
              const cap = capDe(keyOf(sel.dia,sel.hora))
              return <div style={{fontSize:11,color:cnt>=cap?"#f87171":B.textSub,marginBottom:8}}>Ocupados {cnt}/{cap}{cnt>=cap?" · COMPLETO":` · ${cap-cnt} lugar(es) libre(s)`}</div>
            })()}
            <div style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>Cancha habitual</div>
            <div style={{display:"flex",gap:5,marginBottom:10,flexWrap:"wrap"}}>
              {Array.from({length:numCanchas},(_,i)=>String(i+1)).map(v => {
                const on = canchas[keyOf(sel.dia,sel.hora)] === v
                return (
                  <button key={v} onClick={()=>setCanchaHabitual(sel.dia,sel.hora,on?null:v)}
                    style={{minWidth:34,padding:"6px 8px",borderRadius:7,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:B.bgCard,color:on?B.gold:B.textSub,fontSize:12,fontWeight:on?700:400,cursor:"pointer"}}>{v}</button>
                )
              })}
            </div>
            <div style={{fontSize:11,color:B.textSub,marginBottom:10}}>Tocá un alumno para agregar o quitar</div>
            {(asign[keyOf(sel.dia,sel.hora)]||[]).length > 0 && (
              <div style={{marginBottom:12}}>
                <div style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>Asignados</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {(asign[keyOf(sel.dia,sel.hora)]||[]).map(nombre => {
                    const existe = activos.some(s => s.nombre === nombre)
                    return (
                      <span key={nombre} style={{display:"inline-flex",alignItems:"center",gap:7,padding:"5px 10px",borderRadius:16,fontSize:12,fontWeight:600,
                        border:`1px solid ${existe?B.goldBorder:B.dangerBorder}`,background:existe?B.goldBg:B.dangerBg,color:existe?B.gold:"#f87171"}}>
                        {nombre}{!existe && " · ya no existe"}
                        <button onClick={()=>toggle(sel.dia,sel.hora,nombre)}
                          style={{background:"transparent",border:"none",color:"inherit",cursor:"pointer",fontSize:14,padding:0,lineHeight:1}}>✕</button>
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
            <input value={qPicker} onChange={e=>setQPicker(e.target.value)} placeholder="🔍 Buscar alumno..."
              style={{padding:"8px 11px",marginBottom:10,background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}/>
            <div style={{overflowY:"auto",display:"flex",flexDirection:"column",gap:6}}>
              {activos.filter(s => s.nombre.toLowerCase().includes(qPicker.toLowerCase())).map(s => {
                const on = (asign[keyOf(sel.dia,sel.hora)]||[]).includes(s.nombre)
                return (
                  <button key={s.id} onClick={()=>toggle(sel.dia,sel.hora,s.nombre)}
                    style={{display:"flex",alignItems:"center",gap:9,padding:"9px 11px",borderRadius:9,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:"transparent",cursor:"pointer",textAlign:"left"}}>
                    <div style={{width:26,height:26,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#fff"}}>{s.iniciales}</div>
                    <span style={s.estado==="VENCIDO"
                      ? {fontSize:13,color:"#f87171",border:`1px solid ${B.dangerBorder}`,background:B.dangerBg,padding:"2px 8px",borderRadius:6,fontWeight:600}
                      : {flex:1,fontSize:13,color:B.text}}>{s.nombre}</span>
                    {on && <span style={{color:B.gold,fontWeight:700}}>✓</span>}
                  </button>
                )
              })}
            </div>
            <button onClick={()=>setSel(null)}
              style={{marginTop:14,padding:"10px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Ingresos ─────────────────────────────────────────────────────────────────
// Cada año arranca en cero; los anteriores quedan para consultar con el selector.
function AdminIngresos({ students, conSeed }) {
  const [anio, setAnio] = useState(anioActual())
  const anios  = aniosConDatos(students)
  const income = ingresosMensuales(students, anio, conSeed)
  const totalAnual  = income.reduce((a,m) => a+m.total, 0)
  const totalProfe  = income.reduce((a,m) => a+m.profe, 0)
  const totalCancha = income.reduce((a,m) => a+m.cancha, 0)
  const totalPretemp = income.reduce((a,m) => a+(m.pretemp||0), 0)
  const pct = (v) => totalAnual ? Math.round(v/totalAnual*100) : 0
  return (
    <div style={{padding:24}}>
      <div style={{marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
        <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Ingresos</h1>
        {anios.length > 1 && (
          <div style={{display:"flex",gap:6}}>
            {anios.map(a => (
              <button key={a} onClick={()=>setAnio(a)}
                style={{padding:"6px 12px",borderRadius:8,border:`1px solid ${anio===a?B.gold:B.border}`,background:anio===a?B.goldBg:B.bgCard,color:anio===a?B.gold:B.textSub,fontSize:12,fontWeight:anio===a?700:400,cursor:"pointer"}}>
                {a}
              </button>
            ))}
          </div>
        )}
      </div>
      {income.length === 0 && (
        <div style={{fontSize:13,color:B.textMuted,marginBottom:14}}>Todavía no hay pagos registrados en {anio}.</div>
      )}
      <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
        <StatCard label={`Total ${anio}`} value={fmt(totalAnual)} sub="acumulado"        icon="💰"/>
        <StatCard label="Clases"     value={fmt(totalProfe)}      sub={`${pct(totalProfe)}%`}  icon="🎾"/>
        {totalPretemp > 0 && <StatCard label="Pretemporada" value={fmt(totalPretemp)} sub={`${pct(totalPretemp)}%`} icon="💪" color="#93b4f5"/>}
        <StatCard label="Cancha"     value={fmt(totalCancha)}     sub={`${pct(totalCancha)}%`} icon="🏟️" color="#60a5fa"/>
        <StatCard label="Ahorro 5%"  value={fmt(totalAnual*0.05)} sub="objetivo"         icon="🐖" color="#fbbf24"/>
      </div>
      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,padding:18}}>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={income} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke={B.border}/>
            <XAxis dataKey="mes" tick={{fill:B.textSub,fontSize:11}} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={v => fmt(v)} tick={{fill:B.textSub,fontSize:9}} axisLine={false} tickLine={false}/>
            <Tooltip formatter={(v,n) => [fmtFull(v), n==="profe"?"Clases":n==="pretemp"?"Pretemporada":"Cancha"]}
              contentStyle={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:8,color:B.text}}/>
            <Bar dataKey="profe"  fill={B.gold}  radius={[4,4,0,0]} name="profe"/>
            <Bar dataKey="cancha" fill="#3b82f6" radius={[4,4,0,0]} name="cancha"/>
            {totalPretemp > 0 && <Bar dataKey="pretemp" fill="#93b4f5" radius={[4,4,0,0]} name="pretemp"/>}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ─── Planes (editable) ────────────────────────────────────────────────────────
function PlanForm({ inicial, titulo, onGuardar, onCancelar }) {
  const [f, setF] = useState(inicial)
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }))
  const inp = {width:"100%",margin:"4px 0 10px",padding:"9px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:14,outline:"none"}
  const lbl = {fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1}
  return (
    <div>
      <div style={{fontSize:15,fontWeight:700,color:B.gold,marginBottom:14}}>{titulo}</div>
      <label style={lbl}>Código (1 letra)</label>
      <input style={inp} value={f.code} maxLength={2} onChange={e=>set("code",e.target.value)} placeholder="O"/>
      <label style={lbl}>Nombre</label>
      <input style={inp} value={f.nombre} onChange={e=>set("nombre",e.target.value)} placeholder="8 Clases"/>
      <label style={lbl}>Cantidad de clases</label>
      <input style={inp} type="number" inputMode="numeric" value={f.clases} onChange={e=>set("clases",e.target.value)} placeholder="8"/>
      <label style={lbl}>Precio individual (₲)</label>
      <input style={inp} type="number" inputMode="numeric" value={f.individual} onChange={e=>set("individual",e.target.value)} placeholder="650000"/>
      <label style={lbl}>Precio pareja (₲, opcional)</label>
      <input style={inp} type="number" inputMode="numeric" value={f.pareja} onChange={e=>set("pareja",e.target.value)} placeholder="—"/>
      <label style={{display:"flex",alignItems:"center",gap:8,fontSize:13,color:B.text,margin:"4px 0 14px",cursor:"pointer"}}>
        <input type="checkbox" checked={!!f.popular} onChange={e=>set("popular",e.target.checked)} style={{width:18,height:18,accentColor:B.gold}}/>
        Destacar como POPULAR
      </label>
      <button onClick={()=>onGuardar(f)} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Guardar</button>
      <button onClick={onCancelar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cancelar</button>
    </div>
  )
}

function AdminPlanes({ planes, onSave }) {
  const lista = planes || []
  const [edit, setEdit] = useState(null)   // índice (number), "new", o null
  useBackClose(edit !== null, () => setEdit(null))

  const guardar = (f) => {
    const plan = {
      code: (f.code || "").toUpperCase().slice(0,2) || "?",
      nombre: (f.nombre || "").trim() || "Paquete",
      clases: Number(f.clases) || 0,
      individual: Number(f.individual) || 0,
      popular: !!f.popular,
    }
    if (f.pareja !== "" && f.pareja != null) plan.pareja = Number(f.pareja)
    const next = edit === "new" ? [...lista, plan] : lista.map((p,i) => i===edit ? plan : p)
    onSave(next)
    setEdit(null)
  }
  const borrar = (i) => {
    if (window.confirm(`¿Eliminar el paquete "${lista[i].nombre}"?`)) onSave(lista.filter((_,j)=>j!==i))
  }
  const inicialDe = (i) => {
    if (i === "new") return { code:"", nombre:"", clases:"", individual:"", pareja:"", popular:false }
    const p = lista[i]
    return { code:p.code||"", nombre:p.nombre||"", clases:String(p.clases||""), individual:String(p.individual||""), pareja:p.pareja!=null?String(p.pareja):"", popular:!!p.popular }
  }

  return (
    <div style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Planes</h1>
          <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>Tocá un paquete para editarlo</p>
        </div>
        <button onClick={()=>setEdit("new")}
          style={{padding:"9px 16px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
          + Nuevo paquete
        </button>
      </div>

      <div style={{display:"flex",gap:14,flexWrap:"wrap",marginBottom:20}}>
        {lista.map((p, i) => (
          <div key={i} onClick={()=>setEdit(i)} style={{flex:"1 1 160px",background:B.bgCard,border:`1px solid ${p.popular?B.gold:B.border}`,borderRadius:14,padding:20,position:"relative",cursor:"pointer"}}>
            {p.popular && (
              <div style={{position:"absolute",top:12,right:12,fontSize:9,fontWeight:700,color:B.bgDark,background:B.gold,padding:"2px 8px",borderRadius:20}}>POPULAR</div>
            )}
            <div style={{fontSize:22,fontWeight:800,color:B.gold,marginBottom:2}}>{p.code}</div>
            <div style={{fontSize:15,fontWeight:700,color:B.text,marginBottom:1}}>{p.nombre}</div>
            <div style={{fontSize:11,color:B.textSub,marginBottom:12}}>{p.clases} clase{p.clases>1?"s":""}</div>
            <div style={{borderTop:`1px solid ${B.border}`,paddingTop:12}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontSize:11,color:B.textSub}}>Individual</span>
                <span style={{fontSize:13,fontWeight:700,color:B.text}}>{fmtFull(p.individual)}</span>
              </div>
              {p.pareja != null && (
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <span style={{fontSize:11,color:B.textSub}}>Pareja</span>
                  <span style={{fontSize:13,fontWeight:700,color:B.text}}>{fmtFull(p.pareja)}</span>
                </div>
              )}
            </div>
            <button onClick={(e)=>{ e.stopPropagation(); borrar(i) }}
              style={{position:"absolute",bottom:10,right:10,background:"transparent",border:"none",color:B.textMuted,cursor:"pointer",fontSize:13}}>🗑</button>
          </div>
        ))}
        {lista.length===0 && <div style={{fontSize:13,color:B.textMuted}}>Sin paquetes. Tocá "+ Nuevo paquete".</div>}
      </div>

      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,padding:18}}>
        <div style={{fontSize:13,fontWeight:600,color:B.text,marginBottom:12}}>Tipos de asistencia</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {Object.entries(AT).map(([k,v]) => (
            <div key={k} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:9,background:v.bg,border:`1px solid ${v.border}`,flex:"1 1 120px"}}>
              <span style={{fontSize:18,fontWeight:800,color:v.text}}>{k}</span>
              <span style={{fontSize:12,color:v.text,fontWeight:500}}>{v.label}</span>
            </div>
          ))}
        </div>
      </div>

      {edit !== null && (
        <div onClick={()=>setEdit(null)}
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:22,width:"100%",maxWidth:360,maxHeight:"88vh",overflowY:"auto"}}>
            <PlanForm inicial={inicialDe(edit)} titulo={edit==="new"?"Nuevo paquete":"Editar paquete"}
              onGuardar={guardar} onCancelar={()=>setEdit(null)}/>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Detección de pantalla chica ─────────────────────────────────────────────
function useIsMobile(bp = 720) {
  const [m, setM] = useState(typeof window !== "undefined" && window.innerWidth < bp)
  useEffect(() => {
    const on = () => setM(window.innerWidth < bp)
    window.addEventListener("resize", on)
    return () => window.removeEventListener("resize", on)
  }, [bp])
  return m
}

// ─── Barra superior (celular) ─────────────────────────────────────────────────
function AdminTopNav({ coach, active, onNav, onLogout }) {
  return (
    <div style={{background:B.bgDark,borderBottom:`1px solid ${B.border}`,position:"sticky",top:0,zIndex:100}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 16px"}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}>
          <LogoLR size={28}/>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:B.gold,letterSpacing:2,textTransform:"uppercase"}}>Academia LR</div>
            <div style={{fontSize:9,color:B.textSub}}>{coach?.nombre || "Profe"}</div>
            <span style={{display:"inline-block",marginTop:3,fontSize:7,fontWeight:800,textTransform:"uppercase",letterSpacing:1,padding:"2px 6px",borderRadius:8,
              ...(coach?.rol==="head"
                ? {background:B.goldBg,border:`1px solid ${B.goldBorder}`,color:B.gold}
                : {background:"rgba(96,165,250,.12)",border:"1px solid rgba(96,165,250,.4)",color:"#93b4f5"})}}>
              {coach?.rol==="head" ? "Head Coach" : "Profe"}
            </span>
          </div>
        </div>
        <button onClick={onLogout}
          style={{background:"transparent",border:`1px solid ${B.border}`,borderRadius:8,color:B.textSub,fontSize:12,padding:"5px 10px",cursor:"pointer"}}>
          Salir
        </button>
      </div>
      <div style={{display:"flex",overflowX:"auto",padding:"0 8px",gap:2}}>
        {ADMIN_NAV.map(({ id, label, emoji }) => {
          const on = active === id
          return (
            <button key={id} onClick={() => onNav(id)}
              style={{padding:"9px 12px",background:"transparent",border:"none",borderBottom:`2px solid ${on?B.gold:"transparent"}`,color:on?B.gold:B.textSub,fontSize:13,fontWeight:on?600:400,whiteSpace:"nowrap",cursor:"pointer",display:"flex",alignItems:"center",gap:5,fontFamily:"'Segoe UI',sans-serif"}}>
              <span>{emoji}</span>{label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── AdminMode (componente exportado) ─────────────────────────────────────────
export function AdminMode({ coach, students, schedules, planes, consejos, temas, onUpdate, onAddStudent, onDeleteStudent, onSaveSchedule, onSavePlanes, onSaveConsejos, onSaveTemas, onSetHabilidad, onSaveEvaluaciones, onImportarPretemporada, canchaRate, onSaveCanchaRate, onAddPayment, onUpdatePayment, onRemovePayment, onLogout }) {
  const [view, setView] = useState("dashboard")
  // Arranca siempre viendo lo tuyo (head coach). "Todos" o Lautaro se eligen desde el selector.
  const [verProfe, setVerProfe] = useState(HEAD_UID)
  const isMobile = useIsMobile()
  // Botón atrás del celu: desde cualquier pestaña vuelve al Dashboard; desde el Dashboard sale
  useBackClose(view !== "dashboard", () => setView("dashboard"))
  const planNames = (planes || []).map(p => p.nombre)

  const esHead = coach?.rol === "head"
  const visibles = (students || []).filter(s => {
    const d = s.dueno || HEAD_UID
    if (!esHead) return d === coach?.uid
    return verProfe === "todos" ? true : d === verProfe
  })
  // Pantallas de clases (dashboard, asistencia, pagos, agenda, cancha, ingresos): sin los
  // participantes de pretemporada, que no tienen paquete. En Alumnos y Datos aparecen todos.
  const clases = visibles.filter(s => !esParticipante(s))
  const duenoNuevo = !esHead ? coach?.uid : (verProfe !== "todos" ? verProfe : coach?.uid)
  const addConDueno = (data) => onAddStudent({ ...data, dueno: duenoNuevo })
  const duenoNombre = (uid) => (COACHES[uid] && COACHES[uid].nombre) || "—"
  const activeAgendaUid = duenoNuevo // = tu uid; o el profe elegido si sos head
  const activeSchedule  = (schedules && schedules[activeAgendaUid]) || { horas: [], asign: {} }
  const guardarAgenda   = (next) => onSaveSchedule(activeAgendaUid, next)
  // Canchas del complejo (se editan en la pestaña Cancha) y cancha usada por turno y fecha
  const numCanchas = Math.min(20, Math.max(1, Number(canchaRate && canchaRate.canchas) || 6))
  const setCanchaDia = (iso, hora, valor) => {
    const k = `${iso}|${hora}`
    const next = { ...(activeSchedule.canchasDia || {}) }
    if (valor) next[k] = String(valor); else delete next[k]
    guardarAgenda({ ...activeSchedule, canchasDia: next })
  }
  // Ingresos: automáticos desde los pagos de los alumnos visibles + historial fijo (solo para el head)
  const conSeed   = esHead && (verProfe === "todos" || verProfe === HEAD_UID)
  const incomeAuto = ingresosMensuales(visibles, anioActual(), conSeed)   // año en curso, con la pretemporada de participantes (dashboard y backup)

  const barraProfes = esHead ? (
    <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 24px",background:B.goldBg,borderBottom:`1px solid ${B.goldBorder}`,flexWrap:"wrap"}}>
      <span style={{fontSize:12,color:B.textSub}}>👁 Viendo alumnos de:</span>
      <select value={verProfe} onChange={e=>setVerProfe(e.target.value)}
        style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:8,color:B.gold,fontSize:13,fontWeight:700,padding:"6px 10px",outline:"none"}}>
        <option value="todos">Todos ({(students||[]).length})</option>
        {Object.entries(COACHES).map(([uid,c]) => (
          <option key={uid} value={uid}>{c.nombre}</option>
        ))}
      </select>
      {verProfe!=="todos" && <span style={{fontSize:12,color:B.textSub}}>· {visibles.length} alumno{visibles.length===1?"":"s"}</span>}
      {(view==="agenda"||view==="asistencia"||view==="cancha") && verProfe==="todos" && <span style={{fontSize:11,color:B.textSub}}>· agenda/asistencia/cancha: mostrando la tuya</span>}
    </div>
  ) : null

  const renderView = () => (
    <>
      {barraProfes}
      {view==="dashboard"  && <AdminDashboard  students={clases} income={incomeAuto}/>}
      {view==="alumnos"    && <AdminAlumnos    students={visibles} temas={temas} onAdd={addConDueno} onUpdate={onUpdate} onDelete={onDeleteStudent} onSetHabilidad={onSetHabilidad} onSaveEvaluaciones={onSaveEvaluaciones} planNames={planNames} showDueno={esHead && verProfe==="todos"} duenoNombre={duenoNombre}/>}
      {view==="asistencia" && <AdminAsistencia students={clases} schedule={activeSchedule} temas={temas} onUpdate={onUpdate} onSaveTemas={onSaveTemas} onSetHabilidad={onSetHabilidad} numCanchas={numCanchas} onSetCanchaDia={setCanchaDia}/>}
      {view==="pagos"      && <AdminPagos      students={visibles} onAddPayment={onAddPayment} onUpdatePayment={onUpdatePayment} onRemovePayment={onRemovePayment}/>}
      {view==="agenda"     && <AdminAgenda     schedule={activeSchedule} students={clases} onSave={guardarAgenda} numCanchas={numCanchas}/>}
      {view==="cancha"     && <AdminCancha     students={clases} schedule={activeSchedule} profeUid={activeAgendaUid} profeNombre={duenoNombre(activeAgendaUid)} rate={canchaRate} onSaveRate={onSaveCanchaRate} numCanchas={numCanchas} onSetCanchaDia={setCanchaDia}/>}
      {view==="ingresos"   && <AdminIngresos   students={visibles} conSeed={conSeed}/>}
      {view==="planes"     && <AdminPlanes     planes={planes} onSave={onSavePlanes}/>}
      {view==="consejos"   && <AdminConsejos   consejos={consejos} onSave={onSaveConsejos}/>}
      {view==="datos"      && <AdminDatos      students={visibles} schedule={activeSchedule} planes={planes} consejos={consejos} income={incomeAuto} onImportarPretemporada={esHead ? onImportarPretemporada : null}/>}
    </>
  )

  // Celular: pestañas arriba, contenido a lo ancho debajo
  if (isMobile) {
    return (
      <div style={{minHeight:"100vh",background:B.bg,color:B.text,fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
        <AdminTopNav coach={coach} active={view} onNav={setView} onLogout={onLogout}/>
        <main>{renderView()}</main>
      </div>
    )
  }

  // Tablet / escritorio: barra lateral
  return (
    <div style={{display:"flex",height:"100vh",background:B.bg,color:B.text,fontFamily:"'Segoe UI',system-ui,sans-serif",overflow:"hidden"}}>
      <AdminSidebar coach={coach} active={view} onNav={setView} onLogout={onLogout}/>
      <main style={{flex:1,overflowY:"auto"}}>{renderView()}</main>
    </div>
  )
}
