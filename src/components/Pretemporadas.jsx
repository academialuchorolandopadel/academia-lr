// src/components/Pretemporadas.jsx
// Historial de pretemporadas de una persona: por año, inicio → final y el cambio;
// si hizo la del año anterior, también cuánto cambió su final respecto de ese año.
// Lo usan la ficha del profe y el portal del alumno/participante (cada uno pasa sus colores).
import { useState } from "react"
import { TESTS_PRETEMP, cambioTest, fmtCambio } from "../constants"

const VERDE = "#4ade80", ROJO = "#f87171"

export function Pretemporadas({ lista = [], c }) {
  const anios = [...lista].sort((a, b) => b.anio - a.anio)
  const [abierto, setAbierto] = useState(anios.length ? anios[0].anio : null)
  if (!anios.length) return <div style={{ fontSize: 12, color: c.muted }}>Todavía no hay pretemporadas cargadas.</div>

  const colorCambio = (cb) => cb == null || cb.mejora == null ? c.sub : cb.mejora ? VERDE : ROJO
  const num = (t, v) => v == null ? "—" : Number(v).toFixed(t.dec).replace(".", ",")

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {anios.map(p => {
        const prev = lista.find(x => x.anio === p.anio - 1) || null
        const open = abierto === p.anio
        const filas = TESTS_PRETEMP.filter(t => (p.inicio || {})[t.id] != null || (p.final || {})[t.id] != null)
        const peso = p.peso || {}
        return (
          <div key={p.anio} style={{ background: c.fondo, border: `1px solid ${open ? c.acentoBorde : c.borde}`, borderRadius: 12, padding: "11px 13px" }}>
            <button onClick={() => setAbierto(open ? null : p.anio)}
              style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", border: "none", padding: 0, cursor: "pointer", textAlign: "left" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: c.texto }}>Pretemporada {p.anio}</div>
                <div style={{ fontSize: 11, color: c.sub, marginTop: 2 }}>
                  {[p.grupo, p.categoria, peso.inicio != null ? `${String(peso.inicio).replace(".", ",")}${peso.final != null ? ` → ${String(peso.final).replace(".", ",")}` : ""} kg` : null].filter(Boolean).join(" · ") || "—"}
                </div>
              </div>
              <span style={{ fontSize: 12, color: c.acento }}>{open ? "▾" : "▸"}</span>
            </button>

            {open && (filas.length === 0
              ? <div style={{ fontSize: 12, color: c.muted, marginTop: 10 }}>Sin tests cargados.</div>
              : (
                <div style={{ marginTop: 10, overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ color: c.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: .5 }}>
                        <th style={{ textAlign: "left", padding: "4px 4px 6px 0", fontWeight: 600 }}>Test</th>
                        <th style={{ textAlign: "right", padding: "4px", fontWeight: 600 }}>Inicio</th>
                        <th style={{ textAlign: "right", padding: "4px", fontWeight: 600 }}>Final</th>
                        <th style={{ textAlign: "right", padding: "4px", fontWeight: 600 }}>Cambio</th>
                        {prev && <th style={{ textAlign: "right", padding: "4px 0 4px 4px", fontWeight: 600 }}>vs {prev.anio}</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map(t => {
                        const ini = (p.inicio || {})[t.id], fin = (p.final || {})[t.id]
                        const cb = cambioTest(t, ini, fin)
                        // Contra el año anterior: el final de este año vs el final del anterior
                        // (si no hubo final, se usa el inicio, así igual se compara)
                        const ultimo = (x) => (x.final || {})[t.id] ?? (x.inicio || {})[t.id]
                        const cbAnio = prev ? cambioTest(t, ultimo(prev), ultimo(p)) : null
                        return (
                          <tr key={t.id} style={{ borderTop: `1px solid ${c.borde}` }}>
                            <td style={{ padding: "6px 4px 6px 0", color: c.texto }}>
                              {t.nombre} <span style={{ color: c.muted, fontSize: 10 }}>({t.u})</span>
                            </td>
                            <td style={{ padding: "6px 4px", textAlign: "right", color: c.sub, whiteSpace: "nowrap" }}>{num(t, ini)}</td>
                            <td style={{ padding: "6px 4px", textAlign: "right", color: c.texto, fontWeight: 700, whiteSpace: "nowrap" }}>{num(t, fin)}</td>
                            <td style={{ padding: "6px 4px", textAlign: "right", color: colorCambio(cb), fontWeight: 700, whiteSpace: "nowrap" }}>{fmtCambio(t, cb)}</td>
                            {prev && <td style={{ padding: "6px 0 6px 4px", textAlign: "right", color: colorCambio(cbAnio), fontWeight: 700, whiteSpace: "nowrap" }}>{fmtCambio(t, cbAnio)}</td>}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {(p.inicio || {}).yoyoNivel || (p.final || {}).yoyoNivel ? (
                    <div style={{ fontSize: 11, color: c.sub, marginTop: 6 }}>
                      Yo-Yo, último nivel completo: {(p.inicio || {}).yoyoNivel || "—"} → {(p.final || {}).yoyoNivel || "—"}
                    </div>
                  ) : null}
                  <div style={{ fontSize: 10, color: c.muted, marginTop: 6, lineHeight: 1.4 }}>
                    Verde = mejoró. En los tiempos (5-0-5 y sprint) bajar es mejorar.
                    {prev ? ` "vs ${prev.anio}": el resultado de este año contra el de ${prev.anio}.` : ""}
                  </div>
                </div>
              ))}
          </div>
        )
      })}
    </div>
  )
}

// Para mostrar en una línea: cuántos años y el último
export const resumenPretemp = (lista = []) => {
  if (!lista.length) return "ninguna"
  const anios = lista.map(p => p.anio).sort((a, b) => a - b)
  return anios.join(" · ")
}

