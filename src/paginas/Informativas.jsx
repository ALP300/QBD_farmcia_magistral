import { useState } from 'react'
import { EMPRESA, enlaceWhatsApp, esMarcador } from '../config.js'
import { useSedes } from '../sedes.js'
import { PRODUCTOS } from '../data/catalogo.js'
import { useTienda } from '../tienda.jsx'
import { PasosFormula, foto, useRevelar, SedeTarjeta } from './Inicio.jsx'
import { enlaceEspecialidad } from './Especialidad.jsx'
import { ESPECIALIDADES } from '../data/especialidades.js'
import { ProductoCard } from '../components/Producto.jsx'
import { AvisoWhatsApp } from '../components/Carrito.jsx'
import { IcoWhatsApp, IcoTel, IcoCorreo, IcoFacebook, IcoPin, IcoReloj, IcoRostro, IcoBebe, IcoHuella, IcoCapsula, IcoCabello, IcoCorazon } from '../components/Iconos.jsx'

const M = ({ v }) => <span className={esMarcador(v) ? 'marcador' : ''}>{v}</span>

/* ---------------- Formulario de cotización (reutilizable) ---------------- */
export function FormCotizar() {
  const sedes = useSedes()
  const [d, setD] = useState({ nombre: '', para: 'Persona', sede: sedes[0]?.nombre ?? '', detalle: '' })
  const [res, setRes] = useState(null)
  const cambiar = (e) => setD((x) => ({ ...x, [e.target.name]: e.target.value }))
  const enviar = (e) => {
    e.preventDefault()
    const mensaje =
      `Hola QBD, quiero cotizar una receta magistral.\nNombre: ${d.nombre}\nEs para: ${d.para}\nEntrega: ${d.sede}\n` +
      (d.detalle ? `Detalle: ${d.detalle}\n` : '') +
      '(Adjunto la foto de la receta en este chat.)'
    const enlace = enlaceWhatsApp(mensaje)
    if (enlace) window.open(enlace, '_blank', 'noopener')
    setRes({ mensaje, enlace })
  }
  return (
    <form className="form-tarjeta" onSubmit={enviar}>
      <h2>Cotiza tu receta</h2>
      <p className="nota">Completa tus datos, abrimos WhatsApp con el mensaje listo y solo adjuntas la foto de tu receta.</p>
      <div className="campo">
        <label htmlFor="ct-nombre">Nombre</label>
        <input id="ct-nombre" name="nombre" required autoComplete="name" value={d.nombre} onChange={cambiar} placeholder="Nombre y apellido" />
      </div>
      <div className="campo-fila">
        <div className="campo">
          <label htmlFor="ct-para">La receta es para</label>
          <select id="ct-para" name="para" value={d.para} onChange={cambiar}>
            <option>Persona</option>
            <option>Niño o bebé</option>
            {/* <option>Mascota</option> QBD no trabaja veterinaria */}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="ct-sede">Entrega</label>
          <select id="ct-sede" name="sede" value={d.sede} onChange={cambiar}>
            {sedes.map((s) => <option key={s.id}>{s.nombre}</option>)}
            <option>Delivery</option>
          </select>
        </div>
      </div>
      <div className="campo">
        <label htmlFor="ct-detalle">Detalle (opcional)</label>
        <textarea id="ct-detalle" name="detalle" rows={3} value={d.detalle} onChange={cambiar} placeholder="Ej.: necesito dos frascos, o soy alérgico a la lactosa" />
      </div>
      <button type="submit" className="btn btn-verde btn-bloque"><IcoWhatsApp width={18} height={18} /> Continuar en WhatsApp</button>
      {res && <AvisoWhatsApp {...res} />}
    </form>
  )
}

