# QBD Farmacia Magistral — landing page

> **Por ahora la web es una landing**: inicio, fórmula magistral (cotización por WhatsApp), sedes, contacto
> y el **portal de médicos y clínicas** (`/medicos`). La tienda (catálogo con precios, carrito, favoritos,
> ofertas) está **en pausa**: su código sigue en el proyecto y lo que la mostraba quedó comentado con
> «Tienda en pausa» en `App.jsx`, `Cabecera.jsx`, `Inicio.jsx` y `Pie.jsx`. Las rutas `/tienda`,
> `/producto`, `/carrito` y `/favoritos` llevan al inicio.


Web pública con tienda, hecha con React + Vite. Es independiente del sistema interno (`D:\Qbd_farmacia_web`).
Los colores salen del logo de QBD: azul `#0076BE`, azul profundo `#01568B` y verde `#1DE863`.

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Inicio: carrusel, beneficios, categorías, banners, productos (destacados, ofertas, novedades), fórmula magistral y sedes |
| `/tienda` | Catálogo con buscador, filtro por categoría, solo ofertas y orden por precio |
| `/producto/<id>` | Detalle del producto, cantidad, favoritos y relacionados |
| `/formula-magistral` | Qué es, especialidades, pasos, preguntas frecuentes y formulario de cotización |
| `/carrito` | Resumen y pedido por WhatsApp |
| `/sedes`, `/contacto`, `/favoritos` | Sedes, canales de contacto y productos guardados |

El carrito y los favoritos se guardan en el navegador del cliente. Por ahora el pedido se envía por WhatsApp, con el detalle de los productos ya escrito; todavía no hay pago en línea.

Las direcciones van sin `#` (`src/rutas.js`). El build crea un archivo por página (`PAGINAS` en `vite.config.js`); los enlaces antiguos con `#/` siguen funcionando.

## Portal de médicos y clínicas (`/medicos`)

Lo mismo que la app **QBD Médicos**, en la web. Usa la misma API del backend (`api/app-medico/...`),
así que los médicos entran con el mismo CMP (o código de clínica, CL0001) y contraseña.

- **Login** de médico o clínica; si QBD dio una contraseña temporal, pide crear una propia.
- **Catálogo**: buscador, familia FM / FMVET / OFI, especialidad (las sugeridas con ✓), favoritos y precio de la Lista A.
- **Carrito**: cantidad y observación por producto (se guarda en el navegador, por médico).
- **Confirmar pedido**: sede, paciente registrado de la sede o nuevo con DNI consultado en RENIEC, observación.
  Al enviar ofrece avisar a la sede por WhatsApp (sin datos del paciente).
- **Mis pedidos** y **detalle**: estado, mensaje de QBD; anular si sigue PENDIENTE.
- **Mi cuenta**: foto de perfil (se recorta al centro y se envía a 640×640), datos de contacto, editar perfil, cambiar contraseña, cerrar sesión.

La URL de la API es `https://proy-back-qbd-fh31.onrender.com/api`. Para otra, crea un archivo `.env` con
`VITE_API_URL=https://.../api` y vuelve a generar el build. La sesión se guarda en el navegador:
en computadoras compartidas el médico debe cerrar sesión.

El código está en `src/medicos/`.

## Repetir, frecuentes, historial y avisos (portal)

- **Repetir pedido** (Mis pedidos, detalle e historial): llena el carrito con el precio de hoy y propone sede y paciente.
- **Fórmulas frecuentes** (`/medicos/frecuentes`): se guardan en el navegador del médico, no en el servidor.
- **Pacientes** (`/medicos/pacientes`): historial armado con los últimos 200 pedidos del médico.
- **Avisos** (campana): revisa los pedidos cada 2 minutos mientras el portal está abierto.

## Google, solicitud de acceso, asistente y fotos propias

- `EMPRESA.sitioWeb` en `src/config.js`: con el dominio real, el build genera `sitemap.xml` y los enlaces canónicos.
- `src/data/especialidades.js`: textos por especialidad. El build crea una página por especialidad para Google.
- `/acceso-medicos`: solicitud de acceso; llega al WhatsApp de `EMPRESA.whatsapp`.
- **Asistente**: usa `POST api/web/asistente` del backend; si no está disponible, responde con textos fijos (`src/components/Asistente.jsx`).
- `LABORATORIO_QBD` en `src/config.js`: fotos y video reales. La sección del inicio aparece al agregar el primero.

## Fotos

Las fotos del inicio (áreas, banners y bloque de médicos) son de [Unsplash](https://unsplash.com/license)
(uso libre, también comercial) y se cargan desde `images.unsplash.com`; los códigos están al inicio de
`src/paginas/Inicio.jsx` (`FOTO_AREA` y `foto(...)`). Para usar fotos propias de QBD, ponlas en `public/img/`
y reemplaza `foto('photo-...')` por la ruta, por ejemplo `'img/mi-foto.jpg'`.

## Cómo verla

```powershell
cd D:\QBD_farmcia_magistral
npm run dev
```

Abre http://localhost:5173. Para generar la versión que se sube al hosting:

```powershell
npm run build
```

El resultado queda en `dist/`; sube el contenido de esa carpeta a cualquier hosting estático.

> El disco C: está casi lleno. Si reinstalas dependencias, usa la caché en D:
> `npm install --cache D:\npm-cache-qbd`

## Qué falta completar

### 1. Productos reales — `src/data/catalogo.js`
Los productos y precios actuales son **de ejemplo**. Reemplázalos por los tuyos. Si tienes fotos, ponlas en `public/img/productos/` y usa el campo `imagen`; sin foto, la web dibuja un envase con los colores de QBD.

### 2. Datos de la empresa — `src/config.js`
En la web aparecen resaltados en amarillo, como `[WHATSAPP]`.

| Dato | Campo |
|---|---|
| WhatsApp (formato `51XXXXXXXXX`) y cómo se muestra | `whatsapp`, `whatsappVisible` |
| Teléfono y correo | `telefono`, `correo` |
| Zonas de envío, medios de pago, plazo de preparación | `coberturaEnvio`, `mediosPago`, `plazoPreparacion` |
| Q.F. responsable y N° C.Q.F.P. | `qfResponsable`, `cqfp` |
| Autorización sanitaria, razón social, RUC | `registroSanitario`, `razonSocial`, `ruc` |
| Facebook, Instagram, TikTok | `facebook`, `instagram`, `tiktok` |
| Libro de Reclamaciones virtual (obligatorio en Perú) | `libroReclamaciones` |
| Sedes: dirección, teléfono y horario salen del sistema QBD (Administración > Sede, `GET api/web/sedes`); aquí solo la foto, la ciudad y el respaldo | `SEDES` |

### 3. Imágenes
El logo y los banners están en `public/img/` y salen de los archivos del sistema interno (`logo_qbd34.png`, `logo_qbd32.png`, `logo_farmacia.png`). Si tienes el logo en mejor calidad (SVG o PNG con fondo transparente), reemplaza `public/img/logo-qbd.png`.
