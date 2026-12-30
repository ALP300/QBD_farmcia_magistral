import { useEffect, useRef, useState } from 'react'
import { useMedico } from '../medicos/sesion.jsx'
import { MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import { useSedes } from '../sedes.js'
import { clinicaApi } from './api.js'
import { Anotacion, CancelarVarias, enlaceWhatsApp, Informe, otroMes, Repetir } from './AgendaDia.jsx'
import { aFicha, CamposFicha, FICHA_VACIA, fichaConDatos, VentanaFicha } from './Ficha.jsx'
import {
  citaAbierta, conSegundos, DIAS, diaSemana, ElegirHora, Espera, EstadoCita, fechaCorta, fechaLarga, hora12, hoy, masDias, MESES, nombreLugar, useDatos, Ventana,
} from './comun.jsx'

// Agenda del consultorio: el día por horas (una hora vacía se toca para registrar) y el calendario del mes.
export const DURACIONES = [15, 20, 30, 40, 45, 60]

const min = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
const rango = (hora, dur) => `${hora12(hora)} – ${hora12(aHora((min(hora) + dur) % 1440))}`

/** Filas del día: las horas del horario que siguen libres y las citas, en orden. */
function filasDelDia(agenda, fecha, citas) {
  const vivas = citas.filter((c) => c.fecha === fecha && c.estado !== 'CANCELADA')
  const filas = vivas.map((c) => ({ hora: c.hora, cita: c }))
  const dur = agenda.duracionMin
  for (const t of agenda.horario.filter((h) => h.diaSemana === diaSemana(fecha)))
    for (let m = min(t.desde); m + dur <= min(t.hasta); m += dur)
      if (!vivas.some((c) => m < min(c.hora) + c.duracionMin && min(c.hora) < m + dur)) filas.push({ hora: aHora(m), sedeId: t.sedeId })
  return filas.sort((a, b) => a.hora.localeCompare(b.hora))
}

function Calendario({ fecha, citas, bloqueos, alElegir }) {
  const inicio = `${fecha.slice(0, 7)}-01`
  const primero = masDias(inicio, -((diaSemana(inicio) + 6) % 7))
  const cuenta = {}
  for (const c of citas) if (c.estado !== 'CANCELADA') cuenta[c.fecha] = (cuenta[c.fecha] ?? 0) + 1
  return (
    <section className="md-tarjeta ag-cal" aria-label="Calendario">
      <div className="ag-cal-cab">
        <button type="button" aria-label="Mes anterior" onClick={() => alElegir(otroMes(fecha, -1))}>‹</button>
        <strong>{MESES[Number(fecha.slice(5, 7)) - 1]} {fecha.slice(0, 4)}</strong>
        <button type="button" aria-label="Mes siguiente" onClick={() => alElegir(otroMes(fecha, 1))}>›</button>
      </div>
      <div className="ag-cal-dias">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <small key={d} aria-hidden="true">{DIAS[d][0]}</small>)}
        {Array.from({ length: 42 }, (_, i) => masDias(primero, i)).map((f) => {
          const n = cuenta[f] ?? 0
          const bloqueado = bloqueos.includes(f)
          const clases = [f === fecha && 'activo', f === hoy() && 'hoy', f.slice(0, 7) !== fecha.slice(0, 7) && 'fuera', bloqueado && 'bloqueado'].filter(Boolean).join(' ')
          return (
            <button key={f} type="button" className={clases} aria-pressed={f === fecha} aria-label={`${fechaLarga(f)}${n ? `, ${n} cita${n > 1 ? 's' : ''}` : ''}${bloqueado ? ', bloqueado' : ''}`} onClick={() => alElegir(f)}>
              {Number(f.slice(8))}{n > 0 && <i>{n}</i>}
            </button>
          )
        })}
      </div>
      <p className="md-suave">El número pequeño es la cantidad de citas.</p>
    </section>
  )
}

