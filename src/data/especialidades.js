// Especialidades: se muestran en /especialidades/<id> y, al generar el build, cada una sale además como
// página propia (especialidades/<id>.html) para que Google pueda encontrarla. Edita aquí los textos.
// Sin JSX ni import.meta: este archivo también lo lee vite.config.js.
export const ESPECIALIDADES = [
  {
    id: 'dermatologia',
    nombre: 'Dermatología',
    corto: 'Cremas, geles y lociones para acné, manchas, rosácea y dermatitis.',
    titulo: 'Fórmulas magistrales dermatológicas',
    intro: 'Preparamos cremas, geles y lociones con la concentración y la base que indica tu dermatólogo.',
    foto: 'photo-1655026392641-bf283a5f12d4',
    formas: ['Cremas', 'Geles', 'Lociones', 'Soluciones'],
    puntos: [
      ['Concentración exacta', 'La que figura en tu receta, aunque no exista en un producto comercial.'],
      ['Base para tu piel', 'Crema, gel o loción, según lo que indique tu médico.'],
      ['Sin lo que no toleras', 'Podemos evitar colorantes o fragancias si tu médico lo indica.'],
    ],
  },
  {
    id: 'pediatria',
    nombre: 'Pediatría',
    corto: 'Jarabes y suspensiones con dosis por peso, en sabores agradables.',
    titulo: 'Fórmulas magistrales pediátricas',
    intro: 'Preparamos jarabes, suspensiones y papelillos con la dosis que el pediatra calculó para tu hijo.',
    foto: 'photo-1510154221590-ff63e90a136f',
    formas: ['Jarabes', 'Suspensiones', 'Papelillos', 'Cremas'],
    puntos: [
      ['Dosis para su peso', 'La que calculó el pediatra, sin partir tabletas de adulto.'],
      ['Más fácil de tomar', 'Formas líquidas y sabores agradables cuando la fórmula lo permite.'],
      ['Pieles delicadas', 'También preparamos cremas para bebés y niños con receta.'],
    ],
  },
  {
    id: 'nutricion',
    nombre: 'Nutrición',
    corto: 'Vitaminas y nutrientes combinados en una sola toma.',
    titulo: 'Fórmulas magistrales de vitaminas y nutrientes',
    intro: 'Reunimos en un solo preparado las vitaminas y nutrientes que te indicó tu médico, cuando son compatibles.',
    foto: 'photo-1664956618021-73c47736845e',
    formas: ['Cápsulas', 'Papelillos', 'Soluciones'],
    puntos: [
      ['Menos tomas', 'Varios componentes compatibles en un solo preparado.'],
      ['Tu dosis', 'La cantidad de cada nutriente que indica tu receta.'],
      ['Sin azúcar ni lactosa', 'Podemos evitarlos si no los toleras y tu médico lo indica.'],
    ],
  },
  {
    id: 'tricologia',
    nombre: 'Tricología',
    corto: 'Soluciones y champús para la caída del cabello.',
    titulo: 'Fórmulas magistrales para el cabello',
    intro: 'Preparamos lociones, soluciones y champús para el cabello y el cuero cabelludo según tu receta.',
    foto: 'photo-1522337360788-8b13dee7a37e',
    formas: ['Lociones', 'Soluciones', 'Champús', 'Cápsulas'],
    puntos: [
      ['Fórmula personal', 'Los activos y la concentración que tu médico eligió para tu caso.'],
      ['El vehículo adecuado', 'Loción, solución o champú, según tu cuero cabelludo.'],
      ['Continuidad', 'Volvemos a preparar tu fórmula cuando tu médico renueva la receta.'],
    ],
  },
  {
    id: 'adulto-mayor',
    nombre: 'Adulto mayor',
    corto: 'Menos tomas y formas más fáciles de tragar.',
    titulo: 'Fórmulas magistrales para el adulto mayor',
    intro: 'Adaptamos la dosis y la forma del medicamento cuando tragar tabletas o tomar muchas al día es difícil.',
    foto: 'photo-1576765608535-5f04d1e3f289',
    formas: ['Jarabes', 'Suspensiones', 'Papelillos', 'Cremas'],
    puntos: [
      ['Más fácil de tragar', 'Líquidos o papelillos en lugar de tabletas grandes.'],
      ['Menos tomas al día', 'Unimos activos compatibles en un solo preparado.'],
      ['Dosis ajustada', 'La que indica el médico, aunque no exista en el mercado.'],
    ],
  },
]
