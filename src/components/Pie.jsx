import { EMPRESA, SEDES, enlaceWhatsApp, esMarcador } from '../config.js'
// import { CATEGORIAS } from '../data/catalogo.js' // tienda en pausa
import { IcoWhatsApp, IcoTel, IcoCorreo, IcoPin } from './Iconos.jsx'

const M = ({ v }) => <span className={esMarcador(v) ? 'marcador marcador-osc' : ''}>{v}</span>

/* Íconos de redes (trazo simple, mismo estilo que Iconos.jsx) */
const IcoRed = {
  Facebook: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M14 8.5V6.8c0-.8.5-1.3 1.3-1.3H17V2.6h-2.4C11.9 2.6 11 4.4 11 6.6v1.9H8.6v2.9H11V21.4h3V11.4h2.5l.4-2.9z" />
    </svg>
  ),
  Instagram: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true" {...p}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  TikTok: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M16.6 3c.3 2.1 1.6 3.6 3.9 3.8v3a7 7 0 0 1-3.9-1.2v6.2a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v3.1a2.8 2.8 0 1 0 1.9 2.6V3z" />
    </svg>
  ),
}

/** Dato de contacto: enlace si ya está completo, marcador amarillo si falta. */
function Contacto({ icono: I, valor, href, etiqueta }) {
  const pendiente = esMarcador(valor)
  const contenido = (
    <>
      <span className="pie-contacto-icono"><I width={18} height={18} /></span>
      <span>
        <small>{etiqueta}</small>
        <M v={valor} />
      </span>
    </>
  )
  return <li>{!pendiente && href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener">{contenido}</a> : <div>{contenido}</div>}</li>
}

export default function Pie() {
  const redes = [['Facebook', EMPRESA.facebook], ['Instagram', EMPRESA.instagram], ['TikTok', EMPRESA.tiktok]]
  const wa = enlaceWhatsApp('Hola QBD, quiero cotizar una receta magistral.')
  const subir = () => window.scrollTo({ top: 0, behavior: 'smooth' })
  return (
    <footer className="pie">
      {/* Llamado a la acción antes del pie */}
      <div className="contenedor">
        <div className="pie-cta">
          <div>
            <span className="pie-cta-eyebrow">¿Tienes una receta?</span>
            <h2>Te la cotizamos hoy mismo</h2>
            <p>Envíanos la foto de tu receta y un químico farmacéutico te responde con el precio y la fecha de entrega.</p>
          </div>
          <div className="pie-cta-botones">
            <a href={wa || '#/formula-magistral'} className="btn btn-verde" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>
              <IcoWhatsApp width={18} height={18} /> Cotizar mi receta
            </a>
            <a href="#/medicos" className="btn btn-blanco">Soy médico o clínica</a>
          </div>
        </div>
      </div>

      <div className="contenedor pie-grid">
        <div className="pie-marca">
          <a href="#/" className="pie-logo" aria-label="QBD Farmacia Magistral, ir al inicio">
            <img src="img/logo-qbd-blanco.png" alt="QBD Farmacia Magistral" width="220" height="83" />
          </a>
          <p>Fórmulas magistrales preparadas una a una, a la medida de tu receta, para ti y tu familia.</p>
          <ul className="pie-redes">
            {redes.map(([n, url]) => {
              const I = IcoRed[n]
              return (
                <li key={n}>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener" aria-label={n}><I /></a>
                  ) : (
                    <span title={`Falta el enlace de ${n} en config.js`} aria-label={`${n} (pendiente)`} className="pie-red-pendiente"><I /></span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <h4>Contáctanos</h4>
          <ul className="pie-contacto">
            <Contacto icono={IcoWhatsApp} etiqueta="WhatsApp" valor={EMPRESA.whatsappVisible} href={enlaceWhatsApp()} />
            <Contacto icono={IcoTel} etiqueta="Teléfono" valor={EMPRESA.telefono} href={`tel:${String(EMPRESA.telefono).replace(/[^\d+]/g, '')}`} />
            <Contacto icono={IcoCorreo} etiqueta="Correo" valor={EMPRESA.correo} href={`mailto:${EMPRESA.correo}`} />
          </ul>
        </div>

        <div>
          <h4>Explora</h4>
          <ul className="pie-enlaces">
            <li><a href="#/">Inicio</a></li>
            <li><a href="#/formula-magistral">¿Qué es una fórmula magistral?</a></li>
            <li><a href="#/formula-magistral">Cotizar mi receta</a></li>
            <li><a href="#/sedes">Nuestras sedes</a></li>
            <li><a href="#/contacto">Contacto</a></li>
            {/* <li><a href="#/tienda?ofertas=1">Ofertas</a></li> tienda en pausa */}
          </ul>
          {/* Tienda en pausa: columna «Categorías» con enlaces a la tienda (CATEGORIAS de data/catalogo.js) */}
        </div>

        <div>
          <h4>Médicos y clínicas</h4>
          <ul className="pie-enlaces">
            <li><a href="#/medicos">Ingresar al portal</a></li>
            <li><a href="#/medicos/pedidos">Mis pedidos</a></li>
            <li><a href="#/contacto">Solicitar mi acceso</a></li>
          </ul>
          <h4 className="pie-h4-sep">Sedes</h4>
          <ul className="pie-enlaces">
            {SEDES.map((s) => (
              <li key={s.id}><a href="#/sedes"><IcoPin width={15} height={15} /> {s.nombre}</a></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pie-legal">
        <div className="contenedor pie-legal-fila">
          <div>
            <p>Q.F. responsable: <M v={EMPRESA.qfResponsable} /> · C.Q.F.P. <M v={EMPRESA.cqfp} /></p>
            <p>Autorización sanitaria: <M v={EMPRESA.registroSanitario} /> · RUC <M v={EMPRESA.ruc} /></p>
            <p>© {new Date().getFullYear()} <M v={EMPRESA.razonSocial} />. Todos los derechos reservados.</p>
          </div>
          <div className="pie-legal-acciones">
            {EMPRESA.libroReclamaciones ? (
              <a className="libro" href={EMPRESA.libroReclamaciones} target="_blank" rel="noopener">Libro de Reclamaciones</a>
            ) : (
              <span className="libro">Libro de Reclamaciones <M v="[ENLACE]" /></span>
            )}
            <button type="button" className="pie-subir" onClick={subir} aria-label="Volver arriba">↑</button>
          </div>
        </div>
      </div>
    </footer>
  )
}

export function WhatsAppFlotante() {
  const wa = enlaceWhatsApp('Hola QBD, tengo una consulta.')
  return (
    <a className="wa-flotante" href={wa || '#/contacto'} aria-label="Escríbenos por WhatsApp" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>
      <IcoWhatsApp width={30} height={30} />
      <span className="wa-burbuja">¿Necesitas ayuda?</span>
    </a>
  )
}