export function Agenda({ esMedico = false }) {
  const { confirmar, avisar } = useMedico()
  const [fecha, setFecha] = useState(hoy)
  const [vista, setVista] = useState('dia')
  const [ventana, setVentana] = useState(null) // { nueva }, { cita } o { dia: 'nota' | 'informe' | 'cancelar' }
  const mes = fecha.slice(0, 7)
  const agenda = useDatos(() => clinicaApi.agenda())
  // El mes con una semana a cada lado: alcanza para el calendario y para la vista de semana
  const citas = useDatos(() => clinicaApi.citas(masDias(`${mes}-01`, -7), masDias(`${mes}-01`, 44)).then((l) => ({ mes, l })), [mes])
  // Mientras llega otro mes no se muestra el anterior: las horas ocupadas parecerían libres
  const alDia = citas.datos?.mes === mes
  const lista = alDia ? citas.datos.l : []
  const reemplazar = (c) => {
    citas.poner({ mes, l: lista.some((x) => x.id === c.id) ? lista.map((x) => (x.id === c.id ? c : x)) : [...lista, c] })
    citas.recargar() // descarta una consulta anterior que aún venga en camino
  }
  // Las reservas que hacen los pacientes aparecen solas: al volver a la pestaña y cada minuto
  const { recargar } = citas
  useEffect(() => {
    const ver = () => document.visibilityState === 'visible' && recargar()
    const id = setInterval(ver, 60000)
    document.addEventListener('visibilitychange', ver)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ver) }
  }, [recargar])
  const notas = useDatos(() => clinicaApi.notas(masDias(`${mes}-01`, -7), masDias(`${mes}-01`, 44)), [mes])
  const notaDe = (f) => notas.datos?.find((n) => n.fecha === f)?.texto ?? ''
  const menu = useRef(null)
  useEffect(() => { // tocar fuera cierra el menú
    const fuera = (e) => { if (menu.current && !menu.current.contains(e.target)) menu.current.open = false }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [])
  const opcion = (fn) => () => { menu.current.open = false; fn() }
  const pendientes = lista.filter((c) => c.fecha === fecha && citaAbierta(c)).length
  const bloqueado = agenda.datos?.bloqueos.includes(fecha) ?? false
  const paso = vista === 'dia' ? 1 : 7
  const semana = Array.from({ length: 7 }, (_, i) => masDias(fecha, i - ((diaSemana(fecha) + 6) % 7)))

  function bloquear() {
    confirmar(bloqueado ? '¿Desbloquear este día?' : '¿Bloquear este día?', bloqueado ? `${fechaLarga(fecha)}: se podrá reservar según tu horario.` : `${fechaLarga(fecha)}: nadie podrá reservar. Las citas ya registradas se mantienen.`, async () => {
      try {
        agenda.poner(await clinicaApi.bloquearDia(fecha, !bloqueado))
      } catch (e) {
        avisar('No se pudo cambiar el día', e.message)
      }
    }, { aceptar: bloqueado ? 'Desbloquear' : 'Bloquear' })
  }
  const especial = () => setVentana({ nueva: { fecha: fecha < hoy() ? hoy() : fecha, hora: null, sedeId: agenda.datos.horario[0]?.sedeId ?? null } })
  const comun = { agenda: agenda.datos, citas: lista, alElegir: setVentana }

  return (
    <div className="ag">
      <div className="md-cabecera">
        <h1>Agenda de citas</h1>
        <div className="md-segmento">
          {[['dia', 'Día'], ['semana', 'Semana']].map(([v, t]) => <button key={v} type="button" aria-pressed={vista === v} className={vista === v ? 'activo' : ''} onClick={() => setVista(v)}>{t}</button>)}
        </div>
      </div>
      {agenda.datos?.porDefecto && <p className="md-nota no-imprimir">Estás usando el horario inicial: lunes a sábado, de 8:00 a. m. a 7:00 p. m. <a href="/medicos/horario">Cámbialo en Ajustes</a>.</p>}
      <div className="md-tarjeta ag-barra">
        <button type="button" className="ag-flecha" aria-label={vista === 'dia' ? 'Día anterior' : 'Semana anterior'} onClick={() => setFecha(masDias(fecha, -paso))}>‹</button>
        <div className="ag-fecha"><strong>{vista === 'dia' ? fechaLarga(fecha) : `Del ${fechaCorta(semana[0])} al ${fechaCorta(semana[6])}`}</strong>{vista === 'dia' && fecha === hoy() && <span className="md-familia">Hoy</span>}{vista === 'dia' && bloqueado && <span className="ag-candado">Bloqueado</span>}</div>
        <button type="button" className="ag-flecha" aria-label={vista === 'dia' ? 'Día siguiente' : 'Semana siguiente'} onClick={() => setFecha(masDias(fecha, paso))}>›</button>
        <input type="date" className="ag-ir" aria-label="Ir a la fecha" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        <div className="ag-acciones">
          <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => setFecha(hoy())}>Hoy</button>
          <button type="button" className="md-btn md-btn-chico md-btn-fantasma" disabled={!agenda.datos} onClick={especial}>Hora especial</button>
          <details className="ag-menu" ref={menu}>
            <summary className="md-btn md-btn-chico md-btn-fantasma">Más opciones</summary>
            <div>
              {vista === 'dia' && <>
                <button type="button" disabled={!notas.datos} onClick={opcion(() => setVentana({ dia: 'nota' }))}>Anotación del día</button>
                <button type="button" disabled={!alDia} onClick={opcion(() => setVentana({ dia: 'informe' }))}>Informe del día</button>
                {fecha >= hoy() && <button type="button" disabled={!agenda.datos} onClick={opcion(bloquear)}>{bloqueado ? 'Desbloquear día' : 'Bloquear día'}</button>}
                {fecha >= hoy() && <button type="button" className="ag-peligro" disabled={pendientes === 0} onClick={opcion(() => setVentana({ dia: 'cancelar' }))}>Cancelar todo el día</button>}
              </>}
              <button type="button" onClick={opcion(() => window.print())}>Imprimir agenda</button>
            </div>
          </details>
        </div>
      </div>
      <div className="ag-cuerpo">
        <div>
          <Espera d={agenda} />
          {agenda.datos && <Espera d={alDia ? citas : { ...citas, datos: null }} />}
          {agenda.datos && alDia && (vista === 'dia'
            ? <Dia fecha={fecha} nota={notaDe(fecha)} bloqueado={bloqueado} {...comun} />
            : semana.map((f) => <Dia key={f} fecha={f} titulo soloCitas nota={notaDe(f)} bloqueado={agenda.datos.bloqueos.includes(f)} {...comun} />))}
        </div>
        <Calendario fecha={fecha} citas={lista} bloqueos={agenda.datos?.bloqueos ?? []} alElegir={setFecha} />
      </div>
      {ventana?.nueva && (
        <NuevaCita {...ventana.nueva} agenda={agenda.datos} duracion={agenda.datos.duracionMin} alFallar={recargar} alCerrar={() => setVentana(null)} alCrear={(c) => {
          setVentana(null)
          if (c.fecha.slice(0, 7) === mes) reemplazar(c)
          setFecha(c.fecha)
          avisar('Cita registrada', `${nombrePropio(c.paciente)}: ${fechaLarga(c.fecha)}, ${hora12(c.hora)}`, { tono: 'exito' })
        }} />
      )}
      {ventana?.dia === 'nota' && <Anotacion fecha={fecha} texto={notaDe(fecha)} alCerrar={() => setVentana(null)} alGuardar={(n) => { notas.poner([...notas.datos.filter((x) => x.fecha !== n.fecha), ...(n.texto ? [n] : [])]); setVentana(null) }} />}
      {ventana?.dia === 'informe' && <Informe fecha={fecha} citas={lista} nota={notaDe(fecha)} alCerrar={() => setVentana(null)} />}
      {ventana?.dia === 'cancelar' && <CancelarVarias fecha={fecha} cuantas={pendientes} alCerrar={() => setVentana(null)} alCancelar={() => { recargar(); agenda.recargar() }} />}
      {ventana?.cita && <DetalleCita agenda={agenda.datos} alRecargar={recargar} key={ventana.cita.id} cita={ventana.cita} esMedico={esMedico} alCerrar={() => setVentana(null)} alCambiar={(c) => { reemplazar(c); setVentana(null); if (c.fecha !== ventana.cita.fecha) setFecha(c.fecha) }} />}
    </div>
  )
}

