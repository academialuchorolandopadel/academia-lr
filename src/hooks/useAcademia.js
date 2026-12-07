// src/hooks/useAcademia.js
//
// Estructura en Firestore:
//   /alumnos/{id}                   ← datos base del alumno
//   /alumnos/{id}/asistencia/{key}  ← { fecha: "07/04/2027", marca: "P" }  key "07-04-2027"
//                                      (los de 2026 pueden ser { fecha: "07/04" } con key "07-04")
//   /alumnos/{id}/pagos/{autoId}    ← { fecha: "2027-04-07", mes: "Abril", monto, clases }
//   /config/horarios                ← { horas: [...], asign: { "Lunes|9:00": [nombres] } }

import { useState, useEffect, useCallback, useRef } from 'react'
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, query, where, limit } from 'firebase/firestore'
import { db } from '../firebase'
import { SCHEDULE_SLOTS, DIAS_KEYS, DIAS_LABEL, PLANES, MESES, TEMAS_DEFAULT, normalizeTemas, HEAD_UID, COACHES, conAnio, dateKey } from '../constants'

// ─── Helpers ────────────────────────────────────────────────────────────────
// Id del documento de asistencia: "07/04/2027" → "07-04-2027"
const asistKey = (f) => String(f).replace(/\//g, '-')
// Clases dadas (consumen del paquete): P (presente), I (injustificada, no avisó),
// R (recuperada). X (a reprogramar) NO cuenta: queda pendiente de recuperar.
const countRealizadas = (asistencia) =>
  asistencia.filter(a => a.m === 'P' || a.m === 'I' || a.m === 'R').length

// Fecha local en formato ISO YYYY-MM-DD
const isoLocal = (dt = new Date()) =>
  `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`

// Pagos: cada registro es un paquete { id, fecha, monto, clases, mes }
const mesDeFecha = (f) => f ? MESES[Number(String(f).slice(5,7)) - 1] : null
const sortPagos  = (arr) => [...arr].sort((a, b) => String(b.fecha||'').localeCompare(String(a.fecha||'')))
const pagosMap   = (detalle) => {
  const m = {}
  detalle.forEach(p => { if (p.mes) m[p.mes] = (m[p.mes] || 0) + (p.monto || 0) })
  return m
}

// Estado automático: si le quedan clases disponibles → OK, si no → VENCIDO
const computeEstado = (abonadas, realizadas) =>
  ((abonadas || 0) - (realizadas || 0)) > 0 ? 'OK' : 'VENCIDO'

function defaultSchedule() {
  const horas = SCHEDULE_SLOTS.map(s => s.hora)
  const asign = {}
  SCHEDULE_SLOTS.forEach(slot => {
    DIAS_KEYS.forEach((dk, i) => {
      if (slot[dk]) asign[`${DIAS_LABEL[i]}|${slot.hora}`] = [slot[dk]]
    })
  })
  return { horas, asign }
}

// Agenda vacía (para un profe nuevo, sin asignaciones)
function emptySchedule() {
  return { horas: SCHEDULE_SLOTS.map(s => s.hora), asign: {}, tipos: {} }
}
// La agenda del head coach vive en /config/horarios (histórica); las demás en /config/horarios_<uid>
function horariosRef(uid) {
  return doc(db, 'config', uid === HEAD_UID ? 'horarios' : `horarios_${uid}`)
}

// ─── Lectura de un alumno completo ────────────────────────────────────────────
async function fetchAlumnoFull(docSnap) {
  const base = { ...docSnap.data(), id: docSnap.id }
  const asistSnap = await getDocs(collection(db, 'alumnos', docSnap.id, 'asistencia'))
  // Lo viejo sin año se lee como 2026. _doc = id real del documento (para pasarlo al formato nuevo si se edita).
  // Si por un corte quedaron las dos versiones del mismo día, manda la que ya tiene año.
  const porFecha = {}
  asistSnap.docs.forEach(d => {
    const x = d.data()
    const rec = { f: conAnio(x.fecha), m: x.marca, tema: x.tema || "", comentario: x.comentario || "", _doc: d.id }
    const prev = porFecha[rec.f]
    if (!prev || d.id === asistKey(rec.f)) porFecha[rec.f] = rec
  })
  base.asistencia = Object.values(porFecha).sort((a, b) => dateKey(a.f) - dateKey(b.f))
  const pagosSnap = await getDocs(collection(db, 'alumnos', docSnap.id, 'pagos'))
  base.pagosDetalle = pagosSnap.docs.map(d => {
    const x = d.data()
    const fecha = x.fecha || null
    return {
      id: d.id,
      fecha,
      monto: x.monto || 0,
      clases: (x.clases ?? null),
      mes: x.mes || mesDeFecha(fecha),
      concepto: x.concepto || 'clases',
    }
  })
  base.pagosDetalle = sortPagos(base.pagosDetalle)
  base.pagos = pagosMap(base.pagosDetalle)
  base.realizadas = countRealizadas(base.asistencia)
  base.estado = computeEstado(base.abonadas, base.realizadas)
  base.archivado = base.archivado || false
  base.habilidades = base.habilidades || {}
  base.evaluaciones = base.evaluaciones || []
  base.pretemporadas = base.pretemporadas || []
  base.tipo = base.tipo || "alumno"
  base.dueno = base.dueno || HEAD_UID
  return base
}

// ─── Escritura de alumno (solo lo que cambió) ─────────────────────────────────
const BASE_FIELDS = ['nombre','iniciales','estado','plan','abonadas','email','tel','pin','archivado','tipo']

async function syncToFirestore(oldS, newS) {
  const id = newS.id
  const diff = {}
  BASE_FIELDS.forEach(f => { if (oldS[f] !== newS[f]) diff[f] = newS[f] })
  if (Object.keys(diff).length > 0) await updateDoc(doc(db, 'alumnos', id), diff)

  const oldMap = Object.fromEntries(oldS.asistencia.map(a => [a.f, a]))
  for (const rec of newS.asistencia) {
    const prev = oldMap[rec.f]
    const changed = !prev || prev.m !== rec.m
      || (prev.tema || "") !== (rec.tema || "")
      || (prev.comentario || "") !== (rec.comentario || "")
    if (changed) {
      const f = conAnio(rec.f)
      const key = asistKey(f)
      await setDoc(doc(db, 'alumnos', id, 'asistencia', key), {
        fecha: f, marca: rec.m, tema: rec.tema || "", comentario: rec.comentario || ""
      })
      // Si era un registro viejo ("07-04", sin año), se borra: ya quedó guardado como "07-04-2026"
      const viejo = (prev && prev._doc) || rec._doc
      if (viejo && viejo !== key) await deleteDoc(doc(db, 'alumnos', id, 'asistencia', viejo))
      rec._doc = key
    }
  }
  const nuevasRealizadas = countRealizadas(newS.asistencia)
  if (nuevasRealizadas !== oldS.realizadas)
    await updateDoc(doc(db, 'alumnos', id), { realizadas: nuevasRealizadas })
}

// ─── Hook principal ────────────────────────────────────────────────────────────
// cargarTodo = true solo cuando entra un profe. Los alumnos NO descargan la academia:
// entran con loginAlumno(pin), que trae únicamente sus propios datos.
export function useAcademia(cargarTodo = false) {
  const [students, setStudents] = useState([])
  const [schedules, setSchedules] = useState({})
  const schedulesRef = useRef({})
  useEffect(() => { schedulesRef.current = schedules }, [schedules])
  const [planes, setPlanes]     = useState(PLANES)
  const [consejos, setConsejos] = useState([])
  const [temas, setTemas]       = useState(() => normalizeTemas(TEMAS_DEFAULT))
  // Tarifas de cancha del club, por alumno (individual / dual-grupal). porClase = formato viejo.
  const [canchaRate, setCanchaRate] = useState({ porClase: 25000, individual: 25000, grupal: 20000, club: 'Fanáticos' })
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)
  const [listo, setListo]       = useState(false)   // true cuando terminó la carga completa (profe)
  const [alumno, setAlumno]     = useState(null)    // alumno logueado con su PIN
  const studentsRef = useRef([])
  const loadedRef   = useRef(false)

  const commitLocal = (id, updated) => setStudents(prev => {
    const next = prev.map(s => s.id === id ? updated : s)
    studentsRef.current = next
    return next
  })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const snap = await getDocs(collection(db, 'alumnos'))
        const list = await Promise.all(snap.docs.map(fetchAlumnoFull))
        list.sort((a, b) => a.nombre.localeCompare(b.nombre))
        setStudents(list)
        studentsRef.current = list
        const sch = {}
        for (const uid of Object.keys(COACHES)) {
          const snap = await getDoc(horariosRef(uid))
          sch[uid] = snap.exists() ? snap.data() : (uid === HEAD_UID ? defaultSchedule() : emptySchedule())
        }
        setSchedules(sch)
        const planSnap = await getDoc(doc(db, 'config', 'planes'))
        if (planSnap.exists() && Array.isArray(planSnap.data().lista)) setPlanes(planSnap.data().lista)
        const consSnap = await getDoc(doc(db, 'config', 'consejos'))
        if (consSnap.exists() && Array.isArray(consSnap.data().items)) setConsejos(consSnap.data().items)
        const temasSnap = await getDoc(doc(db, 'config', 'temas'))
        if (temasSnap.exists() && Array.isArray(temasSnap.data().lista)) setTemas(normalizeTemas(temasSnap.data().lista))
        const cchSnap = await getDoc(doc(db, 'config', 'cancha'))
        if (cchSnap.exists()) setCanchaRate(prev => ({ ...prev, ...cchSnap.data() }))
        setListo(true)
      } catch (err) {
        console.error('Firestore load error:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    if (!cargarTodo || loadedRef.current) return
    loadedRef.current = true
    load()
  }, [cargarTodo])

  // ── Login del alumno: busca SOLO el alumno con ese PIN (1 lectura) y trae lo suyo.
  // Devuelve true (entró) · false (PIN incorrecto) · 'error' (sin conexión)
  const loginAlumno = useCallback(async (pin) => {
    try {
      const snap = await getDocs(query(collection(db, 'alumnos'), where('pin', '==', pin), limit(1)))
      if (snap.empty) return false
      const al = await fetchAlumnoFull(snap.docs[0])
      const duenoUid = al.dueno || HEAD_UID
      const [schSnap, consSnap, temasSnap] = await Promise.all([
        getDoc(horariosRef(duenoUid)),
        getDoc(doc(db, 'config', 'consejos')),
        getDoc(doc(db, 'config', 'temas')),
      ])
      setSchedules(prev => ({ ...prev, [duenoUid]: schSnap.exists() ? schSnap.data() : (duenoUid === HEAD_UID ? defaultSchedule() : emptySchedule()) }))
      if (consSnap.exists() && Array.isArray(consSnap.data().items)) setConsejos(consSnap.data().items)
      if (temasSnap.exists() && Array.isArray(temasSnap.data().lista)) setTemas(normalizeTemas(temasSnap.data().lista))
      setAlumno(al)
      return true
    } catch (e) {
      console.error('loginAlumno error:', e)
      return 'error'
    }
  }, [])
  const logoutAlumno = useCallback(() => setAlumno(null), [])

  const updateStudent = useCallback((id, updater) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const updated = updater(old)
    updated.realizadas = countRealizadas(updated.asistencia)
    updated.estado = computeEstado(updated.abonadas, updated.realizadas)
    commitLocal(id, updated)
    syncToFirestore(old, updated).catch(err => console.error('Firestore write error:', err))
    // Si cambió el nombre, actualizarlo también en la agenda del profe dueño
    if (old.nombre !== updated.nombre) {
      const duenoUid = updated.dueno || old.dueno || HEAD_UID
      const sch = schedulesRef.current[duenoUid]
      if (sch && sch.asign) {
        let changed = false
        const asign = {}
        Object.entries(sch.asign).forEach(([k, arr]) => {
          asign[k] = (arr || []).map(n => { if (n === old.nombre) { changed = true; return updated.nombre } return n })
        })
        if (changed) {
          const nextSch = { ...sch, asign }
          setSchedules(prev => ({ ...prev, [duenoUid]: nextSch }))
          setDoc(horariosRef(duenoUid), nextSch).catch(err => console.error('Schedule rename sync error:', err))
        }
      }
    }
  }, [])

  // Registrar un pago { monto, clases, fecha, concepto }. Un pago de clases es un paquete nuevo;
  // uno de pretemporada nunca suma clases al paquete.
  const addPayment = useCallback((id, { monto, clases = 0, fecha = null, concepto = 'clases' }) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const f = fecha || isoLocal()
    const conc = concepto === 'pretemporada' ? 'pretemporada' : 'clases'
    const cl = conc === 'pretemporada' ? 0 : (Number(clases) || 0)
    const mes = mesDeFecha(f)
    const abonadas = old.abonadas + cl
    const estado = computeEstado(abonadas, old.realizadas)
    const tempId = 'tmp_' + Date.now()
    const rec = { id: tempId, fecha: f, monto: Number(monto), clases: cl, mes, concepto: conc }
    const detalle = sortPagos([rec, ...(old.pagosDetalle || [])])
    commitLocal(id, { ...old, pagosDetalle: detalle, pagos: pagosMap(detalle), abonadas, estado })
    ;(async () => {
      try {
        const ref = await addDoc(collection(db, 'alumnos', id, 'pagos'), { fecha: f, monto: Number(monto), clases: cl, mes, concepto: conc })
        const cur = studentsRef.current.find(s => s.id === id)
        if (cur) {
          const fixed = (cur.pagosDetalle || []).map(p => p.id === tempId ? { ...p, id: ref.id } : p)
          commitLocal(id, { ...cur, pagosDetalle: fixed })
        }
        await updateDoc(doc(db, 'alumnos', id), { abonadas, estado })
      } catch (e) { console.error('addPayment error:', e) }
    })()
  }, [])

  // Editar un pago existente (ajusta abonadas por la diferencia de clases)
  const updatePayment = useCallback((id, pagoId, { monto, clases, fecha, concepto }) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const prev = (old.pagosDetalle || []).find(p => p.id === pagoId)
    if (!prev) return
    const f = fecha || prev.fecha || isoLocal()
    const conc = (concepto || prev.concepto) === 'pretemporada' ? 'pretemporada' : 'clases'
    const cl = conc === 'pretemporada' ? 0 : (Number(clases) || 0)
    const mes = mesDeFecha(f)
    const abonadas = old.abonadas + (cl - (Number(prev.clases) || 0))
    const estado = computeEstado(abonadas, old.realizadas)
    const detalle = sortPagos((old.pagosDetalle || []).map(p =>
      p.id === pagoId ? { ...p, fecha: f, monto: Number(monto), clases: cl, mes, concepto: conc } : p))
    commitLocal(id, { ...old, pagosDetalle: detalle, pagos: pagosMap(detalle), abonadas, estado })
    ;(async () => {
      try {
        await updateDoc(doc(db, 'alumnos', id, 'pagos', pagoId), { fecha: f, monto: Number(monto), clases: cl, mes, concepto: conc })
        await updateDoc(doc(db, 'alumnos', id), { abonadas, estado })
      } catch (e) { console.error('updatePayment error:', e) }
    })()
  }, [])

  // Quitar un pago (resta sus clases de abonadas)
  const removePayment = useCallback((id, pagoId) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const prev = (old.pagosDetalle || []).find(p => p.id === pagoId)
    const cl = Number(prev?.clases) || 0
    const abonadas = old.abonadas - cl
    const estado = computeEstado(abonadas, old.realizadas)
    const detalle = (old.pagosDetalle || []).filter(p => p.id !== pagoId)
    commitLocal(id, { ...old, pagosDetalle: detalle, pagos: pagosMap(detalle), abonadas, estado })
    ;(async () => {
      try {
        await deleteDoc(doc(db, 'alumnos', id, 'pagos', pagoId))
        await updateDoc(doc(db, 'alumnos', id), { abonadas, estado })
      } catch (e) { console.error('removePayment error:', e) }
    })()
  }, [])

  // Alta de alumno nuevo. Devuelve { ok, msg }.
  const addStudent = useCallback(async (data) => {
    const nombre = (data.nombre || '').trim()
    if (!nombre) return { ok: false, msg: 'Falta el nombre' }
    const pin = (data.pin || '').trim()
    if (!/^\d{4}$/.test(pin)) return { ok: false, msg: 'El PIN debe ser de 4 dígitos' }
    if (pin === '9999') return { ok: false, msg: 'El PIN 9999 está reservado para el profe' }
    if (studentsRef.current.some(s => s.pin === pin)) return { ok: false, msg: 'Ese PIN ya está en uso' }
    // Participante de pretemporada: sin plan ni paquete de clases
    const part = data.tipo === 'participante'
    const abonadas = part ? 0 : (Number(data.abonadas) || 0)
    const base = {
      nombre, pin,
      iniciales: nombre.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase(),
      estado: part ? 'OK' : computeEstado(abonadas, 0),
      plan: part ? '—' : (data.plan || '8 Clases'),
      abonadas, realizadas: 0,
      email: data.email || '', tel: data.tel || '',
      dueno: data.dueno || HEAD_UID,
      ...(part ? { tipo: 'participante', pretemporadas: [] } : {}),
    }
    try {
      const ref = await addDoc(collection(db, 'alumnos'), base)
      const nuevo = { tipo: 'alumno', pretemporadas: [], evaluaciones: [], pagosDetalle: [], habilidades: {}, ...base, id: ref.id, asistencia: [], pagos: {} }
      const next = [...studentsRef.current, nuevo].sort((a,b) => a.nombre.localeCompare(b.nombre))
      studentsRef.current = next
      setStudents(next)
      return { ok: true }
    } catch (e) {
      console.error('addStudent error:', e)
      return { ok: false, msg: 'No se pudo guardar (¿estás logueado como profe?)' }
    }
  }, [])

  // Baja de alumno: borra el doc y sus subcolecciones.
  const deleteStudent = useCallback(async (id) => {
    const next = studentsRef.current.filter(s => s.id !== id)
    studentsRef.current = next
    setStudents(next)
    try {
      const asis = await getDocs(collection(db, 'alumnos', id, 'asistencia'))
      await Promise.all(asis.docs.map(d => deleteDoc(d.ref)))
      const pag = await getDocs(collection(db, 'alumnos', id, 'pagos'))
      await Promise.all(pag.docs.map(d => deleteDoc(d.ref)))
      await deleteDoc(doc(db, 'alumnos', id))
    } catch (e) {
      console.error('deleteStudent error:', e)
    }
  }, [])

  const saveConsejos = useCallback((items) => {
    setConsejos(items)
    setDoc(doc(db, 'config', 'consejos'), { items }).catch(err => console.error('Consejos write error:', err))
  }, [])

  // Notas personales del alumno (bitácora)
  const loadNotas = useCallback(async (id) => {
    const snap = await getDocs(collection(db, 'alumnos', id, 'notas'))
    return snap.docs
      .map(d => ({ id: d.id, texto: d.data().texto, fecha: d.data().fecha || null }))
      .sort((a, b) => String(b.fecha||'').localeCompare(String(a.fecha||'')))
  }, [])
  const addNota = useCallback(async (id, texto) => {
    const fecha = new Date().toISOString()
    const ref = await addDoc(collection(db, 'alumnos', id, 'notas'), { texto, fecha })
    return { id: ref.id, texto, fecha }
  }, [])
  const deleteNota = useCallback(async (id, notaId) => {
    await deleteDoc(doc(db, 'alumnos', id, 'notas', notaId))
  }, [])

  // Guarda las tarifas de cancha. Recibe { individual, grupal, club } (o un número: formato viejo).
  // Se mezcla con lo guardado, así no se pisa ningún otro dato de /config/cancha.
  const saveCanchaRate = useCallback((v) => {
    const patch = (v && typeof v === 'object') ? v : { porClase: Number(v) || 0 }
    setCanchaRate(prev => ({ ...prev, ...patch }))
    setDoc(doc(db, 'config', 'cancha'), patch, { merge: true }).catch(err => console.error('Cancha rate write error:', err))
  }, [])

  const saveTemas = useCallback((lista) => {
    const norm = normalizeTemas(lista)
    setTemas(norm)
    setDoc(doc(db, 'config', 'temas'), { lista: norm }).catch(err => console.error('Temas write error:', err))
  }, [])

  // Escala de logros: nivel 0..4 de una habilidad (tema) para un alumno
  const setHabilidad = useCallback((id, temaId, nivel) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const n = Math.max(0, Math.min(4, Number(nivel) || 0))
    const habilidades = { ...(old.habilidades || {}), [temaId]: n }
    commitLocal(id, { ...old, habilidades })
    ;(async () => {
      try { await updateDoc(doc(db, 'alumnos', id), { [`habilidades.${temaId}`]: n }) }
      catch (e) { console.error('setHabilidad error:', e) }
    })()
  }, [])

  // Evaluaciones trimestrales: se guardan como lista dentro del doc del alumno
  // (vienen junto con el alumno al cargar → no suman lecturas extra)
  const saveEvaluaciones = useCallback((id, lista) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return
    const evaluaciones = [...(lista || [])].sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')))
    commitLocal(id, { ...old, evaluaciones })
    updateDoc(doc(db, 'alumnos', id), { evaluaciones })
      .catch(err => { console.error('Evaluaciones write error:', err); alert('No se pudo guardar la evaluación. Revisá la conexión y probá de nuevo.') })
  }, [])

  // Pretemporadas: lista por año dentro del doc (como las evaluaciones)
  const savePretemporadas = useCallback((id, lista) => {
    const old = studentsRef.current.find(s => s.id === id)
    if (!old) return Promise.resolve()
    const pretemporadas = [...(lista || [])].sort((a, b) => a.anio - b.anio)
    commitLocal(id, { ...old, pretemporadas })
    return updateDoc(doc(db, 'alumnos', id), { pretemporadas })
  }, [])

  // Importación de una planilla de pretemporada.
  // filas: [{ destino: <id de alumno/participante> | "nuevo", nombre, registro }]
  // Reimportar el mismo año reemplaza ese año. Devuelve { actualizados, creados: [{ nombre, pin }], errores }
  const importarPretemporada = useCallback(async (anio, filas) => {
    const res = { actualizados: 0, creados: [], errores: [] }
    const pinesUsados = new Set(studentsRef.current.map(s => s.pin).concat(['9999']))
    const nuevoPin = () => {
      for (let i = 0; i < 2000; i++) {
        const p = String(1000 + Math.floor(Math.random() * 9000))
        if (!pinesUsados.has(p)) { pinesUsados.add(p); return p }
      }
      return null
    }
    for (const f of filas) {
      try {
        if (f.destino === 'nuevo') {
          const nombre = f.nombre.trim()
          const pin = nuevoPin()
          if (!pin) throw new Error('sin PIN libre')
          const base = {
            nombre, pin, tipo: 'participante',
            iniciales: nombre.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase(),
            estado: 'OK', plan: '—', abonadas: 0, realizadas: 0, email: '', tel: '',
            dueno: HEAD_UID, pretemporadas: [f.registro],
          }
          const ref = await addDoc(collection(db, 'alumnos'), base)
          const nuevo = { ...base, id: ref.id, asistencia: [], pagos: {}, pagosDetalle: [], evaluaciones: [], habilidades: {}, archivado: false }
          const next = [...studentsRef.current, nuevo].sort((a,b) => a.nombre.localeCompare(b.nombre))
          studentsRef.current = next
          setStudents(next)
          res.creados.push({ nombre, pin })
        } else {
          const s = studentsRef.current.find(x => x.id === f.destino)
          if (!s) throw new Error('no encontrado')
          const lista = (s.pretemporadas || []).filter(p => p.anio !== anio).concat([f.registro])
          await savePretemporadas(s.id, lista)
          res.actualizados++
        }
      } catch (e) {
        console.error('importarPretemporada:', f.nombre, e)
        res.errores.push(f.nombre)
      }
    }
    return res
  }, [savePretemporadas])

  const savePlanes = useCallback((lista) => {
    setPlanes(lista)
    setDoc(doc(db, 'config', 'planes'), { lista }).catch(err => console.error('Planes write error:', err))
  }, [])

  const saveSchedule = useCallback((uid, next) => {
    setSchedules(prev => ({ ...prev, [uid]: next }))
    setDoc(horariosRef(uid), next).catch(err => console.error('Schedule write error:', err))
  }, [])

  return { students, schedules, planes, consejos, temas, canchaRate, loading, error, listo, alumno, loginAlumno, logoutAlumno, updateStudent, addStudent, deleteStudent, addPayment, updatePayment, removePayment, saveSchedule, savePlanes, saveConsejos, saveTemas, saveCanchaRate, setHabilidad, saveEvaluaciones, savePretemporadas, importarPretemporada, loadNotas, addNota, deleteNota }
}
