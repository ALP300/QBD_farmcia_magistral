import { ESPECIALIDADES } from '../data/especialidades.js'
import { FormCotizar } from './Informativas.jsx'
import { PasosFormula, foto, useRevelar } from './Inicio.jsx'

/** En la web publicada cada especialidad tiene su propio archivo (lo crea vite.config.js); al desarrollar, va por hash. */
export const enlaceEspecialidad = (id) => (import.meta.env.DEV ? `#/especialidad/${id}` : `especialidades/${id}.html`)

export default function Especialidad({ id }) {
  useRevelar()
  const e = ESPECIALIDADES.find((x) => x.id === id) ?? ESPECIALIDADES[0]
  return (
    <>
      <section className="cabecera-pagina cabecera-pagina-foto">
        <img className="cabecera-pagina-fondo" src={foto(e.foto, 1800)} alt="" />
        <span className="cabecera-pagina-velo" aria-hidden="true" />
        <div className="contenedor cabecera-pagina-grid">
          <div className="fm-hero-texto">
            <nav className="migas migas-claro" aria-label="Ruta"><a href="#/">Inicio</a> / <a href="#/formula-magistral">Fórmula magistral</a> / <span>{e.nombre}</span></nav>
            <h1>{e.titulo}</h1>
            <p>{e.intro}</p>
            <div className="chips">
              {e.formas.map((f, n) => <span key={f} className="chip chip-anim" style={{ '--i': n }}>{f}</span>)}
            </div>
          </div>
          <FormCotizar />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <div className="seccion-cabeza"><h2>¿Por qué prepararla a medida?</h2></div>
          <div className="razones razones-tres">
            {e.puntos.map(([t, d], n) => (
              <div key={t} className="razon" data-revelar style={{ '--i': n }}>
                <span className="razon-num">0{n + 1}</span>
                <strong>{t}</strong>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <p className="nota esp-nota">Preparamos con receta médica. Esta página es informativa y no reemplaza la consulta con tu médico.</p>
        </div>
      </section>

      <section className="seccion seccion-gris">
        <div className="contenedor bloque-pasos">
          <div data-revelar>
            <span className="eyebrow">Cómo funciona</span>
            <h2>De tu receta a tus manos</h2>
          </div>
          <PasosFormula />
        </div>
      </section>

      <section className="seccion">
        <div className="contenedor">
          <div className="seccion-cabeza"><h2>Otras especialidades</h2></div>
          <div className="esp-otras">
            {ESPECIALIDADES.filter((x) => x !== e).map((x) => (
              <a key={x.id} href={enlaceEspecialidad(x.id)}>
                <img src={foto(x.foto, 300)} alt="" loading="lazy" />
                <strong>{x.nombre}</strong>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