function Dia({ fecha, nota, titulo, soloCitas, bloqueado, agenda, citas, alElegir }) {
  const todas = filasDelDia(agenda, fecha, citas)
  const filas = soloCitas ? todas.filter((f) => f.cita) : todas
  const canceladas = citas.filter((c) => c.fecha === fecha && c.estado === 'CANCELADA')
  const pasado = fecha < hoy()
  return (
    <section className="md-tarjeta ag-dia">
      {titulo && <h2>{fechaLarga(fecha)}{fecha === hoy() && ' · Hoy'}{bloqueado && ' · Bloqueado'}</h2>}
      {nota && <p className="ag-nota cl-texto">{nota}</p>}
      {filas.length === 0 && <p className="md-suave ag-vacio">{soloCitas ? 'Sin citas.' : <>No atiendes este día. Puedes usar «Hora especial» o cambiar tu horario en <a href="/medicos/horario">Ajustes</a>.</>}</p>}
      <ul>
        {filas.map(({ hora, cita: c, sedeId }) => (
          <li key={c?.id ?? hora + sedeId}>
            {c ? (
              <button type="button" className="ag-fila ag-ocupada" style={{ '--tipo': agenda.tipos?.find((t) => t.nombre === c.tipo)?.color ?? '#5a7186' }} onClick={() => alElegir({ cita: c })}>
                <span className="ag-hora">{hora12(hora)}</span>
                <span className="ag-quien"><strong>{nombrePropio(c.paciente)}</strong><small>{[c.tipo, `${c.duracionMin} min`, nombreLugar(c.lugar)].filter(Boolean).join(' · ')}</small></span>
                <EstadoCita estado={c.estado} />
              </button>
            ) : (
              <button type="button" className="ag-fila ag-libre" disabled={pasado || bloqueado} aria-label={`Registrar cita a las ${hora12(hora)}`} onClick={() => alElegir({ nueva: { fecha, hora, sedeId } })}>
                <span className="ag-hora">{hora12(hora)}</span>
                {!pasado && !bloqueado && <span className="ag-mas">+ Registrar cita</span>}
              </button>
            )}
          </li>
        ))}
      </ul>
      {canceladas.length > 0 && (
        <details className="ag-canceladas">
          <summary>Canceladas ({canceladas.length})</summary>
          {canceladas.map((c) => <button key={c.id} type="button" className="md-enlace" onClick={() => alElegir({ cita: c })}>{hora12(c.hora)} · {nombrePropio(c.paciente)}</button>)}
        </details>
      )}
    </section>
  )
}

