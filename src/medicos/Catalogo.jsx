import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { MensajeError } from './Portal.jsx'
import { nombrePropio, saludo, soles } from './formato.js'

const TAMANO = 30
const FAMILIAS = [
  { valor: null, texto: 'Todas' },
  { valor: 'FM', texto: 'FM' },
  // QBD no prepara fórmulas veterinarias
  // { valor: 'FMVET', texto: 'FMVET' },
  { valor: 'OFI', texto: 'OFI' },
]

export default function Catalogo() {
  const { medico, agregar, cantidadDe, actualizarProductos, totalUnidades, totalEstimado } = useMedico()
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [familia, setFamilia] = useState(null)
  const [especialidad, setEspecialidad] = useState('')
  const [especialidades, setEspecialidades] = useState([])
  const [soloFavoritos, setSoloFavoritos] = useState(false)
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [pagina, setPagina] = useState(1)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)
  const consulta = useRef(0)

  const sugeridas = medico?.especialidadesSugeridas ?? []

  // Especialidades: primero las sugeridas para el médico
  useEffect(() => {
    api
      .especialidades()
      .then((lista) => {
        const sug = sugeridas.filter((e) => lista.includes(e))
        setEspecialidades([...sug, ...lista.filter((e) => !sug.includes(e))])
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Busca cuando deja de escribir
  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), 400)
    return () => clearTimeout(t)
  }, [texto])

  const cargar = useCallback(
    async (pag) => {
      const id = ++consulta.current
      setCargando(true)
      setError(null)
      try {
        const res = await api.catalogo({
          search: busqueda || undefined,
          categoria: familia,
          especialidad: especialidad || null,
          soloFavoritos: soloFavoritos || undefined,
          pagina: pag,
          tamano: TAMANO,
        })
        if (id !== consulta.current) return // llegó una respuesta vieja
        setItems((prev) => (pag === 1 ? res.items : [...prev, ...res.items.filter((n) => !prev.some((p) => p.id === n.id))]))
        setTotal(res.total)
        setPagina(pag)
        actualizarProductos(res.items)
      } catch (e) {
        if (id === consulta.current) setError(e.message)
      } finally {
        if (id === consulta.current) setCargando(false)
      }
    },
    [busqueda, familia, especialidad, soloFavoritos, actualizarProductos],
  )

  useEffect(() => {
    cargar(1)
  }, [cargar])

  async function alternarFavorito(p) {
    const nuevo = !p.favorito
    const poner = (v) => setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, favorito: v } : x)))
    poner(nuevo)
    try {
      await api.favorito(p.id, nuevo)
      if (soloFavoritos && !nuevo) setItems((prev) => prev.filter((x) => x.id !== p.id))
    } catch (e) {
      poner(!nuevo)
      setError(e.message)
    }
  }

  const hayFiltros = busqueda || familia || especialidad || soloFavoritos

  return (
    <>
      <section className="md-bienvenida">
        <img className="md-bienvenida-foto" src="https://images.unsplash.com/photo-1758691463384-771db2f192b3?auto=format&fit=crop&w=1400&q=70" alt="" />
        <div className="md-bienvenida-texto">
          <p>{saludo()},</p>
          <h1>{nombrePropio(medico.nombre)}</h1>
          <span>¿Qué fórmula preparamos hoy para tus pacientes?</span>
        </div>
        <div className="md-bienvenida-acciones">
          {totalUnidades > 0 ? (
            <a href="#/medicos/carrito" className="md-resumen-carrito">
              <small>Tu pedido</small>
              <strong>{totalUnidades} {totalUnidades === 1 ? 'producto' : 'productos'} · {soles(totalEstimado)}</strong>
              <span>Ver carrito →</span>
            </a>
          ) : (
            <a href="#/medicos/pedidos" className="md-resumen-carrito md-resumen-suave">
              <small>Tus pedidos</small>
              <strong>Revisa su estado</strong>
              <span>Mis pedidos →</span>
            </a>
          )}
        </div>
      </section>

      <div className="md-filtros md-tarjeta">
        <div className="campo md-filtro-buscar">
          <label htmlFor="md-buscar">Buscar</label>
          <svg className="md-lupa" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input
            id="md-buscar"
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Producto, IFA, indicación o código"
          />
        </div>
        <div className="campo">
          <label htmlFor="md-esp">Especialidad</label>
          <select id="md-esp" value={especialidad} onChange={(e) => setEspecialidad(e.target.value)}>
            <option value="">Todas las especialidades</option>
            {especialidades.map((e) => (
              <option key={e} value={e}>{sugeridas.includes(e) ? `✓ ${e}` : e}</option>
            ))}
          </select>
        </div>
        <div className="md-filtro-fila">
          <div className="md-segmento" role="radiogroup" aria-label="Familia">
            {FAMILIAS.map((f) => (
              <button
                key={f.texto}
                type="button"
                role="radio"
                aria-checked={familia === f.valor}
                className={familia === f.valor ? 'activo' : ''}
                onClick={() => setFamilia(f.valor)}
              >
                {f.texto}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`md-chip ${soloFavoritos ? 'activo' : ''}`}
            aria-pressed={soloFavoritos}
            onClick={() => setSoloFavoritos((v) => !v)}
          >
            {soloFavoritos ? '★' : '☆'} Mis favoritos
          </button>
        </div>
      </div>

      <MensajeError texto={error} />
      <p className="md-suave md-conteo">
        {cargando && items.length === 0 ? 'Cargando catálogo…' : `${total} ${total === 1 ? 'producto' : 'productos'}`}
      </p>

      {!cargando && items.length === 0 && !error ? (
        <div className="md-vacio md-tarjeta">
          <h2>{soloFavoritos ? 'Aún no tienes favoritos' : 'No encontramos productos'}</h2>
          <p className="md-suave">
            {soloFavoritos ? 'Marca la estrella de un producto para tenerlo a la mano.' : 'Prueba con otra palabra o quita los filtros.'}
          </p>
          {hayFiltros && (
            <button
              type="button"
              className="md-btn md-btn-fantasma"
              onClick={() => {
                setTexto('')
                setBusqueda('')
                setFamilia(null)
                setEspecialidad('')
                setSoloFavoritos(false)
              }}
            >
              Quitar filtros
            </button>
          )}
        </div>
      ) : (
        <ul className="md-grilla">
          {items.map((p) => (
            <ProductoMedico
              key={p.id}
              p={p}
              cantidad={cantidadDe(p.id)}
              alAgregar={() => agregar(p)}
              alFavorito={() => alternarFavorito(p)}
            />
          ))}
        </ul>
      )}

      {items.length < total && (
        <div className="md-centro">
          <button type="button" className="md-btn md-btn-fantasma" disabled={cargando} onClick={() => cargar(pagina + 1)}>
            {cargando ? 'Cargando…' : `Ver más (${total - items.length})`}
          </button>
        </div>
      )}
    </>
  )
}

function ProductoMedico({ p, cantidad, alAgregar, alFavorito }) {
  const familia = (p.categoria || 'FM').toUpperCase()
  return (
    <li className="md-producto md-tarjeta">
      <div className="md-producto-cab">
        <span className={`md-familia md-familia-${familia.toLowerCase()}`}>{familia}</span>
        {p.codigo && <span className="md-codigo">{p.codigo}</span>}
        <button
          type="button"
          className={`md-estrella ${p.favorito ? 'activo' : ''}`}
          onClick={alFavorito}
          aria-pressed={p.favorito}
          aria-label={p.favorito ? `Quitar ${p.producto} de favoritos` : `Agregar ${p.producto} a favoritos`}
        >
          {p.favorito ? '★' : '☆'}
        </button>
      </div>
      <h3>{p.producto}</h3>
      {p.ifas && <p className="md-dato"><strong>IFA:</strong> {p.ifas}</p>}
      {p.formaFarmaceutica && <p className="md-dato"><strong>Forma:</strong> {p.formaFarmaceutica}{p.presentacion ? ` · ${p.presentacion}` : ''}</p>}
      {p.indicaciones && <p className="md-dato md-recortado"><strong>Indicaciones:</strong> {p.indicaciones}</p>}
      {p.especialidades?.length > 0 && (
        <p className="md-etiquetas">
          {p.especialidades.slice(0, 3).map((e) => <span key={e}>{e}</span>)}
        </p>
      )}
      <div className="md-producto-pie">
        <strong className="md-precio">{soles(p.precio)}</strong>
        <button type="button" className="md-btn md-btn-chico" onClick={alAgregar}>
          {cantidad > 0 ? `Agregar otro (${cantidad})` : 'Agregar'}
        </button>
      </div>
    </li>
  )
}
