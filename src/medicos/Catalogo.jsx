import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { Avatar, MensajeError } from './Portal.jsx'
import { Ico, Icono } from './Pedidos.jsx'
import { identificacion, nombrePropio, saludo, soles } from './formato.js'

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
  const [enCurso, setEnCurso] = useState(null)

  // Pedidos en curso para el acceso rápido
  useEffect(() => {
    api
      .misPedidos()
      .then((l) => setEnCurso(l.filter((p) => !['ENTREGADO', 'ANULADO'].includes(p.estado)).length))
      .catch(() => {})
  }, [])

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
      <section className="md-bienvenida2">
        <img className="md-bienvenida2-foto" src="https://images.unsplash.com/photo-1551884170-09fb70a3a2ed?auto=format&fit=crop&w=1400&q=70" alt="" />
        <div className="md-bienvenida2-perfil">
          <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={72} />
          <div>
            <p>{saludo()} 👋</p>
            <h1>{nombrePropio(medico.nombre)}</h1>
            <div className="md-bienvenida2-chips">
              <span>{identificacion(medico)}</span>
              {medico.especialidad && <span className="verde">{nombrePropio(medico.especialidad)}</span>}
            </div>
          </div>
        </div>
        <nav className="md-accesos" aria-label="Accesos rápidos">
          <a href="#/medicos/carrito" className={totalUnidades > 0 ? 'destacado' : ''}>
            <span className="md-accesos-icono"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2.5 3h2.6l2.4 11.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 7H6" /></svg></span>
            <strong>{totalUnidades > 0 ? soles(totalEstimado) : 'Vacío'}</strong>
            <small>{totalUnidades > 0 ? `Carrito · ${totalUnidades} ${totalUnidades === 1 ? 'producto' : 'productos'}` : 'Tu carrito'}</small>
          </a>
          <a href="#/medicos/pedidos">
            <span className="md-accesos-icono"><Icono d={Ico.reloj} tamano={22} /></span>
            <strong>{enCurso ?? '…'}</strong>
            <small>{enCurso === 1 ? 'Pedido en curso' : 'Pedidos en curso'}</small>
          </a>
          <button type="button" className={soloFavoritos ? 'destacado' : ''} aria-pressed={soloFavoritos} onClick={() => setSoloFavoritos((v) => !v)}>
            <span className="md-accesos-icono"><svg width="22" height="22" viewBox="0 0 24 24" fill={soloFavoritos ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg></span>
            <strong>Favoritos</strong>
            <small>{soloFavoritos ? 'Mostrando favoritos' : 'Ver mis favoritos'}</small>
          </button>
        </nav>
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