/** Tipo, duración, valor y nota: iguales al registrar y al editar. */
function CamposCita({ f, poner, agenda, bloquearDuracion }) {
  const base = agenda.duracionMin
  const tipos = agenda.tipos ?? []
  const duraciones = [...new Set([...DURACIONES, ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => n * base), f.duracionMin])].sort((a, b) => a - b)
  // Como en Ajustes: el tipo trae su valor y su duración; después se pueden cambiar
  function elegirTipo(nombre) {
    const t = tipos.find((x) => x.nombre === nombre)
    poner({ tipo: nombre, ...(t?.valor != null && { valor: String(t.valor) }), ...(t && !bloquearDuracion && { duracionMin: t.periodos * base }) })
  }
  return (
    <>
      <div className="ag-campos">
        <div className="campo"><label htmlFor="ci-tipo">Tipo de cita</label><select id="ci-tipo" value={f.tipo} onChange={(e) => elegirTipo(e.target.value)}><option value="">Sin indicar</option>{f.tipo && !tipos.some((t) => t.nombre === f.tipo) && <option>{f.tipo}</option>}{tipos.map((t) => <option key={t.nombre}>{t.nombre}</option>)}</select></div>
        <div className="campo"><label htmlFor="ci-dur">Duración</label><select id="ci-dur" value={f.duracionMin} disabled={bloquearDuracion} onChange={(e) => poner({ duracionMin: Number(e.target.value) })}>{duraciones.map((n) => <option key={n} value={n}>{n} minutos</option>)}</select></div>
        <div className="campo"><label htmlFor="ci-val">Valor S/ (opcional)</label><input id="ci-val" inputMode="decimal" maxLength={8} placeholder="0.00" value={f.valor} onChange={(e) => poner({ valor: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') })} /></div>
      </div>
      <div className="campo"><label htmlFor="ci-nota">Motivo o nota (el paciente puede verlo)</label><textarea id="ci-nota" rows="2" maxLength={500} value={f.motivo} onChange={(e) => poner({ motivo: e.target.value })} /></div>
    </>
  )
}
/** Texto → número; null si está vacío. Lanza si no es un número. */
export function aValor(t) {
  if (!t.trim()) return null
  const n = Number(t)
  if (!Number.isFinite(n)) throw new Error('Revisa el valor de la cita.')
  return n
}

const SIN_PACIENTE = { opciones: 0, pacienteSedeId: null, documento: '', nombre: '', telefono: '', fechaNacimiento: '', correo: '', elegido: false, ficha: FICHA_VACIA }

/** Busca entre los pacientes del médico y los de su sede, o registra uno nuevo. valor = SIN_PACIENTE con lo que se va escribiendo. pacienteSedeId: elegido de los de la sede. opciones: cuántos hay en la lista sin elegir (-1: escribe uno nuevo). */
function ElegirPaciente({ valor: p, poner }) {
  const [nuevo, setNuevo] = useState(false)
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState(null)
  const [aviso, setAviso] = useState('')
  const [conocido, setConocido] = useState(false)
  const vigente = useRef(0)
  function elegir(x) {
    const n = ++vigente.current
    setAviso('')
    poner({ ...SIN_PACIENTE, pacienteSedeId: x.deSede ? x.id : null, documento: x.documento ?? '', nombre: x.nombre, telefono: x.telefono ?? '', elegido: true })
    // En la lista el documento va oculto; ya elegido se muestra para comprobar que es la persona correcta
    if (x.deSede) clinicaApi.pacienteDeSede(x.id).then((d) => vigente.current === n && poner({ documento: d.documento, telefono: d.telefono ?? '' })).catch((e) => vigente.current === n && setAviso(e.message))
  }
  useEffect(() => {
    const t = texto.trim()
    const n = ++vigente.current
    setLista(null) // lo de la búsqueda anterior ya no vale
    setAviso('')
    poner({ opciones: 0 })
    if (t.length < 3) return
    setAviso('Buscando…')
    const id = setTimeout(async () => {
      const [propios, sede] = await Promise.allSettled([clinicaApi.pacientes(t), clinicaApi.pacientesDeSede(t)])
      if (vigente.current !== n) return
      const l = [...(propios.value ?? []).slice(0, 8), ...(sede.value ?? []).map((x) => ({ ...x, deSede: true }))]
      // Con el documento completo no hay duda de quién es: queda elegido solo
      if (/^\d{8,12}$/.test(t) && l.length === 1 && (l[0].deSede || l[0].documento === t)) return elegir(l[0])
      setLista(l)
      poner({ opciones: l.length })
      setAviso(sede.status === 'rejected' ? sede.reason.message : sede.value.length >= 15 ? 'Hay más pacientes con ese nombre. Escribe también el apellido.' : '')
    }, 400)
    return () => clearTimeout(id)
  }, [texto])

  if (p.elegido) {
    return (
      <>
        <div className="ag-paciente">
          <div><strong>✓ {nombrePropio(p.nombre)}</strong><small>{p.documento ? `Doc. ${p.documento}` : 'Sin documento'}{p.telefono && ` · ${p.telefono}`}</small></div>
          <button type="button" className="md-enlace" onClick={() => { poner(SIN_PACIENTE); setTexto('') }}>Cambiar</button>
        </div>
        <MensajeError texto={aviso} />
      </>
    )
  }
  if (!nuevo) {
    return (
      <div>
        <div className="ag-buscar">
          <input type="search" aria-label="Buscar paciente" placeholder="Busca por nombre o documento" value={texto} autoFocus onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (lista?.length === 1) elegir(lista[0]) } }} />
          <button type="button" className="md-btn md-btn-fantasma" onClick={() => { const doc = /^\d{8,12}$/.test(texto.trim()); poner({ opciones: -1, documento: doc ? texto.trim() : '', nombre: doc ? '' : texto.trim() }); setNuevo(true) }}>+ Nuevo</button>
        </div>
        {lista?.length > 0 && <p className="md-suave ag-pista">{lista.length === 1 ? 'Toca su nombre para elegirlo:' : 'Toca el paciente que buscas:'}</p>}
        {lista?.length > 0 && (
          <ul className="cl-sugerencias">
            {lista.map((x) => <li key={`${x.deSede ? 's' : 'p'}${x.id}`}><button type="button" onClick={() => elegir(x)}><span><strong>{nombrePropio(x.nombre)}</strong> <span className="md-suave">· {x.documento || 'sin documento'}</span></span><span className="ag-elegir" aria-hidden="true">Elegir</span></button></li>)}
          </ul>
        )}
        {aviso && <p className="md-suave">{aviso}</p>}
        {lista?.length === 0 && !aviso && <p className="md-suave">{/^\d{1,7}$/.test(texto.trim()) ? 'Escribe el documento completo.' : 'No está entre los pacientes de tu sede. Toca «+ Nuevo» para registrarlo.'}</p>}
      </div>
    )
  }
  async function buscar() {
    if (p.documento.trim().length < 8) return
    try {
      const { nombre } = await clinicaApi.nombrePorDocumento(p.documento)
      setConocido(!!nombre)
      if (nombre) poner({ nombre: nombrePropio(nombre) })
    } catch { /* se escribe a mano */ }
  }
  const campo = (k, t, props) => <div className="campo"><label htmlFor={`pa-${k}`}>{t}</label><input id={`pa-${k}`} value={p[k]} onChange={(e) => poner({ [k]: e.target.value })} {...props} /></div>
  return (
    <div className="cl-pila">
      <div className="ag-campos ag-dos">
        {campo('documento', 'DNI o carné', { maxLength: 12, autoFocus: true, onBlur: buscar, onChange: (e) => { poner({ documento: e.target.value }); setConocido(false) } })}
        {campo('nombre', 'Nombre completo', { maxLength: 200, readOnly: conocido })}
        {campo('telefono', 'Celular', { type: 'tel', maxLength: 20 })}
        {!conocido && campo('fechaNacimiento', 'Nacimiento (opcional)', { type: 'date', max: hoy() })}
        {!conocido && campo('correo', 'Correo (opcional)', { type: 'email', maxLength: 120 })}
      </div>
      {conocido && <span className="md-ok">✓ Paciente ya registrado en QBD</span>}
      <details className="ag-masdatos">
        <summary>Más datos del paciente (foto, sexo, seguro, dirección…)</summary>
        <CamposFicha f={p.ficha} poner={(x) => poner({ ficha: { ...p.ficha, ...x } })} />
      </details>
      <button type="button" className="md-enlace" style={{ justifySelf: 'start' }} onClick={() => { setNuevo(false); setConocido(false); poner({ ...SIN_PACIENTE, opciones: lista?.length ?? 0 }) }}>← Buscar un paciente</button>
    </div>
  )
}