/* ---------------- Fórmula magistral ---------------- */
const LINEAS = [
  [IcoRostro, 'Dermatología', 'Cremas, geles y lociones para acné, manchas, rosácea y dermatitis.', 'photo-1655026392641-bf283a5f12d4'],
  [IcoBebe, 'Pediatría', 'Jarabes y suspensiones con dosis por peso, en sabores agradables.', 'photo-1510154221590-ff63e90a136f'],
  // [IcoHuella, 'Veterinaria', 'Dosis pequeñas y formas fáciles de dar a perros y gatos.'], // QBD no trabaja veterinaria
  [IcoCapsula, 'Nutrición', 'Vitaminas y nutrientes combinados en una sola toma.', 'photo-1664956618021-73c47736845e'],
  [IcoCabello, 'Tricología', 'Soluciones y champús para la caída del cabello.', 'photo-1522337360788-8b13dee7a37e'],
  [IcoCorazon, 'Adulto mayor', 'Menos tomas y formas más fáciles de tragar.', 'photo-1576765608535-5f04d1e3f289'],
]
const RAZONES = [
  [IcoCapsula, 'La dosis no existe', 'El producto comercial no viene en la concentración que te indicaron.'],
  [IcoBebe, 'Hay que ajustarla', 'Por peso o edad, en niños o adultos mayores.'],
  [IcoCorazon, 'Un componente te cae mal', 'Preparamos sin el colorante, azúcar o lactosa que no toleras.'],
  [IcoRostro, 'Muchas tomas', 'Reunimos activos compatibles en un solo preparado.'],
]
const LABORATORIO = [
  ['photo-1582719471384-894fbb16e074', 'Revisamos tu receta', 'Un químico farmacéutico valida la fórmula y las dosis.'],
  ['photo-1578496479531-32e296d5c6e1', 'Pesamos y preparamos', 'Cada activo se mide con precisión, uno a uno.'],
  ['photo-1608571702600-5a5419d31475', 'Envasamos y rotulamos', 'Tu preparado sale con su etiqueta e indicaciones.'],
]
const FORMAS = ['Cápsulas', 'Cremas', 'Geles', 'Lociones', 'Soluciones', 'Jarabes', 'Suspensiones', 'Papelillos', 'Champús', 'Óvulos']

