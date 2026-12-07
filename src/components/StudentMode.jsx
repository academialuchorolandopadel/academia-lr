// src/components/StudentMode.jsx
import { useState, useEffect } from "react"
import { B, LR, AT, NOTE_STYLE, fmtFull, fmtFechaCorta, getNotifications, LogoLR, DIAS_LABEL, CAP_TIPO, TIPO_LABEL, NIVELES, NIVELES_CORTO, progresoTotal, periodoEval, fmtSeg, compararEval, fmtPct, esParticipante } from "../constants"
import { Pretemporadas } from "./Pretemporadas"

export function StudentMode({ student, onLogout, consejos = [], schedule = {}, temas = [], onLoadNotas, onAddNota, onDeleteNota }) {
  // Participante de pretemporada (no alumno): su portal es solo su historial de pretemporadas
  const part = esParticipante(student)
  const hayPretemp = (student.pretemporadas || []).length > 0
  const [tab, setTab] = useState(part ? "pretemp" : "cuenta")

  const notes      = getNotifications(student)
  const badgeCount = notes.filter(n => n.type==="danger" || n.type==="warning").length
  const disp       = student.abonadas - student.realizadas

  // Horarios con lugar disponible (solo los que tienen tipo asignado)
  const toMinS = (h) => { const [hh,mm] = String(h).split(":").map(Number); return hh*60+(mm||0) }
  const horariosLibres = []
  DIAS_LABEL.forEach(dia => {
    ;[...(schedule.horas || [])].sort((a,b)=>toMinS(a)-toMinS(b)).forEach(hora => {
      const k = `${dia}|${hora}`
      const tipo = (schedule.tipos || {})[k]
      if (!tipo) return
      const cap = CAP_TIPO[tipo]
      const ocup = (schedule.asign || {})[k] || []
      if (ocup.length < cap) horariosLibres.push({ dia, hora, tipo, cap, ocup, libres: cap - ocup.length })
    })
  })
  const pct        = Math.round((student.realizadas / Math.max(student.abonadas,1)) * 100)
  const presentes  = student.asistencia.filter(a => a.m === "P").length
  const totalC     = student.asistencia.filter(a => a.m !== "").length
  const asistPct   = totalC ? Math.round((presentes/totalC)*100) : 0

  // Notas personales (bitácora)
  const [asisSel, setAsisSel]     = useState(null)   // detalle de una clase (tema/comentario)
  const [evalAbierta, setEvalAbierta] = useState(null) // evaluación desplegada en "Mi progreso"
  const [notas, setNotas]         = useState(null)   // null = sin cargar
  const [nuevaNota, setNuevaNota] = useState("")
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    if (tab === "notas" && notas === null && onLoadNotas) {
      onLoadNotas(student.id).then(setNotas).catch(() => setNotas([]))
    }
  }, [tab])
  const guardarNota = async () => {
    const t = nuevaNota.trim()
    if (!t || guardando) return
    setGuardando(true)
    try {
      const n = await onAddNota(student.id, t)
      setNotas(prev => [n, ...(prev || [])])
      setNuevaNota("")
    } catch (e) { /* noop */ }
    setGuardando(false)
  }
  const borrarNota = async (notaId) => {
    if (!window.confirm("¿Borrar esta nota?")) return
    try { await onDeleteNota(student.id, notaId) } catch (e) {}
    setNotas(prev => (prev || []).filter(n => n.id !== notaId))
  }
  const fechaNota = (iso) => {
    if (!iso) return ""
    const d = new Date(iso)
    return `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`
  }

  const TAB_PRETEMP = { id:"pretemp", label:"Pretemporada", icon:"💪" }
  const TABS = part ? [TAB_PRETEMP] : [
    { id:"cuenta",     label:"Mi Cuenta",  icon:"◈" },
    { id:"avisos",     label:"Avisos",     icon:"🔔", badge:badgeCount },
    { id:"asistencia", label:"Asistencia", icon:"◉" },
    { id:"progreso",   label:"Mi progreso",icon:"🏆" },
    ...(hayPretemp ? [TAB_PRETEMP] : []),
    { id:"pagos",      label:"Pagos",      icon:"◇" },
    { id:"horarios",   label:"Horarios",   icon:"📅" },
    { id:"consejos",   label:"Consejos",   icon:"💡" },
    { id:"notas",      label:"Mis notas",  icon:"📝" },
  ]

  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(180deg,${LR.navyDark} 0%,${LR.navy} 100%)`,fontFamily:"'Segoe UI',sans-serif"}}>

      {/* ── Header ── */}
      <div style={{background:"rgba(6,24,48,0.95)",backdropFilter:"blur(20px)",borderBottom:`1px solid ${LR.border}`,position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 20px"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <LogoLR size={32}/>
            <div>
              <div style={{fontSize:10,color:LR.crema,letterSpacing:2,textTransform:"uppercase"}}>Academia LR</div>
              <div style={{fontSize:14,fontWeight:700,color:LR.text}}>{student.nombre}</div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            {!part && <span style={{padding:"3px 10px",borderRadius:20,fontSize:10,fontWeight:700,textTransform:"uppercase",background:student.estado==="OK"?LR.bronceBg:B.dangerBg,color:student.estado==="OK"?LR.crema:"#f87171",border:`1px solid ${student.estado==="OK"?LR.bronceBorder:B.dangerBorder}`}}>
              {student.estado}
            </span>}
            <button onClick={onLogout}
              style={{background:"transparent",border:`1px solid ${LR.border}`,borderRadius:8,color:LR.textSub,fontSize:12,padding:"5px 10px",cursor:"pointer"}}>
              Salir
            </button>
          </div>
        </div>
        <div style={{display:"flex",padding:"0 20px",overflowX:"auto"}}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{position:"relative",padding:"9px 14px",background:"transparent",border:"none",borderBottom:`2px solid ${tab===t.id?LR.bronce:"transparent"}`,color:tab===t.id?LR.crema:LR.textSub,fontSize:13,fontWeight:tab===t.id?600:400,cursor:"pointer",display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
              {t.icon} {t.label}
              {t.badge>0 && <span style={{position:"absolute",top:5,right:2,width:15,height:15,background:B.danger,borderRadius:"50%",fontSize:8,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700}}>{t.badge}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* ── Contenido ── */}
      <div style={{maxWidth:500,margin:"0 auto",padding:"20px 16px"}}>

        {/* Tab: Mi Cuenta */}
        {tab==="cuenta" && (
          <div>
            <div style={{background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,borderRadius:14,padding:18,marginBottom:14}}>
              <div style={{fontSize:10,color:LR.crema,letterSpacing:2,textTransform:"uppercase",marginBottom:14}}>
                Tu plan · {student.plan}
              </div>
              <div style={{display:"flex",justifyContent:"space-around",marginBottom:16}}>
                {[
                  { n:student.abonadas,  l:"Abonadas",   c:LR.text },
                  { n:student.realizadas,l:"Realizadas",  c:LR.bronce },
                  { n:disp,              l:"Disponibles", c:disp<=2?"#fbbf24":"#60a5fa" },
                ].map(({n,l,c}) => (
                  <div key={l} style={{textAlign:"center"}}>
                    <div style={{fontSize:36,fontWeight:700,color:c,lineHeight:1}}>{n}</div>
                    <div style={{fontSize:10,color:LR.textSub,letterSpacing:1,textTransform:"uppercase",marginTop:3}}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{background:"rgba(255,255,255,0.08)",borderRadius:100,height:6,overflow:"hidden",marginBottom:4}}>
                <div style={{height:"100%",width:`${Math.min(pct,100)}%`,background:`linear-gradient(90deg,${LR.bronce},${LR.crema})`,borderRadius:100}}/>
              </div>
              <div style={{fontSize:10,color:LR.textSub,textAlign:"right"}}>{pct}% utilizado</div>
            </div>

            <div style={{display:"flex",gap:8,marginBottom:14}}>
              {[
                { l:"Asistencia", v:`${asistPct}%`, i:"📊", c:asistPct>=75?LR.crema:asistPct>=50?"#fbbf24":"#f87171" },
                { l:"Presentes",  v:presentes,       i:"✅", c:LR.crema },
                { l:"Plan",       v:student.plan.split(" ")[0], i:"📋", c:"#60a5fa" },
              ].map(({l,v,i,c}) => (
                <div key={l} style={{flex:1,background:LR.card,border:`1px solid ${LR.border}`,borderRadius:10,padding:"12px 8px",textAlign:"center"}}>
                  <div style={{fontSize:16,marginBottom:3}}>{i}</div>
                  <div style={{fontSize:18,fontWeight:700,color:c}}>{v}</div>
                  <div style={{fontSize:9,color:LR.textSub,letterSpacing:1,textTransform:"uppercase",marginTop:3}}>{l}</div>
                </div>
              ))}
            </div>

            {(student.email || student.tel) && (
              <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:10,padding:"12px 14px"}}>
                <div style={{fontSize:9,color:LR.textSub,letterSpacing:2,textTransform:"uppercase",marginBottom:7}}>Mis datos</div>
                {student.email && <div style={{fontSize:12,color:LR.textSub,marginBottom:3}}>📧 {student.email}</div>}
                {student.tel   && <div style={{fontSize:12,color:LR.textSub}}>📱 {student.tel}</div>}
              </div>
            )}
          </div>
        )}

        {/* Tab: Avisos */}
        {tab==="avisos" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {notes.map((n,i) => {
              const s = n.type==="ok" ? { bg:LR.bronceBg, border:LR.bronceBorder, text:LR.crema } : NOTE_STYLE[n.type]
              return (
                <div key={i} style={{background:s.bg,border:`1px solid ${s.border}`,borderRadius:14,padding:"16px 18px",display:"flex",gap:12}}>
                  <span style={{fontSize:24,flexShrink:0}}>{n.icon}</span>
                  <div>
                    <div style={{fontSize:14,fontWeight:700,color:s.text,marginBottom:5}}>{n.title}</div>
                    <div style={{fontSize:12,color:LR.textSub,lineHeight:1.5}}>{n.body}</div>
                  </div>
                </div>
              )
            })}
            <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:10,padding:"10px 14px",fontSize:11,color:LR.textSub}}>
              ℹ️ Los avisos se generan automáticamente.
            </div>
          </div>
        )}

        {/* Tab: Asistencia */}
        {tab==="asistencia" && (
          <div>
            <div style={{display:"flex",gap:7,marginBottom:14,flexWrap:"wrap"}}>
              {["P","I","X","R"].map(k => {
                const s = AT[k]
                const n = student.asistencia.filter(a => a.m === k).length
                return (
                  <div key={k} style={{flex:"1 1 70px",padding:"10px 8px",borderRadius:10,background:s.bg,border:`1px solid ${s.border}`,textAlign:"center"}}>
                    <div style={{fontSize:22,fontWeight:700,color:s.text}}>{n}</div>
                    <div style={{fontSize:9,color:s.text,opacity:0.8,letterSpacing:1,textTransform:"uppercase",marginTop:2}}>{s.label}</div>
                  </div>
                )
              })}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:7}}>
              {student.asistencia.map((rec,i) => {
                const {f,m,tema,comentario} = rec
                const s = AT[m]
                const tappable = !!(tema || comentario)
                return (
                  <div key={i} onClick={tappable?()=>setAsisSel(rec):undefined}
                    style={{background:s?`${s.bg}88`:LR.card,border:`1px solid ${s?s.border+"55":LR.border}`,borderRadius:10,padding:"11px 14px",cursor:tappable?"pointer":"default"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <div style={{fontSize:11,color:LR.textSub,minWidth:46}}>{f}</div>
                        <div style={{width:1,height:16,background:LR.border}}/>
                        <div style={{fontSize:12,color:s?s.text:LR.textMuted}}>{s?s.label:"Sin clase registrada"}</div>
                      </div>
                      {s && (
                        <div style={{width:28,height:28,borderRadius:7,background:s.bg,border:`1px solid ${s.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color:s.text,fontWeight:700}}>
                          {s.icon}
                        </div>
                      )}
                    </div>
                    {tema && (
                      <div style={{fontSize:11,color:LR.crema,marginTop:7,marginLeft:56}}>◆ {tema}{comentario?" · ver detalle":""}</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Tab: Pagos */}
        {tab==="pagos" && (
          <div>
            {(student.pagosDetalle||[]).length > 0 ? (
              <>
                <div style={{background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,borderRadius:16,padding:"18px 22px",marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:10,color:LR.crema,letterSpacing:2,textTransform:"uppercase",marginBottom:5}}>Total abonado</div>
                    <div style={{fontSize:28,fontWeight:700,color:LR.text}}>
                      {fmtFull((student.pagosDetalle||[]).reduce((a,p) => a+(p.monto||0), 0))}
                    </div>
                  </div>
                  <span style={{fontSize:32}}>💰</span>
                </div>
                <div style={{fontSize:11,color:LR.textSub,marginBottom:8}}>Tus paquetes (cada pago inicia un paquete)</div>
                <div style={{display:"flex",flexDirection:"column",gap:7}}>
                  {(student.pagosDetalle||[]).map((p,i) => (
                    <div key={p.id||i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:LR.card,border:`1px solid ${LR.border}`,borderRadius:10,padding:"12px 14px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <div style={{width:34,height:34,borderRadius:9,background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>📅</div>
                        <div>
                          <div style={{fontSize:13,color:LR.text,fontWeight:600}}>{fmtFechaCorta(p.fecha)}</div>
                          <div style={{fontSize:11,color:LR.crema}}>{p.concepto==="pretemporada"?"Pretemporada":p.clases!=null?`${p.clases} clase${p.clases===1?"":"s"} pagadas`:"PAGADO"}</div>
                        </div>
                      </div>
                      <div style={{fontSize:14,fontWeight:700,color:LR.crema}}>{fmtFull(p.monto)}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{background:B.dangerBg,border:`1px solid ${B.dangerBorder}`,borderRadius:14,padding:28,textAlign:"center"}}>
                <div style={{fontSize:32,marginBottom:10}}>📋</div>
                <div style={{fontSize:14,color:"#f87171"}}>Sin pagos registrados</div>
                <div style={{fontSize:12,color:LR.textSub,marginTop:5}}>Consultá con tu profe.</div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Horarios disponibles */}
        {tab==="horarios" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontSize:12,color:LR.textSub,marginBottom:2}}>Horarios con lugar libre. Consultá con el profe para anotarte.</div>
            {horariosLibres.length === 0 ? (
              <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:14,padding:28,textAlign:"center"}}>
                <div style={{fontSize:32,marginBottom:10}}>📅</div>
                <div style={{fontSize:14,color:LR.textSub}}>No hay horarios con lugar disponible por ahora.</div>
              </div>
            ) : horariosLibres.map((s2, i) => (
              <div key={i} style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:12,padding:"14px 16px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <div style={{fontSize:14,fontWeight:700,color:LR.text}}>{s2.dia} · {s2.hora}</div>
                  <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:LR.bronceBg,color:LR.crema,border:`1px solid ${LR.bronceBorder}`}}>{TIPO_LABEL[s2.tipo]}</span>
                </div>
                <div style={{fontSize:12,color:LR.crema,fontWeight:600,marginBottom:s2.ocup.length?8:0}}>
                  {s2.libres} lugar{s2.libres>1?"es":""} disponible{s2.libres>1?"s":""} de {s2.cap}
                </div>
                {s2.ocup.length>0 && (
                  <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                    {s2.ocup.map(n => (
                      <span key={n} style={{fontSize:11,color:LR.textSub,background:LR.navy,border:`1px solid ${LR.border}`,borderRadius:6,padding:"2px 8px"}}>{n}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab: Consejos del profe */}
        {tab==="progreso" && (() => {
          const habil = student.habilidades || {}
          const prog = progresoTotal(habil, temas)
          const Pips = ({ skillId, small }) => {
            const niv = habil[skillId] || 0
            const sz = small ? 18 : 20
            return (
              <div style={{display:"flex",gap:4}}>
                {[1,2,3,4].map(lvl => {
                  const on = niv>=lvl
                  return <div key={lvl} title={NIVELES_CORTO[lvl-1]} style={{width:sz,height:sz,borderRadius:6,border:`1px solid ${on?LR.bronce:LR.border}`,background:on?LR.bronce:"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:700,color:on?"#fff":LR.textMuted}}>{lvl}</div>
                })}
              </div>
            )
          }
          return (
            <div>
              <div style={{background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,borderRadius:16,padding:"18px 20px",marginBottom:14,textAlign:"center"}}>
                <div style={{fontSize:10,color:LR.crema,letterSpacing:2,textTransform:"uppercase",marginBottom:6}}>Tu progreso general</div>
                <div style={{fontSize:34,fontWeight:800,color:LR.text}}>{prog.pct}%</div>
                <div style={{fontSize:11,color:LR.textSub,marginTop:4}}>{prog.done} de {prog.total} niveles conseguidos</div>
              </div>
              {/* ── Mis evaluaciones ── */}
              {(() => {
                const evs = [...(student.evaluaciones || [])].sort((a,b) => String(a.fecha||"").localeCompare(String(b.fecha||"")))
                if (!evs.length) return null
                const abierta = evalAbierta || evs[evs.length-1].id
                const sub = {fontSize:10,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,margin:"14px 0 6px"}
                const verde = "#4ade80", rojo = "#f87171"
                return (
                  <div style={{marginBottom:18}}>
                    <div style={{fontSize:11,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Mis evaluaciones</div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>
                      {[...evs].reverse().map(ev => {
                        const i = evs.findIndex(x => x.id === ev.id)
                        const prev = i > 0 ? evs[i-1] : null
                        const c = compararEval(ev, prev, temas)
                        const open = abierta === ev.id
                        return (
                          <div key={ev.id} style={{background:LR.card,border:`1px solid ${open?LR.bronceBorder:LR.border}`,borderRadius:12,padding:"12px 14px"}}>
                            <button onClick={()=>setEvalAbierta(open ? "__ninguna" : ev.id)}
                              style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",padding:0,cursor:"pointer",textAlign:"left"}}>
                              <div>
                                <div style={{fontSize:14,fontWeight:700,color:LR.text}}>{periodoEval(ev.fecha)}</div>
                                <div style={{fontSize:11,color:LR.textSub,marginTop:2}}>{ev.tipo==="inicial" ? "Evaluación inicial" : "Evaluación trimestral"} · {fmtFechaCorta(ev.fecha)}</div>
                              </div>
                              <div style={{fontSize:18,fontWeight:800,color:LR.crema}}>{ev.pct}% <span style={{fontSize:12}}>{open?"▾":"▸"}</span></div>
                            </button>

                            {open && (
                              <div>
                                {prev ? (
                                  c.deltaPct != null && (
                                    <div style={{marginTop:10,fontSize:13,color:LR.text}}>
                                      Progreso general: {prev.pct}% → <b>{ev.pct}%</b>{" "}
                                      <span style={{color:c.deltaPct>0?verde:c.deltaPct<0?rojo:LR.textSub,fontWeight:700}}>({c.deltaPct>0?"+":""}{c.deltaPct})</span>
                                    </div>
                                  )
                                ) : (
                                  <div style={{marginTop:10,fontSize:12,color:LR.textSub,lineHeight:1.5}}>Esta es tu evaluación de partida. La próxima se va a comparar con esta.</div>
                                )}

                                <div style={sub}>Desplazamientos (promedio de 3 rondas)</div>
                                {c.tests.map(t => (
                                  <div key={t.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0",borderTop:`1px solid ${LR.border}`}}>
                                    <div style={{flex:1,minWidth:0,fontSize:13,color:LR.text}}>{t.nombre}</div>
                                    <div style={{fontSize:11,color:LR.crema,minWidth:52,textAlign:"center"}}>
                                      {t.nivel ? NIVELES_CORTO[t.nivel-1] : "—"}{t.nivelPrev != null && t.nivel > t.nivelPrev ? " ↑" : ""}
                                    </div>
                                    <div style={{fontSize:13,color:LR.text,fontWeight:600,minWidth:62,textAlign:"right"}}>{fmtSeg(t.prom)}</div>
                                    <div style={{fontSize:11,fontWeight:700,minWidth:62,textAlign:"right",color:t.delta==null?LR.textMuted:t.delta<0?verde:t.delta>0?rojo:LR.textSub}}>
                                      {t.delta==null ? "" : t.delta<0 ? `▼ ${fmtSeg(-t.delta)}` : t.delta>0 ? `▲ ${fmtSeg(t.delta)}` : "="}
                                    </div>
                                  </div>
                                ))}
                                {prev && <div style={{fontSize:10,color:LR.textMuted,marginTop:4}}>▼ verde = más rápido que la evaluación anterior</div>}

                                {c.aciertos.some(t => t.total != null) && (
                                  <>
                                    <div style={sub}>Tests de acierto (20 bolas de cada tipo)</div>
                                    <div style={{display:"flex",gap:8,fontSize:10,color:LR.textMuted,paddingBottom:4}}>
                                      <div style={{flex:1}}></div>
                                      <div style={{minWidth:48,textAlign:"center"}}>Neutral</div>
                                      <div style={{minWidth:48,textAlign:"center"}}>Ofensiva</div>
                                      <div style={{minWidth:44,textAlign:"right"}}>Total</div>
                                      {prev && <div style={{minWidth:40,textAlign:"right"}}></div>}
                                    </div>
                                    {c.aciertos.filter(t => t.total != null).map(t => (
                                      <div key={t.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0",borderTop:`1px solid ${LR.border}`}}>
                                        <div style={{flex:1,minWidth:0,fontSize:13,color:LR.text}}>{t.nombre}</div>
                                        <div style={{fontSize:12,color:LR.crema,minWidth:48,textAlign:"center"}}>{fmtPct(t.neutral)}</div>
                                        <div style={{fontSize:12,color:LR.crema,minWidth:48,textAlign:"center"}}>{fmtPct(t.ofensivo)}</div>
                                        <div style={{fontSize:13,color:LR.text,fontWeight:700,minWidth:44,textAlign:"right"}}>{fmtPct(t.total)}</div>
                                        {prev && <div style={{fontSize:11,fontWeight:700,minWidth:40,textAlign:"right",color:t.dTotal==null?LR.textMuted:t.dTotal>0?verde:t.dTotal<0?rojo:LR.textSub}}>
                                          {t.dTotal==null ? "" : t.dTotal>0 ? `▲ ${t.dTotal}` : t.dTotal<0 ? `▼ ${-t.dTotal}` : "="}
                                        </div>}
                                      </div>
                                    ))}
                                    {prev && <div style={{fontSize:10,color:LR.textMuted,marginTop:4}}>▲ verde = más aciertos que la evaluación anterior (puntos de %)</div>}
                                  </>
                                )}

                                {prev && c.subieron.length > 0 && (
                                  <>
                                    <div style={sub}>Golpes que subieron de nivel</div>
                                    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                                      {c.subieron.map(x => (
                                        <span key={x.nombre} style={{fontSize:11,color:LR.crema,background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,borderRadius:14,padding:"4px 10px"}}>
                                          {x.nombre}: {x.antes ? NIVELES_CORTO[x.antes-1] : "—"} → {NIVELES_CORTO[x.ahora-1]}
                                        </span>
                                      ))}
                                    </div>
                                  </>
                                )}

                                {[["Fortalezas", ev.fortalezas], ["A mejorar", ev.mejorar], ["Objetivos del próximo trimestre", ev.objetivos]].filter(([,t]) => t).map(([l,t]) => (
                                  <div key={l}>
                                    <div style={sub}>{l}</div>
                                    <div style={{fontSize:13,color:LR.text,lineHeight:1.5,whiteSpace:"pre-wrap"}}>{t}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })()}

              <div style={{fontSize:11,color:LR.textSub,marginBottom:8}}>Cada habilidad tiene 4 niveles: Intro · Dominio · Perfeccionamiento · Máster</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {temas.length===0 && <div style={{fontSize:13,color:LR.textMuted}}>Todavía no hay habilidades cargadas.</div>}
                {temas.map(t => (
                  <div key={t.id} style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:10,padding:"11px 14px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:13,color:LR.text,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.nombre}</div>
                        {(habil[t.id]||0)>0 && <div style={{fontSize:10,color:LR.crema,marginTop:2}}>{NIVELES[(habil[t.id])-1]}</div>}
                      </div>
                      <Pips skillId={t.id}/>
                    </div>
                    {(t.subs||[]).map(sub => (
                      <div key={sub.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginTop:8,paddingLeft:12}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:12,color:LR.textSub,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>› {sub.nombre}</div>
                          {(habil[sub.id]||0)>0 && <div style={{fontSize:9,color:LR.crema,marginTop:1}}>{NIVELES[(habil[sub.id])-1]}</div>}
                        </div>
                        <Pips skillId={sub.id} small/>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

        {/* Tab: Pretemporada (participantes y alumnos que la hicieron) */}
        {tab==="pretemp" && (
          <div style={{marginBottom:18}}>
            <div style={{fontSize:11,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Mis pretemporadas</div>
            <Pretemporadas lista={student.pretemporadas || []}
              c={{ texto: LR.text, sub: LR.textSub, muted: LR.textMuted, borde: LR.border, acento: LR.crema, acentoBorde: LR.bronceBorder, fondo: LR.card }}/>
          </div>
        )}

        {tab==="consejos" && (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {consejos.length === 0 ? (
              <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:14,padding:28,textAlign:"center"}}>
                <div style={{fontSize:32,marginBottom:10}}>💡</div>
                <div style={{fontSize:14,color:LR.textSub}}>Todavía no hay consejos.</div>
              </div>
            ) : consejos.map((c, i) => (
              <div key={c.id || i} style={{background:LR.bronceBg,border:`1px solid ${LR.bronceBorder}`,borderRadius:14,padding:"16px 18px"}}>
                <div style={{display:"flex",gap:12}}>
                  <span style={{fontSize:22,flexShrink:0}}>🎾</span>
                  <div style={{flex:1,fontSize:13,color:LR.text,lineHeight:1.5,whiteSpace:"pre-wrap"}}>{c.texto}</div>
                </div>
                {c.imagen && (
                  <a href={c.imagen} target="_blank" rel="noopener noreferrer">
                    <img src={c.imagen} alt="" onError={e=>{e.target.style.display="none"}}
                      style={{marginTop:12,width:"100%",maxHeight:280,objectFit:"contain",borderRadius:10,border:`1px solid ${LR.bronceBorder}`,background:LR.navy}}/>
                  </a>
                )}
                {c.video && (
                  <a href={c.video} target="_blank" rel="noopener noreferrer"
                    style={{display:"inline-block",marginTop:12,padding:"9px 16px",borderRadius:9,background:LR.navy,border:`1px solid ${LR.bronceBorder}`,color:LR.crema,fontSize:13,fontWeight:700,textDecoration:"none"}}>
                    ▶ Ver video
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab: Mis notas (bitácora personal) */}
        {tab==="notas" && (
          <div>
            <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:14,padding:14,marginBottom:14}}>
              <div style={{fontSize:11,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Nueva nota</div>
              <textarea value={nuevaNota} onChange={e=>setNuevaNota(e.target.value)} rows={3}
                placeholder="Anotá algo de tu clase, tu juego, un partido o torneo..."
                style={{width:"100%",padding:"10px",background:LR.navy,border:`1px solid ${LR.border}`,borderRadius:8,color:LR.text,fontSize:14,outline:"none",resize:"vertical",fontFamily:"inherit"}}/>
              <button onClick={guardarNota} disabled={guardando}
                style={{width:"100%",marginTop:8,padding:"10px",borderRadius:8,border:"none",background:LR.bronce,color:"#fff",fontSize:14,fontWeight:700,cursor:guardando?"default":"pointer",opacity:guardando?0.6:1}}>
                {guardando ? "Guardando..." : "Agregar nota"}
              </button>
            </div>
            {notas === null ? (
              <div style={{fontSize:12,color:LR.textMuted,textAlign:"center",padding:10}}>Cargando...</div>
            ) : notas.length === 0 ? (
              <div style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:14,padding:24,textAlign:"center"}}>
                <div style={{fontSize:28,marginBottom:8}}>📝</div>
                <div style={{fontSize:13,color:LR.textSub}}>Tu bitácora está vacía. ¡Escribí tu primera nota!</div>
              </div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {notas.map(n => (
                  <div key={n.id} style={{background:LR.card,border:`1px solid ${LR.border}`,borderRadius:12,padding:"12px 14px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
                      <div style={{fontSize:13,color:LR.text,lineHeight:1.5,whiteSpace:"pre-wrap",flex:1}}>{n.texto}</div>
                      <button onClick={()=>borrarNota(n.id)} style={{background:"transparent",border:"none",color:LR.textMuted,cursor:"pointer",fontSize:13,flexShrink:0}}>🗑</button>
                    </div>
                    <div style={{fontSize:10,color:LR.textMuted,marginTop:6}}>{fechaNota(n.fecha)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Detalle de una clase: tema + comentario del profe */}
      {asisSel && (
        <div onClick={()=>setAsisSel(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:LR.card,border:`1px solid ${LR.bronceBorder}`,borderRadius:16,padding:22,width:"100%",maxWidth:360}}>
            <div style={{fontSize:11,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>Clase del {asisSel.f}</div>
            {asisSel.tema && <div style={{fontSize:18,fontWeight:700,color:LR.crema,marginBottom:14}}>◆ {asisSel.tema}</div>}
            {asisSel.comentario ? (
              <>
                <div style={{fontSize:10,color:LR.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>Comentario del profe</div>
                <div style={{fontSize:14,color:LR.text,lineHeight:1.6,whiteSpace:"pre-wrap",background:LR.navy,border:`1px solid ${LR.border}`,borderRadius:10,padding:14}}>{asisSel.comentario}</div>
              </>
            ) : (
              <div style={{fontSize:13,color:LR.textSub}}>El profe trabajó este objetivo en tu clase.</div>
            )}
            <button onClick={()=>setAsisSel(null)} style={{width:"100%",marginTop:16,padding:"11px",borderRadius:9,border:"none",background:LR.bronce,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer"}}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  )
}
