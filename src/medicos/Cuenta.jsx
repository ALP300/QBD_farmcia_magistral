import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { Avatar, MensajeError } from './Portal.jsx'
import { colorEstado, ESTADOS, fecha, identificacion, nombrePropio, soles } from './formato.js'
import { Ico, Icono } from './Pedidos.jsx'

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

  const cerrarSesion = () =>
    confirmar('¿Cerrar sesión?', 'Tendrás que ingresar de nuevo con tu contraseña.', () => {
      salir()
      window.location.hash = '/medicos'
    }, { aceptar: 'Cerrar sesión' })

  return (
    <div className="md-perfil-grid">
      <section className="md-tarjeta md-perfil2">
        <div className="md-perfil2-portada" aria-hidden="true" />
        <div className="md-perfil2-cuerpo">
          <div className="md-perfil2-foto">
            <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={132} />
            {editable && (
              <>
                <input ref={archivo} type="file" accept="image/*" hidden onChange={alElegirFoto} />
                <button type="button" className="md-perfil2-camara" onClick={() => archivo.current?.click()} disabled={subiendo} title={medico.fotoUrl ? 'Cambiar foto' : 'Agregar foto'} aria-label={medico.fotoUrl ? 'Cambiar foto' : 'Agregar foto'}>
                  <Icono d={Ico.camara} tamano={18} />
                </button>
              </>
            )}
          </div>
          <div className="md-perfil2-datos">
            <h1>{nombrePropio(medico.nombre)}</h1>
            <div className="md-perfil2-chips">
              <span className="md-chip-dato">{identificacion(medico)}</span>
              {medico.especialidad && <span className="md-chip-dato md-chip-verde">{nombrePropio(medico.especialidad)}</span>}
            </div>
            {medico.presentacion && <p className="md-presentacion">{medico.presentacion}</p>}
            {editable && (
              <p className="md-perfil2-foto-acciones">
                {subiendo ? 'Guardando foto…' : (
                  <>
                    <button type="button" className="md-enlace" onClick={() => archivo.current?.click()}>{medico.fotoUrl ? 'Cambiar foto' : 'Agregar foto'}</button>
                    {medico.fotoUrl && <button type="button" className="md-enlace md-enlace-peligro" onClick={quitarFoto}>Quitar foto</button>}
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        <MensajeError texto={error} />
        <div className="md-cifras md-cifras-perfil">
          {[
            [lista.length, Ico.caja, 'Pedidos', 'azul'],
            [enCurso, Ico.reloj, 'En curso', 'ambar'],
            [entregados, Ico.check, 'Entregados', 'verde'],
          ].map(([n, d, t, tono]) => (
            <a key={t} href="#/medicos/pedidos" className={`md-cifra md-cifra-${tono}`}>
              <span className="md-cifra-icono"><Icono d={d} tamano={22} /></span>
              <span><strong>{pedidos ? n : '…'}</strong><small>{t}</small></span>
            </a>
          ))}
        </div>

        <div className="md-ultimos">
          <div className="md-ultimos-cab">
            <h2>Últimos pedidos</h2>
            <a href="#/medicos/pedidos">Ver todos <Icono d={Ico.flecha} tamano={16} /></a>
          </div>
          {pedidos && lista.length === 0 && <p className="md-suave">Aún no tienes pedidos. <a href="#/medicos">Ir al catálogo</a></p>}
          <ul>
            {lista.slice(0, 3).map((p) => (
              <li key={p.id}>
                <a href={`#/medicos/pedido/${p.id}`}>
                  <span className="md-ultimos-punto" style={{ background: colorEstado(p.estado) }} />
                  <strong>Pedido #{p.id}</strong>
                  <small>{fecha(p.fechaCreacion)}</small>
                  <em style={{ color: colorEstado(p.estado) }}>{ESTADOS[p.estado]?.texto ?? p.estado}</em>
                  <b>{soles(p.total)}</b>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <aside className="md-perfil-lado">
        <section className="md-tarjeta md-contacto">
          <h2>Datos de contacto</h2>
          {[
            [Ico.telefono, 'Teléfono', medico.telefono],
            [Ico.correo, 'Correo', medico.correo],
            [Ico.consultorio, 'Consultorio', medico.consultorio],
          ].map(([d, t, v]) => (
            <div key={t} className="md-contacto-fila">
              <span className="md-contacto-icono"><Icono d={d} tamano={18} /></span>
              <span><small>{t}</small><strong className={v ? '' : 'md-vacio-dato'}>{v || 'Sin registrar'}</strong></span>
            </div>
          ))}
        </section>

        <nav className="md-tarjeta md-opciones" aria-label="Opciones de la cuenta">
          {editable && (
            <a href="#/medicos/editar-perfil"><span className="md-contacto-icono"><Icono d={Ico.lapiz} tamano={18} /></span>Editar perfil<Icono d={Ico.flecha} tamano={18} /></a>
          )}
          <a href="#/medicos/contrasena"><span className="md-contacto-icono"><Icono d={Ico.candado} tamano={18} /></span>Cambiar contraseña<Icono d={Ico.flecha} tamano={18} /></a>
          <button type="button" className="md-opcion-salir" onClick={cerrarSesion}><span className="md-contacto-icono"><Icono d={Ico.salir} tamano={18} /></span>Cerrar sesión</button>
        </nav>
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
