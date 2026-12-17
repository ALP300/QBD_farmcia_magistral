import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { Avatar, MensajeError } from './Portal.jsx'
import { identificacion, nombrePropio } from './formato.js'

const LADO_FOTO = 640

/** Recorta el centro de la imagen en cuadrado, la reduce a 640×640 y devuelve el JPG en base64 (sin prefijo). */
function prepararFoto(archivo) {
  return new Promise((resolver, rechazar) => {
    if (!/^image\//.test(archivo.type)) return rechazar(new Error('Elige una imagen (JPG o PNG).'))
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      const lado = Math.min(img.naturalWidth, img.naturalHeight)
      const final = Math.min(lado, LADO_FOTO)
      const lienzo = document.createElement('canvas')
      lienzo.width = final
      lienzo.height = final
      const ctx = lienzo.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, final, final)
      ctx.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, final, final)
      URL.revokeObjectURL(url)
      resolver(lienzo.toDataURL('image/jpeg', 0.8).split(',')[1])
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rechazar(new Error('No se pudo abrir esa imagen. Prueba con otra foto (JPG o PNG).'))
    }
    img.src = url
  })
}

export function Cuenta() {
  const { medico, actualizarPerfil, salir, confirmar } = useMedico()
  const [pedidos, setPedidos] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState(null)
  const archivo = useRef(null)
  const editable = medico.perfilEditable === true

  useEffect(() => {
    api.misPedidos().then(setPedidos).catch(() => {})
    api.perfil().then(actualizarPerfil).catch(() => {})
  }, [actualizarPerfil])

  async function alElegirFoto(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setError(null)
    setSubiendo(true)
    try {
      actualizarPerfil(await api.subirFoto(await prepararFoto(f)))
    } catch (err) {
      setError(err.message)
    } finally {
      setSubiendo(false)
    }
  }

  function quitarFoto() {
    confirmar('¿Quitar tu foto?', 'Se mostrarán tus iniciales en su lugar.', async () => {
      setSubiendo(true)
      setError(null)
      try {
        actualizarPerfil(await api.quitarFoto())
      } catch (err) {
        setError(err.message)
      } finally {
        setSubiendo(false)
      }
    }, { aceptar: 'Quitar foto', destructivo: true })
  }

  const lista = pedidos ?? []
  const enCurso = lista.filter((p) => !['ENTREGADO', 'ANULADO'].includes(p.estado)).length
  const entregados = lista.filter((p) => p.estado === 'ENTREGADO').length

  return (
    <div className="md-dos-columnas">
      <section className="md-tarjeta md-perfil">
        <div className="md-perfil-foto">
          <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={120} />
          {editable && (
            <div className="md-perfil-foto-acciones">
              <input ref={archivo} type="file" accept="image/*" hidden onChange={alElegirFoto} />
              <button type="button" className="md-enlace" onClick={() => archivo.current?.click()} disabled={subiendo}>
                {subiendo ? 'Guardando…' : medico.fotoUrl ? 'Cambiar foto' : 'Agregar foto'}
              </button>
              {medico.fotoUrl && !subiendo && (
                <button type="button" className="md-enlace md-enlace-peligro" onClick={quitarFoto}>Quitar foto</button>
              )}
            </div>
          )}
        </div>
        <h1>{nombrePropio(medico.nombre)}</h1>
        <p className="md-suave">
          {identificacion(medico)}
          {medico.especialidad ? ` · ${medico.especialidad}` : ''}
        </p>
        {medico.presentacion && <p className="md-presentacion">{medico.presentacion}</p>}
        <MensajeError texto={error} />
        <div className="md-resumenes">
          <div><strong>{lista.length}</strong><span>Pedidos</span></div>
          <div><strong>{enCurso}</strong><span>En curso</span></div>
          <div><strong>{entregados}</strong><span>Entregados</span></div>
        </div>
      </section>

      <aside className="md-tarjeta md-resumen">
        <h2>Datos de contacto</h2>
        <p className="md-resumen-fila"><span>Teléfono</span><strong>{medico.telefono || '—'}</strong></p>
        <p className="md-resumen-fila"><span>Correo</span><strong>{medico.correo || '—'}</strong></p>
        <p className="md-resumen-fila"><span>Consultorio</span><strong>{medico.consultorio || '—'}</strong></p>
        {editable && <a href="#/medicos/editar-perfil" className="md-btn md-btn-ancho md-btn-fantasma">Editar perfil</a>}
        <a href="#/medicos/contrasena" className="md-btn md-btn-ancho md-btn-fantasma">Cambiar contraseña</a>
        <button
          type="button"
          className="md-btn md-btn-ancho md-btn-fantasma md-btn-peligro-texto"
          onClick={() =>
            confirmar('¿Cerrar sesión?', 'Tendrás que ingresar de nuevo con tu contraseña.', () => {
              salir()
              window.location.hash = '/medicos'
            }, { aceptar: 'Cerrar sesión' })
          }
        >
          Cerrar sesión
        </button>
        <p className="md-nota">Nombre, CMP y especialidad los administra QBD. Si alguno está mal, avisa a tu sede.</p>
      </aside>
    </div>
  )
}

