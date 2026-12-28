import { useState } from 'react'
import { enlaceWhatsApp } from '../config.js'
import { sedesActuales, useSedes } from '../sedes.js'
import { AvisoWhatsApp } from '../components/Carrito.jsx'
import { IcoWhatsApp } from '../components/Iconos.jsx'
import { foto, useRevelar } from './Inicio.jsx'

const VACIO = { nombre: '', numero: '', especialidad: '', contacto: '', celular: '', correo: '', sede: '' }

/** Solicitud de acceso al portal para médicos y clínicas nuevas: llega a QBD por WhatsApp. */
export default function AccesoMedicos() {
  useRevelar()
  const [clinica, setClinica] = useState(false)
  const sedes = useSedes()
  const [d, setD] = useState(() => ({ ...VACIO, sede: sedesActuales()[0]?.nombre ?? '' }))
  const [res, setRes] = useState(null)
  const cambiar = (e) => {
    setD((x) => ({ ...x, [e.target.name]: e.target.value }))
    setRes(null)
  }
  const tipo = (v) => () => {
    setClinica(v)
    setD((x) => ({ ...x, numero: '' }))
    setRes(null)
  }

  function enviar(e) {
    e.preventDefault()
    const mensaje = [
      `Hola QBD, quiero acceso al portal de ${clinica ? 'clínicas' : 'médicos'}.`,
      `${clinica ? 'Clínica' : 'Médico'}: ${d.nombre.trim()}`,
      `${clinica ? 'RUC' : 'CMP'}: ${d.numero.trim()}`,
      clinica ? `Persona de contacto: ${d.contacto.trim()}` : `Especialidad: ${d.especialidad.trim()}`,
      `Celular: ${d.celular.trim()}`,
      d.correo.trim() ? `Correo: ${d.correo.trim()}` : null,
      `Sede: ${d.sede}`,
    ].filter(Boolean).join('\n')
    const enlace = enlaceWhatsApp(mensaje)
    if (enlace) window.open(enlace, '_blank', 'noopener')
    setRes({ mensaje, enlace })
  }

  return (
    <section className="cabecera-pagina cabecera-pagina-foto acceso">
      <img className="cabecera-pagina-fondo" src={foto('photo-1758691461530-b215ed4ede6a', 1800)} alt="" />
      <span className="cabecera-pagina-velo" aria-hidden="true" />
      <div className="contenedor cabecera-pagina-grid">
        <div className="fm-hero-texto">
          <nav className="migas migas-claro" aria-label="Ruta"><a href="#/">Inicio</a> / <span>Solicitar acceso</span></nav>
          <h1>Quiero ser médico QBD</h1>
          <p>Solicita tu acceso al portal y pide las fórmulas de tus pacientes en línea.</p>
          <ol className="acceso-pasos">
            <li><b>1</b><span>Completa tus datos y envíalos por WhatsApp.</span></li>
            <li><b>2</b><span>QBD verifica tu CMP o los datos de tu clínica.</span></li>
            <li><b>3</b><span>Recibes tu contraseña temporal e ingresas al portal.</span></li>
          </ol>
          <p className="acceso-ya">¿Ya tienes acceso? <a href="#/medicos">Ingresa aquí</a></p>
        </div>
        <form className="form-tarjeta" onSubmit={enviar}>
          <h2>Solicita tu acceso</h2>
          <div className="acceso-tipo" role="radiogroup" aria-label="Quién solicita">
            <button type="button" role="radio" aria-checked={!clinica} className={!clinica ? 'activo' : ''} onClick={tipo(false)}>Soy médico</button>
            <button type="button" role="radio" aria-checked={clinica} className={clinica ? 'activo' : ''} onClick={tipo(true)}>Soy clínica</button>
          </div>
          <div className="campo">
            <label htmlFor="ac-nombre">{clinica ? 'Nombre de la clínica' : 'Nombre completo'}</label>
            <input id="ac-nombre" name="nombre" required maxLength={120} autoComplete={clinica ? 'organization' : 'name'} value={d.nombre} onChange={cambiar} />
          </div>
          <div className="campo-fila">
            <div className="campo">
              <label htmlFor="ac-numero">{clinica ? 'RUC' : 'CMP'}</label>
              <input id="ac-numero" name="numero" required inputMode="numeric" pattern={clinica ? '[0-9]{11}' : '[0-9]{4,6}'} title={clinica ? 'El RUC tiene 11 dígitos' : 'Entre 4 y 6 dígitos'} maxLength={clinica ? 11 : 6} value={d.numero} onChange={cambiar} placeholder={clinica ? '11 dígitos' : 'Ej. 091379'} />
            </div>
            {clinica ? (
              <div className="campo">
                <label htmlFor="ac-contacto">Persona de contacto</label>
                <input id="ac-contacto" name="contacto" required maxLength={120} autoComplete="name" value={d.contacto} onChange={cambiar} />
              </div>
            ) : (
              <div className="campo">
                <label htmlFor="ac-esp">Especialidad</label>
                <input id="ac-esp" name="especialidad" required maxLength={80} value={d.especialidad} onChange={cambiar} placeholder="Ej. Dermatología" />
              </div>
            )}
          </div>
          <div className="campo-fila">
            <div className="campo">
              <label htmlFor="ac-cel">Celular</label>
              <input id="ac-cel" name="celular" type="tel" required pattern="[0-9 +]{9,16}" title="Al menos 9 dígitos" maxLength={16} autoComplete="tel" value={d.celular} onChange={cambiar} placeholder="Ej. 987 654 321" />
            </div>
            <div className="campo">
              <label htmlFor="ac-correo">Correo (opcional)</label>
              <input id="ac-correo" name="correo" type="email" maxLength={120} autoComplete="email" value={d.correo} onChange={cambiar} />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="ac-sede">Sede de QBD más cercana</label>
            <select id="ac-sede" name="sede" value={d.sede} onChange={cambiar}>
              {sedes.map((s) => <option key={s.id}>{s.nombre}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-verde btn-bloque"><IcoWhatsApp width={18} height={18} /> Enviar solicitud</button>
          {res && <AvisoWhatsApp {...res} />}
        </form>
      </div>
    </section>
  )
}
