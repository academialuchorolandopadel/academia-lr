// src/components/AdminAsistencia.jsx
import { useState, useMemo } from "react"
import { B, AT, DIAS_LABEL, hoyDDMM, diaCorto, avatarColor, fechaDe, fCorta, paqueteEnFecha } from "../constants"
import { useBackClose } from "../hooks/useBackClose"
import { canchaDe, isoDe, toMin } from "../utils/reporteCancha"

export function AdminAsistencia({ students, schedule, temas = [], onUpdate, onSaveTemas, onSetHabilidad, numCanchas = 6, onSetCanchaDia }) {
  const [wk, setWk]           = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [searchA, setSearchA] = useState("")
  const [selId, setSelId]     = useState(null)
  const [det, setDet]           = useState(null)   // { s, fecha } → panel de tema/comentario
  const [dMarca, setDMarca]     = useState("P")
  const [dTema, setDTema]       = useState("")
  const [dComent, setDComent]   = useState("")
  const [lastTema, setLastTema] = useState("")     // "pega" el último tema para el grupo
  const [temasOpen, setTemasOpen] = useState(false)
  const [nuevoTema, setNuevoTema] = useState("")
  const [subTxt, setSubTxt]       = useState({})   // texto de sub por golpe
  const hoy     = hoyDDMM()
  // Temas ordenados alfabéticamente solo para mostrar (lo guardado no cambia)
  const temasOrden = [...temas].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }))
  const activeS = students.filter(s => !s.archivado)  // OK y vencidos; solo se ocultan los archivados

  // Semana Lun–Sáb
  const cols = useMemo(() => {
    const cortos = ["Lun","Mar","Mié","Jue","Vie","Sáb"]
    const base = new Date()
    const dow  = base.getDay()
    const toMon = (dow === 0 ? -6 : 1 - dow)
    const monday = new Date(base)
    monday.setDate(base.getDate() + toMon + wk * 7)
    return cortos.map((dia, i) => {
      const d = new Date(monday); d.setDate(monday.getDate() + i)
      const f = fechaDe(d)   // "DD/MM/AAAA": así no se cruza con el mismo día de otro año
      return { f, dia, diaFull: DIAS_LABEL[i], date: d, iso: isoDe(d) }
    })
  }, [wk])

  const [focus, setFocus] = useState(() => {
    const d = new Date().getDay()
    return d === 0 ? 0 : d - 1
  })

  const namesForDay = (diaFull) => {
    const set = new Set()
    ;(schedule?.horas || []).forEach(h => {
      ;(schedule?.asign?.[`${diaFull}|${h}`] || []).forEach(n => set.add(n))
    })
    return set
  }

  const setMark = (s, fecha, marca) => onUpdate(s.id, st => {
    const has = st.asistencia.find(a => a.f === fecha)
    return {
      ...st,
      asistencia: has
        ? st.asistencia.map(a => a.f === fecha ? { ...a, m: marca } : a)
        : [...st.asistencia, { f: fecha, m: marca }],
    }
  })
  const cycle = (s, fecha, actual) => {
    const seq = ["","P","I","X","R"]
    setMark(s, fecha, seq[(seq.indexOf(actual)+1) % seq.length])
  }

  const temaDe = (s, fecha) => s.asistencia.find(a => a.f === fecha)?.tema || ""
  const abrirDetalle = (s, fecha) => {
    const rec = s.asistencia.find(a => a.f === fecha)
    setDet({ s, fecha })
    setDMarca(rec?.m || "P")
    setDTema(rec?.tema || lastTema || "")
    setDComent(rec?.comentario || "")
  }
  const guardarDetalle = () => {
    const { s, fecha } = det
    onUpdate(s.id, st => {
      const has = st.asistencia.find(a => a.f === fecha)
      const rec = { f: fecha, m: dMarca, tema: dTema, comentario: dComent }
      return { ...st, asistencia: has ? st.asistencia.map(a => a.f === fecha ? { ...a, ...rec } : a) : [...st.asistencia, rec] }
    })
    if (dTema) setLastTema(dTema)
    setDet(null)
  }
  const agregarTema = (t) => {
    const v = (t || "").trim()
    if (!v) return
    if (!temas.some(x => x.nombre === v)) onSaveTemas([...temas, v]) // el hook lo normaliza a objeto
    setDTema(v); setNuevoTema("")
  }
  const borrarTema = (t) => { if (window.confirm(`¿Borrar el tema "${t.nombre}" de la lista?`)) onSaveTemas(temas.filter(x => x.id !== t.id)) }
  const agregarSub = (golpe, nombre) => {
    const v = (nombre || "").trim()
    if (!v) return
    if (!(golpe.subs || []).some(x => x.nombre === v))
      onSaveTemas(temas.map(t => t.id === golpe.id ? { ...t, subs: [...(t.subs || []), v] } : t))
    setSubTxt(s => ({ ...s, [golpe.id]: "" }))
  }
  const borrarSub = (golpe, sub) =>
    onSaveTemas(temas.map(t => t.id === golpe.id ? { ...t, subs: (t.subs || []).filter(x => x.id !== sub.id) } : t))

  const overallPct = (s) => {
    const tot  = s.asistencia.filter(a => a.m).length
    const pres = s.asistencia.filter(a => a.m === "P" || a.m === "R").length
    return tot ? Math.round((pres / tot) * 100) : null
  }

  const buscando = searchA.trim() !== ""
  const matches = buscando
    ? students.filter(s => s.nombre.toLowerCase().includes(searchA.trim().toLowerCase()))
    : []
  const selStudent = matches.find(s => s.id === selId) || (matches.length === 1 ? matches[0] : null)

  // Botón atrás del celu: cierra el panel del lápiz, la lista de temas o la búsqueda,
  // en vez de mandarte al Dashboard. En el panel, atrás = Cancelar (no guarda).
  useBackClose(buscando, () => { setSearchA(""); setSelId(null) })
  useBackClose(!!det, () => setDet(null))
  useBackClose(temasOpen, () => setTemasOpen(false))

  const esSemana  = focus === "semana"
  const dispCols  = esSemana ? cols : [cols[focus]]
  const focusDate = esSemana ? hoy : cols[focus].f
  let rows = activeS
  if (!esSemana && !showAll) {
    const nombres = namesForDay(cols[focus].diaFull)
    rows = activeS.filter(s => nombres.has(s.nombre))
  }
  const markAll = (marca) => rows.forEach(s => setMark(s, focusDate, marca))

  const cellBtn = (marca, isHoy=false) => {
    const st = AT[marca]
    return {width:30,height:26,borderRadius:5,border:`1px solid ${st?st.border:isHoy?B.goldBorder:B.border}`,background:st?st.bg:isHoy?B.goldBg:"transparent",color:st?st.text:isHoy?B.gold:B.textMuted,fontSize:10,fontWeight:700,cursor:"pointer"}
  }

  return (
    <div style={{padding:24}}>
      <div style={{marginBottom:12}}>
        <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Asistencia</h1>
        <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>Por día se ven los que entrenan · buscá un alumno para ver y corregir todo su historial</p>
      </div>

      {/* Buscador de alumno */}
      <input value={searchA} onChange={e=>{ setSearchA(e.target.value); setSelId(null) }}
        placeholder="🔍 Buscar un alumno para ver su historial completo..."
        style={{width:"100%",padding:"9px 12px",marginBottom:14,background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}/>

      {/* ── MODO BÚSQUEDA: historial completo de un alumno ── */}
      {buscando ? (
        <div>
          {matches.length === 0 && (
            <div style={{fontSize:13,color:B.textMuted,padding:"10px 2px"}}>No se encontró ningún alumno con ese nombre.</div>
          )}
          {matches.length > 1 && (
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14}}>
              {matches.map(s => {
                const on = selStudent && selStudent.id === s.id
                return (
                  <button key={s.id} onClick={()=>setSelId(s.id)}
                    style={{padding:"7px 11px",borderRadius:8,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:B.bgCard,color:on?B.gold:B.textSub,fontSize:12,cursor:"pointer",fontWeight:on?600:400}}>
                    {s.nombre}
                  </button>
                )
              })}
            </div>
          )}

          {selStudent && (() => {
            const s = selStudent
            const disp = s.abonadas - s.realizadas
            const hist = [...s.asistencia].reverse()
            return (
              <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,padding:18}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                  <div style={{width:38,height:38,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#fff"}}>{s.iniciales}</div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:15,fontWeight:700,color:B.text}}>{s.nombre}</div>
                    <div style={{fontSize:11,color:B.textSub}}>Abonadas {s.abonadas} · Dadas {s.realizadas} · Disponibles <b style={{color:disp>0?B.gold:"#f87171"}}>{disp}</b></div>
                  </div>
                  <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:s.estado==="OK"?B.goldBg:B.dangerBg,color:s.estado==="OK"?B.gold:"#f87171",border:`1px solid ${s.estado==="OK"?B.goldBorder:B.dangerBorder}`}}>{s.estado}</span>
                </div>

                <div style={{fontSize:10,color:B.textSub,marginBottom:8}}>Tocá una marca para corregirla (P → I → X → R → vacío)</div>
                {hist.length === 0 && <div style={{fontSize:12,color:B.textMuted}}>Sin asistencias registradas.</div>}
                <div style={{display:"flex",flexDirection:"column",gap:5,maxHeight:420,overflowY:"auto"}}>
                  {hist.map(({f,m}, i) => (
                    <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 10px",borderRadius:8,background:B.bg,border:`1px solid ${B.border}`}}>
                      <span style={{fontSize:12,color:B.text}}>{diaCorto(f)} {f}</span>
                      <button onClick={()=>cycle(s,f,m)} style={cellBtn(m)}>{m || "·"}</button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}
        </div>
      ) : (
      <>
      {/* Navegación de semanas */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:10,flexWrap:"wrap"}}>
        <button onClick={()=>setWk(wk-1)} style={{padding:"7px 12px",borderRadius:8,border:`1px solid ${B.border}`,background:B.bgCard,color:B.text,fontSize:13,cursor:"pointer"}}>◀ Semana</button>
        <span style={{fontSize:12,color:B.textSub}}>{fCorta(cols[0].f)} al {cols[5].f}{wk!==0 && <button onClick={()=>setWk(0)} style={{marginLeft:8,padding:"4px 9px",borderRadius:7,border:`1px solid ${B.goldBorder}`,background:B.goldBg,color:B.gold,fontSize:11,cursor:"pointer",fontWeight:600}}>Hoy</button>}</span>
        <button onClick={()=>setWk(wk+1)} style={{padding:"7px 12px",borderRadius:8,border:`1px solid ${B.border}`,background:B.bgCard,color:B.text,fontSize:13,cursor:"pointer"}}>Semana ▶</button>
      </div>

      {/* Selector de día / semana */}
      <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
        {cols.map((c, i) => {
          const on = focus === i
          return (
            <button key={c.f} onClick={()=>setFocus(i)}
              style={{padding:"7px 10px",borderRadius:8,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:B.bgCard,color:on?B.gold:B.textSub,fontSize:12,fontWeight:on?600:400,cursor:"pointer",textAlign:"center",lineHeight:1.2}}>
              {c.dia}<br/><span style={{fontSize:10,opacity:0.8}}>{fCorta(c.f)}{c.f===hoy?" ★":""}</span>
            </button>
          )
        })}
        <button onClick={()=>setFocus("semana")}
          style={{padding:"7px 12px",borderRadius:8,border:`1px solid ${esSemana?B.gold:B.border}`,background:esSemana?B.goldBg:B.bgCard,color:esSemana?B.gold:B.textSub,fontSize:12,fontWeight:esSemana?600:400,cursor:"pointer"}}>
          Semana
        </button>
      </div>

      {/* Canchas del día: una por turno (va al reporte de cancha del club) */}
      {!esSemana && onSetCanchaDia && (() => {
        const c = cols[focus]
        const turnos = [...(schedule?.horas || [])]
          .sort((a, b) => toMin(a) - toMin(b))
          .filter(h => (schedule?.asign?.[`${c.diaFull}|${h}`] || []).length > 0)
        if (!turnos.length) return null
        const TIPO = { individual: "Individual", pareja: "Dual", grupal: "Grupal" }
        return (
          <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:10,padding:"12px 14px",marginBottom:12}}>
            <div style={{fontSize:11,color:B.textSub,marginBottom:8}}>Cancha de cada turno ({fCorta(c.f)}) · la habitual sale de la agenda, tocá otra si te cambiaron</div>
            {turnos.map(h => {
              const cc = canchaDe(schedule, c, h)
              const nombres = (schedule.asign[`${c.diaFull}|${h}`] || []).join(", ")
              const tipo = schedule?.tipos?.[`${c.diaFull}|${h}`]
              return (
                <div key={h} style={{padding:"7px 0",borderTop:`1px solid ${B.border}`}}>
                  <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:6}}>
                    <span style={{fontSize:13,fontWeight:700,color:B.text}}>{h}</span>
                    {tipo && <span style={{fontSize:10,color:B.gold}}>{TIPO[tipo] || tipo}</span>}
                    <span style={{fontSize:11,color:B.textMuted,flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{nombres}</span>
                    <span style={{fontSize:10,color:cc.valor?(cc.habitual?B.textSub:B.gold):"#fbbf24",whiteSpace:"nowrap"}}>
                      {cc.valor ? (cc.habitual ? "habitual" : "cargada") : "sin cancha"}
                    </span>
                  </div>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    {Array.from({length:numCanchas},(_,i)=>String(i+1)).map(v => {
                      const on = cc.valor === v
                      return (
                        <button key={v} onClick={()=>onSetCanchaDia(c.iso, h, on && !cc.habitual ? null : v)}
                          title={on && !cc.habitual ? "Tocá de nuevo para volver a la habitual" : `Cancha ${v}`}
                          style={{minWidth:32,height:30,borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:on?700:500,
                            border:`1px ${on&&cc.habitual?"dashed":"solid"} ${on?B.gold:B.border}`,
                            background:on&&!cc.habitual?B.gold:on?B.goldBg:"transparent",
                            color:on&&!cc.habitual?B.bgDark:on?B.gold:B.textSub}}>{v}</button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )
      })()}

      {/* Marcar todos + Ver todos */}
      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:10,padding:"12px 16px",marginBottom:12}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8,marginBottom:8}}>
          <div style={{fontSize:11,color:B.textSub}}>Marcar todos ({fCorta(focusDate)}) como:</div>
          <div style={{display:"flex",gap:6}}>
            <button onClick={()=>setTemasOpen(true)}
              style={{padding:"5px 10px",borderRadius:7,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:11,cursor:"pointer",fontWeight:600}}>
              ⚙ Temas
            </button>
            {!esSemana && (
              <button onClick={()=>setShowAll(v=>!v)}
                style={{padding:"5px 10px",borderRadius:7,border:`1px solid ${showAll?B.gold:B.border}`,background:showAll?B.goldBg:"transparent",color:showAll?B.gold:B.textSub,fontSize:11,cursor:"pointer",fontWeight:600}}>
                {showAll ? "✓ Viendo todos" : "Ver todos"}
              </button>
            )}
          </div>
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {["P","I","X","R"].map(k => {
            const st = AT[k]
            return (
              <button key={k} onClick={() => markAll(k)}
                style={{padding:"6px 12px",borderRadius:7,border:`1px solid ${st.border}`,background:st.bg,color:st.text,fontSize:12,fontWeight:700,cursor:"pointer"}}>
                {k} — {st.label}
              </button>
            )
          })}
        </div>
        {!esSemana && (
          <div style={{fontSize:11,color:B.textSub,marginTop:8}}>
            {rows.length} alumno{rows.length!==1?"s":""} {showAll ? "en total" : "con clase este día"}
          </div>
        )}
      </div>

      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,overflow:"auto"}}>
        <table style={{borderCollapse:"collapse",minWidth:"100%"}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${B.border}`}}>
              <th style={{padding:"10px 16px",textAlign:"left",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase",minWidth:140}}>Alumno</th>
              {dispCols.map(c => (
                <th key={c.f} style={{padding:"8px 10px",textAlign:"center",fontSize:10,color:c.f===hoy?B.gold:B.textSub,fontWeight:600,whiteSpace:"nowrap"}}>
                  <div style={{fontSize:10,fontWeight:700}}>{c.dia}</div>
                  <div style={{fontSize:9,opacity:0.85}}>{fCorta(c.f)}{c.f===hoy?" ★":""}</div>
                </th>
              ))}
              <th style={{padding:"10px 10px",textAlign:"center",fontSize:10,color:B.textSub,fontWeight:600}}>%</th>
              {!esSemana && <th style={{padding:"10px 8px",textAlign:"center",fontSize:10,color:B.textSub,fontWeight:600}}>Tema</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={dispCols.length + (esSemana?2:3)} style={{padding:"20px 16px",textAlign:"center",fontSize:12,color:B.textMuted}}>
                Nadie asignado este día en la agenda. Tocá "Ver todos" para marcar igual.
              </td></tr>
            )}
            {rows.map((s, si) => {
              const pct = overallPct(s)
              const paq = paqueteEnFecha(s, focusDate)   // aviso para decirle en la cancha
              return (
                <tr key={s.id} style={{borderBottom:si<rows.length-1?`1px solid ${B.border}`:"none"}}
                  onMouseEnter={e=>e.currentTarget.style.background=B.bg}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{padding:"8px 16px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:7}}>
                      <div style={{width:24,height:24,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:700,color:B.gold,border:`1px solid ${B.border}`}}>{s.iniciales}</div>
                      <span style={s.estado==="VENCIDO"
                        ? {fontSize:11,color:"#f87171",whiteSpace:"nowrap",border:`1px solid ${B.dangerBorder}`,background:B.dangerBg,padding:"2px 7px",borderRadius:6,fontWeight:600}
                        : {fontSize:11,color:B.text,whiteSpace:"nowrap"}}>{s.nombre}</span>
                    </div>
                    {paq && (
                      <div style={{marginTop:3,marginLeft:31}}>
                        <span style={paq.tipo === "ultima"
                          ? {fontSize:10,fontWeight:700,color:B.bgDark,background:B.gold,padding:"2px 7px",borderRadius:6,whiteSpace:"nowrap"}
                          : {fontSize:10,fontWeight:700,color:"#fff",background:"#dc2626",padding:"2px 7px",borderRadius:6,whiteSpace:"nowrap"}}>
                          {paq.tipo === "ultima" ? "⚠ Última clase del paquete"
                            : paq.debe > 0 ? `Sin clases · debe ${paq.debe}` : "Sin clases pagas"}
                        </span>
                      </div>
                    )}
                    {!esSemana && temaDe(s, focusDate) && (
                      <div style={{fontSize:10,color:B.gold,marginTop:3,marginLeft:31,whiteSpace:"nowrap"}}>◆ {temaDe(s, focusDate)}</div>
                    )}
                  </td>
                  {dispCols.map((c) => {
                    const marca = s.asistencia.find(a => a.f === c.f)?.m || ""
                    return (
                      <td key={c.f} style={{padding:"4px 5px",textAlign:"center"}}>
                        <button onClick={() => cycle(s, c.f, marca)} style={cellBtn(marca, c.f===hoy)}>{marca || "·"}</button>
                      </td>
                    )
                  })}
                  <td style={{padding:"8px 10px",textAlign:"center"}}>
                    <span style={{fontSize:11,fontWeight:600,color:pct===null?B.textMuted:pct>=75?B.gold:pct>=50?"#fbbf24":"#f87171"}}>
                      {pct !== null ? `${pct}%` : "—"}
                    </span>
                  </td>
                  {!esSemana && (
                    <td style={{padding:"6px 8px",textAlign:"center"}}>
                      <button onClick={()=>abrirDetalle(s, focusDate)} title="Tema y comentario de la clase"
                        style={{background:temaDe(s,focusDate)?B.goldBg:"transparent",border:`1px solid ${temaDe(s,focusDate)?B.goldBorder:B.border}`,borderRadius:7,padding:"4px 9px",cursor:"pointer",fontSize:14}}>📝</button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      </>
      )}

      {/* Modal: tema + comentario de la clase de un alumno */}
      {det && (
        <div onClick={()=>setDet(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:20,width:"100%",maxWidth:380,maxHeight:"90vh",overflowY:"auto"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
              <div style={{width:34,height:34,background:avatarColor(det.s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#fff"}}>{det.s.iniciales}</div>
              <div>
                <div style={{fontSize:15,fontWeight:700,color:B.text}}>{det.s.nombre}</div>
                <div style={{fontSize:11,color:B.textSub}}>Clase del {det.fecha}</div>
              </div>
            </div>

            <div style={{fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1,margin:"14px 0 6px"}}>Asistencia</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {["P","I","X","R"].map(k => {
                const on = dMarca===k, st=AT[k]
                return <button key={k} onClick={()=>setDMarca(k)}
                  style={{padding:"6px 12px",borderRadius:7,border:`1px solid ${on?st.border:B.border}`,background:on?st.bg:"transparent",color:on?st.text:B.textSub,fontSize:12,fontWeight:700,cursor:"pointer"}}>{k}</button>
              })}
            </div>

            <div style={{fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1,margin:"16px 0 6px"}}>Tema trabajado</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {temasOrden.map(t => {
                const on = dTema===t.nombre
                return <button key={t.id} onClick={()=>setDTema(on?"":t.nombre)}
                  style={{padding:"6px 11px",borderRadius:16,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:"transparent",color:on?B.gold:B.textSub,fontSize:12,fontWeight:on?700:400,cursor:"pointer"}}>{t.nombre}</button>
              })}
            </div>
            <div style={{display:"flex",gap:6,marginTop:8}}>
              <input value={nuevoTema} onChange={e=>setNuevoTema(e.target.value)} placeholder="+ Golpe/tema nuevo..."
                style={{flex:1,padding:"8px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}/>
              <button onClick={()=>agregarTema(nuevoTema)} style={{padding:"8px 12px",borderRadius:8,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>Agregar</button>
            </div>

            {dTema && onSetHabilidad && (() => {
              const golpeSel = temas.find(t => t.nombre === dTema)
              if (!golpeSel) return null
              const liveS = students.find(x => x.id === det.s.id) || det.s
              const habil = liveS.habilidades || {}
              const Pips = ({ skillId }) => {
                const niv = habil[skillId] || 0
                return (
                  <div style={{display:"flex",gap:4}}>
                    {[1,2,3,4].map(lvl => {
                      const on = niv>=lvl
                      return <button key={lvl} onClick={()=>onSetHabilidad(det.s.id, skillId, niv===lvl?lvl-1:lvl)}
                        style={{width:24,height:24,borderRadius:6,cursor:"pointer",border:`1px solid ${on?B.gold:B.border}`,background:on?B.gold:"transparent",color:on?B.bgDark:B.textSub,fontSize:10,fontWeight:700}}>{lvl}</button>
                    })}
                  </div>
                )
              }
              return (
                <div style={{marginTop:14,background:B.bg,border:`1px solid ${B.goldBorder}`,borderRadius:12,padding:"12px 14px"}}>
                  <div style={{fontSize:11,color:B.gold,textTransform:"uppercase",letterSpacing:1,marginBottom:10}}>Nivel conseguido — {golpeSel.nombre}</div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"4px 0"}}>
                    <span style={{fontSize:12,color:B.text,fontWeight:600,flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{golpeSel.nombre} (general)</span>
                    <Pips skillId={golpeSel.id}/>
                  </div>
                  {(golpeSel.subs||[]).map(sub => (
                    <div key={sub.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"4px 0 4px 12px"}}>
                      <span style={{fontSize:12,color:B.textSub,flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>› {sub.nombre}</span>
                      <Pips skillId={sub.id}/>
                    </div>
                  ))}
                  <div style={{display:"flex",gap:5,marginTop:8}}>
                    <input value={subTxt[golpeSel.id]||""} onChange={e=>setSubTxt(st=>({...st,[golpeSel.id]:e.target.value}))} placeholder="+ sub (derecha, revés...)"
                      style={{flex:1,padding:"6px 9px",background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:7,color:B.text,fontSize:12,outline:"none"}}/>
                    <button onClick={()=>agregarSub(golpeSel, subTxt[golpeSel.id])} style={{padding:"6px 11px",borderRadius:7,border:`1px solid ${B.goldBorder}`,background:"transparent",color:B.gold,fontSize:12,fontWeight:700,cursor:"pointer"}}>+ sub</button>
                  </div>
                  <div style={{fontSize:9,color:B.textMuted,marginTop:8}}>Marcá base y cada sub por separado · se guardan al toque</div>
                </div>
              )
            })()}

            <div style={{fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1,margin:"16px 0 6px"}}>Comentario para el alumno</div>
            <textarea value={dComent} onChange={e=>setDComent(e.target.value)} rows={3}
              placeholder="Ej: mejoró la volea de revés, le costó la salida de pared..."
              style={{width:"100%",padding:"10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none",resize:"vertical",fontFamily:"inherit"}}/>

            <button onClick={guardarDetalle} style={{width:"100%",marginTop:14,padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Guardar</button>
            <button onClick={()=>setDet(null)} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cancelar</button>
          </div>
        </div>
      )}

      {/* Modal: gestionar lista de temas */}
      {temasOpen && (
        <div onClick={()=>setTemasOpen(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:20,width:"100%",maxWidth:360,maxHeight:"85vh",overflowY:"auto"}}>
            <div style={{fontSize:15,fontWeight:700,color:B.gold,marginBottom:4}}>Golpes y sub-habilidades</div>
            <div style={{fontSize:12,color:B.textSub,marginBottom:14}}>Cada golpe tiene su nivel. Sumale sub-etiquetas (cortada, alta...) solo cuando las corregís por separado.</div>
            <div style={{display:"flex",gap:6,marginBottom:14}}>
              <input value={nuevoTema} onChange={e=>setNuevoTema(e.target.value)} placeholder="Nuevo golpe..."
                style={{flex:1,padding:"9px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}/>
              <button onClick={()=>agregarTema(nuevoTema)} style={{padding:"9px 14px",borderRadius:8,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>+</button>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {temas.length===0 && <div style={{fontSize:12,color:B.textMuted}}>Sin golpes todavía.</div>}
              {temasOrden.map(t => (
                <div key={t.id} style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:10,padding:"10px 12px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontSize:13,color:B.text,fontWeight:600}}>{t.nombre}</span>
                    <button onClick={()=>borrarTema(t)} style={{background:"transparent",border:"none",color:B.textMuted,cursor:"pointer",fontSize:14}}>🗑</button>
                  </div>
                  {(t.subs||[]).length>0 && (
                    <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:8}}>
                      {t.subs.map(sub => (
                        <span key={sub.id} style={{display:"inline-flex",alignItems:"center",gap:5,background:B.goldBg,border:`1px solid ${B.goldBorder}`,borderRadius:14,padding:"3px 9px",fontSize:11,color:B.gold}}>
                          {sub.nombre}
                          <button onClick={()=>borrarSub(t,sub)} style={{background:"transparent",border:"none",color:B.gold,cursor:"pointer",fontSize:12,padding:0,lineHeight:1}}>×</button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div style={{display:"flex",gap:5,marginTop:8}}>
                    <input value={subTxt[t.id]||""} onChange={e=>setSubTxt(s=>({...s,[t.id]:e.target.value}))} placeholder="+ sub (cortada, alta...)"
                      style={{flex:1,padding:"6px 9px",background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:7,color:B.text,fontSize:12,outline:"none"}}/>
                    <button onClick={()=>agregarSub(t, subTxt[t.id])} style={{padding:"6px 11px",borderRadius:7,border:`1px solid ${B.goldBorder}`,background:"transparent",color:B.gold,fontSize:12,fontWeight:700,cursor:"pointer"}}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={()=>setTemasOpen(false)} style={{width:"100%",marginTop:16,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  )
}
