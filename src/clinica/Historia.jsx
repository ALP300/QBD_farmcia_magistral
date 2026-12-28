import { useEffect, useRef, useState } from 'react'
import { ir } from '../rutas.js'
import { useMedico } from '../medicos/sesion.jsx'
import { api } from '../medicos/api.js'
import { MensajeError } from '../medicos/Portal.jsx'
import { ESTADOS, nombrePropio } from '../medicos/formato.js'
import { clinicaApi } from './api.js'
import { Atenciones, detalleFormula, Espera, EstadoCita, fechaCorta, hora12, hoy, useDatos, Ventana, VerReceta } from './comun.jsx'

/** Historia clínica de un paciente (solo el médico; ve lo que él mismo registró). */
export function Historia({ id, citaId }) {
  const d = useDatos(() => clinicaApi.historia(id), [id])
  const { confirmar, avisar } = useMedico()
  const [editando, setEditando] = useState(null) // atención en edición, o 'nueva'
  const [antecedentes, setAntecedentes] = useState(false)
  const [ver, setVer] = useState(null)
  const [enviar, setEnviar] = useState(null)
  const h = d.datos
  const cita = h?.citas.find((c) => c.id === citaId && (c.estado === 'RESERVADA' || c.estado === 'CONFIRMADA'))
  const abierta = useRef(false)
  useEffect(() => {
    if (cita && !abierta.current) { abierta.current = true; setEditando('nueva') }
  }, [cita])
  if (!h) return <Espera d={d} />
  const p = h.paciente
  const edad = p.fechaNacimiento && Math.floor((Date.parse(hoy()) - Date.parse(p.fechaNacimiento)) / 31557600000)

  const anular = (r) => confirmar('¿Anular la receta?', `La receta N° ${r.id} dejará de ser válida y el paciente la verá anulada. No se puede deshacer.`, async () => {
    try {
      await clinicaApi.anularReceta(r.id)
      d.recargar()
    } catch (e) {
      avisar('No se pudo anular', e.message)
    }
  }, { aceptar: 'Sí, anular', destructivo: true })

  return (
    <div className="cl-pila">
      <a href="/medicos/historias" className="md-volver">← Pacientes</a>
      <section className="md-tarjeta cl-pila">
        <div className="cl-fila">
          <div>
            <h1>{nombrePropio(p.nombre)}</h1>
            <p className="md-suave">Doc. {p.documento}{edad >= 0 && p.fechaNacimiento && ` · ${edad} años`}{p.telefono && ` · ${p.telefono}`}</p>
          </div>
          <div className="cl-derecha">
            <button type="button" className="md-btn md-btn-verde" onClick={() => setEditando('nueva')}>+ Atención</button>
            <a className="md-btn" href={`/medicos/receta?paciente=${p.id}`}>+ Receta</a>
          </div>
        </div>
        {h.alergias && <p className="cl-alerta cl-texto"><b>Alergias:</b> {h.alergias}</p>}
        <p className="cl-texto"><b>Antecedentes:</b> {h.antecedentes || 'Sin registrar'}</p>
        <button type="button" className="md-enlace" style={{ justifySelf: 'start' }} onClick={() => setAntecedentes(true)}>Editar alergias y antecedentes</button>
      </section>
      <section className="md-tarjeta cl-pila">
        <h2>Atenciones</h2>
        <Atenciones lista={h.atenciones} acciones={(a) => (
          <span className="cl-derecha">
            {a.editable && <button type="button" className="md-enlace" onClick={() => setEditando(a)}>Corregir</button>}
            <a className="md-enlace" href={`/medicos/receta?paciente=${p.id}&atencion=${a.id}`}>Hacer receta</a>
          </span>
        )} />
      </section>
      <section className="md-tarjeta cl-pila">
        <h2>Recetas</h2>
        {h.recetas.length === 0 && <p className="md-suave">Todavía no hay recetas.</p>}
        <ul className="cl-historia">
          {h.recetas.map((r) => {
            const enviada = r.pedidoMedicoId && r.pedidoEstado !== 'ANULADO'
            return (
              <li key={r.id}>
                <div className="cl-fila">
                  <strong>N° {r.id} · {fechaCorta(r.fecha)}</strong>
                  {r.anulada && <EstadoCita estado="Anulada" />}
                  {r.pedidoMedicoId && <a href={`/medicos/pedido?id=${r.pedidoMedicoId}`}>Pedido #{r.pedidoMedicoId}: {ESTADOS[r.pedidoEstado]?.texto ?? r.pedidoEstado}</a>}
                  <span className="cl-derecha">
                    <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => setVer(r)}>Ver o imprimir</button>
                    {!r.anulada && !enviada && <button type="button" className="md-btn md-btn-chico md-btn-verde" onClick={() => setEnviar(r)}>Enviar a QBD</button>}
                    {!r.anulada && !enviada && <button type="button" className="md-btn md-btn-chico md-btn-fantasma md-btn-peligro-texto" onClick={() => anular(r)}>Anular</button>}
                  </span>
                </div>
                {r.items.map((i, n) => <p key={n} className="cl-texto">{i.descripcion}<br /><span className="md-suave">{detalleFormula(i)}</span></p>)}
              </li>
            )
          })}
        </ul>
      </section>
      <section className="md-tarjeta cl-pila">
        <h2>Citas</h2>
        {h.citas.map((c) => <div key={c.id} className="cl-fila"><strong>{fechaCorta(c.fecha)}</strong><span>{hora12(c.hora)}</span><EstadoCita estado={c.estado} /><span className="md-suave">{c.motivo}</span></div>)}
        {h.citas.length === 0 && <p className="md-suave">Sin citas.</p>}
      </section>

      {editando && <FormAtencion paciente={p} cita={editando === 'nueva' ? cita : null} atencion={editando === 'nueva' ? null : editando} alCerrar={() => setEditando(null)} alGuardar={() => { setEditando(null); if (citaId) ir(`/medicos/historia?id=${p.id}`); d.recargar() }} />}
      {antecedentes && <FormAntecedentes h={h} alCerrar={() => setAntecedentes(false)} alGuardar={(x) => { setAntecedentes(false); d.poner(x) }} />}
      {ver && <VerReceta receta={ver} alCerrar={() => setVer(null)} />}
      {enviar && <EnviarReceta r={enviar} alCerrar={() => setEnviar(null)} alEnviar={() => { setEnviar(null); d.recargar(); avisar('Receta enviada a QBD', 'La puedes seguir en Mis pedidos.', { tono: 'exito' }) }} />}
    </div>
  )
}

