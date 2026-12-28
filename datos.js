// Biblioteca de muestra. Cada libro: medidas, aspecto, lectura y frases guardadas.
// Las frases son de las obras; fechas, valoraciones y notas son de ejemplo.
const L = (id, titulo, autor, cat, pags, alto, color, tinta, letra, leido, nota, apunte, frases, extra = {}) =>
  ({ id, titulo, autor, cat, pags, alto, color, tinta, letra, leido, nota, apunte, estado: extra.leyendo && !leido ? 'leyendo' : 'leido', frases: frases.map(([texto, pag, tema, guardada]) => ({ texto, pag, tema, guardada })), ...extra });

export const MUESTRA = [
  L('quijote', 'Don Quijote de la Mancha', 'Miguel de Cervantes', 'Novela', 1180, 2.42, '#d9452b', '#fbeedb', 'literata', '2024-08-20', 5,
    'Lo empecé por obligación y lo terminé riéndome en voz alta. La segunda parte es otro libro, mucho más triste.',
    [['La libertad, Sancho, es uno de los más preciosos dones que a los hombres dieron los cielos.', 984, 'Libertad', '2024-08-02'],
     ['El que lee mucho y anda mucho, ve mucho y sabe mucho.', 746, 'Lectura', '2024-07-18'],
     ['Cada uno es hijo de sus obras.', 52, 'Carácter', '2024-05-30'],
     ['Donde una puerta se cierra, otra se abre.', 188, 'Esperanza', '2024-06-11']]),
  L('orgullo', 'Orgullo y prejuicio', 'Jane Austen', 'Novela', 416, 2.02, '#eda7b1', '#5b1626', 'bodoni', '2025-02-11', 4,
    'Los diálogos son un duelo de esgrima. Fijarme en cómo Austen nunca dice lo que piensa el narrador.',
    [['Es una verdad universalmente reconocida que un hombre soltero, poseedor de una gran fortuna, necesita una esposa.', 7, 'Ironía', '2025-01-26']]),
  L('moby', 'Moby Dick', 'Herman Melville', 'Novela', 720, 2.36, '#1f4e79', '#f3f1ea', 'anton', '2023-11-05', 4,
    'Los capítulos sobre ballenas son el libro, no un desvío.',
    [['No está en ningún mapa; los lugares verdaderos nunca lo están.', 88, 'Viaje', '2023-10-12'],
     ['Llamadme Ismael.', 27, 'Comienzos', '2023-10-01']]),
  L('crimen', 'Crimen y castigo', 'Fiódor Dostoievski', 'Novela', 688, 2.16, '#1d1d21', '#e8432e', 'anton', '2024-03-30', 5,
    'Leer de noche, a ratos largos. La fiebre del protagonista se contagia.',
    [['El dolor y el sufrimiento son siempre inevitables para una gran inteligencia y un corazón profundo.', 341, 'Dolor', '2024-03-14']]),
  L('karenina', 'Anna Karénina', 'Lev Tolstói', 'Novela', 1010, 2.28, '#7c1f31', '#f2d9c0', 'bodoni', '2026-01-19', 5,
    'Levin segando el campo: la mejor descripción que he leído de estar concentrado.',
    [['Todas las familias felices se parecen; cada familia infeliz lo es a su manera.', 11, 'Familia', '2025-12-08']]),
  L('cumbres', 'Cumbres borrascosas', 'Emily Brontë', 'Novela', 448, 2.06, '#5d6d72', '#f1ede2', 'literata', '2025-10-31', 3,
    'Nadie cae bien y aun así no pude soltarlo.',
    [['Sea cual sea la sustancia de las almas, la suya y la mía son la misma.', 112, 'Amor', '2025-10-22']]),
  L('swann', 'Por el camino de Swann', 'Marcel Proust', 'Novela', 560, 2.12, '#a99bd3', '#2a1f4a', 'bodoni', null, 0,
    'Voy despacio, diez páginas cada noche. Funciona mejor así.',
    [['Mucho tiempo he estado acostándome temprano.', 9, 'Memoria', '2026-12-03']], { leyendo: 0.34 }),

  L('frankenstein', 'Frankenstein', 'Mary Shelley', 'Fantástica', 320, 2.1, '#2f6b4f', '#f0e6c8', 'anton', '2023-10-30', 5,
    'El monstruo es el mejor lector de toda la novela.',
    [['Ten cuidado, porque no tengo miedo y soy, por tanto, poderoso.', 214, 'Valor', '2023-10-25']]),
  L('metamorfosis', 'La metamorfosis', 'Franz Kafka', 'Fantástica', 144, 1.92, '#e3a828', '#1d1d21', 'archivo', '2025-05-04', 4,
    'Lo terrible no es el insecto, es lo rápido que la familia se acostumbra.',
    [['Cuando Gregor Samsa se despertó una mañana después de un sueño intranquilo, se encontró convertido en un monstruoso insecto.', 13, 'Comienzos', '2025-05-03']]),
  L('dorian', 'El retrato de Dorian Gray', 'Oscar Wilde', 'Fantástica', 304, 2.08, '#4f2d55', '#f0c987', 'bodoni', '2024-11-16', 4,
    'Subrayar a Wilde es hacer trampa: todo parece una cita.',
    [['La única forma de librarse de una tentación es ceder a ella.', 41, 'Deseo', '2024-11-09']]),
  L('alicia', 'Alicia en el país de las maravillas', 'Lewis Carroll', 'Fantástica', 192, 2.2, '#8ec3dc', '#17324a', 'literata', '2026-04-12', 4,
    'Releído ahora da más vértigo que risa.',
    [['No puedo volver a ayer, porque entonces era una persona distinta.', 131, 'Cambio', '2026-04-10']]),
  L('dracula', 'Drácula', 'Bram Stoker', 'Fantástica', 520, 2.3, '#a3161f', '#f6e9dc', 'anton', '2023-12-21', 4,
    'Las primeras cien páginas, en el castillo, son perfectas.',
    [['Escúchalos. Los hijos de la noche. ¡Qué música hacen!', 38, 'Noche', '2023-12-15']]),
  L('leguas', 'Veinte mil leguas de viaje submarino', 'Julio Verne', 'Fantástica', 480, 2.24, '#167a82', '#f7dfa3', 'archivo', '2026-08-15', 5,
    'Nemo está más solo que enfadado. Volver al capítulo de la biblioteca del Nautilus.',
    [['El mar lo es todo.', 97, 'Mar', '2026-08-09']]),

  L('meditaciones', 'Meditaciones', 'Marco Aurelio', 'Filosofía', 256, 1.96, '#ece3d0', '#a63a22', 'literata', '2026-05-02', 5,
    'No es un libro para terminar. Dejarlo cerca y abrirlo por cualquier sitio.',
    [['El alma se tiñe del color de sus pensamientos.', 82, 'Mente', '2026-04-21'],
     ['El mejor modo de vengarte de ellos es no parecerte a ellos.', 94, 'Carácter', '2026-04-24'],
     ['No actúes como si fueras a vivir diez mil años.', 61, 'Tiempo', '2026-04-18']]),
  L('seneca', 'Cartas a Lucilio', 'Séneca', 'Filosofía', 592, 2.18, '#c96a2c', '#fdf0dc', 'bodoni', '2025-08-27', 5,
    'Una carta por mañana. Las que hablan del tiempo son las que más he releído.',
    [['Mientras aplazamos las cosas, la vida pasa.', 14, 'Tiempo', '2025-07-01'],
     ['Sufrimos más a menudo por la imaginación que por la realidad.', 63, 'Miedo', '2025-07-13'],
     ['No es pobre el que tiene poco, sino el que mucho desea.', 17, 'Deseo', '2025-07-02']]),
  L('zaratustra', 'Así habló Zaratustra', 'Friedrich Nietzsche', 'Filosofía', 432, 2.14, '#f0c531', '#1d1d21', 'anton', '2024-05-19', 3,
    'Me perdí la mitad. La otra mitad la tengo subrayada.',
    [['Es preciso tener todavía caos dentro de sí para poder dar a luz una estrella danzarina.', 46, 'Creación', '2024-05-06']]),
  L('ensayos', 'Ensayos', 'Michel de Montaigne', 'Filosofía', 1240, 2.38, '#245b46', '#ead9ae', 'literata', null, 0,
    'Sin prisa. Montaigne escribe como quien piensa en voz alta.',
    [['De lo que tengo más miedo es del miedo.', 118, 'Miedo', '2026-11-20']], { leyendo: 0.61 }),
  L('etica', 'Ética a Nicómaco', 'Aristóteles', 'Filosofía', 368, 2.04, '#2a4fa3', '#f4e8cf', 'archivo', '2023-09-14', 3,
    'Cuesta arrancar. El libro sobre la amistad lo compensa.',
    [['Una golondrina no hace verano, ni un solo día.', 29, 'Hábito', '2023-09-02']]),
  L('guerra', 'El arte de la guerra', 'Sun Tzu', 'Filosofía', 128, 1.9, '#1d1d21', '#e3a828', 'bodoni', '2024-01-08', 3,
    'Breve. Casi todo trata de cómo evitar pelear.',
    [['Conoce al enemigo y conócete a ti mismo; en cien batallas no correrás peligro.', 35, 'Estrategia', '2024-01-07']]),

  L('machado', 'Campos de Castilla', 'Antonio Machado', 'Poesía y teatro', 240, 1.98, '#b9793a', '#fff3dc', 'literata', '2026-06-21', 5,
    'Leído en el tren a Soria, con el paisaje delante.',
    [['Caminante, no hay camino, se hace camino al andar.', 158, 'Camino', '2026-06-20']]),
  L('becquer', 'Rimas y leyendas', 'Gustavo Adolfo Bécquer', 'Poesía y teatro', 336, 2.0, '#3a3f78', '#f5cfc6', 'bodoni', '2023-06-10', 4,
    'Las leyendas, mejor que las rimas. «El monte de las ánimas» de noche no.',
    [['¿Qué es poesía? ¿Y tú me lo preguntas? Poesía... eres tú.', 71, 'Amor', '2023-06-04']]),
  L('lorca', 'Romancero gitano', 'Federico García Lorca', 'Poesía y teatro', 160, 2.1, '#3d8b57', '#f7f3e3', 'anton', '2025-06-24', 5,
    'Leer en voz alta. En silencio se pierde la mitad.',
    [['Verde que te quiero verde. Verde viento. Verdes ramas.', 54, 'Deseo', '2025-06-20']]),
  L('whitman', 'Hojas de hierba', 'Walt Whitman', 'Poesía y teatro', 640, 2.26, '#9fb053', '#22301a', 'archivo', '2026-09-28', 4,
    'Para los días en que todo parece pequeño.',
    [['¿Que me contradigo? Pues sí, me contradigo. Soy inmenso, contengo multitudes.', 119, 'Identidad', '2026-09-12']]),
  L('sueno', 'La vida es sueño', 'Calderón de la Barca', 'Poesía y teatro', 208, 1.94, '#e88a74', '#3a1420', 'bodoni', '2024-10-02', 4,
    'Segismundo merece una puesta en escena que todavía no he visto.',
    [['Que toda la vida es sueño, y los sueños, sueños son.', 143, 'Tiempo', '2024-10-01']]),

  L('walden', 'Walden', 'Henry David Thoreau', 'Ensayo', 352, 2.12, '#7fa6a0', '#16302f', 'literata', '2025-04-18', 4,
    'Presume bastante, pero la idea de vivir con menos se queda.',
    [['Fui a los bosques porque quería vivir deliberadamente.', 101, 'Vida', '2025-04-02']]),
  L('woolf', 'Una habitación propia', 'Virginia Woolf', 'Ensayo', 176, 1.96, '#ef7f2f', '#fff6e6', 'archivo', '2026-10-05', 5,
    'Regalar este libro. Ya van tres veces.',
    [['No hay barrera, cerradura ni cerrojo que puedas imponer a la libertad de mi mente.', 104, 'Libertad', '2026-10-04'],
     ['Una mujer debe tener dinero y una habitación propia si va a escribir ficción.', 10, 'Escritura', '2026-10-01']]),
  L('darwin', 'El origen de las especies', 'Charles Darwin', 'Ensayo', 640, 2.32, '#d8c9a3', '#2d4a3a', 'archivo', '2024-06-30', 4,
    'Sorprende lo prudente que es. Dedica un capítulo entero a sus propias dudas.',
    [['Infinidad de formas, las más bellas y maravillosas, han evolucionado y siguen evolucionando.', 571, 'Naturaleza', '2024-06-29']]),
];