export function FormulaMagistral() {
  useRevelar()
  return (
    <>
      <section className="cabecera-pagina cabecera-pagina-foto">
        <img className="cabecera-pagina-fondo" src={foto('photo-1579154204601-01588f351e67', 1800)} alt="" />
        <span className="cabecera-pagina-velo" aria-hidden="true" />
        <div className="contenedor cabecera-pagina-grid">
          <div className="fm-hero-texto">
            <span className="fm-sello"><IcoCapsula width={16} height={16} /> Preparado por químicos farmacéuticos</span>
            <nav className="migas migas-claro" aria-label="Ruta"><a href="#/">Inicio</a> / <span>Fórmula magistral</span></nav>
            <h1>Fórmulas magistrales a la medida de tu receta</h1>
            <p>
              Un medicamento preparado de forma individual para ti, con la dosis, la forma y la base que
              indica tu médico. Lo elabora un químico farmacéutico en nuestro laboratorio.
            </p>
            <div className="chips">
              {FORMAS.map((f, n) => <span key={f} className="chip chip-anim" style={{ '--i': n }}>{f}</span>)}
            </div>
          </div>
          <FormCotizar />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <div className="seccion-cabeza"><h2>¿Cuándo conviene una fórmula magistral?</h2></div>
          <div className="razones">
            {RAZONES.map(([Ic, t, d], n) => (
              <div key={t} className="razon" data-revelar style={{ '--i': n }}>
                <span className="razon-icono"><Ic width={26} height={26} /></span>
                <span className="razon-num">0{n + 1}</span>
                <strong>{t}</strong>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion seccion-gris">
        <div className="contenedor">
          <div className="seccion-cabeza"><h2>Especialidades</h2></div>
          <div className="lineas-grid">
            {LINEAS.map(([I, t, d, f], n) => (
              <a key={t} href={enlaceEspecialidad(ESPECIALIDADES.find((e) => e.nombre === t).id)} className="linea-card linea-card-foto" data-revelar style={{ '--i': n }}>
                <div className="linea-foto"><img src={foto(f, 600)} alt="" loading="lazy" /></div>
                <div className="linea-cuerpo">
                  <span className="cat-icono"><I width={26} height={26} /></span>
                  <strong>{t}</strong>
                  <p>{d}</p>
                  <span className="linea-mas">Conocer más →</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <div className="seccion-cabeza">
            <div>
              <span className="eyebrow">Nuestro laboratorio</span>
              <h2>Así preparamos tu fórmula</h2>
            </div>
          </div>
          <div className="lab-galeria">
            {LABORATORIO.map(([f, t, d], n) => (
              <figure key={t} className="lab-foto" data-revelar style={{ '--i': n }}>
                <img src={foto(f, 900)} alt={t} loading="lazy" />
                <figcaption><span className="lab-paso">Paso {n + 1}</span><strong>{t}</strong><span>{d}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion seccion-gris">
        <div className="contenedor bloque-pasos">
          <div data-revelar>
            <span className="eyebrow">Cómo funciona</span>
            <h2>De tu receta a tus manos</h2>
            <p className="nota">Plazo habitual de preparación: <M v={EMPRESA.plazoPreparacion} /></p>
          </div>
          <PasosFormula />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <div className="faq-grid">
          <div>
          <div className="seccion-cabeza"><h2>Preguntas frecuentes</h2></div>
          <div className="acordeon acordeon-tarjetas">
            {[
              ['¿Necesito receta médica?', 'Sí. Preparamos a partir de la receta de un médico, odontólogo u obstetra.'],
              ['¿Cuánto demora?', <>Depende de la fórmula; al cotizar te confirmamos la fecha. Plazo habitual: <M v={EMPRESA.plazoPreparacion} />.</>],
              ['¿Hacen envíos?', <>Sí, coordinamos entregas a <M v={EMPRESA.coberturaEnvio} />.</>],
              ['¿Cómo pago?', <>Aceptamos <M v={EMPRESA.mediosPago} />.</>],
            ].map(([q, a], n) => (
              <details key={q} open={n === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          </div>
          <aside className="faq-ayuda" data-revelar>
            <img src={foto('photo-1576091358783-a212ec293ff3', 900)} alt="Químico farmacéutico atendiendo a una paciente" loading="lazy" />
            <div className="faq-ayuda-texto">
              <strong>¿Tienes otra pregunta?</strong>
              <p>Escríbenos y un químico farmacéutico te responde.</p>
              <a href={enlaceWhatsApp('Hola QBD, tengo una consulta sobre una fórmula magistral.') || '#/contacto'} className="btn btn-verde" target="_blank" rel="noopener">
                <IcoWhatsApp width={18} height={18} /> Escríbenos por WhatsApp
              </a>
            </div>
          </aside>
          </div>
        </div>
      </section>
    </>
  )
}

/* ---------------- Sedes ---------------- */
export function Sedes() {
  const sedes = useSedes()
  useRevelar()
  const wa = enlaceWhatsApp('Hola QBD, quiero saber en qué sede puedo recoger mi fórmula.')
  return (
    <>
      <section className="sedes-hero">
        <img className="cabecera-pagina-fondo" src={foto('photo-1765031092161-a9ebe556117e', 1800)} alt="" />
        <span className="cabecera-pagina-velo" aria-hidden="true" />
        <div className="contenedor">
          <nav className="migas" aria-label="Ruta"><a href="#/">Inicio</a> / <span>Sedes</span></nav>
          <h1>Nuestras sedes</h1>
          <p>Lleva tu receta a cualquiera de nuestras sedes o envíala por WhatsApp y elige dónde recogerla.</p>
          <div className="sedes-hero-datos">
            <span><IcoPin width={18} height={18} /> {sedes.length} sedes</span>
            <span><IcoReloj width={18} height={18} /> Atención presencial</span>
            <span><IcoWhatsApp width={18} height={18} /> Cotiza por WhatsApp</span>
          </div>
        </div>
      </section>

      <section className="sedes-lista-seccion">
        <div className="contenedor">
          <div className="sedes-tarjetas">
            {sedes.map((s, n) => <SedeTarjeta key={s.id} s={s} n={n} />)}
          </div>
          <div className="sedes-ayuda" data-revelar>
            <div>
              <strong>¿No sabes qué sede te queda mejor?</strong>
              <p>Escríbenos y te ayudamos a elegir dónde dejar tu receta y recoger tu fórmula.</p>
            </div>
            <a href={wa || '#/contacto'} className="btn btn-verde" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>
              <IcoWhatsApp width={18} height={18} /> Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

/* ---------------- Contacto ---------------- */
export function Contacto() {
  const sedes = useSedes()
  useRevelar()
  const wa = enlaceWhatsApp('Hola QBD, tengo una consulta.')
  const tel = !esMarcador(EMPRESA.telefono) ? `tel:${String(EMPRESA.telefono).replace(/[^\d+]/g, '')}` : null
  const correo = !esMarcador(EMPRESA.correo) ? `mailto:${EMPRESA.correo}` : null
  const canales = [
    [IcoWhatsApp, 'WhatsApp', EMPRESA.whatsappVisible, 'Escríbenos', wa, 'canal-verde'],
    [IcoTel, 'Teléfono', EMPRESA.telefono, 'Llámanos', tel, 'canal-azul'],
    correo && [IcoCorreo, 'Correo', EMPRESA.correo, 'Envíanos un correo', correo, 'canal-azul'],
    EMPRESA.facebook && [IcoFacebook, 'Facebook', EMPRESA.nombre, 'Visítanos', EMPRESA.facebook, 'canal-azul'],
    [IcoPin, 'Sedes', sedes.map((x) => x.nombre.replace('Sede ', '')).join(', '), 'Ver sedes', '#/sedes', 'canal-verde'],
  ].filter(Boolean)
  return (
    <>
      <section className="sedes-hero">
        <img className="cabecera-pagina-fondo" src={foto('photo-1580281657527-47f249e8f4df', 1800)} alt="" style={{ objectPosition: 'center 30%' }} />
        <span className="cabecera-pagina-velo" aria-hidden="true" />
        <div className="contenedor">
          <nav className="migas" aria-label="Ruta"><a href="#/">Inicio</a> / <span>Contacto</span></nav>
          <h1>Contáctanos</h1>
          <p>¿Tienes una receta o una duda? Un químico farmacéutico te atiende por WhatsApp, teléfono o en nuestras sedes.</p>
        </div>
      </section>

      <section className="sedes-lista-seccion">
        <div className="contenedor contacto contacto-nuevo">
          <div className="contacto-col">
            <div className="canales-grid">
              {canales.map(([I, t, v, accion, href, color], n) => {
                const Etiqueta = href ? 'a' : 'div'
                const extra = href && href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}
                return (
                  <Etiqueta key={t} className={`canal-tarjeta ${color}`} href={href || undefined} {...extra} data-revelar style={{ '--i': n }}>
                    <span className="canal-icono"><I width={24} height={24} /></span>
                    <small>{t}</small>
                    <strong><M v={v} /></strong>
                    {href && <span className="canal-accion">{accion} →</span>}
                  </Etiqueta>
                )
              })}
            </div>
            <div className="contacto-medico" data-revelar>
              <img src={foto('photo-1758691463384-771db2f192b3', 700)} alt="" loading="lazy" />
              <div>
                <small>Médicos y clínicas</small>
                <strong>¿Quieres pedir fórmulas para tus pacientes?</strong>
                <div className="contacto-medico-botones">
                  <a href="#/medicos" className="btn btn-blanco">Ingresar al portal</a>
                  <a href="#/acceso-medicos" className="btn btn-verde">Solicitar acceso</a>
                </div>
              </div>
            </div>
          </div>
          <div className="contacto-form" data-revelar style={{ '--i': 1 }}>
            <FormCotizar />
          </div>
        </div>
      </section>
    </>
  )
}

/* ---------------- Favoritos ---------------- */
export function Favoritos() {
  const { favoritos } = useTienda()
  const lista = PRODUCTOS.filter((p) => favoritos.includes(p.id))
  return (
    <div className="contenedor pagina">
      <nav className="migas" aria-label="Ruta"><a href="#/">Inicio</a> / <span>Favoritos</span></nav>
      <h1 className="titulo-pagina">Mis favoritos</h1>
      {lista.length ? (
        <div className="grid-productos">{lista.map((p) => <ProductoCard key={p.id} producto={p} />)}</div>
      ) : (
        <div className="vacio">
          <p><strong>Aún no tienes favoritos.</strong></p>
          <p>Toca el corazón de un producto para guardarlo aquí.</p>
          <a href="#/tienda" className="btn btn-primario">Ir a la tienda</a>
        </div>
      )}
    </div>
  )
}
