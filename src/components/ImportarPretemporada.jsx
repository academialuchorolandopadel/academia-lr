// src/components/ImportarPretemporada.jsx
// Carga en la app la planilla de una pretemporada (el .xlsx de Google Sheets).
// 1) Elegís el año y el archivo  2) revisás a quién se une cada fila  3) importás.
// Cada persona queda con su registro de ese año; reimportar el mismo año lo reemplaza.
import { useState } from "react"
import { B, anioActual, esParticipante } from "../constants"
import { leerXlsx, parsePretemporada, registroPretemporada, mismoNombre } from "../utils/importarPretemporada"

const NUEVO = "nuevo", OMITIR = "omitir"

export function ImportarPretemporada({ students = [], onImportar }) {
  const [anio, setAnio] = useState(anioActual())
  const [filas, setFilas] = useState(null)       // personas leídas de la planilla
  const [destinos, setDestinos] = useState({})   // fila → id | "nuevo" | "omitir"
  const [error, setError] = useState("")
  const [trabajando, setTrabajando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [copiado, setCopiado] = useState(false)

  const personas = [...students].sort((a, b) => a.nombre.localeCompare(b.nombre))
  const anios = []
  for (let a = anioActual() + 1; a >= 2025; a--) anios.push(a)

  const leer = async (e) => {
    const file = e.target.files && e.target.files[0]
    e.target.value = ""
    if (!file) return
    setError(""); setResultado(null); setFilas(null)
    try {
      const lista = parsePretemporada(await leerXlsx(await file.arrayBuffer()))
      if (!lista.length) { setError("La planilla no tiene participantes cargados."); return }
      const d = {}
      lista.forEach(p => {
        const m = students.find(s => mismoNombre(s.nombre, p.nombre))
        d[p.fila] = m ? m.id : NUEVO
      })
      setFilas(lista); setDestinos(d)
    } catch (err) {
      console.error("Leer planilla:", err)
      setError(err && err.message ? err.message : "No se pudo leer el archivo.")
    }
  }

  const aImportar = (filas || []).filter(p => destinos[p.fila] && destinos[p.fila] !== OMITIR)
  const importar = async () => {
    if (!aImportar.length || trabajando) return
    const nuevos = aImportar.filter(p => destinos[p.fila] === NUEVO).length
    if (!window.confirm(`¿Importar la pretemporada ${anio} de ${aImportar.length} persona${aImportar.length === 1 ? "" : "s"}?` + (nuevos ? ` Se crean ${nuevos} participante${nuevos === 1 ? "" : "s"} nuevo${nuevos === 1 ? "" : "s"} con PIN.` : ""))) return
    setTrabajando(true)
    const res = await onImportar(anio, aImportar.map(p => ({ destino: destinos[p.fila], nombre: p.nombre, registro: registroPretemporada(anio, p) })))
    setTrabajando(false)
    setResultado(res); setFilas(null)
  }

  const copiarPines = async () => {
    const txt = resultado.creados.map(c => `${c.nombre}: PIN ${c.pin}`).join("\n")
    try { await navigator.clipboard.writeText(txt); setCopiado(true); setTimeout(() => setCopiado(false), 2000) }
    catch (e) { alert(txt) }
  }

  const sel = { padding: "8px 10px", background: B.bg, border: `1px solid ${B.border}`, borderRadius: 8, color: B.text, fontSize: 13, outline: "none" }
  const nTests = (t) => Object.keys(t || {}).filter(k => k !== "yoyoNivel").length

  return (
    <div style={{ background: B.bgCard, border: `1px solid ${B.goldBorder}`, borderRadius: 12, padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, color: B.text, marginBottom: 4 }}>Importar pretemporada</div>
        <div style={{ fontSize: 12, color: B.textSub, lineHeight: 1.5 }}>
          En Google Sheets: Archivo → Descargar → Microsoft Excel (.xlsx). Después elegí el año y el archivo.
          Cada persona se une a su ficha por el nombre; los que no son alumnos quedan como participantes, con PIN para ver sus resultados.
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <select value={anio} onChange={e => { setAnio(Number(e.target.value)); setResultado(null) }} style={sel}>
          {anios.map(a => <option key={a} value={a}>Pretemporada {a}</option>)}
        </select>
        <label style={{ flex: 1, minWidth: 160, padding: "9px", borderRadius: 9, border: "none", background: B.gold, color: B.bgDark, fontSize: 13, fontWeight: 700, cursor: "pointer", textAlign: "center" }}>
          📄 Elegir planilla (.xlsx)
          <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={leer} style={{ display: "none" }} />
        </label>
      </div>
      {error && <div style={{ fontSize: 12, color: "#f87171" }}>{error}</div>}

      {filas && (
        <div>
          <div style={{ fontSize: 12, color: B.textSub, marginBottom: 8 }}>
            {filas.length} persona{filas.length === 1 ? "" : "s"} en la planilla. Revisá a quién se une cada una:
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {filas.map(p => {
              const dest = destinos[p.fila]
              const existente = students.find(s => s.id === dest)
              const yaTiene = existente && (existente.pretemporadas || []).some(x => x.anio === anio)
              const avisoAlumno = p.alumno === true && dest === NUEVO
              return (
                <div key={p.fila} style={{ background: B.bg, border: `1px solid ${avisoAlumno ? "#fbbf24" : B.border}`, borderRadius: 9, padding: "8px 10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                    <span style={{ fontSize: 13, color: B.text, fontWeight: 600 }}>{p.nombre}</span>
                    <span style={{ fontSize: 10, color: B.textMuted, whiteSpace: "nowrap" }}>{nTests(p.inicio)} tests inicio · {nTests(p.final)} final</span>
                  </div>
                  <select value={dest} onChange={e => setDestinos(d => ({ ...d, [p.fila]: e.target.value }))} style={{ ...sel, width: "100%", marginTop: 6, fontSize: 12 }}>
                    <option value={NUEVO}>➕ Nuevo participante</option>
                    <option value={OMITIR}>✕ No importar</option>
                    {personas.map(s => <option key={s.id} value={s.id}>{s.nombre}{esParticipante(s) ? " (participante)" : ""}{s.archivado ? " (archivado)" : ""}</option>)}
                  </select>
                  {avisoAlumno && <div style={{ fontSize: 11, color: "#fbbf24", marginTop: 4 }}>Está marcado como alumno pero no lo encontré por el nombre: elegilo en la lista.</div>}
                  {yaTiene && <div style={{ fontSize: 11, color: B.textSub, marginTop: 4 }}>Ya tiene la pretemporada {anio}: se reemplaza.</div>}
                </div>
              )
            })}
          </div>
          <button onClick={importar} disabled={!aImportar.length || trabajando}
            style={{ width: "100%", marginTop: 10, padding: "11px", borderRadius: 9, border: "none", background: aImportar.length ? B.gold : B.border, color: B.bgDark, fontSize: 14, fontWeight: 700, cursor: aImportar.length && !trabajando ? "pointer" : "default" }}>
            {trabajando ? "Importando…" : `Importar ${aImportar.length} persona${aImportar.length === 1 ? "" : "s"}`}
          </button>
        </div>
      )}

      {resultado && (
        <div style={{ background: B.bg, border: `1px solid ${B.border}`, borderRadius: 9, padding: "10px 12px", fontSize: 12, color: B.textSub, lineHeight: 1.6 }}>
          <div style={{ color: B.text, fontWeight: 600 }}>✓ Pretemporada {anio} importada</div>
          <div>{resultado.actualizados} en fichas existentes · {resultado.creados.length} participantes nuevos</div>
          {resultado.errores.length > 0 && <div style={{ color: "#f87171" }}>No se pudieron guardar: {resultado.errores.join(", ")}. Revisá la conexión y volvé a importar.</div>}
          {resultado.creados.length > 0 && (
            <>
              <div style={{ marginTop: 6 }}>PIN de cada participante nuevo (para que entren a ver sus resultados):</div>
              {resultado.creados.map(c => <div key={c.pin} style={{ color: B.text }}>{c.nombre}: <b style={{ color: B.gold }}>{c.pin}</b></div>)}
              <button onClick={copiarPines} style={{ marginTop: 6, padding: "7px 12px", borderRadius: 8, border: `1px solid ${B.goldBorder}`, background: B.goldBg, color: B.gold, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                {copiado ? "✓ Copiado" : "📋 Copiar nombres y PIN"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