const HUE = c => { // tono 0..360 y saturación, para la vista por color
  const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: M ? d / M : 0, v: M };
};
const porClave = (libros, clave, orden, nombre = k => k) => {
  const g = new Map();
  for (const l of libros) { const k = clave(l); if (!g.has(k)) g.set(k, []); g.get(k).push(l); }
  return [...g].sort((a, b) => orden(a[0], b[0])).map(([k, ls]) => ({ nombre: nombre(k), libros: ls }));
};
const CATS = ['Novela', 'Ensayo', 'Fantástica', 'Filosofía', 'Poesía y teatro'];

const catOrden = c => { const i = CATS.indexOf(c); return i < 0 ? 90 : i; };
const leyendo = l => l.estado === 'leyendo';
// Lo que aún no se ha leído y lo que se dejó a medias van siempre juntos, al final.
const conEstados = f => ls => { const de = e => ls.filter(l => l.estado === e), v = ls.filter(l => l.estado === 'leido' || leyendo(l)), q = de('quiero'), a = de('abandonado');
  return [...(v.length ? f(v) : []), ...(q.length ? [{ nombre: 'Quiero leer', libros: q }] : []), ...(a.length ? [{ nombre: 'Abandonados', libros: a }] : [])]; };
export { CATS };

export const ORDENES = {
  categoria: { nombre: 'Categoría', agrupa: ls => porClave(ls, l => l.cat, (a, b) => catOrden(a) - catOrden(b) || a.localeCompare(b, 'es')) },
  color: { nombre: 'Color', agrupa: ls => {
    const k = l => { const { h, s, v } = HUE(l.color); return s < 0.22 ? 1000 - v * 100 : (h + 15) % 360; };
    const o = [...ls].sort((a, b) => k(a) - k(b)), c = o.length < 6 ? o.length : Math.ceil(o.length / 2);
    return [{ nombre: 'Por color', libros: o.slice(0, c) }, { nombre: '', libros: o.slice(c) }].filter(g => g.libros.length);
  } },
  anio: { nombre: 'Año de lectura', agrupa: ls => porClave([...ls].sort((a, b) => (a.leido || '9') < (b.leido || '9') ? -1 : 1),
    l => leyendo(l) ? 'z' : l.leido ? l.leido.slice(0, 4) : 'y', (a, b) => a < b ? -1 : 1, k => k === 'z' ? 'Leyendo ahora' : k === 'y' ? 'Sin fecha' : k) },
  nota: { nombre: 'Valoración', agrupa: ls => porClave(ls, l => leyendo(l) ? 9 : l.nota ? Math.max(1, Math.floor(l.nota)) : 0, (a, b) => b - a,
    k => ({ 9: 'Leyendo ahora', 5: 'Imprescindibles', 4: 'Muy buenos', 3: 'Buenos', 2: 'Regulares', 1: 'No me gustaron', 0: 'Sin valorar' })[k]) },
};

for (const o of Object.values(ORDENES)) o.agrupa = conEstados(o.agrupa);

export const hace = iso => {
  const [a, m, d] = iso.split('-').map(Number), hoy = new Date();
  const dias = Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - new Date(a, m - 1, d)) / 864e5);
  if (dias < 1) return 'hoy';
  if (dias < 31) return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
  const mes = Math.round(dias / 30.4);
  if (mes < 12) return mes === 1 ? 'hace 1 mes' : `hace ${mes} meses`;
  const an = Math.floor(mes / 12);
  return an === 1 ? 'hace 1 año' : `hace ${an} años`;
};
export const fecha = iso => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); };