// Los mismos límites que valida el servidor (AppMedicoReglas)
const MAX_TELEFONO = 20
const MAX_CORREO = 120
const MAX_CONSULTORIO = 160
const MAX_PRESENTACION = 280

export function EditarPerfil() {
  const { medico, actualizarPerfil, avisar } = useMedico()
  const [telefono, setTelefono] = useState(medico.telefono ?? '')
  const [correo, setCorreo] = useState(medico.correo ?? '')
  const [consultorio, setConsultorio] = useState(medico.consultorio ?? '')
  const [presentacion, setPresentacion] = useState(medico.presentacion ?? '')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  async function guardar(e) {
    e.preventDefault()
    if (correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) return setError('Revisa el correo: debe ser como nombre@correo.com.')
    setError(null)
    setCargando(true)
    try {
      actualizarPerfil(
        await api.editarPerfil({
          telefono: telefono.trim(),
          correo: correo.trim(),
          consultorio: consultorio.trim(),
          presentacion: presentacion.trim(),
        }),
      )
      window.location.hash = '/medicos/cuenta'
      avisar('Perfil actualizado', 'Tus datos se guardaron.', { tono: 'exito' })
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  if (medico.perfilEditable !== true) {
    return (
      <div className="md-vacio md-tarjeta">
        <h1>Editar perfil no está disponible</h1>
        <a href="#/medicos/cuenta" className="md-btn">Volver a mi cuenta</a>
      </div>
    )
  }

  return (
    <>
      <a href="#/medicos/cuenta" className="md-volver">← Mi cuenta</a>
      <form className="md-tarjeta md-angosto" onSubmit={guardar} noValidate>
        <h1>Editar perfil</h1>
        <p className="md-suave">Nombre, CMP y especialidad los administra QBD.</p>
        <MensajeError texto={error} />
        <div className="campo">
          <label htmlFor="md-tel">Teléfono</label>
          <input id="md-tel" type="tel" value={telefono} maxLength={MAX_TELEFONO} onChange={(e) => setTelefono(e.target.value)} placeholder="Ej. 987654321" autoComplete="tel" />
        </div>
        <div className="campo">
          <label htmlFor="md-correo">Correo</label>
          <input id="md-correo" type="email" value={correo} maxLength={MAX_CORREO} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@correo.com" autoComplete="email" />
        </div>
        <div className="campo">
          <label htmlFor="md-consul">Consultorio</label>
          <input id="md-consul" value={consultorio} maxLength={MAX_CONSULTORIO} onChange={(e) => setConsultorio(e.target.value)} placeholder="Dirección o nombre del consultorio" />
        </div>
        <div className="campo">
          <label htmlFor="md-pres">Presentación</label>
          <textarea id="md-pres" rows={4} value={presentacion} maxLength={MAX_PRESENTACION} onChange={(e) => setPresentacion(e.target.value)} placeholder="Unas líneas sobre ti y tu práctica" />
          <small className="md-suave">{presentacion.length}/{MAX_PRESENTACION}</small>
        </div>
        <button type="submit" className="md-btn md-btn-ancho" disabled={cargando}>{cargando ? 'Guardando…' : 'Guardar cambios'}</button>
      </form>
    </>
  )
}
