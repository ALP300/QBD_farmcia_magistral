import { useState } from 'react'
import { MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import { clinicaApi } from './api.js'
import { citaAbierta, conSegundos, ESTADOS_CITA, fechaCorta, fechaLarga, hora12, hoy, masDias, nombreLugar, Ventana } from './comun.jsx'

// Ventanas de la agenda que trabajan con el día completo o con varias citas.
const soles = (n) => `S/ ${n.toFixed(2)}`
const suma = (citas) => citas.reduce((t, c) => t + (c.valor ?? 0), 0)

/** Enlace de WhatsApp con el mensaje escrito; lo envía la persona. null si no es un celular. */
export function enlaceWhatsApp(telefono, texto) {
  const n = (telefono ?? '').replace(/\D/g, '')
  const numero = /^9\d{8}$/.test(n) ? `51${n}` : n.length >= 11 ? n : null
  return numero && `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

/** Mismo día en otro mes; si no existe (31), el último. */
export function otroMes(f, n) {
  const [a, m, d] = f.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m + n, 0))
  return new Date(Date.UTC(ultimo.getUTCFullYear(), ultimo.getUTCMonth(), Math.min(d, ultimo.getUTCDate()))).toISOString().slice(0, 10)
}

/** Envío con error y estado de carga. */
function useEnvio() {
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  async function hacer(fn) {
    setError(null)
    setEnviando(true)
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    }
    setEnviando(false)
  }
  return { error, setError, enviando, hacer }
}

export function Anotacion({ fecha, texto, alCerrar, alGuardar }) {
  const [t, setT] = useState(texto)
  const g = useEnvio()
  return (
    <Ventana titulo="Anotación del día" alCerrar={alCerrar}>
      <form className="cl-pila" onSubmit={(e) => { e.preventDefault(); g.hacer(async () => alGuardar(await clinicaApi.guardarNota(fecha, t))) }}>
        <div className="campo"><label htmlFor="no-t">{fechaLarga(fecha)}</label><textarea id="no-t" rows="5" maxLength={2000} value={t} autoFocus onChange={(e) => setT(e.target.value)} /></div>
        <p className="md-suave">Solo la ve este consultorio. Déjala vacía para borrarla.</p>
        <MensajeError texto={g.error} />
        <div className="cl-acciones">
          <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
          <button type="submit" className="md-btn" disabled={g.enviando}>{g.enviando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Ventana>
  )
}

export function Informe({ fecha, citas, nota, alCerrar }) {
  const delDia = citas.filter((c) => c.fecha === fecha).sort((a, b) => a.hora.localeCompare(b.hora))
  const vivas = delDia.filter((c) => c.estado !== 'CANCELADA')
  const de = (estado) => delDia.filter((c) => c.estado === estado)
  const tipos = {}
  for (const c of vivas) tipos[c.tipo ?? 'Sin tipo'] = (tipos[c.tipo ?? 'Sin tipo'] ?? 0) + 1
  return (
    <Ventana titulo="Informe del día" alCerrar={alCerrar} ancha>
      <div className="receta-hoja cl-pila">
        <h3 className="in-fecha">{fechaLarga(fecha)} de {fecha.slice(0, 4)}</h3>
        <div className="in-totales">
          <div><strong>{vivas.length}</strong><small>Citas</small></div>
          {Object.entries(ESTADOS_CITA).map(([e, [t]]) => <div key={e}><strong>{de(e).length}</strong><small>{t}</small></div>)}
        </div>
        <div className="in-totales in-montos">
          <div><strong>{soles(suma(de('ATENDIDA')))}</strong><small>Valor de lo atendido</small></div>
          <div><strong>{soles(suma(vivas.filter(citaAbierta)))}</strong><small>Valor por atender</small></div>
        </div>
        {vivas.length > 0 && <p className="md-suave">{Object.entries(tipos).map(([t, n]) => `${t}: ${n}`).join(' · ')}</p>}
        {nota && <p className="ag-nota cl-texto">{nota}</p>}
        {delDia.length === 0 ? <p className="md-suave">No hay citas este día.</p> : (
          <div className="in-tabla"><table>
            <thead><tr><th>Hora</th><th>Paciente</th><th>Tipo</th><th>Estado</th><th>Valor</th></tr></thead>
            <tbody>{delDia.map((c) => <tr key={c.id}><td>{hora12(c.hora)}</td><td>{nombrePropio(c.paciente)}</td><td>{c.tipo ?? '—'}</td><td>{ESTADOS_CITA[c.estado]?.[0] ?? c.estado}</td><td>{c.valor == null ? '—' : soles(c.valor)}</td></tr>)}</tbody>
          </table></div>
        )}
        <p className="md-suave">El valor es el que se anotó en cada cita; no indica si ya se cobró.</p>
      </div>
      <div className="cl-acciones no-imprimir">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Cerrar</button>
        <button type="button" className="md-btn" onClick={() => window.print()}>Imprimir</button>
      </div>
    </Ventana>
  )
}

/** Lista de citas canceladas con el enlace para avisar a cada paciente. */
function PorAvisar({ citas, motivo }) {
  return (
    <>
      <p className="md-nota">La web no envía avisos: comunícale el cambio a cada paciente.</p>
      <ul className="ag-avisar">
        {citas.map((c) => {
          const wa = enlaceWhatsApp(c.telefono, `Hola, ${nombrePropio(c.paciente)}. Tu cita con ${nombrePropio(c.medico)} del ${fechaLarga(c.fecha).toLowerCase()} a las ${hora12(c.hora)} (${nombreLugar(c.lugar)}) fue cancelada. Motivo: ${motivo}. Escríbenos para darte otra fecha.`)
          return (
            <li key={c.id}>
              <span><strong>{nombrePropio(c.paciente)}</strong><small>{fechaCorta(c.fecha)}, {hora12(c.hora)}{c.telefono && ` · ${c.telefono}`}</small></span>
              {wa ? <a className="md-btn md-btn-chico md-btn-verde" href={wa} target="_blank" rel="noopener noreferrer">Avisar por WhatsApp</a> : <small className="md-suave">Sin celular</small>}
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Cancela todo un día (fecha) o las próximas citas de un paciente (cita). */
export function CancelarVarias({ fecha, cita, cuantas, alCerrar, alCancelar }) {
  const [motivo, setMotivo] = useState('')
  const [bloquear, setBloquear] = useState(true)
  const [hechas, setHechas] = useState(null)
  const g = useEnvio()
  const cancelar = () => g.hacer(async () => {
    setHechas(cita ? await clinicaApi.cancelarFuturas(cita.id, motivo) : await clinicaApi.cancelarDia({ fecha, motivo, bloquear }))
    alCancelar()
  })
  if (hechas) {
    return (
      <Ventana titulo={hechas.length === 0 ? 'No había citas por cancelar' : hechas.length === 1 ? 'Se canceló 1 cita' : `Se cancelaron ${hechas.length} citas`} alCerrar={alCerrar} ancha>
        {hechas.length > 0 && <PorAvisar citas={hechas} motivo={motivo.trim()} />}
        <div className="cl-acciones"><button type="button" className="md-btn" onClick={alCerrar}>Listo</button></div>
      </Ventana>
    )
  }
  return (
    <Ventana titulo={cita ? '¿Cancelar sus próximas citas?' : '¿Cancelar todas las citas del día?'} alCerrar={alCerrar}>
      <p>{cita
        ? <>Se cancelarán todas las citas pendientes de {nombrePropio(cita.paciente)} después del {fechaLarga(cita.fecha).toLowerCase()}, {hora12(cita.hora)} Esta cita se mantiene.</>
        : <>{fechaLarga(fecha)}: {cuantas === 1 ? 'se cancelará 1 cita pendiente' : `se cancelarán ${cuantas} citas pendientes`}.</>} No se puede deshacer.</p>
      <div className="campo"><label htmlFor="cv-m">Motivo (el paciente lo verá)</label><textarea id="cv-m" rows="3" maxLength={500} value={motivo} autoFocus onChange={(e) => setMotivo(e.target.value)} /></div>
      {!cita && <label className="cl-interruptor"><input type="checkbox" checked={bloquear} onChange={(e) => setBloquear(e.target.checked)} /><span>Bloquear también el día<small>Así nadie reserva las horas que quedan libres.</small></span></label>}
      <MensajeError texto={g.error} />
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
        <button type="button" className="md-btn md-btn-peligro" disabled={g.enviando || !motivo.trim()} onClick={cancelar}>{g.enviando ? 'Cancelando…' : 'Sí, cancelar todas'}</button>
      </div>
    </Ventana>
  )
}

const CADA = {
  semana: ['Cada semana', (f, n) => masDias(f, 7 * n)],
  quincena: ['Cada 15 días', (f, n) => masDias(f, 14 * n)],
  mes: ['Cada mes', otroMes],
  dia: ['Cada día', masDias],
}
const MAX = 60

export function Repetir({ cita: c, alCerrar, alRepetir }) {
  const [cada, setCada] = useState('semana') // clave de CADA o 'elegir'
  const [veces, setVeces] = useState('4') // número o 'anio'
  const [quitadas, setQuitadas] = useState([])
  const [propias, setPropias] = useState([])
  const [otra, setOtra] = useState({ fecha: '', hora: c.hora.slice(0, 5) })
  const [especial, setEspecial] = useState(false)
  const [r, setR] = useState(null)
  const g = useEnvio()

  let fechas = propias
  if (cada !== 'elegir') {
    fechas = []
    for (let n = 1; fechas.length < (veces === 'anio' ? MAX : Number(veces)); n++) {
      const f = CADA[cada][1](c.fecha, n)
      if (veces === 'anio' && f.slice(0, 4) !== c.fecha.slice(0, 4)) break
      fechas.push({ fecha: f, hora: c.hora })
    }
  }
  const clave = (f) => f.fecha + f.hora
  const finales = fechas.filter((f) => !quitadas.includes(clave(f)))
  const agregar = () => {
    const x = { fecha: otra.fecha, hora: conSegundos(otra.hora) }
    if (!propias.some((f) => clave(f) === clave(x))) setPropias([...propias, x].sort((a, b) => clave(a).localeCompare(clave(b))))
    setQuitadas(quitadas.filter((q) => q !== clave(x)))
    setOtra({ ...otra, fecha: '' })
  }

  if (r) {
    return (
      <Ventana titulo={r.creadas.length === 0 ? 'No se registró ninguna cita' : r.creadas.length === 1 ? 'Se registró 1 cita' : `Se registraron ${r.creadas.length} citas`} alCerrar={alCerrar}>
        {r.creadas.length > 0 && <p>{r.creadas.map((x) => fechaCorta(x.fecha)).join(', ')}. Quedan «Por confirmar».</p>}
        {r.omitidas.length > 0 && <><p><strong>No se pudieron registrar:</strong></p><ul className="ag-omitidas">{r.omitidas.map((o) => <li key={clave(o)}><strong>{fechaCorta(o.fecha)}, {hora12(o.hora)}:</strong> {o.motivo}</li>)}</ul></>}
        <div className="cl-acciones"><button type="button" className="md-btn" onClick={alCerrar}>Listo</button></div>
      </Ventana>
    )
  }
  return (
    <Ventana titulo="Repetir cita" alCerrar={alCerrar} ancha>
      <p>{nombrePropio(c.paciente)}: {fechaLarga(c.fecha)}, {hora12(c.hora)}</p>
      <div className="ag-campos ag-dos">
        <div className="campo"><label htmlFor="re-c">Repetir</label><select id="re-c" value={cada} onChange={(e) => { setCada(e.target.value); setQuitadas([]) }}>{Object.entries(CADA).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}<option value="elegir">Elegir las fechas</option></select></div>
        {cada !== 'elegir' && <div className="campo"><label htmlFor="re-v">Cuántas veces</label><select id="re-v" value={veces} onChange={(e) => { setVeces(e.target.value); setQuitadas([]) }}>{Array.from({ length: 16 }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i ? 'veces' : 'vez'}</option>)}<option value="anio">Hasta fin de año</option></select></div>}
      </div>
      {cada === 'elegir' && (
        <div className="re-otra">
          <div className="campo"><label htmlFor="re-f">Fecha</label><input id="re-f" type="date" min={hoy()} value={otra.fecha} onChange={(e) => setOtra({ ...otra, fecha: e.target.value })} /></div>
          <div className="campo"><label htmlFor="re-h">Hora</label><input id="re-h" type="time" value={otra.hora} onChange={(e) => setOtra({ ...otra, hora: e.target.value })} /></div>
          <button type="button" className="md-btn md-btn-fantasma" disabled={!otra.fecha || !otra.hora || propias.length >= MAX} onClick={agregar}>Agregar</button>
        </div>
      )}
      {finales.length > 0 && <div><p className="md-suave">Toca una fecha para quitarla.</p><div className="cl-chips">{finales.map((f) => <button key={clave(f)} type="button" className="md-chip" aria-label={`Quitar ${fechaCorta(f.fecha)}`} onClick={() => (cada === 'elegir' ? setPropias(propias.filter((x) => x !== f)) : setQuitadas([...quitadas, clave(f)]))}>{fechaCorta(f.fecha)}{cada === 'elegir' && `, ${hora12(f.hora)}`} ×</button>)}</div></div>}
      {finales.length === 0 && <p className="md-suave">{cada === 'elegir' ? 'Agrega las fechas que quieras.' : 'No quedan fechas con esa opción.'}</p>}
      <label className="cl-interruptor"><input type="checkbox" checked={especial} onChange={(e) => setEspecial(e.target.checked)} /><span>Permitir fuera de mi horario<small>Si no, se omiten los días bloqueados o en que no atiendes a esa hora.</small></span></label>
      <MensajeError texto={g.error} />
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
        <button type="button" className="md-btn md-btn-verde" disabled={g.enviando || finales.length === 0} onClick={() => g.hacer(async () => { setR(await clinicaApi.repetirCita(c.id, finales, especial)); alRepetir() })}>{g.enviando ? 'Registrando…' : finales.length === 1 ? 'Registrar 1 cita' : `Registrar ${finales.length} citas`}</button>
      </div>
    </Ventana>
  )
}