/** Formulario en ventana: guarda, muestra el error y evita doble envío. */
function useGuardar(accion, alGuardar) {
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const guardar = async (e) => {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    try {
      alGuardar(await accion())
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }
  return { error, guardando, guardar }
}

function FormAtencion({ paciente, cita, atencion, alCerrar, alGuardar }) {
  const { confirmar } = useMedico()
  const [f, setF] = useState({
    motivo: atencion?.motivo ?? cita?.motivo ?? '', examen: atencion?.examen ?? '', diagnostico: atencion?.diagnostico ?? '',
    indicaciones: atencion?.indicaciones ?? '', notasPrivadas: atencion?.notasPrivadas ?? '',
  })
  const [tocado, setTocado] = useState(false)
  const g = useGuardar(() => {
    const req = { ...f, pacienteId: paciente.id, citaId: cita?.id ?? null }
    return atencion ? clinicaApi.editarAtencion(atencion.id, req) : clinicaApi.atender(req)
  }, alGuardar)
  const cerrar = () => (tocado ? confirmar('¿Salir sin guardar?', 'Se perderá lo que escribiste.', alCerrar, { aceptar: 'Salir sin guardar', cancelar: 'Seguir escribiendo', destructivo: true }) : alCerrar())
  const campo = (k, t, filas, max, extra) => (
    <div className="campo"><label htmlFor={`at-${k}`}>{t}</label><textarea id={`at-${k}`} rows={filas} maxLength={max} value={f[k]} onChange={(e) => { setTocado(true); setF({ ...f, [k]: e.target.value }) }} />{extra}</div>
  )
  return (
    <Ventana titulo={atencion ? 'Corregir atención' : `Atención de ${nombrePropio(paciente.nombre)}`} alCerrar={cerrar} ancha>
      <form className="cl-pila" onSubmit={g.guardar} noValidate>
        {cita && <p className="md-nota">Cita del {fechaCorta(cita.fecha)}, {hora12(cita.hora)}. Al guardar quedará como atendida.</p>}
        {campo('motivo', 'Motivo de la consulta *', 2, 2000)}
        {campo('examen', 'Examen', 3, 4000)}
        {campo('diagnostico', 'Diagnóstico *', 2, 2000)}
        {campo('indicaciones', 'Indicaciones para el paciente', 3, 4000)}
        {campo('notasPrivadas', 'Notas privadas', 2, 4000, <span className="md-suave">El paciente no las ve.</span>)}
        <p className="md-nota">Puedes corregirla durante 24 horas. Después queda fija en la historia.</p>
        <MensajeError texto={g.error} />
        <div className="cl-acciones">
          <button type="button" className="md-btn md-btn-fantasma" onClick={cerrar}>Volver</button>
          <button type="submit" className="md-btn md-btn-verde" disabled={g.guardando}>{g.guardando ? 'Guardando…' : 'Guardar atención'}</button>
        </div>
      </form>
    </Ventana>
  )
}

function FormAntecedentes({ h, alCerrar, alGuardar }) {
  const [f, setF] = useState({ alergias: h.alergias ?? '', antecedentes: h.antecedentes ?? '' })
  const g = useGuardar(() => clinicaApi.antecedentes(h.paciente.id, f), alGuardar)
  return (
    <Ventana titulo="Alergias y antecedentes" alCerrar={alCerrar}>
      <form className="cl-pila" onSubmit={g.guardar}>
        <p className="md-suave">Los comparten todos los médicos que atienden a este paciente en QBD.</p>
        <div className="campo"><label htmlFor="an-al">Alergias</label><textarea id="an-al" rows="2" maxLength={1000} value={f.alergias} onChange={(e) => setF({ ...f, alergias: e.target.value })} /></div>
        <div className="campo"><label htmlFor="an-an">Antecedentes</label><textarea id="an-an" rows="4" maxLength={4000} value={f.antecedentes} onChange={(e) => setF({ ...f, antecedentes: e.target.value })} /></div>
        <MensajeError texto={g.error} />
        <div className="cl-acciones"><button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button><button type="submit" className="md-btn" disabled={g.guardando}>Guardar</button></div>
      </form>
    </Ventana>
  )
}

function EnviarReceta({ r, alCerrar, alEnviar }) {
  const d = useDatos(() => api.sedes())
  const [sede, setSede] = useState('')
  const sedes = d.datos ?? []
  const elegida = sede || sedes.find((s) => s.registrado)?.id || sedes[0]?.id
  const g = useGuardar(() => clinicaApi.enviarReceta(r.id, elegida), alEnviar)
  return (
    <Ventana titulo="¿Enviar la receta a QBD?" alCerrar={alCerrar}>
      <form className="cl-pila" onSubmit={g.guardar}>
        <p>QBD recibirá la receta N° {r.id} con el nombre y documento del paciente, para prepararla. Las fórmulas escritas a mano quedan por cotizar.</p>
        <Espera d={d} />
        {d.datos && <div className="campo"><label htmlFor="en-sede">Sede que la prepara</label><select id="en-sede" value={elegida} onChange={(e) => setSede(e.target.value)}>{sedes.map((s) => <option key={s.id} value={s.id}>{nombrePropio(s.nombre)}</option>)}</select></div>}
        <MensajeError texto={g.error} />
        <div className="cl-acciones"><button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button><button type="submit" className="md-btn md-btn-verde" disabled={g.guardando || !elegida}>{g.guardando ? 'Enviando…' : 'Sí, enviar'}</button></div>
      </form>
    </Ventana>
  )
}

/* ------------------------------ Receta ------------------------------ */
const FORMAS = ['CREMA', 'GEL', 'EMULGEL', 'UNGÜENTO', 'LOCIÓN', 'SOLUCIÓN', 'SHAMPOO', 'JABÓN', 'JARABE', 'SUSPENSIÓN', 'CÁPSULA', 'ESPUMA', 'SÉRUM', 'POLVO']
let sig = 1
const nuevaFormula = (manual = true) => ({ k: sig++, manual, productoId: null, descripcion: '', cantidad: 1, formaFarmaceutica: '', contenido: '', um: 'G', diagnostico: '', zonaAplicacion: '', indicaciones: '' })

/** Formular como en el Registro de Pedidos: a mano o con los productos que QBD le asignó. */
export function Receta({ pacienteId, atencionId }) {
  const { confirmar } = useMedico()
  const d = useDatos(() => clinicaApi.historia(pacienteId), [pacienteId])
  const [items, setItems] = useState(() => [nuevaFormula()])
  const [indicaciones, setIndicaciones] = useState('')
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  if (!d.datos) return <Espera d={d} />
  const { paciente: p, alergias } = d.datos
  const cambiar = (k, c) => setItems((l) => l.map((i) => (i.k === k ? { ...i, ...c } : i)))
  const quitar = (i) => {
    const hacer = () => setItems((l) => l.filter((x) => x.k !== i.k))
    if (i.descripcion.trim()) confirmar('¿Quitar esta fórmula?', i.descripcion, hacer, { aceptar: 'Quitar', destructivo: true })
    else hacer()
  }

  function enviar(e) {
    e.preventDefault()
    const n = items.findIndex((i) => (i.manual ? !i.descripcion.trim() : !i.productoId))
    if (items.length === 0) return setError('Agrega al menos una fórmula.')
    if (n >= 0) return setError(`Fórmula ${n + 1}: ${items[n].manual ? 'escribe la fórmula' : 'elige un producto de tu lista'}.`)
    setError(null)
    confirmar('¿Emitir la receta?', `Para ${nombrePropio(p.nombre)}, con ${items.length} ${items.length === 1 ? 'fórmula' : 'fórmulas'}. Después no se edita: si hay un error, se anula y se hace otra.`, guardar, { aceptar: 'Emitir receta', verde: true })
  }
  async function guardar() {
    setGuardando(true)
    try {
      await clinicaApi.recetar({
        pacienteId, atencionId, indicaciones,
        items: items.map(({ k, manual, contenido, cantidad, ...i }) => ({ ...i, productoId: manual ? null : i.productoId, cantidad: Number(cantidad) || 0, contenido: contenido === '' ? null : Number(contenido), um: contenido === '' ? null : i.um })),
      })
      ir(`/medicos/historia?id=${pacienteId}`)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <form className="cl-pila" onSubmit={enviar} noValidate>
      <a href={`/medicos/historia?id=${pacienteId}`} className="md-volver">← Historia de {nombrePropio(p.nombre)}</a>
      <div><h1>Receta médica</h1><p className="md-suave">{nombrePropio(p.nombre)} · Doc. {p.documento} · {fechaCorta(hoy())}</p></div>
      {alergias && <p className="cl-alerta cl-texto"><b>Alergias:</b> {alergias}</p>}
      {items.map((i, n) => (
        <section key={i.k} className="cl-formula" aria-label={`Fórmula ${n + 1}`}>
          <div className="cl-fila">
            <strong>Fórmula {n + 1}</strong>
            <div className="md-segmento">
              <button type="button" aria-pressed={i.manual} className={i.manual ? 'activo' : ''} onClick={() => !i.manual && cambiar(i.k, { manual: true, productoId: null, descripcion: '' })}>Escribir a mano</button>
              <button type="button" aria-pressed={!i.manual} className={!i.manual ? 'activo' : ''} onClick={() => i.manual && cambiar(i.k, { manual: false, descripcion: '' })}>De mi lista</button>
            </div>
            {items.length > 1 && <button type="button" className="md-enlace md-enlace-peligro cl-derecha" onClick={() => quitar(i)}>Quitar</button>}
          </div>
          {i.manual ? (
            <div className="campo"><label htmlFor={`f-${i.k}`}>Fórmula magistral</label><textarea id={`f-${i.k}`} rows="3" maxLength={2000} placeholder="Ej.: Hidroquinona 4 % + tretinoína 0.025 % en crema base" value={i.descripcion} onChange={(e) => cambiar(i.k, { descripcion: e.target.value })} /></div>
          ) : <ElegirProducto item={i} alElegir={(c) => cambiar(i.k, c)} />}
          <div className="cl-formula-grid">
            <div className="campo"><label htmlFor={`c-${i.k}`}>Cant.</label><input id={`c-${i.k}`} type="number" min="1" max="999" value={i.cantidad} onChange={(e) => cambiar(i.k, { cantidad: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`ff-${i.k}`}>F. farmacéutica</label><input id={`ff-${i.k}`} list="cl-formas" maxLength={60} value={i.formaFarmaceutica} onChange={(e) => cambiar(i.k, { formaFarmaceutica: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`g-${i.k}`}>G / ML / unid.</label><input id={`g-${i.k}`} type="number" min="0" step="any" value={i.contenido} onChange={(e) => cambiar(i.k, { contenido: e.target.value })} /></div>
            <div className="campo"><label htmlFor={`u-${i.k}`}>U.M.</label><select id={`u-${i.k}`} value={i.um} onChange={(e) => cambiar(i.k, { um: e.target.value })}>{['G', 'ML', 'UND'].map((u) => <option key={u}>{u}</option>)}</select></div>
          </div>
          <div className="cl-formula-grid2">
            {[['diagnostico', 'Diagnóstico', 200], ['zonaAplicacion', 'Zona de aplicación', 200], ['indicaciones', 'Modo de uso', 500]].map(([k, t, max]) => (
              <div key={k} className="campo"><label htmlFor={`${k}-${i.k}`}>{t}</label><input id={`${k}-${i.k}`} maxLength={max} value={i[k]} onChange={(e) => cambiar(i.k, { [k]: e.target.value })} /></div>
            ))}
          </div>
        </section>
      ))}
      <datalist id="cl-formas">{FORMAS.map((f) => <option key={f} value={f} />)}</datalist>
      <button type="button" className="md-btn md-btn-fantasma" style={{ justifySelf: 'start' }} disabled={items.length >= 30} onClick={() => setItems((l) => [...l, nuevaFormula(l[l.length - 1]?.manual)])}>+ Agregar fórmula</button>
      <div className="md-tarjeta campo"><label htmlFor="re-ind">Indicaciones generales</label><textarea id="re-ind" rows="3" maxLength={4000} value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} /></div>
      <MensajeError texto={error} />
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={() => confirmar('¿Salir sin emitir la receta?', 'Se perderá lo que escribiste.', () => ir(`/medicos/historia?id=${pacienteId}`), { aceptar: 'Salir', cancelar: 'Seguir', destructivo: true })}>Volver</button>
        <button type="submit" className="md-btn md-btn-verde" disabled={guardando}>{guardando ? 'Guardando…' : 'Emitir receta'}</button>
      </div>
    </form>
  )
}

function ElegirProducto({ item, alElegir }) {
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), 300)
    return () => clearTimeout(t)
  }, [texto])
  const d = useDatos(() => api.catalogo({ search: busqueda, pagina: 1, tamano: 20 }), [busqueda])
  if (item.productoId) {
    return <div className="md-paciente md-paciente-elegido"><strong>{item.descripcion}</strong><button type="button" className="md-enlace" onClick={() => alElegir({ productoId: null, descripcion: '' })}>Cambiar</button></div>
  }
  return (
    <div className="campo">
      <label htmlFor={`p-${item.k}`}>Producto de tu lista</label>
      <input id={`p-${item.k}`} type="search" placeholder="Buscar…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <Espera d={d} texto="Buscando…" />
      {d.datos && (d.datos.items.length === 0
        ? <p className="md-suave">{busqueda ? 'Ningún producto de tu lista coincide. Puedes escribir la fórmula a mano.' : 'QBD todavía no te asignó productos. Puedes escribir la fórmula a mano.'}</p>
        : <ul className="cl-sugerencias">{d.datos.items.map((x) => <li key={x.id}><button type="button" onClick={() => alElegir({ productoId: x.id, descripcion: x.producto })}>{x.producto}</button></li>)}</ul>)}
    </div>
  )
}
