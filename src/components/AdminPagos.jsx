// src/components/AdminPagos.jsx
import { useState } from "react"
import { B, MESES, fmt, fmtFull, fmtFechaCorta, avatarColor, anioActual, anioPago, mesPago, aniosConDatos, esParticipante, esPagoPretemp, CONCEPTOS_PAGO } from "../constants"

const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` }
const inp = {width:"100%",margin:"4px 0 12px",padding:"10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:14,outline:"none"}
const lbl = {fontSize:11,color:B.textSub,textTransform:"uppercase",letterSpacing:1}
const AZUL = "#93b4f5"   // pagos de pretemporada en la grilla

// Elegir concepto: Clases (suma clases al paquete) o Pretemporada (no suma clases)
function ElegirConcepto({ valor, onChange }) {
  return (
    <div style={{display:"flex",gap:6,margin:"4px 0 12px"}}>
      {CONCEPTOS_PAGO.map(c => {
        const on = valor === c.id
        return (
          <button key={c.id} onClick={()=>onChange(c.id)}
            style={{flex:1,padding:"9px 6px",borderRadius:8,border:`1px solid ${on?B.gold:B.border}`,background:on?B.goldBg:"transparent",color:on?B.gold:B.textSub,fontSize:13,fontWeight:on?700:400,cursor:"pointer"}}>
            {c.nombre}
          </button>
        )
      })}
    </div>
  )
}

export function AdminPagos({ students, onAddPayment, onUpdatePayment, onRemovePayment }) {
  const [nuevo, setNuevo]       = useState(false)
  const [sel, setSel]           = useState(null)
  const [editando, setEditando] = useState(false)

  const [fSid, setFSid]       = useState("")
  const [fMonto, setFMonto]   = useState("")
  const [fClases, setFClases] = useState("")
  const [fFecha, setFFecha]   = useState(hoyISO())
  const [fConcepto, setFConcepto] = useState("clases")
  const [anio, setAnio]       = useState(anioActual())   // la grilla muestra un año a la vez

  const anios    = aniosConDatos(students)
  // Clases: solo alumnos. Pretemporada: alumnos y participantes.
  const pretemp  = fConcepto === "pretemporada"
  const activos  = students.filter(s => !s.archivado && (pretemp || !esParticipante(s)))
  const delAnio  = (s) => (s.pagosDetalle || []).filter(p => anioPago(p) === anio)
  const conPagos = students.filter(s => delAnio(s).length > 0)
                           .sort((a,b) => a.nombre.localeCompare(b.nombre))
  // Columnas = meses (0–11) de ese año que tienen algún pago
  const cols = MESES.map((_, i) => i).filter(i => conPagos.some(s => delAnio(s).some(p => mesPago(p) === i)))
  const pagosDe = (s, i) => delAnio(s).filter(p => mesPago(p) === i)
  const totalDe = (s) => delAnio(s).reduce((a,p) => a + (p.monto||0), 0)

  const mesNom  = MESES[new Date().getMonth()]
  const anioAct = new Date().getFullYear(), mesAct = new Date().getMonth()+1
  const cobradoMes = students.reduce((a,s) => a + (s.pagosDetalle||[])
    .filter(p => p.fecha && Number(p.fecha.slice(0,4))===anioAct && Number(p.fecha.slice(5,7))===mesAct)
    .reduce((b,p) => b + (p.monto||0), 0), 0)

  const abrirNuevo = () => { setFSid(""); setFMonto(""); setFClases(""); setFFecha(hoyISO()); setFConcepto("clases"); setNuevo(true) }
  const cambiarConcepto = (c) => {
    setFConcepto(c)
    // Un participante no puede tener un pago de clases: si estaba elegido, se limpia
    if (c === "clases") { const s = students.find(x => x.id === fSid); if (s && esParticipante(s)) setFSid("") }
  }
  const guardarNuevo = () => {
    if (!fSid || !(Number(fMonto) > 0)) return
    onAddPayment(fSid, { monto: Number(fMonto), clases: pretemp ? 0 : (Number(fClases)||0), fecha: fFecha, concepto: fConcepto })
    setNuevo(false)
  }
  const abrirPago = (s, p) => { setSel({ ...p, sid: s.id, nombre: s.nombre, iniciales: s.iniciales }); setEditando(false) }
  const abrirEditar = () => { setFMonto(String(sel.monto)); setFClases(sel.clases!=null?String(sel.clases):""); setFFecha(sel.fecha||hoyISO()); setFConcepto(sel.concepto || "clases"); setEditando(true) }
  const guardarEdit = () => {
    if (!(Number(fMonto) > 0)) return
    onUpdatePayment(sel.sid, sel.id, { monto: Number(fMonto), clases: pretemp ? 0 : (Number(fClases)||0), fecha: fFecha, concepto: fConcepto })
    setSel(null); setEditando(false)
  }
  const quitar = () => {
    if (window.confirm(esPagoPretemp(sel) ? `¿Quitar este pago de pretemporada de ${sel.nombre}?` : `¿Quitar este pago de ${sel.nombre}? Se descuentan sus clases del paquete.`)) {
      onRemovePayment(sel.sid, sel.id); setSel(null); setEditando(false)
    }
  }
  const cerrar = () => { setNuevo(false); setSel(null); setEditando(false) }

  return (
    <div style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Pagos</h1>
          <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>Cobrado en {mesNom}: <b style={{color:B.gold}}>{fmtFull(cobradoMes)}</b> · tocá un monto para ver el detalle</p>
        </div>
        <button onClick={abrirNuevo}
          style={{padding:"9px 16px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
          + Registrar pago
        </button>
      </div>

      {anios.length > 1 && (
        <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
          {anios.map(a => (
            <button key={a} onClick={()=>setAnio(a)}
              style={{padding:"6px 12px",borderRadius:8,border:`1px solid ${anio===a?B.gold:B.border}`,background:anio===a?B.goldBg:B.bgCard,color:anio===a?B.gold:B.textSub,fontSize:12,fontWeight:anio===a?700:400,cursor:"pointer"}}>
              {a}
            </button>
          ))}
        </div>
      )}

      <div style={{background:B.bgCard,border:`1px solid ${B.border}`,borderRadius:12,overflow:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${B.border}`}}>
              <th style={{padding:"10px 16px",textAlign:"left",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase",whiteSpace:"nowrap"}}>Alumno</th>
              {cols.map(m => <th key={m} style={{padding:"10px 12px",textAlign:"right",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase",whiteSpace:"nowrap"}}>{MESES[m].slice(0,3)}</th>)}
              <th style={{padding:"10px 12px",textAlign:"right",fontSize:10,color:B.textSub,fontWeight:600,textTransform:"uppercase"}}>Total</th>
            </tr>
          </thead>
          <tbody>
            {conPagos.map((s,i) => (
              <tr key={s.id} style={{borderBottom:i<conPagos.length-1?`1px solid ${B.border}`:"none"}}>
                <td style={{padding:"11px 16px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:26,height:26,background:avatarColor(s.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:B.gold,border:`1px solid ${B.border}`}}>{s.iniciales}</div>
                    <span style={{fontSize:12,color:B.text,whiteSpace:"nowrap"}}>{s.nombre}</span>
                  </div>
                </td>
                {cols.map(m => {
                  const pays = pagosDe(s, m)
                  return (
                    <td key={m} style={{padding:"8px 12px",textAlign:"right",verticalAlign:"top"}}>
                      {pays.length === 0
                        ? <span style={{fontSize:12,color:B.textMuted}}>—</span>
                        : <div style={{display:"flex",flexDirection:"column",gap:3,alignItems:"flex-end"}}>
                            {pays.map((p,j) => (
                              <button key={p.id||j} onClick={()=>abrirPago(s,p)}
                                style={{background:"transparent",border:"none",padding:0,cursor:"pointer",fontSize:12,color:esPagoPretemp(p)?AZUL:B.gold,fontWeight:500,textDecoration:pays.length>1?"underline":"none"}}>
                                {esPagoPretemp(p) ? "PT " : ""}{fmt(p.monto)}
                              </button>
                            ))}
                          </div>}
                    </td>
                  )
                })}
                <td style={{padding:"11px 12px",textAlign:"right"}}>
                  <span style={{fontSize:12,fontWeight:700,color:B.text}}>{fmt(totalDe(s))}</span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{borderTop:`1px solid ${B.border}`,background:B.bg}}>
              <td style={{padding:"10px 16px",fontSize:11,fontWeight:700,color:B.textSub}}>TOTALES {anio}</td>
              {cols.map(m => {
                const t = conPagos.reduce((a,s) => a + pagosDe(s,m).reduce((b,p)=>b+(p.monto||0),0), 0)
                return <td key={m} style={{padding:"10px 12px",textAlign:"right",fontSize:11,fontWeight:700,color:B.gold}}>{t?fmt(t):"—"}</td>
              })}
              <td style={{padding:"10px 12px",textAlign:"right",fontSize:12,fontWeight:700,color:B.gold}}>
                {fmt(conPagos.reduce((a,s)=>a+totalDe(s),0))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {conPagos.length===0 && <div style={{fontSize:13,color:B.textMuted,marginTop:14}}>Sin pagos registrados en {anio}.</div>}
      {conPagos.some(s => delAnio(s).some(esPagoPretemp)) && <div style={{fontSize:11,color:B.textMuted,marginTop:10}}><span style={{color:AZUL,fontWeight:600}}>PT</span> = pago de pretemporada (no suma clases al paquete)</div>}

      {nuevo && (
        <div onClick={cerrar} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:22,width:"100%",maxWidth:360,maxHeight:"88vh",overflowY:"auto"}}>
            <div style={{fontSize:15,fontWeight:700,color:B.gold,marginBottom:14}}>{pretemp ? "Registrar pago de pretemporada" : "Registrar pago (nuevo paquete)"}</div>
            <label style={lbl}>Concepto</label>
            <ElegirConcepto valor={fConcepto} onChange={cambiarConcepto}/>
            <label style={lbl}>{pretemp ? "Alumno o participante" : "Alumno"}</label>
            <select value={fSid} onChange={e=>setFSid(e.target.value)} style={inp}>
              <option value="">{pretemp ? "Elegí a la persona…" : "Elegí un alumno…"}</option>
              {activos.map(s => <option key={s.id} value={s.id}>{s.nombre}{esParticipante(s) ? " (participante)" : ""}</option>)}
            </select>
            <label style={lbl}>Monto (₲)</label>
            <input type="number" inputMode="numeric" value={fMonto} onChange={e=>setFMonto(e.target.value)} placeholder="650000" style={inp}/>
            {!pretemp && <>
              <label style={lbl}>Clases que cubre este pago</label>
              <input type="number" inputMode="numeric" value={fClases} onChange={e=>setFClases(e.target.value)} placeholder="8" style={inp}/>
            </>}
            {pretemp && <div style={{fontSize:11,color:B.textSub,margin:"-4px 0 12px",lineHeight:1.4}}>No suma clases al paquete: cuenta solo como ingreso de pretemporada.</div>}
            <label style={lbl}>{pretemp ? "Fecha del pago" : "Fecha del pago (inicio del paquete)"}</label>
            <input type="date" value={fFecha} onChange={e=>setFFecha(e.target.value)} style={inp}/>
            <button onClick={guardarNuevo} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>{pretemp ? "Guardar pago" : "Guardar paquete"}</button>
            <button onClick={cerrar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cancelar</button>
          </div>
        </div>
      )}

      {sel && (
        <div onClick={cerrar} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div onClick={e=>e.stopPropagation()} style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:16,padding:22,width:"100%",maxWidth:360,maxHeight:"88vh",overflowY:"auto"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
              <div style={{width:36,height:36,background:avatarColor(sel.nombre),borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#fff"}}>{sel.iniciales}</div>
              <div style={{fontSize:15,fontWeight:700,color:B.text}}>{sel.nombre}</div>
            </div>

            {!editando ? (
              <>
                <div style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:12,padding:16,marginBottom:14}}>
                  <div style={{fontSize:10,color:B.textSub,textTransform:"uppercase",letterSpacing:1,marginBottom:10}}>{esPagoPretemp(sel) ? "Pago de pretemporada" : "Paquete registrado"}</div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:8}}>
                    <span style={{color:B.textSub}}>Fecha (inicio)</span><span style={{color:B.text,fontWeight:600}}>{fmtFechaCorta(sel.fecha)}</span>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:8}}>
                    <span style={{color:B.textSub}}>Monto</span><span style={{color:B.gold,fontWeight:700}}>{fmtFull(sel.monto)}</span>
                  </div>
                  {esPagoPretemp(sel)
                    ? <div style={{display:"flex",justifyContent:"space-between",fontSize:13}}>
                        <span style={{color:B.textSub}}>Concepto</span><span style={{color:AZUL,fontWeight:600}}>Pretemporada</span>
                      </div>
                    : <div style={{display:"flex",justifyContent:"space-between",fontSize:13}}>
                        <span style={{color:B.textSub}}>Clases pagadas</span><span style={{color:B.text,fontWeight:600}}>{sel.clases!=null?sel.clases:"no especificado"}</span>
                      </div>}
                </div>
                <button onClick={abrirEditar} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Editar</button>
                <button onClick={quitar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.dangerBorder}`,background:B.dangerBg,color:"#f87171",fontSize:13,fontWeight:600,cursor:"pointer"}}>Quitar pago</button>
                <button onClick={cerrar} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Cerrar</button>
              </>
            ) : (
              <>
                {!esParticipante(students.find(x => x.id === sel.sid)) && <>
                  <label style={lbl}>Concepto</label>
                  <ElegirConcepto valor={fConcepto} onChange={setFConcepto}/>
                </>}
                <label style={lbl}>Monto (₲)</label>
                <input type="number" inputMode="numeric" value={fMonto} onChange={e=>setFMonto(e.target.value)} style={inp}/>
                {!pretemp && <>
                  <label style={lbl}>Clases que cubre este pago</label>
                  <input type="number" inputMode="numeric" value={fClases} onChange={e=>setFClases(e.target.value)} style={inp}/>
                </>}
                <label style={lbl}>{pretemp ? "Fecha del pago" : "Fecha del pago (inicio del paquete)"}</label>
                <input type="date" value={fFecha} onChange={e=>setFFecha(e.target.value)} style={inp}/>
                <button onClick={guardarEdit} style={{width:"100%",padding:"11px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:14,fontWeight:700,cursor:"pointer"}}>Guardar cambios</button>
                <button onClick={()=>setEditando(false)} style={{width:"100%",marginTop:8,padding:"10px",borderRadius:9,border:`1px solid ${B.border}`,background:"transparent",color:B.textSub,fontSize:13,cursor:"pointer"}}>Volver</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
