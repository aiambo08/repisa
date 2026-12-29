// Biblioteca de muestra. Cada libro: medidas, aspecto, lectura y frases guardadas.
// Clásicos escritos en español y ya en dominio público, para no usar traducciones con derechos.
// Las frases son de las obras; fechas, páginas, valoraciones y notas son de ejemplo.
const L = (id, titulo, autor, cat, pags, alto, color, tinta, letra, leido, nota, apunte, frases, extra = {}) =>
  ({ id, titulo, autor, cat, pags, alto, color, tinta, letra, leido, nota, apunte, estado: extra.leyendo && !leido ? 'leyendo' : 'leido', frases: frases.map(([texto, pag, tema, guardada]) => ({ texto, pag, tema, guardada })), ...extra });

export const MUESTRA = [
  L('quijote', 'Don Quijote de la Mancha', 'Miguel de Cervantes', 'Novela', 1180, 2.42, '#d9452b', '#fbeedb', 'literata', '2024-08-20', 5,
    'Lo empecé por obligación y lo terminé riéndome en voz alta. La segunda parte es otro libro, mucho más triste.',
    [['La libertad, Sancho, es uno de los más preciosos dones que a los hombres dieron los cielos.', 984, 'Libertad', '2024-08-02'],
     ['El que lee mucho y anda mucho, ve mucho y sabe mucho.', 746, 'Lectura', '2024-07-18'],
     ['Cada uno es hijo de sus obras.', 52, 'Carácter', '2024-05-30'],
     ['Donde una puerta se cierra, otra se abre.', 188, 'Esperanza', '2024-06-11']]),
  L('fortunata', 'Fortunata y Jacinta', 'Benito Pérez Galdós', 'Novela', 1040, 2.02, '#eda7b1', '#5b1626', 'bodoni', '2025-02-11', 5,
    'Madrid entero cabe aquí dentro. Las conversaciones de café son lo mejor.',
    [['Por doquiera que el hombre vaya lleva consigo su novela.', 412, 'Vida', '2025-01-26']], { motivo: 'orgullo' }),
  L('trafalgar', 'Trafalgar', 'Benito Pérez Galdós', 'Novela', 240, 2.36, '#1f4e79', '#f3f1ea', 'anton', '2023-11-05', 4,
    'La batalla contada por un chico que solo quería ver barcos.',
    [['Por primera vez entonces percibí con completa claridad la idea de la patria.', 88, 'Patria', '2023-10-12']], { motivo: 'leguas' }),
  L('lazarillo', 'Lazarillo de Tormes', 'Anónimo', 'Novela', 176, 2.16, '#1d1d21', '#e8432e', 'anton', '2024-03-30', 5,
    'Se lee en una tarde y no ha envejecido nada. Releer el capítulo del escudero.',
    [['¡Cuántos debe de haber en el mundo que huyen de otros porque no se ven a sí mismos!', 18, 'Carácter', '2024-03-14']], { motivo: 'crimen' }),
  L('regenta', 'La Regenta', 'Leopoldo Alas «Clarín»', 'Novela', 1010, 2.28, '#7c1f31', '#f2d9c0', 'bodoni', '2026-01-19', 5,
    'La ciudad es el personaje principal, y todos los demás la temen.',
    [['La heroica ciudad dormía la siesta.', 11, 'Comienzos', '2025-12-08']], { motivo: 'dorian' }),
  L('pazos', 'Los pazos de Ulloa', 'Emilia Pardo Bazán', 'Novela', 448, 2.06, '#5d6d72', '#f1ede2', 'literata', '2025-10-31', 4,
    'La casa da más miedo que cualquier fantasma.',
    [['La aldea, cuando se cría uno en ella y no sale de allí jamás, envilece, empobrece y embrutece.', 32, 'Lugar', '2025-10-22']], { motivo: 'cumbres' }),
  L('niebla', 'Niebla', 'Miguel de Unamuno', 'Novela', 320, 2.12, '#a99bd3', '#2a1f4a', 'bodoni', null, 0,
    'Voy despacio, diez páginas cada noche. Dicen que el final lo cambia todo.',
    [['La vida es esto, la niebla. La vida es una nebulosa.', 31, 'Vida', '2026-12-03']], { motivo: 'swann', leyendo: 0.34 }),

  L('leyendas', 'Leyendas', 'Gustavo Adolfo Bécquer', 'Fantástica', 320, 2.1, '#2f6b4f', '#f0e6c8', 'anton', '2023-10-30', 5,
    '«El monte de las ánimas» de noche, no.',
    [['La noche de difuntos me despertó a no sé qué hora el doble de las campanas.', 97, 'Noche', '2023-10-25']], { motivo: 'dracula' }),
  L('quiroga', 'Cuentos de amor de locura y de muerte', 'Horacio Quiroga', 'Fantástica', 208, 1.92, '#e3a828', '#1d1d21', 'archivo', '2025-05-04', 4,
    'El del almohadón no se olvida. Tampoco se recomienda antes de dormir.',
    [['Su luna de miel fue un largo escalofrío.', 65, 'Amor', '2025-05-03']], { motivo: 'metamorfosis' }),
  L('estudiante', 'El estudiante de Salamanca', 'José de Espronceda', 'Fantástica', 144, 2.08, '#4f2d55', '#f0c987', 'bodoni', '2024-11-16', 4,
    'Leer en voz alta: los versos se van acortando hasta desaparecer.',
    [['Era más de media noche, antiguas historias cuentan, cuando, en sueño y en silencio lóbrego envuelta la tierra.', 9, 'Noche', '2024-11-09']], { motivo: 'frankenstein' }),
  L('azul', 'Azul', 'Rubén Darío', 'Fantástica', 192, 2.2, '#8ec3dc', '#17324a', 'literata', '2026-04-12', 4,
    'Cuentos que parecen poemas, y al revés.',
    [['El ideal flota en el azul; y para que los espíritus gocen de la luz suprema es preciso que asciendan.', 71, 'Creación', '2026-04-10']], { motivo: 'moby' }),
  L('tenorio', 'Don Juan Tenorio', 'José Zorrilla', 'Fantástica', 256, 2.3, '#a3161f', '#f6e9dc', 'anton', '2023-12-21', 4,
    'La escena del cementerio, mejor en el teatro que en el sillón.',
    [['¿No es cierto, ángel de amor, que en esta apartada orilla más pura la luna brilla y se respira mejor?', 138, 'Amor', '2023-12-15']], { motivo: 'alicia' }),
  L('lucanor', 'El conde Lucanor', 'Don Juan Manuel', 'Fantástica', 336, 2.24, '#167a82', '#f7dfa3', 'archivo', '2026-08-15', 4,
    'Cuentos cortos con consejo al final. El del rey y los burladores ya me lo sabía sin saberlo.',
    [['No aventures mucho la tu riqueza por consejo del que ha gran pobreza.', 97, 'Consejo', '2026-08-09']], { motivo: 'guerra' }),

  L('oraculo', 'Oráculo manual y arte de prudencia', 'Baltasar Gracián', 'Filosofía', 256, 1.96, '#ece3d0', '#a63a22', 'literata', '2026-05-02', 5,
    'No es un libro para terminar. Dejarlo cerca y abrirlo por cualquier sitio.',
    [['Lo bueno, si breve, dos veces bueno.', 82, 'Escritura', '2026-04-21'],
     ['Todo lo dora un buen fin.', 61, 'Tiempo', '2026-04-18']], { motivo: 'meditaciones' }),
  L('moradas', 'Las moradas', 'Teresa de Jesús', 'Filosofía', 312, 2.18, '#c96a2c', '#fdf0dc', 'bodoni', '2025-08-27', 4,
    'Una casa por dentro, habitación por habitación. Escribe como habla.',
    [['No está la cosa en pensar mucho, sino en amar mucho.', 63, 'Amor', '2025-07-13']], { motivo: 'ensayos' }),
  L('sentimiento', 'Del sentimiento trágico de la vida', 'Miguel de Unamuno', 'Filosofía', 432, 2.14, '#f0c531', '#1d1d21', 'anton', '2024-05-19', 3,
    'Me perdí la mitad. La otra mitad la tengo subrayada.',
    [['El hombre es un fin, no un medio.', 29, 'Dignidad', '2024-05-06']], { motivo: 'zaratustra' }),
  L('criticon', 'El Criticón', 'Baltasar Gracián', 'Filosofía', 880, 2.38, '#245b46', '#ead9ae', 'literata', null, 0,
    'Sin prisa. Cada página tiene tres frases para guardar.',
    [['Visto un león, están vistos todos, y vista una oveja, todas; pero visto un hombre, no está visto sino uno.', 232, 'Carácter', '2026-11-20']], { motivo: 'seneca', leyendo: 0.61 }),

  L('ovejuna', 'Fuente Ovejuna', 'Lope de Vega', 'Poesía y teatro', 208, 2.04, '#2a4fa3', '#f4e8cf', 'archivo', '2023-09-14', 4,
    'Un pueblo entero que contesta lo mismo. Pone los pelos de punta.',
    [['¿Quién mató al comendador? Fuente Ovejuna, señor.', 142, 'Justicia', '2023-09-02']], { motivo: 'etica' }),
  L('coplas', 'Coplas por la muerte de su padre', 'Jorge Manrique', 'Poesía y teatro', 128, 1.9, '#1d1d21', '#e3a828', 'bodoni', '2024-01-08', 5,
    'Breve. No sobra ni una sílaba.',
    [['Nuestras vidas son los ríos que van a dar en la mar, que es el morir.', 35, 'Tiempo', '2024-01-07']], { motivo: 'walden' }),
  L('machado', 'Campos de Castilla', 'Antonio Machado', 'Poesía y teatro', 240, 1.98, '#b9793a', '#fff3dc', 'literata', '2026-06-21', 5,
    'Leído en el tren a Soria, con el paisaje delante.',
    [['Caminante, no hay camino, se hace camino al andar.', 158, 'Camino', '2026-06-20']]),
  L('becquer', 'Rimas', 'Gustavo Adolfo Bécquer', 'Poesía y teatro', 160, 2.0, '#3a3f78', '#f5cfc6', 'bodoni', '2023-06-10', 4,
    'Media docena de versos que ya sabía de memoria sin haberlos leído.',
    [['¿Qué es poesía? ¿Y tú me lo preguntas? Poesía... eres tú.', 71, 'Amor', '2023-06-04']]),
  L('lorca', 'Romancero gitano', 'Federico García Lorca', 'Poesía y teatro', 160, 2.1, '#3d8b57', '#f7f3e3', 'anton', '2025-06-24', 5,
    'Leer en voz alta. En silencio se pierde la mitad.',
    [['Verde que te quiero verde. Verde viento. Verdes ramas.', 54, 'Deseo', '2025-06-20']]),
  L('marti', 'Versos sencillos', 'José Martí', 'Poesía y teatro', 176, 2.26, '#9fb053', '#22301a', 'archivo', '2026-09-28', 4,
    'Para los días en que todo parece complicado.',
    [['Yo soy un hombre sincero de donde crece la palma.', 19, 'Identidad', '2026-09-12']], { motivo: 'darwin' }),
  L('sueno', 'La vida es sueño', 'Calderón de la Barca', 'Poesía y teatro', 208, 1.94, '#e88a74', '#3a1420', 'bodoni', '2024-10-02', 4,
    'Segismundo merece una puesta en escena que todavía no he visto.',
    [['Que toda la vida es sueño, y los sueños, sueños son.', 143, 'Tiempo', '2024-10-01']]),

  L('larra', 'Artículos', 'Mariano José de Larra', 'Ensayo', 352, 2.12, '#7fa6a0', '#16302f', 'literata', '2025-04-18', 5,
    'Dos siglos después, «Vuelva usted mañana» sigue siendo una crónica de ayer.',
    [['Gran persona debió de ser el primero que llamó pecado mortal a la pereza.', 235, 'Humor', '2025-04-02']], { motivo: 'karenina' }),
  L('filotea', 'Respuesta a sor Filotea', 'Sor Juana Inés de la Cruz', 'Ensayo', 144, 1.96, '#ef7f2f', '#fff6e6', 'archivo', '2026-10-05', 5,
    'Regalar este libro. Ya van tres veces.',
    [['Si Aristóteles hubiera guisado, mucho más hubiera escrito.', 48, 'Lectura', '2026-10-04']], { motivo: 'woolf' }),
  L('facundo', 'Facundo', 'Domingo Faustino Sarmiento', 'Ensayo', 400, 2.32, '#d8c9a3', '#2d4a3a', 'archivo', '2024-06-30', 3,
    'La llanura descrita por alguien que casi no la había pisado.',
    [['¡Sombra terrible de Facundo, voy a evocarte!', 21, 'Comienzos', '2024-06-29']], { motivo: 'whitman' }),
];

