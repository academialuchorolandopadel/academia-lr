// src/components/AdminDatos.jsx
import { useState } from "react"
import { B, fmtFull, fmtFechaCorta, MESES, CAP_TIPO, anioActual, aniosConDatos, partesFecha, fechaDe, dateKey } from "../constants"
import { ImportarPretemporada } from "./ImportarPretemporada"

// Se muestra al pie de esta pantalla: sirve para confirmar que cada celu/tablet ya tiene la versión nueva
const VERSION_APP = "concepto de pago · dic. 2026"

const hoyTxt = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` }

const esc = (v) => {
  const s = v == null ? "" : String(v)
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s
}
const toCSV = (headers, rows) =>
  "\uFEFF" + [headers.join(";"), ...rows.map(r => r.map(esc).join(";"))].join("\n")

const descargar = (nombre, contenido, tipo) => {
  try {
    const blob = new Blob([contenido], { type: tipo })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click()
    setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 1500)
  } catch (e) { alert("No se pudo descargar el archivo.") }
}

export function AdminDatos({ students, schedule, planes, consejos, income, onImportarPretemporada }) {
  const fecha = hoyTxt()
  const [repMes, setRepMes] = useState(new Date().getMonth())  // 0-indexado
  const [repAnio, setRepAnio] = useState(anioActual())
  const anios = aniosConDatos(students)

  const backupCompleto = () => {
    const data = {
      app: "Academia LR",
      exportado: new Date().toISOString(),
      alumnos: students,
      agenda: schedule,
      planes,
      consejos,
      ingresos: income,
    }
    descargar(`academia-lr-backup-${fecha}.json`, JSON.stringify(data, null, 2), "application/json")
  }

  const exportarAlumnos = () => {
    const headers = ["Nombre","Plan","Estado","Abonadas","Realizadas","Disponibles","Telefono","Email","PIN","Archivado"]
    const rows = [...students]
      .sort((a,b)=>a.nombre.localeCompare(b.nombre))
      .map(s => [s.nombre, s.plan, s.estado, s.abonadas, s.realizadas, (s.abonadas-s.realizadas), s.tel||"", s.email||"", s.pin||"", s.archivado?"Sí":"No"])
    descargar(`alumnos-${fecha}.csv`, toCSV(headers, rows), "text/csv")
  }

  const exportarPagos = () => {
    const headers = ["Alumno","Fecha","Mes","Concepto","Monto","Clases"]
    const rows = []
    students.forEach(s => (s.pagosDetalle||[]).forEach(p =>
      rows.push([s.nombre, p.fecha?fmtFechaCorta(p.fecha):"", p.mes||"", p.concepto==="pretemporada"?"Pretemporada":"Clases", p.monto||0, p.clases!=null?p.clases:""])))
    rows.sort((a,b)=> String(a[0]).localeCompare(String(b[0])))
    descargar(`pagos-${fecha}.csv`, toCSV(headers, rows), "text/csv")
  }

  const exportarAsistencia = () => {
    const headers = ["Alumno","Fecha","Marca"]
    const rows = []
    students.forEach(s => (s.asistencia||[]).forEach(a =>
      rows.push([s.nombre, a.f, a.m])))
    rows.sort((a,b)=> String(a[0]).localeCompare(String(b[0])) || dateKey(a[1]) - dateKey(b[1]))
    descargar(`asistencia-${fecha}.csv`, toCSV(headers, rows), "text/csv")
  }

  // Lunes=1 ... Sábado=6 en la convención de Date.getDay(), y su inversa
  const DIA_A_JSDAY = { "Lunes":1, "Martes":2, "Miércoles":3, "Jueves":4, "Viernes":5, "Sábado":6 }
  const JSDAY_A_DIA = Object.fromEntries(Object.entries(DIA_A_JSDAY).map(([k,v]) => [v,k]))

  const exportarReporteEconomico = () => {
    const anio = repAnio
    const mesNum = repMes + 1               // 1-12
    const mesLabel = MESES[repMes]
    const diasEnMes = new Date(anio, mesNum, 0).getDate()

    // Ingreso cobrado + cantidad de pagos: pagosDetalle con fecha "YYYY-MM-DD" en ese año+mes.
    // La pretemporada va aparte: las métricas por hora y por alumno-clase son solo de clases.
    let ingresoCobrado = 0, cantPagos = 0, ingresoPretemp = 0
    students.forEach(s => (s.pagosDetalle||[]).forEach(p => {
      if (!p.fecha) return
      const [py, pm] = p.fecha.split("-").map(Number)
      if (py !== anio || pm !== mesNum) return
      if (p.concepto === "pretemporada") { ingresoPretemp += (p.monto||0); return }
      ingresoCobrado += (p.monto||0); cantPagos++
    }))

    // Alumno-clases + días trabajados: asistencia P/I/R en ese mes y año ("DD/MM/AAAA")
    let alumnoClases = 0
    const diasConClase = new Set()
    students.forEach(s => (s.asistencia||[]).forEach(a => {
      if (!["P","I","R"].includes(a.m)) return
      const { m: mm, y: yy } = partesFecha(a.f)
      if (mm !== mesNum || yy !== anio) return
      alumnoClases++
      diasConClase.add(a.f)
    }))
    const diasTrabajados = diasConClase.size

    // Horas disponibles / dictadas / formato: recorremos cada día del mes cruzando la Agenda
    // (asign de hoy) contra la asistencia real de esa fecha. Aproximación: usa la Agenda actual
    // aplicada a semanas pasadas, y no ve clases que ocurrieron fuera de lo asignado en Agenda.
    const porNombre    = new Map(students.map(s => [s.nombre, s]))
    const horasAgenda  = schedule?.horas || []
    const tiposAgenda  = schedule?.tipos || {}
    const asignAgenda  = schedule?.asign || {}

    let horasDisponibles = 0, horasDictadas = 0
    let horasIndividual = 0, horasPareja = 0, horasGrupal = 0

    for (let d = 1; d <= diasEnMes; d++) {
      const jsDay = new Date(anio, mesNum-1, d).getDay()
      const dia = JSDAY_A_DIA[jsDay]
      if (!dia) continue   // domingo: sin clases
      const fechaDia = fechaDe(new Date(anio, mesNum-1, d))
      horasAgenda.forEach(h => {
        const key = `${dia}|${h}`
        if (!tiposAgenda[key]) return   // hora no habilitada ese día
        horasDisponibles++
        const presentes = (asignAgenda[key] || []).filter(nombre => {
          const st = porNombre.get(nombre)
          return st && (st.asistencia||[]).some(a => a.f === fechaDia && ["P","I","R"].includes(a.m))
        })
        if (presentes.length === 0) return
        horasDictadas++
        if (presentes.length === 1) horasIndividual++
        else if (presentes.length === 2) horasPareja++
        else horasGrupal++
      })
    }

    const ocupacionPct          = horasDisponibles ? Math.round((horasDictadas/horasDisponibles)*100) : 0
    const alumnosPromXHora      = horasDictadas ? Math.round((alumnoClases/horasDictadas)*10)/10 : 0
    const ingresoPorHora        = horasDictadas ? Math.round(ingresoCobrado/horasDictadas) : 0
    const ingresoPorAlumnoClase = alumnoClases ? Math.round(ingresoCobrado/alumnoClases) : 0

    const headers = [
      "Mes","Año","Ingreso cobrado (clases)","Cantidad de pagos",
      "Alumno-clases","Días trabajados",
      "Horas disponibles","Horas dictadas","Ocupación %",
      "Horas individuales","Horas en pareja","Horas grupales","Alumnos promedio por hora",
      "Ingreso por hora dictada","Ingreso por alumno-clase",
      "Ingreso pretemporada","Ingreso total",
    ]
    const rows = [[
      mesLabel, anio, ingresoCobrado, cantPagos,
      alumnoClases, diasTrabajados,
      horasDisponibles, horasDictadas, ocupacionPct,
      horasIndividual, horasPareja, horasGrupal, alumnosPromXHora,
      ingresoPorHora, ingresoPorAlumnoClase,
      ingresoPretemp, ingresoCobrado + ingresoPretemp,
    ]]
    descargar(`reporte-economico-${mesLabel.toLowerCase()}-${anio}.csv`, toCSV(headers, rows), "text/csv")
  }

  const exportarDetalleClases = () => {
    const anio = repAnio
    const mesNum = repMes + 1
    const mesLabel = MESES[repMes]
    const diasEnMes = new Date(anio, mesNum, 0).getDate()

    const porNombre    = new Map(students.map(s => [s.nombre, s]))
    const horasAgenda   = schedule?.horas || []
    const tiposAgenda   = schedule?.tipos || {}
    const asignAgenda   = schedule?.asign || {}

    const filas = []
    for (let d = 1; d <= diasEnMes; d++) {
      const jsDay = new Date(anio, mesNum-1, d).getDay()
      const dia = JSDAY_A_DIA[jsDay]
      if (!dia) continue
      const fechaDia = fechaDe(new Date(anio, mesNum-1, d))
      horasAgenda.forEach(h => {
        const key = `${dia}|${h}`
        const tipo = tiposAgenda[key]
        if (!tipo) return   // celda no habilitada
        const asignados = asignAgenda[key] || []
        const presentes = asignados.filter(nombre => {
          const st = porNombre.get(nombre)
          return st && (st.asistencia||[]).some(a => a.f === fechaDia && ["P","I","R"].includes(a.m))
        })
        const cap = CAP_TIPO[tipo] || 0
        const formatoDerivado = presentes.length===0 ? "" : presentes.length===1 ? "individual" : presentes.length===2 ? "pareja" : "grupal"
        filas.push([
          fechaDia, h, tipo,
          asignados.length, asignados.join(", "),
          presentes.length, presentes.join(", "),
          formatoDerivado,
          asignados.length > cap ? "SÍ" : "No",
        ])
      })
    }
    filas.sort((a,b) => (dateKey(a[0]) - dateKey(b[0])) || String(a[1]).localeCompare(String(b[1])))

    const headers = ["Fecha","Hora","Tipo configurado","Alumnos asignados","Nombres asignados","Alumnos presentes","Nombres presentes","Formato derivado","¿Asignados > capacidad?"]
    descargar(`detalle-clases-${mesLabel.toLowerCase()}-${anio}.csv`, toCSV(headers, filas), "text/csv")
  }

  const totalPagos = students.reduce((acc,s)=> acc + (s.pagosDetalle||[]).reduce((b,p)=>b+(p.monto||0),0), 0)

  const Card = ({ titulo, desc, boton, onClick, destacado }) => (
    <div style={{background:B.bgCard,border:`1px solid ${destacado?B.goldBorder:B.border}`,borderRadius:12,padding:18,display:"flex",flexDirection:"column",gap:10}}>
      <div>
        <div style={{fontSize:14,fontWeight:700,color:B.text,marginBottom:4}}>{titulo}</div>
        <div style={{fontSize:12,color:B.textSub,lineHeight:1.5}}>{desc}</div>
      </div>
      <button onClick={onClick}
        style={{padding:"10px",borderRadius:9,border:destacado?"none":`1px solid ${B.border}`,background:destacado?B.gold:"transparent",color:destacado?B.bgDark:B.text,fontSize:13,fontWeight:700,cursor:"pointer"}}>
        {boton}
      </button>
    </div>
  )

  return (
    <div style={{padding:24}}>
      <div style={{marginBottom:18}}>
        <h1 style={{fontSize:22,fontWeight:700,color:B.text,margin:0}}>Datos y copias</h1>
        <p style={{color:B.textSub,fontSize:13,margin:"4px 0 0"}}>Descargá una copia de seguridad cada tanto y guardala en un lugar seguro</p>
      </div>

      <div style={{background:B.bg,border:`1px solid ${B.border}`,borderRadius:12,padding:"12px 16px",marginBottom:18,fontSize:12,color:B.textSub}}>
        {students.length} alumnos · {students.reduce((a,s)=>a+(s.pagosDetalle||[]).length,0)} pagos registrados · {fmtFull(totalPagos)} en pagos
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:12,maxWidth:560}}>
        <Card destacado
          titulo="Copia de seguridad completa (JSON)"
          desc="Guarda TODO: alumnos, asistencia, pagos, agenda, planes y consejos. Es el respaldo principal por si algo se borra o se daña. Hacelo una vez por semana o por mes."
          boton="⬇ Descargar copia completa"
          onClick={backupCompleto}/>
        <Card
          titulo="Alumnos (Excel / CSV)"
          desc="Listado de alumnos con plan, estado, clases y contacto. Se abre en Excel o Google Sheets."
          boton="⬇ Descargar alumnos"
          onClick={exportarAlumnos}/>
        <Card
          titulo="Pagos (Excel / CSV)"
          desc="Todos los pagos con alumno, fecha, monto y clases. Útil para tu contabilidad."
          boton="⬇ Descargar pagos"
          onClick={exportarPagos}/>
        <Card
          titulo="Asistencia (Excel / CSV)"
          desc="Todas las marcas de asistencia (fecha y resultado) de cada alumno."
          boton="⬇ Descargar asistencia"
          onClick={exportarAsistencia}/>

        <div style={{background:B.bgCard,border:`1px solid ${B.goldBorder}`,borderRadius:12,padding:18,display:"flex",flexDirection:"column",gap:10}}>
          <div>
            <div style={{fontSize:14,fontWeight:700,color:B.text,marginBottom:4}}>Reporte económico mensual (CSV)</div>
            <div style={{fontSize:12,color:B.textSub,lineHeight:1.5}}>
              Ingreso cobrado, alumno-clases, horas disponibles/dictadas, ocupación, desglose
              individual/pareja/grupal e ingreso por hora y por alumno-clase. Horas dictadas y
              formato se estiman cruzando la Agenda actual con la asistencia real del mes.
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <select value={repMes} onChange={e=>setRepMes(Number(e.target.value))}
              style={{flex:1,padding:"8px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}>
              {MESES.map((m,i) => <option key={m} value={i}>{m}</option>)}
            </select>
            <select value={repAnio} onChange={e=>setRepAnio(Number(e.target.value))}
              style={{padding:"8px 10px",background:B.bg,border:`1px solid ${B.border}`,borderRadius:8,color:B.text,fontSize:13,outline:"none"}}>
              {anios.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <button onClick={exportarReporteEconomico}
            style={{padding:"10px",borderRadius:9,border:"none",background:B.gold,color:B.bgDark,fontSize:13,fontWeight:700,cursor:"pointer"}}>
            ⬇ Descargar reporte económico
          </button>
          <button onClick={exportarDetalleClases}
            style={{padding:"10px",borderRadius:9,border:`1px solid ${B.goldBorder}`,background:"transparent",color:B.gold,fontSize:13,fontWeight:700,cursor:"pointer"}}>
            ⬇ Descargar detalle de clases (diagnóstico)
          </button>
        </div>

        {onImportarPretemporada && <ImportarPretemporada students={students} onImportar={onImportarPretemporada}/>}
      </div>

      <div style={{fontSize:11,color:B.textMuted,marginTop:18,maxWidth:560,lineHeight:1.6}}>
        La copia completa (JSON) es la que sirve para restaurar si pasa algo. Los archivos de Excel son para consultar o llevar tu contabilidad aparte. Los archivos quedan en la carpeta de Descargas de tu dispositivo.
        <div style={{marginTop:8}}>Versión: {VERSION_APP}</div>
      </div>
    </div>
  )
}
