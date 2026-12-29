import { useState } from 'react'
import { useMedico } from '../medicos/sesion.jsx'
import { MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import { clinicaApi } from './api.js'
import { Espera, hoy, useDatos, Ventana } from './comun.jsx'

// Ficha del paciente: los datos que anota cada consultorio. Otro médico no la ve.
export const FICHA_VACIA = {
  telefono2: '', sexo: '', estadoCivil: '', profesion: '', seguro: '', credencial: '', responsable: '', responsableDocumento: '', procedencia: '',
  peso: '', altura: '', direccion: '', referencia: '', distrito: '', ciudad: '', zona: '', aviso: '', info: '', foto: '',
}
/** Lo que devuelve la API → formulario (sin null). */
const aFormulario = (d) => Object.fromEntries(Object.keys(FICHA_VACIA).map((k) => [k, d[k] == null ? '' : String(d[k])]))
/** Formulario → API. Lanza si un número está mal escrito. */
export function aFicha(f) {
  const num = (t, campo) => {
    if (!t.trim()) return null
    const n = Number(t.replace(',', '.'))
    if (!Number.isFinite(n)) throw new Error(`Revisa ${campo}.`)
    return n
  }
  const altura = num(f.altura, 'la altura')
  return { ...f, peso: num(f.peso, 'el peso'), altura: altura == null ? null : Math.round(altura) }
}
export const fichaConDatos = (f) => Object.values(f).some((v) => v.trim())

/** Reduce la foto a un cuadrado de 360 px en JPEG: pesa unos 30 KB. */
async function reducirFoto(archivo) {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const lado = Math.min(img.naturalWidth, img.naturalHeight)
    const lienzo = document.createElement('canvas')
    lienzo.width = lienzo.height = 360
    const c = lienzo.getContext('2d')
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 360, 360)
    c.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 360, 360)
    return lienzo.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Foto({ foto, alCambiar }) {
  const [error, setError] = useState(null)
  async function elegir(e) {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    setError(null)
    try {
      alCambiar(await reducirFoto(archivo))
    } catch {
      setError('No se pudo abrir esa imagen. Usa una foto JPG o PNG.')
    }
  }
  return (
    <div className="fi-foto">
      {foto ? <img src={foto} alt="Foto del paciente" /> : <span aria-hidden="true">Sin foto</span>}
      <div className="cl-fila">
        <label className="md-btn md-btn-chico md-btn-fantasma">{foto ? 'Cambiar foto' : 'Agregar foto'}<input type="file" accept="image/*" onChange={elegir} /></label>
        {foto && <button type="button" className="md-enlace md-enlace-peligro" onClick={() => alCambiar('')}>Quitar</button>}
      </div>
      <MensajeError texto={error} />
    </div>
  )
}

export function CamposFicha({ f, poner }) {
  const campo = (k, t, max, props) => <div className="campo"><label htmlFor={`fi-${k}`}>{t}</label><input id={`fi-${k}`} maxLength={max} value={f[k]} onChange={(e) => poner({ [k]: e.target.value })} {...props} /></div>
  const lista = (k, t, opciones) => <div className="campo"><label htmlFor={`fi-${k}`}>{t}</label><select id={`fi-${k}`} value={f[k]} onChange={(e) => poner({ [k]: e.target.value })}><option value="">Sin indicar</option>{opciones.map((o) => <option key={o}>{o}</option>)}</select></div>
  const peso = Number(f.peso.replace(',', '.'))
  const altura = Number(f.altura.replace(',', '.'))
  const imc = peso > 0 && altura >= 20 ? peso / (altura / 100) ** 2 : null
  return (
    <div className="cl-pila">
      <Foto foto={f.foto} alCambiar={(foto) => poner({ foto })} />
      {campo('aviso', 'Aviso importante (se ve al abrir sus citas)', 200, { placeholder: 'Ej. usa silla de ruedas' })}
      <div className="ag-campos">
        {campo('telefono2', 'Otro teléfono', 20, { type: 'tel' })}
        {lista('sexo', 'Sexo', ['Masculino', 'Femenino'])}
        {lista('estadoCivil', 'Estado civil', ['Soltero(a)', 'Casado(a)', 'Conviviente', 'Divorciado(a)', 'Viudo(a)'])}
        {campo('profesion', 'Profesión u ocupación', 120)}
        {campo('seguro', 'Seguro de salud', 120, { placeholder: 'Ej. EsSalud' })}
        {campo('credencial', 'N.º de seguro', 60)}
        {campo('peso', 'Peso (kg)', 6, { inputMode: 'decimal' })}
        {campo('altura', 'Altura (cm)', 3, { inputMode: 'numeric' })}
        <div className="campo"><span className="fi-imc">IMC</span><output>{imc ? imc.toFixed(1) : '—'}</output></div>
      </div>
      <h3 className="ag-titulo">Responsable y procedencia</h3>
      <div className="ag-campos">
        {campo('responsable', 'Responsable', 200)}
        {campo('responsableDocumento', 'Documento del responsable', 12)}
        {campo('procedencia', '¿Cómo llegó? / Procedencia', 120)}
      </div>
      <h3 className="ag-titulo">Dirección</h3>
      <div className="ag-campos ag-dos">
        {campo('direccion', 'Dirección y número', 200)}
        {campo('referencia', 'Referencia', 200)}
      </div>
      <div className="ag-campos">
        {campo('distrito', 'Distrito', 100)}
        {campo('ciudad', 'Ciudad', 100)}
        {lista('zona', 'Zona', ['Urbana', 'Rural'])}
      </div>
      <div className="campo"><label htmlFor="fi-info">Información adicional</label><textarea id="fi-info" rows="3" maxLength={2000} value={f.info} onChange={(e) => poner({ info: e.target.value })} /></div>
    </div>
  )
}