function CamposHora({ f, poner }) {
  const sedes = useSedes()
  return (
    <div className="ag-campos">
      <div className="campo"><label htmlFor="ho-f">Fecha</label><input id="ho-f" type="date" min={hoy()} value={f.fecha} onChange={(e) => poner({ fecha: e.target.value })} /></div>
      <div className="campo"><label htmlFor="ho-h">Hora</label><input id="ho-h" type="time" value={f.hora} onChange={(e) => poner({ hora: e.target.value })} /></div>
      <div className="campo"><label htmlFor="ho-s">Lugar</label><select id="ho-s" value={f.sedeId ?? ''} onChange={(e) => poner({ sedeId: Number(e.target.value) || null })}><option value="">Consultorio</option>{sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></div>
    </div>
  )
}

/** Sin hora: cita en hora especial (se elige día, hora y lugar). */
function NuevaCita({ agenda, fecha, hora, sedeId, duracion, alCerrar, alCrear, alFallar }) {
  const especial = !hora
  const [p, setP] = useState(SIN_PACIENTE)
  const [f, setF] = useState({ tipo: '', duracionMin: duracion, valor: '', motivo: '', confirmada: true, fecha, hora: '', sedeId })
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const poner = (x) => setF((v) => ({ ...v, ...x }))
  async function enviar(e) {
    e.preventDefault()
    if (!p.pacienteSedeId && (!p.documento.trim() || !p.nombre.trim())) return setError(p.opciones < 0 ? 'Escribe el documento y el nombre del paciente.' : p.opciones ? 'Falta elegir al paciente: toca su nombre en la lista.' : 'Busca al paciente y toca su nombre, o regístralo con «+ Nuevo».')
    if (especial && (!f.fecha || !f.hora)) return setError('Elige la fecha y la hora.')
    setError(null)
    setEnviando(true)
    try {
      const { confirmada, ...cita } = f
      alCrear(await clinicaApi.reservarPara({
        ...cita, ...(p.pacienteSedeId ? { pacienteSedeId: p.pacienteSedeId } : { documento: p.documento, nombre: p.nombre, telefono: p.telefono }), fechaNacimiento: p.fechaNacimiento || null,
        correo: p.correo, ficha: fichaConDatos(p.ficha) ? aFicha(p.ficha) : null,
        hora: especial ? conSegundos(f.hora) : hora, valor: aValor(f.valor), porConfirmar: !confirmada, horaEspecial: especial,
      }))
    } catch (err) {
      setError(err.message)
      setEnviando(false)
      alFallar() // otra persona pudo tomar la hora
    }
  }
  return (
    <Ventana titulo={especial ? 'Cita en hora especial' : rango(hora, f.duracionMin)} alCerrar={alCerrar} ancha>
      <form className="cl-pila" onSubmit={enviar} noValidate>
        {especial ? <CamposHora f={f} poner={poner} /> : <p className="md-suave ag-sub">{fechaLarga(fecha)}</p>}
        <h3 className="ag-titulo">Paciente</h3>
        <ElegirPaciente valor={p} poner={(x) => { setP((v) => ({ ...v, ...x })); setError(null) }} />
        <h3 className="ag-titulo">Detalles de la cita</h3>
        <CamposCita f={f} poner={poner} agenda={agenda} />
        <label className="cl-interruptor"><input type="checkbox" checked={f.confirmada} onChange={(e) => poner({ confirmada: e.target.checked })} /><span>El paciente ya confirmó<small>Si no, quedará «Por confirmar».</small></span></label>
        <MensajeError texto={error} />
        <div className="cl-acciones">
          <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
          <button type="submit" className="md-btn md-btn-verde" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar cita'}</button>
        </div>
      </form>
    </Ventana>
  )
}

const recordatorio = (c) => enlaceWhatsApp(c.telefono, `Hola, ${nombrePropio(c.paciente)}. Te recordamos tu cita con ${nombrePropio(c.medico)} el ${fechaLarga(c.fecha).toLowerCase()} a las ${hora12(c.hora)} (${nombreLugar(c.lugar)}). ¿Nos confirmas tu asistencia?`)

function DetalleCita({ agenda, cita: c, esMedico, alCerrar, alCambiar, alRecargar }) {
  const { avisar } = useMedico()
  const [f, setF] = useState({ tipo: c.tipo ?? '', duracionMin: c.duracionMin, valor: c.valor == null ? '' : String(c.valor), motivo: c.motivo ?? '' })
  const [paso, setPaso] = useState('') // '', 'mover', 'cancelar', 'falto', 'ficha', 'repetir' o 'futuras'
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const viva = c.estado !== 'CANCELADA'
  // Aviso y foto de la ficha; si no cargan, la cita se usa igual
  const [ficha, setFicha] = useState(null)
  useEffect(() => {
    let vigente = true
    if (viva) clinicaApi.ficha(c.pacienteId).then((r) => vigente && setFicha(r.ficha)).catch(() => {})
    return () => { vigente = false }
  }, [viva, c.pacienteId])
  const abierta = citaAbierta(c)
  const yaToca = c.fecha <= hoy()
  const wa = abierta && recordatorio(c)

  async function hacer(fn, titulo) {
    setError(null)
    setEnviando(true)
    try {
      alCambiar(await fn())
      if (titulo) avisar(titulo, `${nombrePropio(c.paciente)}.`, { tono: 'exito' })
    } catch (e) {
      setError(e.message)
      setEnviando(false)
    }
  }
  const estado = (e, r) => hacer(() => clinicaApi.estadoCita(c.id, e, r))
  const editar = (extra, titulo) => hacer(() => clinicaApi.editarCita(c.id, { ...f, valor: aValor(f.valor), ...extra }), titulo)

  if (paso === 'ficha') return <VentanaFicha pacienteId={c.pacienteId} alCerrar={() => setPaso('')} alGuardar={(r) => { setFicha(r.ficha); setPaso(''); alRecargar() }} />
  if (paso === 'repetir') return <Repetir cita={c} alCerrar={alCerrar} alRepetir={alRecargar} />
  if (paso === 'futuras') return <CancelarVarias cita={c} alCerrar={alCerrar} alCancelar={alRecargar} />
  if (paso === 'mover') return <Mover c={c} f={f} alCerrar={() => { setPaso(''); setError(null) }} error={error} enviando={enviando} alMover={(h) => editar(h, 'Cita reprogramada')} />
  if (paso) {
    const cancelar = paso === 'cancelar'
    return (
      <Ventana titulo={cancelar ? '¿Cancelar esta cita?' : '¿Marcar que no asistió?'} alCerrar={() => setPaso('')}>
        <p>{nombrePropio(c.paciente)}, {fechaLarga(c.fecha)}, {hora12(c.hora)} {cancelar ? 'La hora quedará libre y no se puede deshacer.' : 'Si te equivocas, podrás deshacerlo.'}</p>
        {cancelar && <div className="campo"><label htmlFor="cl-motivo-c">Motivo (el paciente lo verá)</label><textarea id="cl-motivo-c" rows="3" maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus /></div>}
        {cancelar && c.telefono && <p className="md-nota">La web no envía avisos: comunícale el cambio al {c.telefono}.</p>}
        <MensajeError texto={error} />
        <div className="cl-acciones">
          <button type="button" className="md-btn md-btn-fantasma" onClick={() => setPaso('')}>Volver</button>
          <button type="button" className="md-btn md-btn-peligro" disabled={enviando || (cancelar && !motivo.trim())} onClick={() => (cancelar ? estado('CANCELADA', motivo) : estado('NO ASISTIO'))}>{cancelar ? 'Sí, cancelar' : 'No asistió'}</button>
        </div>
      </Ventana>
    )
  }
  return (
    <Ventana titulo={rango(c.hora, c.duracionMin)} alCerrar={alCerrar} ancha>
      <div className="cl-pila">
        <div className="cl-fila ag-sub"><span className="md-suave">{fechaLarga(c.fecha)} · {nombreLugar(c.lugar)}</span><EstadoCita estado={c.estado} />{c.esGeneral && <span className="md-familia">Consulta general</span>}</div>
        <div className="ag-paciente">
          <div className="ag-persona">{ficha?.foto && <img src={ficha.foto} alt="" />}<span><strong>{nombrePropio(c.paciente)}</strong><small>Doc. {c.documento}</small></span></div>
          <div className="cl-fila">
            {viva && <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => setPaso('ficha')}>Ver ficha</button>}
            {c.telefono && <a className="md-btn md-btn-chico md-btn-fantasma" href={`tel:${c.telefono}`}>{c.telefono}</a>}
            {wa && <a className="md-btn md-btn-chico md-btn-verde" href={wa} target="_blank" rel="noopener noreferrer">Recordar por WhatsApp</a>}
          </div>
        </div>
        {ficha?.aviso && <p className="cl-alerta cl-texto"><b>Aviso:</b> {ficha.aviso}</p>}
        {c.respuesta && <p className="md-nota">Mensaje: {c.respuesta}</p>}
        {abierta && (
          <div className="cl-fila">
            {c.estado === 'RESERVADA' && <button type="button" className="md-btn md-btn-chico" disabled={enviando} onClick={() => estado('CONFIRMADA')}>Confirmar</button>}
            {yaToca && esMedico && <a className="md-btn md-btn-chico md-btn-verde" href={`/medicos/historia?id=${c.pacienteId}&cita=${c.id}`}>Atender</a>}
            <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => { setError(null); setPaso('mover') }}>Cambiar fecha u hora</button>
            {yaToca && <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => { setError(null); setPaso('falto') }}>No asistió</button>}
            <button type="button" className="md-btn md-btn-chico md-btn-fantasma md-btn-peligro-texto" onClick={() => { setError(null); setPaso('cancelar') }}>Cancelar cita</button>
          </div>
        )}
        {viva && (
          <div className="cl-fila">
            <button type="button" className="md-enlace" onClick={() => setPaso('repetir')}>Repetir cita</button>
            <button type="button" className="md-enlace md-enlace-peligro" onClick={() => setPaso('futuras')}>Cancelar sus próximas citas</button>
          </div>
        )}
        {c.estado === 'NO ASISTIO' && <button type="button" className="md-btn md-btn-chico md-btn-fantasma" style={{ justifySelf: 'start' }} disabled={enviando} onClick={() => estado('CONFIRMADA')}>Sí asistió (deshacer)</button>}
        {!abierta && viva && esMedico && <a className="md-btn md-btn-chico md-btn-fantasma" style={{ justifySelf: 'start' }} href={`/medicos/historia?id=${c.pacienteId}`}>Ver historia</a>}
        {c.estado === 'CANCELADA' ? c.motivo && <p className="cl-texto">{c.motivo}</p> : (
          <form className="cl-pila" noValidate onSubmit={(e) => { e.preventDefault(); editar({}, 'Cita actualizada') }}>
            <h3 className="ag-titulo">Detalles de la cita</h3>
            <CamposCita f={f} poner={(x) => setF((v) => ({ ...v, ...x }))} agenda={agenda} bloquearDuracion={!abierta || c.fecha < hoy()} />
            <MensajeError texto={error} />
            <div className="cl-acciones">
              <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Cerrar</button>
              <button type="submit" className="md-btn" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar cambios'}</button>
            </div>
          </form>
        )}
      </div>
    </Ventana>
  )
}

