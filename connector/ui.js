// The app on someone's phone. They talk, and read. There is nothing to fill in.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WORDS = {
  en: { today: 'Today', talk: 'Talk', hello: 'Hello', tap: 'Tap and talk', stop: 'Done', listening: 'Listening', discard: 'Throw away', sending: 'Listening to what you said…', sorting: 'Sorting it out…', slow: 'Your words are safe. Sorting is taking longer than usual.', failed: 'Your words are safe, but I could not sort them.', again: 'Try again', saved: 'Saved', nothing: 'There was nothing new to save.', undo: 'Undo', undone: 'Undone. Nothing from that is saved.', corrected: 'Corrected', thinking: 'Asking the experts…', close: 'Close', nowords: 'I could not hear any words. Please try again.', offline: 'There is no connection. Your recording is still here.', notsent: 'That did not send. Your recording is still here.', nomic: 'The microphone is blocked. Allow it for this site in your browser settings.', none: 'Nothing recorded yet today.', coming: 'Coming up', arrive: 'arrive by', order: 'To order', ordered: 'Ordered', remove: 'Remove', by: 'from', only: 'parents only', yourweek: 'Your weekly summary', urgent: 'This may be an emergency. If it is happening now, call 911.', out: 'You are signed out. Open your private link again.', old: 'Not connected. This may be out of date.',
    allergies: 'Allergies', noallergies: 'No allergies', inout: 'In and out', in: 'In', outw: 'Out', meals: ['meal', 'meals'], oz: 'oz to drink', poops: ['poop', 'poops'], pees: ['pee', 'pees'], lastpoop: 'Last poop', potty: 'Potty training', toilet: 'in the toilet', accidents: ['accident', 'accidents'], school: 'From school', moods: 'Feelings', miles: 'Milestones', milesby: 'Most children do these by', years: 'years', months: 'months', month: 'month', tapmile: 'Tap one to mark it: once for working on it, twice for doing it.', marked: 'marked as doing it', earlier: 'Earlier list', play: 'Play together', playbig: 'Things to do together', stories: 'Story times', mind: 'Good to know now', growth: 'Growth', care: 'Care and vaccines', due: 'Due', wasdue: 'Was due', lastdone: 'last done', norecord: 'no date recorded', about: 'Details', latest: 'Latest', lookafter: 'Look after', sayPet: (n) => `${n} had a bath today`, how: 'How we do things', food: 'Food for today', likes: 'Likes and dislikes', health: 'Health points', busy: 'Naps and busy times', recent: 'Sleep, health and routine', week: 'Everything this week', focus: 'Focus this week', full: 'See everything', trysay: 'Try saying', lb: 'Weight in pounds', inch: 'Length in inches', experts: 'Your experts', ask: 'Ask anything, or say what happened.', based: 'What this is based on', nostory: 'No story times fit in the next week.', yest: 'yesterday', doing: 'doing it', working: 'working on it', notyet: 'not yet',
    sayFood: (n) => `${n} ate half his lunch and drank 5 ounces`, sayPotty: (n) => `${n} peed in the toilet, and had one accident`, saySchool: (n) => `The teacher said ${n} shared his toys today`, sayMood: (n) => `${n} had a meltdown at pickup, and a hug helped`, sayMile: (n) => `${n} waved bye-bye today`, chat: 'Chat', ourday: 'Our day', advice: 'Advice', kinds: { feeling: 'Feelings right now', skill: 'Skill this week', play: 'Play', game: 'Five-minute game', cuddle: 'Cuddle time', care: 'A little care', story: 'Story time today' }, soonup: 'The three things for today will be here in a minute.', nextstory: 'Next story time', otherstory: 'Also today', plan: 'The day', soFar: 'So far today', eat: 'What to make', remember: 'Remember', practicing: 'Practicing now', know: 'Good to know', gotit: 'Got it', gotlist: 'Got in the last day', putback: 'Put back', nextcare: 'Next due', more: 'More about', wefocus: 'Our focus', checkin: { day: 'How were the kids today, and how are you feeling?', week: 'How were the kids this week, and how are you feeling?', nanny: 'How did today go? Tell me everything at once.' }, checkhint: 'Tap the microphone and just talk.', sofar: 'Today so far', hints: { title: 'You could mention', story: 'Did you go to story time? How was it?', card: (t) => `Did you try “${t}”?`, food: 'What did they eat and drink?', potty: 'Any pees or poops? Any accidents?', poop: 'Any poops?', mood: 'Any big feelings? What helped?', walk: 'How were the walks?', buy: 'Is anything running out?' }, askany: 'Ask anything. You can go back and forth.', vaccines: 'Vaccines and care', menu: 'Menu', back: 'Back', weekplan: 'This week', sizes: 'Height and weight', weight: 'Weight', games: 'Game ideas', meals2: 'Meal ideas', record: 'Food, drinks and diapers', house: 'Household', free: 'Nothing planned', noorder: 'The list is empty.', shop: 'Shopping', shophint: 'Tap the microphone and say what you need.', lists: { groceries: 'Groceries', baby: 'Baby things', cook: 'For the cook', home: 'Everything else' }, hintShop: ['What groceries are running low?', 'Diapers, wipes or formula?', 'What does the cook need?'], nocoming: 'Nothing coming up.', nomeals: 'New ideas come every morning.', asks: ['He won’t sit on the toilet. What should I do next?', 'What can I play with him for ten minutes?', 'He grabbed his brother’s toy and is screaming. Help.'] },
  es: { today: 'Hoy', talk: 'Hablar', hello: 'Hola', tap: 'Toca y habla', stop: 'Listo', listening: 'Escuchando', discard: 'Descartar', sending: 'Escuchando lo que dijiste…', sorting: 'Organizando…', slow: 'Tus palabras están guardadas. Está tardando más de lo normal.', failed: 'Tus palabras están guardadas, pero no pude organizarlas.', again: 'Intentar otra vez', saved: 'Guardado', nothing: 'No había nada nuevo que guardar.', undo: 'Deshacer', undone: 'Deshecho. No se guardó nada de eso.', corrected: 'Corregido', thinking: 'Consultando a los expertos…', close: 'Cerrar', nowords: 'No escuché ninguna palabra. Inténtalo otra vez.', offline: 'No hay conexión. Tu grabación sigue aquí.', notsent: 'No se pudo enviar. Tu grabación sigue aquí.', nomic: 'El micrófono está bloqueado. Permítelo para este sitio en los ajustes del navegador.', none: 'Todavía no hay nada registrado hoy.', coming: 'Próximamente', arrive: 'llegar a las', order: 'Por comprar', ordered: 'Pedido', remove: 'Quitar', by: 'de', only: 'solo padres', yourweek: 'Tu resumen semanal', urgent: 'Puede ser una emergencia. Si está pasando ahora, llama al 911.', out: 'Tu sesión se cerró. Abre tu enlace privado otra vez.', old: 'Sin conexión. Esto puede no estar al día.',
    allergies: 'Alergias', noallergies: 'Sin alergias', inout: 'Comida y pañal', in: 'Entra', outw: 'Sale', meals: ['comida', 'comidas'], oz: 'oz de bebida', poops: ['popó', 'popós'], pees: ['pipí', 'pipís'], lastpoop: 'Último popó', potty: 'Dejar el pañal', toilet: 'en el baño', accidents: ['accidente', 'accidentes'], school: 'De la escuela', moods: 'Emociones', miles: 'Desarrollo', milesby: 'La mayoría lo hace a los', years: 'años', months: 'meses', month: 'mes', tapmile: 'Toca uno para marcarlo: una vez si está practicando, dos si ya lo hace.', marked: 'marcados como ya lo hace', earlier: 'Lista anterior', play: 'Para jugar', playbig: 'Para hacer juntos', stories: 'Hora de cuentos', mind: 'Bueno saber ahora', growth: 'Crecimiento', care: 'Cuidados y vacunas', due: 'Toca', wasdue: 'Tocaba', lastdone: 'última vez', norecord: 'sin fecha registrada', about: 'Datos', latest: 'Lo último', lookafter: 'Cuidado', sayPet: (n) => `Hoy bañamos a ${n}`, how: 'Cómo hacemos las cosas', food: 'Comida de hoy', likes: 'Gustos', health: 'Puntos de salud', busy: 'Siestas y horarios', recent: 'Sueño, salud y rutina', week: 'Todo esta semana', focus: 'Enfoque de la semana', full: 'Ver todo', trysay: 'Prueba decir', lb: 'Peso en libras', inch: 'Estatura en pulgadas', experts: 'Tus expertos', ask: 'Pregunta lo que quieras o cuenta qué pasó.', based: 'En qué se basa', nostory: 'No hay hora de cuentos que quede bien esta semana.', yest: 'ayer', doing: 'ya lo hace', working: 'practicando', notyet: 'todavía no',
    sayFood: (n) => `${n} comió la mitad del almuerzo y tomó 5 onzas`, sayPotty: (n) => `${n} hizo pipí en el baño y tuvo un accidente`, saySchool: (n) => `La maestra dijo que ${n} compartió sus juguetes`, sayMood: (n) => `${n} hizo un berrinche a la salida y un abrazo ayudó`, sayMile: (n) => `${n} dijo adiós con la mano hoy`, chat: 'Chat', ourday: 'Nuestro día', advice: 'Consejos', kinds: { feeling: 'Emociones de estos días', skill: 'Habilidad de la semana', play: 'Para jugar', game: 'Juego de cinco minutos', cuddle: 'Hora de mimos', care: 'Un poco de cuidado', story: 'Hora de cuentos hoy' }, soonup: 'Las tres cosas de hoy estarán aquí en un minuto.', nextstory: 'La próxima hora de cuentos', otherstory: 'También hoy', plan: 'El día', soFar: 'Hoy hasta ahora', eat: 'Qué preparar', remember: 'Recuerda', practicing: 'Está practicando', know: 'Bueno saber', gotit: 'Listo', gotlist: 'Conseguido en el último día', putback: 'Regresar', nextcare: 'Lo próximo', more: 'Más sobre', wefocus: 'Nuestro enfoque', checkin: { day: '¿Cómo estuvieron los niños hoy y cómo te sientes tú?', week: '¿Cómo estuvieron los niños esta semana y cómo te sientes tú?', nanny: '¿Cómo les fue hoy? Cuéntame todo de una vez.' }, checkhint: 'Toca el micrófono y habla.', sofar: 'Hoy hasta ahora', hints: { title: 'Puedes contar', story: '¿Fueron a la hora de cuentos? ¿Qué tal?', card: (t) => `¿Probaste “${t}”?`, food: '¿Qué comieron y tomaron?', potty: '¿Hubo pipí o popó? ¿Algún accidente?', poop: '¿Hubo popó?', mood: '¿Hubo emociones fuertes? ¿Qué ayudó?', walk: '¿Cómo estuvieron los paseos?', buy: '¿Se está acabando algo?' }, askany: 'Pregunta lo que quieras. Podemos seguir conversando.', vaccines: 'Vacunas y cuidados', menu: 'Menú', back: 'Atrás', weekplan: 'Esta semana', sizes: 'Estatura y peso', weight: 'Peso', games: 'Ideas para jugar', meals2: 'Ideas de comida', record: 'Comida, bebida y pañales', house: 'La casa', free: 'Nada planeado', noorder: 'La lista está vacía.', shop: 'Compras', shophint: 'Toca el micrófono y di lo que falta.', lists: { groceries: 'Comida', baby: 'Cosas de los niños', cook: 'Para la cocinera', home: 'Todo lo demás' }, hintShop: ['¿Qué comida se está acabando?', '¿Pañales, toallitas o fórmula?', '¿Qué necesita la cocinera?'], nocoming: 'No hay nada próximo.', nomeals: 'Cada mañana hay ideas nuevas.', asks: ['No quiere sentarse en el baño. ¿Qué hago ahora?', '¿A qué puedo jugar con él diez minutos?', 'Le quitó el juguete a su hermano y está gritando. Ayuda.'] },
};
const TOPICS_ES = { Food: 'Comida', Drinks: 'Bebida', Poop: 'Popó', 'Pee and potty': 'Pipí y baño', Sleep: 'Sueño', 'Story time': 'Hora de cuentos', Mood: 'Emociones', Play: 'Juego', School: 'Escuela', Health: 'Salud', 'New skill': 'Nueva habilidad', Milestone: 'Desarrollo', 'Likes and dislikes': 'Gustos', Routine: 'Rutina', Other: 'Otro', Growth: 'Crecimiento', Focus: 'Enfoque', Instruction: 'Instrucción', 'To order': 'Por comprar', Ordered: 'Pedido', 'List changed': 'Lista cambiada', 'Coming up': 'Próximamente', 'Pet care': 'Cuidado', Weekly: 'Resumen semanal', Reminder: 'Recordatorio', None: 'nada', 'A few bites': 'unos bocados', 'About half': 'la mitad', Most: 'casi todo', All: 'todo', hard: 'duro', soft: 'blando', loose: 'suelto', toilet: 'baño', accident: 'accidente', diaper: 'pañal', 'doing it': 'ya lo hace', 'working on it': 'practicando', 'not yet': 'todavía no', Breakfast: 'Desayuno', Snack: 'Merienda', Lunch: 'Almuerzo', Dinner: 'Cena', Bedtime: 'Antes de dormir' };
const ICON = Object.fromEntries(Object.entries({
  today: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', talk: 'M4 5h16v11H10l-5 4v-4H4z', inout: 'M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 7h3zM17 3v18', potty: 'M6 4v8h12a6 6 0 0 1-6 6H9a5 5 0 0 1-3-6M9 18l-1 3h7l-1-3', school: 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5M21 9v5', moods: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', miles: 'M5 21V4M5 5h12l-2 4 2 4H5', play: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.300 9.300l6.100-.7z', stories: 'M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13', mind: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 2h6s0-1 1-2a6 6 0 0 0-4-10z', growth: 'M4 20h16M6 16l4-5 3 3 6-8M19 6h-4M19 6v4', how: 'M5 4h14v16H5zM9 9h6M9 13h6', coming: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', order: 'M4 5h2l2 10h9l2-7H7M9 19h.01M16 19h.01', care: 'M12 20c-4 0-6-1.500-6-3.500S9 12 12 12s6 2.500 6 4.500S16 20 12 20zM5 12a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM19 12a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM9.500 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM14.500 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4z', recent: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', kid: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500', experts: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4a3.500 3.500 0 0 1 0 7M18 14c2 1 3 3 3 6',
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`]));
let state, version = '', tab = '', part = 'day', menu = '', sent = '', open = '', W = WORDS.en, spanish = false;
const word = (s) => (spanish && TOPICS_ES[s]) || s;
const locale = () => (spanish ? 'es-US' : 'en-US');
const clock = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
const day = (iso, o = { weekday: 'long', month: 'short', day: 'numeric' }) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(locale(), o);
const all = () => [...state.children, ...state.pets];
const kid = (id) => all().find((c) => c.id === id);
const COLORS = ['olive', 'blue', 'clay', 'plum'];
const color = (c) => (COLORS.includes(c.color) ? c.color : c.pet ? 'clay' : COLORS[state.children.indexOf(c) % 2]);
const age = (s) => (spanish ? s.replace(/years/, 'años').replace(/year/, 'año').replace(/months/, 'meses').replace(/month/, 'mes').replace(/ and /, ' y ') : s);
const by = (n) => (n >= 24 && n % 12 === 0 ? `${n / 12} ${W.years}` : `${n} ${W.months}`);
const stamp = (iso) => (iso.startsWith(state.today) ? clock(iso) : `${day(iso, { weekday: 'short', month: 'short', day: 'numeric' })}, ${clock(iso)}`);
const box = (id, title, body, cls = '') => (body ? `<section class="box ${cls}" id="s-${id.replace(/^.*:/, '')}"><h2>${ICON[id.replace(/^.*:/, '')] || ''}${title}</h2>${body}</section>` : '');
const lines = (list, draw) => (list?.length ? `<ul>${list.map((x) => `<li>${draw(x)}</li>`).join('')}</ul>` : '');
const say = (text) => `<p class="say">${W.trysay} <q>${esc(text)}</q></p>`;
const facts = (u) => [u.amount && word(u.amount).toLowerCase(), u.oz && `${u.oz} oz`, u.stool && word(u.stool), u.where && word(u.where), u.times > 1 && `×${u.times}`, u.status && word(u.status)].filter(Boolean).join(', ');
const entry = (u, opts = {}) => `<div class="row"><div class="grow">${opts.topic === false ? '' : `<b>${esc(word(u.topic))}</b> `}<span class="m">${stamp(u.when)}</span><br>${esc(u.text)}${facts(u) ? ` <span class="m">(${esc(facts(u))})</span>` : ''}<br><span class="m">${W.by} ${esc(u.by)}${u.private ? `, ${W.only}` : ''}</span></div>${u.mine && opts.remove ? `<button class="x" data-do="delete" data-id="${u.id}" aria-label="${W.remove}: ${esc(u.text)}">×</button>` : ''}</div>`;
const fold = (id, title, body) => (body ? `<details data-id="${id}"${open.includes(`|${id}|`) ? ' open' : ''}><summary>${title}</summary>${body}</details>` : '');
const from = (x) => (x.expert ? (x.url ? `<a class="by" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.expert)} ↗</a>` : `<span class="by">${esc(x.expert)}</span>`) : '');
const when = (x) => `${day(x.start)}, ${clock(x.start)}${x.arrive_by ? `, ${W.arrive} ${clock(`2000-01-01T${x.arrive_by}`)}` : ''}`;
const soon = (list, names) => lines(list, (x) => `<b>${esc(names ? `${x.children.map((id) => kid(id)?.name).join(', ')}: ${x.what}` : x.what)}</b><br>${when(x)}${x.where ? `<br><span class="m">${esc(x.where)}</span>` : ''}${x.private ? `<br><span class="m">${W.only}</span>` : ''}`);
const many = (n, w) => (Array.isArray(w) ? w[n === 1 ? 0 : 1] : w);
const num = (n, label, cls = '') => `<div class="num ${cls}"><b>${n}</b>${many(n, label)}</div>`;
const inOut = (d) => `<div class="nums">${num(d.meals, W.meals)}${num(d.oz, W.oz)}${num(d.poops, W.poops)}${num(d.pees, W.pees)}</div>`;
const lastPoop = (c) => (c.last_poop ? `<p class="m">${W.lastpoop}: ${stamp(c.last_poop.when)}${c.last_poop.stool ? `, ${word(c.last_poop.stool)}` : ''}</p>` : '');
const training = (c) => c.months >= 18 && c.months < 60;

// The three things for today. A story time that fits always comes first.
function threeThings(c) {
  if (!c.page) return `<section class="box"><p class="m">${W.soonup}</p></section>`;
  const [story, ...others] = c.stories_today || [], next = !c.pet && c.months < 18 && !story && c.stories[0];
  const cards = [
    ...(story ? [{ kind: 'story', title: `${clock(story.start)}, ${story.library}`, text: story.title, extra: others.map((s) => `${clock(s.start)}, ${s.library}`).join('; ') }] : []),
    ...c.page.cards,
  ].slice(0, 3);
  return `${c.focus ? `<p class="focus">${W.wefocus}: <b>${esc(c.focus)}</b></p>` : ''}${cards.map((x) => `<section class="box card"><p class="lab">${W.kinds[x.kind]}</p><h2>${esc(x.title)}</h2><p>${esc(x.text)}</p>${x.extra ? `<p class="m">${W.otherstory}: ${esc(x.extra)}</p>` : ''}${from(x)}</section>`).join('')}${next ? `<p class="next m">${W.nextstory}: ${day(next.start, { weekday: 'long' })}, ${clock(next.start)}, ${esc(next.library)}</p>` : ''}`;
}
const head = (c) => `<div class="who"><span class="face">${esc(c.name[0])}</span><div class="grow"><h1>${esc(c.name)}</h1><p class="m">${day(state.today)}${c.allergies?.length ? ` <span class="tag hot">${W.allergies}: ${esc(c.allergies.join(', '))}</span>` : ''}</p></div>${burger()}</div>`;
const burger = () => `<button id="burger" data-menu="menu" aria-label="${W.menu}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`;
// The next seven days: school and naps once at the top, then what is on each day.
function weekPlan(c) {
  const days = Array.from({ length: 7 }, (_, n) => new Date(Date.parse(`${state.today}T12:00Z`) + n * 864e5).toISOString().slice(0, 10));
  const on = (d) => [...state.coming.filter((x) => x.children.includes(c.id)).map((x) => ({ at: x.start, what: x.what, where: x.where })), ...(c.stories || []).map((x) => ({ at: x.start, what: x.title, where: x.library }))].filter((x) => x.at.startsWith(d)).sort((a, b) => a.at.localeCompare(b.at));
  const hour = (t) => clock(`2000-01-01T${t}`);
  return `${lines(c.busy, (b) => `<b>${esc(b.what)}</b> <span class="m">${hour(b.from)} – ${hour(b.to)}</span>`)}${days.map((d) => { const list = on(d); return `<h3>${d === state.today ? W.today : day(d)}</h3>${lines(list, (x) => `<b>${clock(x.at)}</b> ${esc(x.what)}${x.where ? `<br><span class="m">${esc(x.where)}</span>` : ''}`) || `<p class="m">${W.free}</p>`}`; }).join('')}`;
}
const gameList = (c) => lines(c.ideas, (x) => `<b>${esc(x.title)}</b><br>${esc(x.text)}`);

function pottyBox(c) {
  const most = Math.max(4, ...c.days.map((d) => d.toilet + d.accidents)), d = c.days.at(-1), any = c.days.some((x) => x.toilet || x.accidents);
  const h = (n) => Math.round((n / most) * 78);
  return `${any ? `<div class="nums">${num(d.toilet, W.toilet, 'good')}${num(d.accidents, W.accidents, 'oops')}</div><div class="week" role="img" aria-label="${c.days.map((x) => `${day(x.date)}: ${x.toilet} ${W.toilet}, ${x.accidents} ${many(x.accidents, W.accidents)}`).join('. ')}">${c.days.map((x) => `<div><div class="bar">${x.toilet ? `<i class="ok" style="height:${h(x.toilet)}px"></i>` : ''}${x.accidents ? `<i class="no" style="height:${h(x.accidents)}px"></i>` : ''}${x.toilet || x.accidents ? '' : '<i class="zero"></i>'}</div>${day(x.date, { weekday: 'narrow' })}</div>`).join('')}</div><div class="key"><span><i style="background:var(--good)"></i>${W.toilet}</span><span><i style="background:var(--oops)"></i>${W.accidents[1]}</span></div>` : ''}${lines(c.potty.slice(0, 4), (u) => entry(u, { topic: false, remove: true }))}${tips(c, 'potty')}${say(W.sayPotty(c.name))}`;
}
const tips = (c, ...kinds) => lines(c.tips.filter((t) => kinds.includes(t.kind)), (t) => `<b>${esc(t.title)}</b><br>${esc(t.text)}<br>${from(t)}`);
function milesBox(c) {
  const ages = [...new Set(c.milestones.map((m) => m.by_months))];
  const row = (m) => { const now = m.status === 'doing it' ? 'doing' : m.status === 'working on it' ? 'working' : m.status === 'not yet' ? 'notyet' : ''; return `<button class="mile ${now}" data-do="mile" data-id="${m.id}" data-child="${c.id}" data-now="${m.status}"><span class="dot" aria-hidden="true">${now === 'doing' ? '✓' : ''}</span><span>${esc(m.text)}<span class="m"> ${now ? `· ${W[now]}` : ''}</span></span></button>`; };
  return ages.map((a, i) => {
    const list = c.milestones.filter((m) => m.by_months === a), done = list.filter((m) => m.status === 'doing it').length;
    const body = `${done ? `<div class="meter"><i style="width:${(done / list.length) * 100}%"></i></div>` : ''}${list.map(row).join('')}`;
    return i ? fold(`${c.id}m${a}`, `${W.earlier}: ${by(a)}${done ? ` (${done}/${list.length})` : ''}`, body) : `<p class="m">${W.milesby} ${by(a)}.${done ? ` ${done}/${list.length} ${W.marked}.` : ''}</p>${body}<p class="m">${W.tapmile}</p>`;
  }).join('') + lines(c.skills, (u) => entry(u, { topic: false, remove: true })) + `<p><a class="by" href="https://www.cdc.gov/act-early/milestones/" target="_blank" rel="noopener noreferrer">CDC ↗</a></p>` + say(W.sayMile(c.name));
}
// A plain line for each measurement. The numbers at the end are the newest.
function chart(points, field, title) {
  const p = points.filter((x) => x[field]).map((x) => [Date.parse(x.date), x[field]]);
  if (p.length < 2) return '';
  const [x0, x1] = [p[0][0], p.at(-1)[0]], ys = p.map((x) => x[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  const X = (v) => 6 + ((v - x0) / (x1 - x0)) * 268, Y = (v) => 96 - ((v - lo) / (hi - lo || 1)) * 78;
  const last = p.at(-1), text = field === 'weight_lb' ? pounds(last[1]) : `${last[1]} in`;
  const date = (v) => new Date(v + 432e5).toLocaleDateString(locale(), { month: 'short', year: 'numeric' });
  return `<h3>${title}: ${text} <span class="m">${day(points.findLast((x) => x[field]).date, { month: 'short', day: 'numeric', year: 'numeric' })}</span></h3><svg class="chart" viewBox="0 0 300 118" role="img" aria-label="${title}: ${text}"><path d="M6 100H280" stroke="var(--line)"/><polyline points="${p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--kid)" stroke-width="2.5" stroke-linejoin="round"/>${p.map(([a, b]) => `<circle cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="2.6" fill="var(--kid)"/>`).join('')}<text x="6" y="115">${date(x0)}</text><text x="280" y="115" text-anchor="end">${date(x1)}</text></svg>`;
}
const pounds = (n) => `${Math.floor(n + 0.03)} lb ${Math.round((n % 1) * 16) % 16} oz`;
const history = (c) => lines(c.growth.toReversed(), (g) => `<b>${day(g.date, { month: 'short', day: 'numeric', year: 'numeric' })}</b><br>${[g.weight_lb && pounds(g.weight_lb), g.height_in && `${g.height_in} in`].filter(Boolean).join(', ')}`);
function childParts(c) {
  const now = c.updates.filter((u) => u.when.startsWith(state.today) && ['Food', 'Drinks', 'Poop', 'Pee and potty'].includes(u.topic));
  const parts = {
    inout: [W.inout, `${inOut(c.days.at(-1))}${lastPoop(c)}${lines(now, (u) => entry(u, { remove: true }))}${c.plan?.meals.length ? `<h3>${W.food}</h3>${lines(c.plan.meals, (m) => `<b>${esc(m.meal ? `${word(m.meal)}: ${m.name}` : m.name)}</b><br>${esc(m.how)}`)}` : ''}${tips(c, 'food')}${say(W.sayFood(c.name))}`],
    potty: training(c) && [W.potty, pottyBox(c)],
    school: (c.school.length || c.busy.some((b) => /school|care/i.test(b.what) && b.to >= '12:00')) && [W.school, `${lines(c.school, (u) => entry(u, { topic: false, remove: true }))}${say(W.saySchool(c.name))}`],
    moods: c.months >= 12 && [W.moods, `${lines(c.moods, (u) => entry(u, { topic: false, remove: true }))}${tips(c, 'feelings')}${say(W.sayMood(c.name))}`],
    miles: [W.miles, milesBox(c)],
    play: [c.months < 24 ? W.play : W.playbig, tips(c, 'play') + (c.plan ? `<h3>${W.focus}</h3><p>${esc(c.plan.focus)}</p>${lines(c.plan.activities, (a) => `<b>${esc(a.name)}</b><br>${esc(a.how)}`)}` : '')],
    stories: [W.stories, lines(c.stories, (s) => `<b>${esc(s.title)}</b><br>${esc(s.library)}<br>${day(s.start)}, ${clock(s.start)}`) || `<p class="m">${W.nostory}</p>`],
    mind: [W.mind, tips(c, 'keep in mind') + (c.health.length ? `<h3>${W.health}</h3>${lines(c.health, esc)}` : '')],
    coming: [W.coming, soon(state.coming.filter((x) => x.children.includes(c.id)))],
    growth: [W.growth, chart(c.growth, 'weight_lb', W.lb) + chart(c.growth, 'height_in', W.inch)],
    how: [W.how, lines(c.care, (x) => `<b>${esc(word(x.topic))}</b><br>${esc(x.text)}`) + fold(`${c.id}likes`, W.likes, lines(c.likes, esc)) + fold(`${c.id}busy`, W.busy, lines(c.busy, (b) => `<b>${esc(b.what)}</b>, ${clock(`2000-01-01T${b.from}`)} – ${clock(`2000-01-01T${b.to}`)}`)) + fold(`${c.id}recent`, W.recent, lines(c.other, (u) => entry(u, { remove: true }))) + fold(`${c.id}week`, W.week, lines(c.updates, (u) => entry(u, { remove: true })))],
  };
  return {
    week: [W.weekplan, weekPlan(c)],
    growth: [W.sizes, parts.growth[1] + history(c)],
    meals: [W.meals2, lines(c.page?.meals, (m) => `<b>${esc(m.name)}</b><br>${esc(m.how)}`) + tips(c, 'food') || `<p class="m">${W.nomeals}</p>`],
    games: [W.games, gameList(c) + tips(c, 'play')],
    miles: parts.miles, potty: parts.potty, record: [W.record, parts.inout[1]], moods: parts.moods, school: parts.school, mind: parts.mind, how: parts.how,
  };
}

function petParts(p) {
  const month = (d) => day(d, { month: 'short', day: 'numeric', year: 'numeric' });
  const parts = {
    care: [W.vaccines, `${lines(p.care, (x) => `<div class="row"><div class="grow"><b>${esc(x.item)}</b><br><span class="m">${x.last ? `${W.lastdone} ${month(x.last)}` : W.norecord}${x.note ? `. ${esc(x.note)}` : ''}</span></div>${x.next_due >= state.today ? `<span class="due">${W.due} ${month(x.next_due)}</span>` : ''}</div>`)}${say(W.sayPet(p.name))}`],
    coming: [W.coming, soon(state.coming.filter((x) => x.children.includes(p.id)))],
    recent: [W.latest, lines(p.updates, (u) => entry(u, { remove: true }))],
    growth: [W.lb, chart(p.growth, 'weight_lb', W.lb)],
    how: [W.about, lines(p.facts, (f) => `<b>${esc(f.label)}</b>${f.private ? ` <span class="m">${W.only}</span>` : ''}<br>${esc(f.text)}`)],
  };
  return { growth: [W.weight, parts.growth[1] + history(p)], games: [W.games, gameList(p)], care: parts.care, coming: parts.coming, how: parts.how, recent: parts.recent };
}
const houseParts = () => ({
  coming: [W.coming, soon(state.coming, true) || `<p class="m">${W.nocoming}</p>`],
  experts: [W.experts, lines(state.experts, (e) => `<b>${esc(e.name)}</b><br><span class="m">${esc(e.who)}</span><br>${esc(e.helps_with)}`)],
});
// Three lists that are always there, and a fourth for anything that fits none of them.
function shopTab() {
  $('#head').innerHTML = `<div class="who"><div class="grow"><h1>${W.shop}</h1><p class="m">${W.shophint}</p></div>${burger()}</div>`;
  const row = (x) => `<div class="row"><span class="grow"><b>${esc(x.item)}</b>${x.urgent ? ' ❗' : ''}${x.details ? ` <span class="m">${esc(x.details)}</span>` : ''}<br><span class="m">${W.by} ${esc(x.by)}</span></span><button class="pill" data-do="ordered" data-id="${x.id}">${W.gotit}</button><button class="x" data-do="unneed" data-id="${x.id}" aria-label="${W.remove}: ${esc(x.item)}">×</button></div>`;
  const got = fold('got', W.gotlist, lines(state.got, (x) => `<div class="row"><span class="grow">${esc(x.item)} <span class="m">${esc(x.by)}</span></span><button class="pill" data-do="back" data-id="${x.id}">${W.putback}</button></div>`));
  return `<div class="page">${Object.entries(W.lists).map(([id, title]) => { const list = state.shopping.filter((x) => x.list === id); return id === 'home' && !list.length ? '' : `<section class="box"><h2>${title}</h2>${lines(list, row) || `<p class="m">${W.noorder}</p>`}</section>`; }).join('')}${got ? `<section class="box">${got}</section>` : ''}</div>`;
}
// Everything that isn't for right now: a list for each child, and one page for each line.
const partsOf = (id) => { const c = kid(id); return c ? (c.pet ? petParts(c) : childParts(c)) : houseParts(); };
function menuPage() {
  const [id, what] = menu.split('/'), c = kid(id), item = what && partsOf(id)[what];
  if (item) {
    $('#head').innerHTML = `<div class="who"><button id="burger" data-menu="menu" aria-label="${W.back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="grow"><h1>${item[0]}</h1>${c ? `<p class="m">${esc(c.name)}${c.age ? `, ${age(esc(c.age))}` : ''}</p>` : ''}</div></div>`;
    return `<div class="page"><section class="box">${item[1]}</section></div>`;
  }
  $('#head').innerHTML = `<div class="who"><h1 class="grow">${W.menu}</h1><button id="burger" data-menu="" aria-label="${W.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  const rows = (key, parts) => Object.entries(parts).filter(([, p]) => p && p[1]).map(([k, [title]]) => `<button class="line" data-menu="${key}/${k}">${title}</button>`).join('');
  return `<div class="cards">${all().map((x) => `<section class="box ${color(x)}"><h2><span class="face small">${esc(x.name[0])}</span>${esc(x.name)}</h2>${rows(x.id, partsOf(x.id))}</section>`).join('')}<section class="box"><h2>${W.house}</h2>${rows('house', houseParts())}${state.me.weekly ? `<a class="line" href="/weekly">${W.yourweek}</a>` : ''}</section></div>`;
}

// Answers may use short paragraphs, "- " steps and **bold**, and nothing else.
const prose = (text) => esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n{2,}|\n(?=- )|(?<=^- .*)\n(?!- )/m).reduce((out, p) => { const t = p.trim(); if (!t) return out; if (t.startsWith('- ')) { const li = `<li>${t.slice(2)}</li>`; return out.endsWith('</ul>') ? `${out.slice(0, -5)}${li}</ul>` : `${out}<ul class="steps">${li}</ul>`; } return `${out}<p>${t.replace(/\n/g, '<br>')}</p>`; }, '');
function reply(n) {
  if (n.status === 'waiting') return n.slow ? `<p>${W.slow}</p>` : `<p class="dots"><i></i><i></i><i></i> <span class="m">${W.sorting}</span></p>`;
  if (n.status === 'failed') return `<p>${W.failed}</p><button class="pill" data-do="again" data-id="${n.id}">${W.again}</button>`;
  if (n.status === 'undone') return `<p class="m">${W.undone}</p>`;
  const did = n.saved?.length || n.corrected;
  return `${n.urgent ? `<p class="hot tag"><b>${W.urgent}</b></p>` : ''}${n.answer ? prose(n.answer) : n.asking ? `<p class="dots"><i></i><i></i><i></i> <span class="m">${W.thinking}</span></p>` : ''}${n.based_on?.length ? `<p class="lab">${W.based}</p>${n.based_on.map((b) => `<div class="exp"><b>${esc(b.expert)}</b><br>${esc(b.idea)}</div>`).join('')}` : ''}${n.sources?.length ? `<p>${n.sources.map((s) => `<a class="by" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a>`).join(' ')}</p>` : ''}${n.question ? `<p><b>${esc(n.question)}</b></p>` : ''}${did ? `<div class="saved"><p class="m"><b>✓ ${n.saved?.length ? W.saved : W.corrected}</b></p>${lines(n.saved, (x) => `<b>${esc([...(x.children || []).map((id) => kid(id)?.name), word(x.topic)].join(' · '))}</b><br>${esc(x.text)}${facts(x) ? ` <span class="m">(${esc(facts(x))})</span>` : ''}${x.start ? `<br><span class="m">${when(x)}</span>` : ''}`)}<button class="pill" data-do="undo" data-id="${n.id}">${W.undo}</button></div>` : n.answer || n.asking || n.question ? '' : `<p>${W.nothing}</p>`}`;
}
function chatTab() {
  const due = state.check_in;
  $('#head').innerHTML = `<div id="parts" role="tablist">${[['day', W.ourday], ['advice', W.advice]].map(([id, t]) => `<button role="tab" data-part="${id}" aria-selected="${id === part}">${t}</button>`).join('')}</div>`;
  $('#head').innerHTML = `<div class="who">${$('#head').innerHTML}${burger()}</div>`;
  if (part === 'advice') {
    let date = '';
    const list = state.talk.filter((n) => n.chat).map((n) => { const d = n.at.slice(0, 10), head = d === date ? '' : `<p class="when">${d === state.today ? W.today : day(d)}</p>`; date = d; return `${head}<div class="me"><p>${esc(n.words)}</p></div><div class="it">${reply(n)}</div>`; }).join('');
    return `<div class="talk">${list || `<p class="m">${W.askany}</p><div class="try">${W.asks.map((q) => `<div>“${esc(q)}”</div>`).join('')}</div>`}</div>`;
  }
  // Everything from today in one list, whoever it is about and whoever said it.
  const seen = new Map();
  for (const c of all()) for (const u of c.updates) if (u.when.startsWith(state.today) && u.topic !== 'Likes and dislikes') seen.set(u.id, u);
  const names = (u) => u.children.map((id) => kid(id)?.name).filter(Boolean).join(', ');
  const now = [...seen.values()].sort((a, b) => b.when.localeCompare(a.when));
  const stuck = state.talk.filter((n) => n.status === 'failed' || (n.status === 'waiting' && n.id !== sent && !n.chat));
  return `<div class="page">${due ? `<section class="box ask"><h2>${esc(state.me.role === 'parent' ? W.checkin[due] : W.checkin.nanny)}</h2><p class="m">${W.checkhint}</p></section>` : ''}${stuck.map((n) => `<section class="box"><p class="m">“${esc(n.words)}”</p>${reply(n)}</section>`).join('')}<section class="box"><h2>${W.sofar}</h2>${lines(now, (u) => `<div class="row"><div class="grow"><b>${esc(names(u))}</b> <span class="m">${clock(u.when)}, ${esc(u.by)}</span><br>${esc(u.text)}${facts(u) ? ` <span class="m">(${esc(facts(u))})</span>` : ''}</div>${u.mine ? `<button class="x" data-do="delete" data-id="${u.id}" aria-label="${W.remove}: ${esc(u.text)}">×</button>` : ''}</div>`) || `<p class="m">${W.none}</p>`}</section></div>`;
}
// Shows what was just saved, over the tab they are on. A question opens Talk
// instead, because the answer needs the room.
// Shown while someone talks, so they know what is worth saying. Nothing has to be
// answered, and whatever they say is sorted in the same way.
function hints() {
  const c = menu ? undefined : kid(tab), H = W.hints, about = c ? [c] : state.children, told = (topic) => about.some((k) => k.updates.some((u) => u.topic === topic && u.when.startsWith(state.today)));
  if (inAdvice()) return '';
  const play = c?.page?.cards.find((x) => ['play', 'game'].includes(x.kind));
  const list = tab === 'shopping' && !menu ? W.hintShop : c?.pet ? [play && H.card(play.title), H.walk] : [about.some((k) => k.stories_today?.length) && !told('Story time') && H.story, play && H.card(play.title), !told('Food') && H.food, about.some(training) ? H.potty : H.poop, about.some((k) => k.months >= 18) && H.mood, !c && H.buy];
  return `<div class="it"><p class="lab">${H.title}</p><ul class="hints">${list.filter(Boolean).slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
const inAdvice = () => !menu && tab === 'chat' && part === 'advice';
function sheet() {
  if (recorder) { $('#sheet').innerHTML = hints(); return; }
  const n = state.talk.at(-1);
  if (n && n.id === sent && !inAdvice() && n.chat && n.status === 'done') { sent = ''; menu = ''; tab = 'chat'; part = 'advice'; draw(); toEnd(); return; }
  $('#sheet').innerHTML = !n || inAdvice() || n.id !== sent ? '' : `<div class="it"><div class="row"><span class="m grow">“${esc(n.words.length > 90 ? `${n.words.slice(0, 90)}…` : n.words)}”</span><button class="x" data-do="close" aria-label="${W.close}">×</button></div>${reply(n)}</div>`;
}
// Below the three things: what someone looking after them needs to have at hand.
function below(c) {
  if (!c.page) return '';
  const section = (title, body, cls = '') => (body ? `<section class="box ${cls}"><h2>${title}</h2>${body}</section>` : '');
  const near = new Date(Date.parse(`${state.today}T12:00Z`) + 14 * 864e5).toISOString().slice(0, 10);
  const coming = section(W.coming, soon(state.coming.filter((x) => x.children.includes(c.id) && x.start.slice(0, 10) <= near).slice(0, 3)));
  const today = c.updates.filter((u) => u.when.startsWith(state.today) && u.topic !== 'Likes and dislikes');
  if (c.pet) {
    const due = [...Map.groupBy(c.care.filter((x) => x.next_due >= state.today), (x) => x.next_due)].slice(0, 3).map(([next_due, xs]) => ({ next_due, item: xs.map((x) => x.item).join(', ') }));
    return section(W.soFar, lines(today, (u) => entry(u, { remove: true }))) + section(W.know, c.page.know && `<p>${esc(c.page.know)}</p>`) + section(W.nextcare, lines(due, (x) => `<div class="row"><b class="grow">${esc(x.item)}</b><span class="m nowrap">${day(x.next_due, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>`)) + coming;
  }
  // Story times go in by time. A line without a time stays after the one before it.
  const plan = c.page.day.map((x) => ({ ...x }));
  for (const x of c.stories_today || []) { const at = x.start.slice(11, 16), i = plan.findIndex((p) => p.time > at); plan.splice(i < 0 ? plan.length : i, 0, { time: at, what: W.kinds.story, how: `${x.title}, ${x.library}` }); }
  const m = c.page.moment, d = c.days.at(-1), working = c.milestones.filter((x) => x.status === 'working on it');
  return section(W.plan, `<ol class="plan">${plan.map((x) => `<li><span class="at">${x.time ? clock(`2000-01-01T${x.time}`) : ''}</span><span><b>${esc(x.what)}</b>${x.how ? `<br>${esc(x.how)}` : ''}</span></li>`).join('')}</ol>`)
    + section(W.soFar, inOut(d) + (training(c) ? `<div class="nums">${num(d.toilet, W.toilet, 'good')}${num(d.accidents, W.accidents, 'oops')}</div>` : '') + lastPoop(c))
    + section(W.eat, lines(c.page.meals, (x) => `<b>${esc(x.name)}</b><br>${esc(x.how)}`))
    + (m ? `<section class="box card"><p class="lab">${esc(m.when)}</p><h2>${esc(m.title)}</h2><p>${esc(m.text)}</p>${from(m)}</section>` : '')
    + section(W.remember, lines(c.page.remember, esc)) + section(W.practicing, lines(working, (x) => esc(x.text))) + coming;
}
const front = (c) => { $('#head').innerHTML = head(c); return `<div class="page">${threeThings(c)}${below(c)}</div>`; };
const remembered = () => { let was = ''; try { was = localStorage.tab; } catch {} return ['chat', 'shopping'].includes(was) || kid(was) ? was : state.children.toSorted((a, b) => a.months - b.months)[0]?.id || 'chat'; };
function draw() {
  if (!state) return;
  spanish = state.me.language === 'Spanish'; W = spanish ? WORDS.es : WORDS.en; document.documentElement.lang = spanish ? 'es' : 'en';
  // Opens on the youngest child, or on the page this phone was last on.
  if (!['chat', 'shopping'].includes(tab) && !kid(tab)) tab = remembered();
  const child = kid(menu ? menu.split('/')[0] : tab);
  document.body.className = `${child ? color(child) : 'plain'}${document.body.classList.contains('on') ? ' on' : ''}`;
  $('#view').innerHTML = menu ? menuPage() : child ? front(child) : tab === 'shopping' ? shopTab() : chatTab();
  sheet();
  const list = [...all().map((c) => [c.id, c.name, c.pet ? ICON.care : ICON.kid, color(c)]), ['shopping', W.shop, ICON.order], ['chat', `${W.chat}${state.check_in ? ' •' : ''}`, ICON.talk]], half = Math.ceil(list.length / 2);
  const tabs = (some) => some.map(([id, label, icon, c = '']) => `<button class="${c}" data-tab="${id}"${id === tab && !menu ? ' aria-current="page"' : ''}>${icon}${esc(label)}</button>`).join('');
  $('#left').innerHTML = tabs(list.slice(0, half)); $('#right').innerHTML = tabs(list.slice(half));
  if (!recorder && !kept) idle('');
}
// Puts what they just said at the top, with the answer below it.
const toEnd = () => { if (inAdvice()) [...document.querySelectorAll('.me')].at(-1)?.scrollIntoView({ block: 'start' }); };
async function refresh(force) {
  if (document.hidden && !force) return;
  try {
    const r = await fetch(`/state?v=${version}`, { cache: 'no-store' });
    if (r.status === 401) { $('#old').textContent = W.out; return; }
    $('#old').textContent = '';
    if (r.status !== 200) return;
    const before = JSON.stringify(state?.talk.at(-1));
    version = r.headers.get('x-version'); state = await r.json(); draw();
    if (before !== JSON.stringify(state.talk.at(-1))) toEnd();
  } catch { $('#old').textContent = W.old; }
}
const post = async (path, fields) => { await fetch(path, { method: 'POST', body: new URLSearchParams(fields) }).catch(() => {}); refresh(true); };
document.addEventListener('toggle', (e) => { const id = e.target.dataset?.id; if (id) open = e.target.open ? `${open}|${id}|` : open.replaceAll(`|${id}|`, ''); }, true);
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { if (state.talk.at(-1)?.status !== 'waiting') sent = ''; tab = b.dataset.tab; menu = ''; if (tab === 'chat') part = 'day'; try { localStorage.tab = tab; } catch {} draw(); scrollTo(0, 0); }
  if (b.dataset.menu !== undefined) { menu = b.dataset.menu; draw(); scrollTo(0, 0); }
  if (b.dataset.part) { part = b.dataset.part; draw(); scrollTo(0, 0); toEnd(); }
  const act = b.dataset.do, id = b.dataset.id; if (!act) return;
  if (act === 'close') { sent = ''; sheet(); }
  if (act === 'undo') post('/tell/undo', { id });
  if (act === 'again') post('/tell/again', { id });
  if (act === 'delete') post('/delete', { id });
  if (act === 'ordered') post('/shopping/ordered', { id });
  if (act === 'back') post('/shopping/back', { id });
  if (act === 'unneed') post('/shopping/remove', { id });
  if (act === 'mile') post('/milestone', { id, child: b.dataset.child, status: { 'not marked': 'working on it', 'not yet': 'working on it', 'working on it': 'doing it', 'doing it': 'not marked' }[b.dataset.now] });
});

// Talking. If sending fails, the recording stays here until they try again.
let recorder, chunks, timer, started, kept, lock, thrown;
const mic = $('#mic'), cancel = $('#cancel');
const tell = (text) => { $('#status').textContent = text; };
function idle(text) { document.body.classList.remove('on'); mic.disabled = false; mic.setAttribute('aria-label', kept ? W.again : W.tap); cancel.hidden = !kept; cancel.textContent = W.discard; tell(text); if (text && !kept) setTimeout(() => { if (!recorder && $('#status').textContent === text) tell(''); }, 6000); }
async function send() {
  mic.disabled = true; cancel.hidden = true; document.body.classList.remove('on'); tell(W.sending);
  try {
    const r = await fetch(`/voice?in=${menu ? '' : tab === 'chat' ? part : tab === 'shopping' ? tab : ''}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: kept });
    if (r.ok) { kept = null; idle(''); sent = await r.text(); await refresh(true); return; }
    if (r.status === 422) { kept = null; idle(W.nowords); return; }
    idle(r.status === 401 ? W.out : W.notsent);
  } catch { idle(W.offline); }
}
async function start() {
  thrown = false; chunks = []; mic.disabled = true;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { idle(W.nomic); return; }
  recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    clearInterval(timer); lock?.release().catch(() => {}); lock = null; stream.getTracks().forEach((t) => t.stop());
    const type = recorder.mimeType; recorder = null; sheet();
    if (thrown || !chunks.length) { kept = null; idle(thrown ? '' : W.nowords); return; }
    kept = new Blob(chunks, { type }); send();
  };
  recorder.start(1000); started = Date.now(); mic.disabled = false; document.body.classList.add('on'); sheet();
  mic.setAttribute('aria-label', W.stop); cancel.textContent = W.discard; cancel.hidden = false;
  const tick = () => { const s = Math.floor((Date.now() - started) / 1000); tell(`${W.listening} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); if (s > 600) recorder?.stop(); };
  tick(); timer = setInterval(tick, 500);
  lock = await navigator.wakeLock?.request('screen').catch(() => null);
}
mic.onclick = () => { if (recorder?.state === 'recording') recorder.stop(); else if (kept) send(); else start(); };
cancel.onclick = () => { if (recorder?.state === 'recording') { thrown = true; recorder.stop(); } else { kept = null; idle(''); } };
document.addEventListener('visibilitychange', () => refresh());
refresh(true); setInterval(() => refresh(), 2500);