/** Ver y corregir la ficha. alGuardar recibe la ficha guardada. */
export function VentanaFicha({ pacienteId, alCerrar, alGuardar }) {
  const d = useDatos(() => clinicaApi.ficha(pacienteId), [pacienteId])
  return (
    <Ventana titulo="Ficha del paciente" alCerrar={alCerrar} ancha>
      <Espera d={d} />
      {d.datos && <FormFicha r={d.datos} alCerrar={alCerrar} alGuardar={alGuardar} />}
    </Ventana>
  )
}

function FormFicha({ r, alCerrar, alGuardar }) {
  const { avisar } = useMedico()
  const p = r.paciente
  const [b, setB] = useState({ nombre: nombrePropio(p.nombre), telefono: p.telefono ?? '', correo: p.correo ?? '', fechaNacimiento: p.fechaNacimiento ?? '' })
  const [f, setF] = useState(() => aFormulario(r.ficha))
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const fijo = !r.datosEditables
  const campo = (k, t, props) => <div className="campo"><label htmlFor={`fb-${k}`}>{t}</label><input id={`fb-${k}`} value={b[k]} readOnly={fijo} onChange={(e) => setB({ ...b, [k]: e.target.value })} {...props} /></div>
  async function enviar(e) {
    e.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      const guardada = await clinicaApi.guardarFicha(p.id, { ...b, fechaNacimiento: b.fechaNacimiento || null, ficha: aFicha(f) })
      avisar('Ficha guardada', `${nombrePropio(guardada.paciente.nombre)}.`, { tono: 'exito' })
      alGuardar(guardada)
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }
  return (
    <form className="cl-pila" onSubmit={enviar} noValidate>
      <p className="md-suave ag-sub">Doc. {p.documento}</p>
      <div className="ag-campos ag-dos">
        {campo('nombre', 'Nombre completo', { maxLength: 200 })}
        {campo('telefono', 'Celular', { type: 'tel', maxLength: 20 })}
        {campo('correo', 'Correo', { type: 'email', maxLength: 120 })}
        {campo('fechaNacimiento', 'Nacimiento', { type: 'date', max: hoy() })}
      </div>
      {fijo && <p className="md-nota">{p.tieneCuenta ? 'Estos datos los maneja el paciente desde su cuenta web.' : 'Estos datos no se cambian aquí porque el paciente también se atiende con otro médico.'} Lo de abajo sí puedes editarlo.</p>}
      <CamposFicha f={f} poner={(x) => setF((v) => ({ ...v, ...x }))} />
      <p className="md-suave">La ficha solo la ve este consultorio: ni otros médicos ni el paciente.</p>
      <MensajeError texto={error} />
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Cerrar</button>
        <button type="submit" className="md-btn" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar ficha'}</button>
      </div>
    </form>
  )
}
