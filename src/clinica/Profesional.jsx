import { useEffect, useState } from 'react'
import { ir } from '../rutas.js'
import { useMedico } from '../medicos/sesion.jsx'
import { Avatar, FormContrasena, MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import { useSedes } from '../sedes.js'
import { clinicaApi } from './api.js'
import { useClinica } from './sesion.jsx'
import { Historia, Receta } from './Historia.jsx'
import { Agenda, aValor, DURACIONES } from './Agenda.jsx'
import { VentanaFicha } from './Ficha.jsx'
import { conSegundos, DIAS, Espera, fechaCorta, hoy, useDatos, Ventana } from './comun.jsx'

// Clínica para el médico (dentro de su portal) y para su asistente.
const PESTANAS = [
  ['agenda', 'Agenda', ['agenda'], true],
  ['historias', 'Pacientes', ['historias', 'historia', 'receta'], true],
  ['horario', 'Ajustes', ['horario'], true],
  ['asistentes', 'Asistentes', ['asistentes'], false], // solo el médico
]
export const esDeClinica = (sub) => PESTANAS.some(([, , subs]) => subs.includes(sub))

function Pestanas({ sub, asistente, children }) {
  return (
    <nav className="cl-tabs" aria-label="Clínica">
      {PESTANAS.filter((p) => !asistente || p[3]).map(([r, t, subs]) => (
        <a key={r} href={`/medicos/${r}`} className={subs.includes(sub) ? 'activo' : ''}>{r === 'historias' && !asistente ? 'Historias clínicas' : t}</a>
      ))}
      {children}
    </nav>
  )
}

export function SeccionClinica({ ruta }) {
  const sub = ruta.partes[1]
  let pagina
  switch (sub) {
    case 'historias': pagina = <Pacientes esMedico />; break
    case 'historia': pagina = <Historia key={ruta.query.id} id={Number(ruta.query.id)} citaId={Number(ruta.query.cita) || null} />; break
    case 'receta': pagina = <Receta key={ruta.query.paciente} pacienteId={Number(ruta.query.paciente)} atencionId={Number(ruta.query.atencion) || null} />; break
    case 'horario': pagina = <Ajustes />; break
    case 'asistentes': pagina = <Asistentes />; break
    default: pagina = <Agenda esMedico />
  }
  return (
    <div className="md">
      <div className="contenedor md-cuerpo"><Pestanas sub={sub} />{pagina}</div>
    </div>
  )
}

/** Portal del asistente: agenda, pacientes y horario de su médico. Nada de historias clínicas. */
export function AsistenteEnPortal({ ruta }) {
  const { asistente, entrarAsistente, cerrarAsistente } = useClinica()
  const { avisar } = useMedico()
  const sub = ruta.partes[1] ?? ''
  const cambiar = async (actual, nueva) => entrarAsistente(await clinicaApi.contrasenaAsistente(actual, nueva))
  if (asistente.debeCambiarContrasena) {
    return (
      <div className="md"><div className="contenedor md-cuerpo">
        <FormContrasena titulo="Crea tu contraseña" intro="Te dieron una contraseña temporal. Para continuar, crea una propia." etiquetaActual="Contraseña temporal" cambiar={cambiar}
          pie={<button type="button" className="md-enlace md-centro" onClick={cerrarAsistente}>Cerrar sesión</button>} />
      </div></div>
    )
  }
  return (
    <div className="md">
      <div className="contenedor md-cuerpo">
        <div className="cl-quien">
          <Avatar nombre={asistente.nombre} tamano={44} />
          <div><strong>{nombrePropio(asistente.nombre)}</strong><small>Asistente de {nombrePropio(asistente.medico)}</small></div>
        </div>
        <Pestanas sub={esDeClinica(sub) ? sub : sub === 'contrasena' ? '' : 'agenda'} asistente>
          <a href="/medicos/contrasena" className={sub === 'contrasena' ? 'activo' : ''}>Contraseña</a>
          <button type="button" className="cl-salir" onClick={cerrarAsistente}>Cerrar sesión</button>
        </Pestanas>
        {sub === 'historias' ? <Pacientes />
          : sub === 'horario' ? <Ajustes />
            : sub === 'contrasena' ? (
              <FormContrasena titulo="Cambiar contraseña" preguntar cambiar={cambiar} alTerminar={() => {
                ir('/medicos/agenda')
                avisar('Contraseña actualizada', 'Usa tu contraseña nueva la próxima vez que ingreses.', { tono: 'exito' })
              }} />
            ) : <Agenda />}
      </div>
    </div>
  )
}

/* ------------------------------ Ajustes ------------------------------ */
let sig = 1

/** Horario único: apertura, cierre, un intervalo y los días. null si el guardado es distinto según el día. */
function aSimple(horario) {
  const s = { desde: '08:00', hasta: '19:00', intervalo: true, iDesde: '13:00', iHasta: '14:00', dias: [], sedeId: null }
  if (horario.length === 0) return s
  const dias = [...new Set(horario.map((t) => t.diaSemana))]
  const turnos = (d) => horario.filter((t) => t.diaSemana === d).sort((a, b) => a.desde.localeCompare(b.desde))
  const firma = (d) => turnos(d).map((t) => [t.desde, t.hasta, t.sedeId].join()).join('|')
  const [a, b, otro] = turnos(dias[0])
  if (otro || (b && b.sedeId !== a.sedeId) || dias.some((d) => firma(d) !== firma(dias[0]))) return null
  return b
    ? { ...s, dias, sedeId: a.sedeId, desde: a.desde, hasta: b.hasta, iDesde: a.hasta, iHasta: b.desde }
    : { ...s, dias, sedeId: a.sedeId, desde: a.desde, hasta: a.hasta, intervalo: false }
}
/** Horario único → turnos por día. Lanza si las horas no van en orden. */
function deSimple(s) {
  if (!s.desde || !s.hasta || (s.intervalo && (!s.iDesde || !s.iHasta))) throw new Error('Completa las horas de atención.')
  if (s.hasta <= s.desde) throw new Error('El cierre debe ser después de la apertura.')
  if (s.intervalo && !(s.desde < s.iDesde && s.iDesde < s.iHasta && s.iHasta < s.hasta)) throw new Error('El intervalo debe estar entre la apertura y el cierre.')
  const tramos = s.intervalo ? [[s.desde, s.iDesde], [s.iHasta, s.hasta]] : [[s.desde, s.hasta]]
  return s.dias.flatMap((d) => tramos.map(([desde, hasta]) => ({ k: sig++, diaSemana: d, desde, hasta, sedeId: s.sedeId })))
}

function Ajustes() {
  const d = useDatos(() => clinicaApi.agenda())
  if (!d.datos) return <Espera d={d} />
  return (
    <div className="cl-pila">
      <div><h1>Ajustes</h1><p className="md-suave">Tu horario de atención y tus tipos de cita.</p></div>
      <Horario inicial={d.datos} />
      {d.datos.tipos && <Tipos inicial={d.datos.tipos} />}
    </div>
  )
}

function Tipos({ inicial }) {
  const { avisar } = useMedico()
  const cargar = (l) => l.map((t) => ({ ...t, valor: t.valor == null ? '' : String(t.valor), k: sig++ }))
  const [lista, setLista] = useState(() => cargar(inicial))
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const poner = (k, x) => setLista((l) => l.map((t) => (t.k === k ? { ...t, ...x } : t)))
  async function guardar(e) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      setLista(cargar(await clinicaApi.guardarTipos(lista.map((t) => ({ nombre: t.nombre, valor: aValor(t.valor), periodos: t.periodos, color: t.color })))))
      avisar('Tipos de cita guardados', 'Ya aparecen al registrar una cita.', { tono: 'exito' })
    } catch (err) {
      setError(err.message)
    }
    setGuardando(false)
  }
  return (
    <form className="md-tarjeta cl-pila" onSubmit={guardar} noValidate>
      <div><h2>Tipos de cita</h2><p className="md-suave">Al elegir el tipo se llenan solos el valor y la duración. Un período es la duración normal de tu cita; si necesitas el doble, pon 2.</p></div>
      <div className="aj-tipos">
        {lista.map((t) => (
          <div key={t.k} className="aj-tipo">
            <input type="color" aria-label="Color" value={t.color} onChange={(e) => poner(t.k, { color: e.target.value })} />
            <div className="campo"><label htmlFor={`ti-n${t.k}`}>Tipo</label><input id={`ti-n${t.k}`} maxLength={30} value={t.nombre} onChange={(e) => poner(t.k, { nombre: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`ti-v${t.k}`}>Valor S/</label><input id={`ti-v${t.k}`} inputMode="decimal" maxLength={8} placeholder="Opcional" value={t.valor} onChange={(e) => poner(t.k, { valor: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') })} /></div>
            <div className="campo"><label htmlFor={`ti-p${t.k}`}>Períodos</label><select id={`ti-p${t.k}`} value={t.periodos} onChange={(e) => poner(t.k, { periodos: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select></div>
            <button type="button" className="md-enlace md-enlace-peligro" disabled={lista.length === 1} aria-label={`Quitar ${t.nombre}`} onClick={() => setLista(lista.filter((x) => x.k !== t.k))}>Quitar</button>
          </div>
        ))}
      </div>
      <button type="button" className="md-enlace" style={{ justifySelf: 'start' }} disabled={lista.length >= 20} onClick={() => setLista([...lista, { k: sig++, nombre: '', valor: '', periodos: 1, color: '#0076be' }])}>+ Agregar tipo</button>
      <MensajeError texto={error} />
      <div className="cl-acciones"><button type="submit" className="md-btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar tipos de cita'}</button></div>
    </form>
  )
}

function Horario({ inicial }) {
  const { confirmar, avisar } = useMedico()
  const sedes = useSedes()
  const aForm = (a) => ({ ...a, horario: a.horario.map((t) => ({ ...t, desde: t.desde.slice(0, 5), hasta: t.hasta.slice(0, 5), k: sig++ })) })
  const [f, setF] = useState(() => aForm(inicial))
  const [s, setS] = useState(() => aSimple(f.horario)) // null: distinto por día
  const [libre, setLibre] = useState('')
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  /** Turnos que se van a guardar. Lanza si hay horas sin completar. */
  function turnos() {
    if (s) return deSimple(s)
    if (f.horario.some((t) => !t.desde || !t.hasta)) throw new Error('Completa la hora de inicio y de fin de cada turno.')
    return f.horario
  }
  function cambiarModo(simple) {
    if (simple === !!s) return
    setError(null)
    if (simple) return setS(aSimple(f.horario) ?? { ...aSimple(f.horario.filter((t) => t.diaSemana === f.horario[0].diaSemana)) ?? aSimple([]), dias: [...new Set(f.horario.map((t) => t.diaSemana))] })
    try {
      setF({ ...f, horario: deSimple(s) })
      setS(null)
    } catch (e) {
      setError(e.message)
    }
  }
  const ponerS = (x) => setS((v) => ({ ...v, ...x }))

  const turno = (k, cambio) => setF((x) => ({ ...x, horario: x.horario.map((t) => (t.k === k ? { ...t, ...cambio } : t)) }))
  const agregar = (dia) => setF((x) => {
    const previos = x.horario.filter((t) => t.diaSemana === dia)
    const ultimo = x.horario[x.horario.length - 1]
    const [desde, hasta] = previos.length ? ['15:00', '19:00'] : ['09:00', '13:00']
    return { ...x, horario: [...x.horario, { k: sig++, diaSemana: dia, desde, hasta, sedeId: ultimo?.sedeId ?? null }] }
  })

  function enviar(e) {
    e.preventDefault()
    let horario
    try {
      horario = turnos()
      if (f.activa && horario.length === 0) throw new Error('Para recibir reservas marca al menos un día de atención.')
    } catch (err) {
      return setError(err.message)
    }
    setError(null)
    confirmar('¿Guardar el horario?', f.activa ? 'Los pacientes verán estas horas en la web. Las citas ya reservadas se mantienen.' : 'No recibirás reservas por la web. Las citas ya reservadas se mantienen.', () => guardar(horario), { aceptar: 'Guardar' })
  }
  async function guardar(horario) {
    setGuardando(true)
    try {
      setF(aForm(await clinicaApi.guardarAgenda({
        activa: f.activa, duracionMin: f.duracionMin, bloqueos: f.bloqueos,
        horario: horario.map((t) => ({ diaSemana: t.diaSemana, desde: conSegundos(t.desde), hasta: conSegundos(t.hasta), sedeId: t.sedeId })),
      })))
      avisar('Horario guardado', f.activa ? 'Ya se puede reservar en esas horas.' : 'Las reservas por la web están cerradas.', { tono: 'exito' })
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="cl-pila" onSubmit={enviar} noValidate>
      <section className="md-tarjeta cl-pila">
        <label className="cl-interruptor">
          <input type="checkbox" checked={f.activa} onChange={(e) => setF({ ...f, activa: e.target.checked })} />
          <span>Recibir reservas por la web<small>Si está apagado, solo se registran citas desde la agenda.</small></span>
        </label>
        <div className="campo" style={{ maxWidth: 260 }}>
          <label htmlFor="ho-dur">Duración de cada consulta</label>
          <select id="ho-dur" value={f.duracionMin} onChange={(e) => setF({ ...f, duracionMin: Number(e.target.value) })}>{DURACIONES.map((n) => <option key={n} value={n}>{n} minutos</option>)}</select>
        </div>
      </section>
      <section className="md-tarjeta cl-pila">
        <div className="aj-cab">
          <h2>Horario de atención</h2>
          <div className="md-segmento">{[[true, 'Igual todos los días'], [false, 'Distinto por día']].map(([v, t]) => <button key={t} type="button" aria-pressed={!!s === v} className={!!s === v ? 'activo' : ''} onClick={() => cambiarModo(v)}>{t}</button>)}</div>
        </div>
        {s && (
          <>
            <div className="ag-campos">
              <div className="campo"><label htmlFor="aj-a">Apertura</label><input id="aj-a" type="time" value={s.desde} onChange={(e) => ponerS({ desde: e.target.value })} /></div>
              <div className="campo"><label htmlFor="aj-c">Cierre</label><input id="aj-c" type="time" value={s.hasta} onChange={(e) => ponerS({ hasta: e.target.value })} /></div>
              <div className="campo"><label htmlFor="aj-l">Lugar</label><select id="aj-l" value={s.sedeId ?? ''} onChange={(e) => ponerS({ sedeId: Number(e.target.value) || null })}><option value="">Mi consultorio</option>{sedes.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}{s.sedeId && !sedes.some((x) => x.id === s.sedeId) && <option value={s.sedeId}>Sede {s.sedeId}</option>}</select></div>
            </div>
            <label className="cl-interruptor"><input type="checkbox" checked={s.intervalo} onChange={(e) => ponerS({ intervalo: e.target.checked })} /><span>Tengo un intervalo<small>Por ejemplo, la hora de almuerzo.</small></span></label>
            {s.intervalo && (
              <div className="ag-campos">
                <div className="campo"><label htmlFor="aj-i">Intervalo, desde</label><input id="aj-i" type="time" value={s.iDesde} onChange={(e) => ponerS({ iDesde: e.target.value })} /></div>
                <div className="campo"><label htmlFor="aj-j">Intervalo, hasta</label><input id="aj-j" type="time" value={s.iHasta} onChange={(e) => ponerS({ iHasta: e.target.value })} /></div>
              </div>
            )}
            <div role="group" aria-label="Días que atiendes" className="cl-chips">
              {[1, 2, 3, 4, 5, 6, 0].map((n) => <button key={n} type="button" aria-pressed={s.dias.includes(n)} className={`md-chip ${s.dias.includes(n) ? 'activo' : ''}`} onClick={() => ponerS({ dias: s.dias.includes(n) ? s.dias.filter((x) => x !== n) : [...s.dias, n] })}>{DIAS[n]}</button>)}
            </div>
          </>
        )}
        {!s && <div className="cl-horario">
          {[1, 2, 3, 4, 5, 6, 0].map((dia) => {
            const turnos = f.horario.filter((t) => t.diaSemana === dia)
            return (
              <div key={dia} className="cl-horario-dia">
                <strong>{DIAS[dia]}</strong>
                <div>
                  {turnos.length === 0 && <span className="md-suave">No atiende · </span>}
                  {turnos.map((t) => (
                    <div key={t.k} className="cl-turno">
                      <input type="time" aria-label={`${DIAS[dia]}, desde`} value={t.desde} onChange={(e) => turno(t.k, { desde: e.target.value })} />
                      <span>a</span>
                      <input type="time" aria-label={`${DIAS[dia]}, hasta`} value={t.hasta} onChange={(e) => turno(t.k, { hasta: e.target.value })} />
                      <select aria-label="Lugar" value={t.sedeId ?? ''} onChange={(e) => turno(t.k, { sedeId: Number(e.target.value) || null })}>
                        <option value="">Mi consultorio</option>
                        {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                        {t.sedeId && !sedes.some((s) => s.id === t.sedeId) && <option value={t.sedeId}>Sede {t.sedeId}</option>}
                      </select>
                      <button type="button" className="md-enlace md-enlace-peligro" onClick={() => setF({ ...f, horario: f.horario.filter((x) => x.k !== t.k) })}>Quitar</button>
                    </div>
                  ))}
                  <button type="button" className="md-enlace" onClick={() => agregar(dia)}>+ Agregar turno</button>
                </div>
              </div>
            )
          })}
        </div>}
      </section>
      <section className="md-tarjeta cl-pila">
        <div><h2>Días que no atiendes</h2><p className="md-suave">Vacaciones, feriados o permisos.</p></div>
        <div className="cl-fila">
          <input type="date" aria-label="Día sin atención" min={hoy()} value={libre} onChange={(e) => setLibre(e.target.value)} />
          <button type="button" className="md-btn md-btn-fantasma md-btn-chico" disabled={!libre || f.bloqueos.includes(libre)} onClick={() => { setF({ ...f, bloqueos: [...f.bloqueos, libre].sort() }); setLibre('') }}>Agregar día</button>
        </div>
        <div className="cl-chips">
          {f.bloqueos.map((b) => <button key={b} type="button" className="md-chip" title="Quitar" aria-label={`Quitar ${fechaCorta(b)}`} onClick={() => setF({ ...f, bloqueos: f.bloqueos.filter((x) => x !== b) })}>{fechaCorta(b)} ×</button>)}
        </div>
      </section>
      <MensajeError texto={error} />
      <div className="cl-acciones"><button type="submit" className="md-btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar horario'}</button></div>
    </form>
  )
}

/* ------------------------------ Pacientes ------------------------------ */
function Pacientes({ esMedico = false }) {
  const { confirmar, avisar } = useMedico()
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(t)
  }, [texto])
  const d = useDatos(() => clinicaApi.pacientes(busqueda), [busqueda])
  const [ficha, setFicha] = useState(null) // id del paciente

  const verificar = (p) => confirmar('¿Viste su documento de identidad?', `Desde ahora la cuenta web de ${nombrePropio(p.nombre)} (Doc. ${p.documento}) podrá ver su historia clínica. Confírmalo solo si comprobaste que es esa persona.`, async () => {
    try {
      await clinicaApi.verificar(p.id)
      d.recargar()
    } catch (e) {
      avisar('No se pudo verificar', e.message)
    }
  }, { aceptar: 'Sí, lo comprobé' })

  return (
    <>
      <div className="md-cabecera">
        <div><h1>{esMedico ? 'Historias clínicas' : 'Pacientes'}</h1><p className="md-suave">Pacientes con cita o atención en esta consulta. Para agregar uno, regístrale una cita en la Agenda.</p></div>
        <input type="search" aria-label="Buscar paciente" placeholder="Nombre o documento…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      <Espera d={d} />
      {d.datos?.length === 0 && <div className="md-tarjeta md-vacio">{busqueda ? 'Nadie coincide con esa búsqueda.' : 'Aún no hay pacientes.'}</div>}
      <div className="cl-pila">
        {(d.datos ?? []).map((p) => (
          <article key={p.id} className="md-tarjeta cl-fila">
            <Avatar nombre={p.nombre} tamano={42} />
            <div>
              <strong>{nombrePropio(p.nombre)}</strong>
              <p className="md-suave">Doc. {p.documento}{p.telefono && ` · ${p.telefono}`}{p.ultimaCita && ` · Última cita: ${fechaCorta(p.ultimaCita)}`}</p>
            </div>
            <div className="cl-derecha">
              {p.verificado ? <span className="md-ok">✓ Identidad verificada</span>
                : p.tieneCuenta ? <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => verificar(p)}>Verificar identidad</button>
                  : <span className="md-suave">Sin cuenta web</span>}
              <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => setFicha(p.id)}>Ficha</button>
              {esMedico && <a className="md-btn md-btn-chico" href={`/medicos/historia?id=${p.id}`}>Ver historia</a>}
            </div>
          </article>
        ))}
      </div>
      {ficha && <VentanaFicha pacienteId={ficha} alCerrar={() => setFicha(null)} alGuardar={() => { setFicha(null); d.recargar() }} />}
    </>
  )
}

/* ------------------------------ Asistentes ------------------------------ */
function Asistentes() {
  const { confirmar, avisar } = useMedico()
  const d = useDatos(() => clinicaApi.asistentes())
  const [f, setF] = useState({ documento: '', nombre: '', telefono: '' })
  const [clave, setClave] = useState(null)
  const [error, setError] = useState(null)
  const cambiar = (e) => setF((x) => ({ ...x, [e.target.name]: e.target.value }))

  const hacer = async (accion) => {
    try {
      const r = await accion()
      if (r?.contrasenaTemporal) setClave(r.contrasenaTemporal)
      d.recargar()
      return true
    } catch (e) {
      avisar('No se pudo completar', e.message)
      return false
    }
  }
  function crear(e) {
    e.preventDefault()
    if (!f.documento.trim() || !f.nombre.trim()) return setError('Escribe el documento y el nombre.')
    setError(null)
    confirmar('¿Dar acceso a esta persona?', `${f.nombre} podrá ver y cambiar tus citas, tu horario y los datos de contacto de tus pacientes. No verá historias clínicas ni recetas.`, async () => {
      if (await hacer(() => clinicaApi.crearAsistente(f))) setF({ documento: '', nombre: '', telefono: '' })
    }, { aceptar: 'Dar acceso' })
  }

  return (
    <>
      <h1>Mis asistentes</h1>
      <p className="md-suave md-titulo">Manejan tu agenda. No ven historias clínicas ni recetas.</p>
      <div className="md-dos-columnas">
        <div className="cl-pila">
          <Espera d={d} />
          {d.datos?.length === 0 && <div className="md-tarjeta md-vacio">Todavía no tienes asistentes.</div>}
          {(d.datos ?? []).map((a) => (
            <article key={a.id} className="md-tarjeta cl-fila">
              <Avatar nombre={a.nombre} tamano={42} />
              <div><strong>{nombrePropio(a.nombre)}</strong><p className="md-suave">Doc. {a.documento} · {a.activo ? (a.ultimoIngreso ? `Último ingreso: ${fechaCorta(a.ultimoIngreso)}` : 'Aún no ingresa') : 'Sin acceso'}</p></div>
              <div className="cl-derecha">
                {a.activo && <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => confirmar('¿Crear otra contraseña temporal?', `La contraseña actual de ${nombrePropio(a.nombre)} dejará de funcionar.`, () => hacer(() => clinicaApi.restablecerAsistente(a.id)), { aceptar: 'Sí, crear' })}>Nueva contraseña</button>}
                <button type="button" className={`md-btn md-btn-chico md-btn-fantasma ${a.activo ? 'md-btn-peligro-texto' : ''}`} onClick={() => confirmar(a.activo ? '¿Quitar el acceso?' : '¿Devolver el acceso?', a.activo ? `Se cerrará la sesión de ${nombrePropio(a.nombre)}. Puedes devolverle el acceso después.` : `${nombrePropio(a.nombre)} volverá a manejar tu agenda.`, () => hacer(() => clinicaApi.activarAsistente(a.id, !a.activo)), { aceptar: a.activo ? 'Quitar acceso' : 'Devolver acceso', destructivo: a.activo })}>{a.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>
              </div>
            </article>
          ))}
        </div>
        <form className="md-tarjeta cl-pila" onSubmit={crear} noValidate>
          <h2>Agregar asistente</h2>
          <div className="campo"><label htmlFor="as-doc">DNI o carné</label><input id="as-doc" name="documento" maxLength={12} value={f.documento} onChange={cambiar} /></div>
          <div className="campo"><label htmlFor="as-nom">Nombre completo</label><input id="as-nom" name="nombre" maxLength={200} value={f.nombre} onChange={cambiar} /></div>
          <div className="campo"><label htmlFor="as-tel">Celular (opcional)</label><input id="as-tel" name="telefono" type="tel" maxLength={20} value={f.telefono} onChange={cambiar} /></div>
          <MensajeError texto={error} />
          <button type="submit" className="md-btn">Dar acceso</button>
        </form>
      </div>
      {clave && (
        <Ventana titulo="Contraseña temporal" alCerrar={() => setClave(null)}>
          <p>Entrégasela a tu asistente. Se muestra solo una vez; al ingresar creará la suya.</p>
          <div className="cl-clave">{clave}</div>
          <p className="md-nota">Ingresa en Portal de médicos, opción «Asistente», con su documento.</p>
          <button type="button" className="md-btn" onClick={() => setClave(null)}>Ya la anoté</button>
        </Ventana>
      )}
    </>
  )
}