// Libros de ejemplo que ya no se enseñan. Solo vuelven si alguien escribió en ellos o les puso una portada, para no perder nada.
export const RETIRADOS = Object.fromEntries([
  ['orgullo', 'Orgullo y prejuicio', 'Jane Austen', 'Novela', 416, 2.02, '#eda7b1', '#5b1626', 'bodoni'],
  ['moby', 'Moby Dick', 'Herman Melville', 'Novela', 720, 2.36, '#1f4e79', '#f3f1ea', 'anton'],
  ['crimen', 'Crimen y castigo', 'Fiódor Dostoievski', 'Novela', 688, 2.16, '#1d1d21', '#e8432e', 'anton'],
  ['karenina', 'Anna Karénina', 'Lev Tolstói', 'Novela', 1010, 2.28, '#7c1f31', '#f2d9c0', 'bodoni'],
  ['cumbres', 'Cumbres borrascosas', 'Emily Brontë', 'Novela', 448, 2.06, '#5d6d72', '#f1ede2', 'literata'],
  ['swann', 'Por el camino de Swann', 'Marcel Proust', 'Novela', 560, 2.12, '#a99bd3', '#2a1f4a', 'bodoni'],
  ['frankenstein', 'Frankenstein', 'Mary Shelley', 'Fantástica', 320, 2.1, '#2f6b4f', '#f0e6c8', 'anton'],
  ['metamorfosis', 'La metamorfosis', 'Franz Kafka', 'Fantástica', 144, 1.92, '#e3a828', '#1d1d21', 'archivo'],
  ['dorian', 'El retrato de Dorian Gray', 'Oscar Wilde', 'Fantástica', 304, 2.08, '#4f2d55', '#f0c987', 'bodoni'],
  ['alicia', 'Alicia en el país de las maravillas', 'Lewis Carroll', 'Fantástica', 192, 2.2, '#8ec3dc', '#17324a', 'literata'],
  ['dracula', 'Drácula', 'Bram Stoker', 'Fantástica', 520, 2.3, '#a3161f', '#f6e9dc', 'anton'],
  ['leguas', 'Veinte mil leguas de viaje submarino', 'Julio Verne', 'Fantástica', 480, 2.24, '#167a82', '#f7dfa3', 'archivo'],
  ['meditaciones', 'Meditaciones', 'Marco Aurelio', 'Filosofía', 256, 1.96, '#ece3d0', '#a63a22', 'literata'],
  ['seneca', 'Cartas a Lucilio', 'Séneca', 'Filosofía', 592, 2.18, '#c96a2c', '#fdf0dc', 'bodoni'],
  ['zaratustra', 'Así habló Zaratustra', 'Friedrich Nietzsche', 'Filosofía', 432, 2.14, '#f0c531', '#1d1d21', 'anton'],
  ['ensayos', 'Ensayos', 'Michel de Montaigne', 'Filosofía', 1240, 2.38, '#245b46', '#ead9ae', 'literata'],
  ['etica', 'Ética a Nicómaco', 'Aristóteles', 'Filosofía', 368, 2.04, '#2a4fa3', '#f4e8cf', 'archivo'],
  ['guerra', 'El arte de la guerra', 'Sun Tzu', 'Filosofía', 128, 1.9, '#1d1d21', '#e3a828', 'bodoni'],
  ['whitman', 'Hojas de hierba', 'Walt Whitman', 'Poesía y teatro', 640, 2.26, '#9fb053', '#22301a', 'archivo'],
  ['walden', 'Walden', 'Henry David Thoreau', 'Ensayo', 352, 2.12, '#7fa6a0', '#16302f', 'literata'],
  ['woolf', 'Una habitación propia', 'Virginia Woolf', 'Ensayo', 176, 1.96, '#ef7f2f', '#fff6e6', 'archivo'],
  ['darwin', 'El origen de las especies', 'Charles Darwin', 'Ensayo', 640, 2.32, '#d8c9a3', '#2d4a3a', 'archivo'],
].map(([id, ...d]) => [id, () => L(id, ...d, null, 0, '', [], { estado: 'leido' })]));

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