function Mover({ c, f, alCerrar, alMover, error, enviando }) {
  const [especial, setEspecial] = useState(false)
  const [libre, setLibre] = useState(null)
  const [otra, setOtra] = useState({ fecha: c.fecha < hoy() ? hoy() : c.fecha, hora: c.hora.slice(0, 5), sedeId: c.sedeId })
  const horas = useDatos(() => clinicaApi.misHoras({ dias: 31 }))
  const listo = especial ? otra.fecha && otra.hora : libre
  return (
    <Ventana titulo="Cambiar fecha u hora" alCerrar={alCerrar} ancha>
      <p>{nombrePropio(c.paciente)}: ahora {fechaLarga(c.fecha)}, {hora12(c.hora)} ({f.duracionMin} min).</p>
      <div className="md-segmento" style={{ justifySelf: 'start' }}>
        {[[false, 'Horas libres'], [true, 'Hora especial']].map(([v, t]) => <button key={t} type="button" aria-pressed={especial === v} className={especial === v ? 'activo' : ''} onClick={() => setEspecial(v)}>{t}</button>)}
      </div>
      {especial ? <CamposHora f={otra} poner={(x) => setOtra((v) => ({ ...v, ...x }))} /> : <><Espera d={horas} texto="Buscando horas libres…" />{horas.datos && <ElegirHora dias={horas.datos} valor={libre} alElegir={setLibre} />}</>}
      {c.telefono && <p className="md-nota">La web no envía avisos: comunícale el cambio al {c.telefono}.</p>}
      <MensajeError texto={error} />
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
        <button type="button" className="md-btn" disabled={!listo || enviando} onClick={() => alMover(especial ? { ...otra, hora: conSegundos(otra.hora), horaEspecial: true } : { fecha: libre.fecha, hora: libre.hora, sedeId: libre.sedeId })}>{enviando ? 'Guardando…' : 'Mover cita'}</button>
      </div>
    </Ventana>
  )
}
