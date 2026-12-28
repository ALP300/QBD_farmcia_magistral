import { useEffect, useState } from 'react'
import { CATEGORIAS } from '../data/catalogo.js'
// import { PRODUCTOS } from '../data/catalogo.js' // tienda en pausa
import { EMPRESA, LABORATORIO_QBD, enlaceWhatsApp, esMarcador } from '../config.js'
import { useSedes } from '../sedes.js'
import { ICONOS_CATEGORIA } from '../components/Producto.jsx'
// import { ProductoCard } from '../components/Producto.jsx' // tienda en pausa
import { IcoFlecha, IcoWhatsApp, IcoEscudo, IcoReceta, IcoPin, IcoReloj, IcoUsuario, IcoTel } from '../components/Iconos.jsx'
// import { IcoCamion, IcoTarjeta } from '../components/Iconos.jsx' // tienda en pausa

const IcoCheck = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
)

/* ---------------- Fotos (Unsplash, licencia libre: https://unsplash.com/license) ---------------- */
export const foto = (id, ancho = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${ancho}&q=70`
const FOTO_AREA = {
  formulas: 'photo-1492552085122-36706c238263',
  faciales: 'photo-1655026392641-bf283a5f12d4',
  capilares: 'photo-1522337360788-8b13dee7a37e',
  corporales: 'photo-1601307003048-b8d446860618',
  bebes: 'photo-1510154221590-ff63e90a136f',
  vitaminas: 'photo-1664956618021-73c47736845e',
}

/** Aparición suave de los bloques al bajar por la página (respeta «reducir movimiento»). */
export function useRevelar() {
  const sedes = useSedes() // las sedes que llegan de la API agregan bloques nuevos
  useEffect(() => {
    const els = document.querySelectorAll('[data-revelar]')
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((e) => e.classList.add('visible'))
      return
    }
    document.documentElement.classList.add('con-animacion')
    const obs = new IntersectionObserver(
      (entradas) => entradas.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visible')
          obs.unobserve(en.target)
        }
      }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    els.forEach((e) => obs.observe(e))
    return () => obs.disconnect()
  }, [sedes])
}

/* ---------------- Carrusel principal ---------------- */
function Carrusel() {
  const wa = enlaceWhatsApp('Hola QBD, quiero cotizar una receta magistral.')
  const slides = [
    {
      clave: 'marca',
      contenido: (
        <div className="slide slide-foto">
          {/* Antes: <img src="img/banner-qbd.png" alt="QBD Farmacia Magistral" /> */}
          <img className="slide-foto-img" src={foto('photo-1551884170-09fb70a3a2ed', 1800)} alt="Químicos farmacéuticos preparando fórmulas en el laboratorio" />
          <div className="contenedor slide-foto-texto">
            <span className="slide-eyebrow">QBD Farmacia Magistral</span>
            <h2>Fórmulas magistrales <em>hechas para ti</em></h2>
            <p>Preparamos en nuestro laboratorio el medicamento exacto que indica tu receta.</p>
            <div className="slide-botones">
              <a href="#/formula-magistral" className="btn btn-verde">Cotizar mi receta</a>
              <a href="#/sedes" className="btn btn-blanco">Ver sedes</a>
            </div>
          </div>
        </div>
      ),
    },
    {
      clave: 'formula',
      contenido: (
        <div className="slide slide-foto">
          {/* Antes: img/cuidamos-tu-salud.png */}
          <img className="slide-foto-img" src={foto('photo-1643297654416-05795d62e39c', 1800)} alt="Química farmacéutica de QBD" style={{ objectPosition: 'center 25%' }} />
          <div className="contenedor slide-foto-texto">
            <span className="slide-eyebrow">Fórmulas magistrales</span>
            <h2>Tu tratamiento, preparado <em>a tu medida</em></h2>
            <p>Envíanos la foto de tu receta y un químico farmacéutico te cotiza hoy mismo.</p>
            <div className="slide-botones">
              <a href="#/formula-magistral" className="btn btn-verde">Cotizar mi receta</a>
              <a href={wa || '#/contacto'} className="btn btn-blanco" {...(wa ? { target: '_blank', rel: 'noopener' } : {})}>
                <IcoWhatsApp width={18} height={18} /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      ),
    },
    // Tienda en pausa: diapositiva de ofertas
    // {
    //   clave: 'ofertas',
    //   contenido: (
    //     <div className="slide slide-verde">
    //       <div className="slide-texto">
    //         <span className="slide-eyebrow">Ofertas de la semana</span>
    //         <h2>Cuidado de la piel y vitaminas con descuento</h2>
    //         <p>Protectores solares, sérums, multivitamínicos y más.</p>
    //         <div className="slide-botones">
    //           <a href="#/tienda?ofertas=1" className="btn btn-azul-osc">Ver ofertas</a>
    //         </div>
    //       </div>
    //       <div className="slide-arte slide-arte-iso">
    //         <img src="img/isotipo-qbd.png" alt="" />
    //       </div>
    //     </div>
    //   ),
    // },
    {
      clave: 'medicos',
      contenido: (
        <div className="slide slide-foto">
          <img className="slide-foto-img" src={foto('photo-1758691461530-b215ed4ede6a', 1800)} alt="Médico en su consultorio" style={{ objectPosition: 'center 30%' }} />
          <div className="contenedor slide-foto-texto">
            <span className="slide-eyebrow">Portal para médicos y clínicas</span>
            <h2>Haz tus pedidos de fórmulas <em>en línea</em></h2>
            <ul className="slide-medicos-lista">
              <li><IcoCheck /> Catálogo con tu lista de precios</li>
              <li><IcoCheck /> Tus pacientes registrados o búscalos por DNI</li>
              <li><IcoCheck /> Sigue el estado de cada pedido</li>
            </ul>
            <div className="slide-botones">
              <a href="#/medicos" className="btn btn-verde">Ingresar al portal</a>
              <a href="#/acceso-medicos" className="btn btn-blanco">Solicitar acceso</a>
            </div>
          </div>
        </div>
      ),
    },
  ]
  const [i, setI] = useState(0)
  const [pausa, setPausa] = useState(false)
  useEffect(() => {
    if (pausa || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 6000)
    return () => clearInterval(t)
  }, [pausa, slides.length])

  return (
    <section className="carrusel" aria-roledescription="carrusel" aria-label="Destacados" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <div className="carrusel-pista" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, n) => (
          <div key={s.clave} className="carrusel-item" aria-hidden={n !== i} inert={n !== i ? '' : undefined}>
            {s.contenido}
          </div>
        ))}
      </div>
      <button type="button" className="carrusel-flecha izq" aria-label="Anterior" onClick={() => setI((i - 1 + slides.length) % slides.length)}>
        <IcoFlecha dir="izq" />
      </button>
      <button type="button" className="carrusel-flecha der" aria-label="Siguiente" onClick={() => setI((i + 1) % slides.length)}>
        <IcoFlecha />
      </button>
      <div className="carrusel-puntos">
        {slides.map((s, n) => (
          <button key={s.clave} type="button" aria-label={`Ir a la diapositiva ${n + 1}`} aria-current={n === i} onClick={() => setI(n)} />
        ))}
      </div>
    </section>
  )
}

/* ---------------- Beneficios ---------------- */
function Beneficios() {
  const items = [
    [IcoReceta, 'Fórmulas a medida', 'Preparadas una a una según tu receta', '#/formula-magistral'],
    [IcoEscudo, 'Q.F. responsable', 'Control de calidad en cada preparado', '#/formula-magistral'],
    // Tienda en pausa:
    // [IcoCamion, 'Envíos', EMPRESA.coberturaEnvio],
    // [IcoTarjeta, 'Paga fácil', EMPRESA.mediosPago],
    [IcoPin, 'Atención en sedes', 'Recoge tu fórmula en la sede que elijas', '#/sedes'],
    [IcoUsuario, 'Portal para médicos', 'Pedidos en línea para médicos y clínicas', '#/medicos'],
  ]
  return (
    <section className="beneficios">
      <div className="contenedor">
        <div className="beneficios-panel">
          {items.map(([I, t, d, href], n) => (
            <a key={t} href={href} className="beneficio" data-revelar style={{ '--i': n }}>
              <span className="beneficio-icono"><I width={26} height={26} /></span>
              <span className="beneficio-texto">
                <strong>{t}</strong>
                <span>{d}</span>
              </span>
              <IcoFlecha width={18} height={18} className="beneficio-flecha" />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- Categorías ---------------- */
// function Categorias() {
//   return (
//     <section className="seccion">
//       <div className="contenedor">
//         <div className="seccion-cabeza">
//           <h2>Compra por categoría</h2>
//           <a href="#/tienda" className="ver-todo">Ver todo <IcoFlecha width={16} height={16} /></a>
//         </div>
//         <div className="cats-grid">
//           {CATEGORIAS.map((c) => {
//             const I = ICONOS_CATEGORIA[c.icono]
//             const n = PRODUCTOS.filter((p) => p.categoria === c.id).length
//             return (
//               <a key={c.id} href={c.id === 'formulas' ? '#/formula-magistral' : `#/tienda?cat=${c.id}`} className={`cat-card ${c.id === 'formulas' ? 'cat-card-destacada' : ''}`}>
//                 <span className="cat-icono"><I width={30} height={30} /></span>
//                 <strong>{c.corto}</strong>
//                 <small>{c.id === 'formulas' ? 'Cotiza tu receta' : `${n} productos`}</small>
//               </a>
//             )
//           })}
//         </div>
//       </div>
//     </section>
//   )
// }

/* ---------------- Áreas que preparamos (sin productos ni precios) ---------------- */
function Areas() {
  return (
    <section className="seccion">
      <div className="contenedor">
        <div className="seccion-cabeza">
          <h2>Fórmulas para cada necesidad</h2>
          <a href="#/formula-magistral" className="ver-todo">Cotizar mi receta <IcoFlecha width={16} height={16} /></a>
        </div>
        <div className="areas-grid">
          {CATEGORIAS.map((c, n) => {
            const I = ICONOS_CATEGORIA[c.icono]
            return (
              <a key={c.id} href="#/formula-magistral" className="area-card" data-revelar style={{ '--i': n }}>
                {FOTO_AREA[c.id] && <img src={foto(FOTO_AREA[c.id], 480)} alt="" loading="lazy" />}
                <span className="area-velo" aria-hidden="true" />
                <span className="area-texto">
                  <span className="cat-icono"><I width={24} height={24} /></span>
                  <strong>{c.corto}</strong>
                  <small>Cotiza tu receta</small>
                </span>
              </a>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------- Banners promocionales ---------------- */
function Banners() {
  return (
    <section className="seccion seccion-sin-arriba">
      <div className="contenedor banners">
        <a href="#/formula-magistral" className="banner banner-azul banner-con-foto" data-revelar style={{ '--i': 0 }}>
          <img className="banner-foto" src={foto('photo-1552693673-1bf958298935', 900)} alt="" loading="lazy" />
          <span className="banner-eyebrow">Laboratorio QBD</span>
          <strong>Fórmulas dermatológicas</strong>
          <span>Cremas y geles con la concentración exacta de tu receta</span>
          <span className="banner-link">Cotizar <IcoFlecha width={16} height={16} /></span>
        </a>
        <a href="#/formula-magistral" className="banner banner-verde banner-con-foto" data-revelar style={{ '--i': 1 }}>
          <img className="banner-foto" src={foto('photo-1619218533116-f050e7d91d91', 700)} alt="" loading="lazy" />
          <span className="banner-eyebrow">Tricología</span>
          <strong>Cuidado del cabello</strong>
          <span>Lociones y champús a medida para la caída</span>
          <span className="banner-link">Cotizar <IcoFlecha width={16} height={16} /></span>
        </a>
        <a href="#/formula-magistral" className="banner banner-claro banner-con-foto" data-revelar style={{ '--i': 2 }}>
          <img className="banner-foto" src={foto('photo-1582486225644-aeacf6aa0b1b', 700)} alt="" loading="lazy" />
          <span className="banner-eyebrow">Bebés y niños</span>
          <strong>Pieles delicadas</strong>
          <span>Jarabes pediátricos a medida y cuidado diario</span>
          <span className="banner-link">Cotizar <IcoFlecha width={16} height={16} /></span>
        </a>
      </div>
    </section>
  )
}

// Tienda en pausa: vitrina de productos con precios
// /* ---------------- Vitrina con pestañas ---------------- */
// function Vitrina() {
//   const pestañas = [
//     ['destacados', 'Destacados', (p) => p.destacado],
//     ['ofertas', 'En oferta', (p) => p.antes],
//     ['nuevos', 'Novedades', (p) => p.nuevo],
//   ]
//   const [tab, setTab] = useState('destacados')
//   const filtro = pestañas.find((p) => p[0] === tab)[2]
//   const lista = PRODUCTOS.filter(filtro).slice(0, 8)
//   return (
//     <section className="seccion seccion-gris">
//       <div className="contenedor">
//         <div className="seccion-cabeza">
//           <h2>Nuestros productos</h2>
//           <div className="tabs" role="tablist">
//             {pestañas.map(([k, t]) => (
//               <button key={k} role="tab" type="button" aria-selected={tab === k} className={tab === k ? 'activa' : ''} onClick={() => setTab(k)}>
//                 {t}
//               </button>
//             ))}
//           </div>
//         </div>
//         <div className="grid-productos">
//           {lista.map((p) => <ProductoCard key={p.id} producto={p} />)}
//         </div>
//         <div className="centrado">
//           <a href="#/tienda" className="btn btn-contorno">Ver todos los productos</a>
//         </div>
//       </div>
//     </section>
//   )
// }

/* ---------------- Cómo pedir tu fórmula ---------------- */
export function PasosFormula() {
  const pasos = [
    ['Envía tu receta', 'Foto clara por WhatsApp o en cualquiera de nuestras sedes.'],
    ['Recibe tu cotización', 'Un químico farmacéutico revisa la fórmula y te confirma precio y fecha.'],
    ['La preparamos', 'Elaboración en laboratorio con control de pesaje y etiqueta con lote.'],
    ['Recógela o te la enviamos', 'En la sede que elijas o con delivery.'],
  ]
  return (
    <ol className="pasos">
      {pasos.map(([t, d], n) => (
        <li key={t} className="paso">
          <span className="paso-num">{n + 1}</span>
          <div>
            <strong>{t}</strong>
            <p>{d}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function BloqueFormula() {
  return (
    <section className="seccion">
      <div className="contenedor bloque-formula">
        <div className="bloque-formula-texto" data-revelar>
          <span className="eyebrow">Fórmula magistral</span>
          <h2>¿Tienes una receta? La preparamos para ti</h2>
          <p>
            Medicamentos elaborados uno a uno con la dosis, la forma y la base que indica tu
            médico. Ideal cuando el producto comercial no existe en la concentración que necesitas.
          </p>
          <PasosFormula />
          <a href="#/formula-magistral" className="btn btn-primario">Cotizar mi receta</a>
        </div>
        <div className="bloque-formula-img" data-revelar style={{ '--i': 1 }}>
          <img src="img/cuidamos-tu-salud.png" alt="QBD Farmacia Magistral. Cuidamos tu salud." loading="lazy" />
        </div>
      </div>
    </section>
  )
}

/* ---------------- Fotos y video reales de QBD (config.js: LABORATORIO_QBD) ---------------- */
function NuestroLaboratorio() {
  const { fotos, video } = LABORATORIO_QBD
  if (!video && fotos.length === 0) return null
  const youtube = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(video)?.[1]
  return (
    <section className="seccion">
      <div className="contenedor">
        <div className="seccion-cabeza">
          <div>
            <span className="eyebrow">Por dentro</span>
            <h2>Conoce nuestro laboratorio</h2>
          </div>
        </div>
        {video && (
          <div className="lab-video">
            {youtube ? (
              <iframe src={`https://www.youtube-nocookie.com/embed/${youtube}`} title="Laboratorio de QBD" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            ) : (
              <video src={video} controls preload="metadata" playsInline poster={fotos[0]?.src} />
            )}
          </div>
        )}
        {fotos.length > 0 && (
          <div className="lab-propias">
            {fotos.map((f, n) => (
              <figure key={f.src} data-revelar style={{ '--i': n }}>
                <img src={f.src} alt={f.texto ?? 'Laboratorio de QBD'} loading="lazy" />
                {f.texto && <figcaption>{f.texto}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/* ---------------- Médicos y clínicas ---------------- */
function BloqueMedicos() {
  return (
    <section className="seccion seccion-gris">
      <div className="contenedor bloque-medicos">
        <div className="bloque-medicos-foto" data-revelar>
          <img src={foto('photo-1631217871099-88310a909a32', 900)} alt="Químico farmacéutico atendiendo a una paciente" loading="lazy" />
          <span className="bloque-medicos-sello">Pedidos en línea</span>
        </div>
        <div data-revelar style={{ '--i': 1 }}>
          <span className="eyebrow">Médicos y clínicas</span>
          <h2>Pide las fórmulas de tus pacientes desde la web</h2>
          <ul className="bloque-medicos-lista">
            <li>Catálogo con el precio de tu lista y tus productos favoritos.</li>
            <li>Elige al paciente registrado en tu sede o consulta su DNI.</li>
            <li>Sigue el estado de cada pedido y la respuesta de QBD.</li>
          </ul>
          <p className="bloque-medicos-nota">Ingresa con tu CMP (o el código de tu clínica) y la contraseña que te dio QBD.</p>
          <div className="bloque-medicos-cta">
            <a href="#/medicos" className="btn btn-primario">Ingresar al portal de médicos</a>
            <a href="#/acceso-medicos" className="btn btn-contorno">Quiero mi acceso</a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- Sedes ---------------- */
const fotoSede = (f) => (!f ? null : f.startsWith('photo-') ? foto(f, 800) : f)

/** Tarjeta de sede con foto, datos y botones (inicio y página Sedes). */
export function SedeTarjeta({ s, n = 0 }) {
  const mapa = s.mapa || (!esMarcador(s.direccion) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`QBD Farmacia Magistral ${s.direccion} ${s.ciudad ?? ''}`)}` : null)
  const tel = !esMarcador(s.telefono) ? `tel:${String(s.telefono).replace(/[^\d+]/g, '')}` : null
  const img = fotoSede(s.foto)
  return (
    <article className="sede-tarjeta" data-revelar style={{ '--i': n }}>
      <div className="sede-foto">
        {img && <img src={img} alt="" loading="lazy" />}
        <span className="sede-etiqueta"><IcoPin width={14} height={14} /> {esMarcador(s.ciudad) ? s.nombre.replace(/^Sede /, '') : s.ciudad}</span>
        {s.principal && <span className="sede-sello">Sede principal</span>}
      </div>
      <div className="sede-cuerpo">
        <h3>{s.nombre}</h3>
        <ul className="sede-lista">
          {/* Un dato que falta en el sistema no se muestra */}
          {s.direccion && <li><IcoPin width={18} height={18} /><span>{s.direccion}</span></li>}
          {s.horario?.length > 0 && <li><IcoReloj width={18} height={18} /><span>{s.horario.map((h) => <span key={h} className="sede-horario">{h}</span>)}</span></li>}
          {s.telefono && <li><IcoTel width={18} height={18} /><span>{s.telefono}</span></li>}
        </ul>
        <div className="sede-acciones">
          {mapa ? (
            <a href={mapa} target="_blank" rel="noopener" className="btn btn-primario">Cómo llegar</a>
          ) : (
            <a href="#/sedes" className="btn btn-primario">Ver ubicación</a>
          )}
          {tel && <a href={tel} className="btn btn-contorno">Llamar</a>}
        </div>
      </div>
    </article>
  )
}

function SedesResumen() {
  const sedes = useSedes()
  return (
    <section className="seccion seccion-sedes">
      <div className="contenedor">
        <div className="seccion-cabeza">
          <div>
            <span className="eyebrow">Nuestras sedes</span>
            <h2>Visítanos, estamos cerca de ti</h2>
            <p className="sedes-intro">Lleva tu receta a la sede más cercana o recoge ahí tu fórmula preparada.</p>
          </div>
          <a href="#/sedes" className="ver-todo">Ver todas las sedes <IcoFlecha width={16} height={16} /></a>
        </div>
        <div className="sedes-tarjetas">
          {sedes.map((s, n) => <SedeTarjeta key={s.id} s={s} n={n} />)}
        </div>
      </div>
    </section>
  )
}

export default function Inicio() {
  useRevelar()
  return (
    <>
      <Carrusel />
      {/* <Beneficios /> quitado de la landing */}
      {/* Tienda en pausa: <Categorias /> y <Vitrina /> */}
      <Areas />
      <Banners />
      <BloqueFormula />
      <NuestroLaboratorio />
      <BloqueMedicos />
      <SedesResumen />
    </>
  )
}
