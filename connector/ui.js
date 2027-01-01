// The app on someone's phone. They talk, and read. There is nothing to fill in.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WORDS = {
  en: { today: 'Today', talk: 'Talk', hello: 'Hello', tap: 'Tap and talk', stop: 'Done', listening: 'Listening', discard: 'Throw away', sending: 'Listening to what you said…', sorting: 'Sorting it out…', slow: 'Your words are safe. Sorting is taking longer than usual.', failed: 'Your words are safe, but I could not sort them.', again: 'Try again', saved: 'Saved', nothing: 'There was nothing new to save.', undo: 'Undo', undone: 'Undone. Nothing from that is saved.', corrected: 'Corrected', thinking: 'Asking the experts…', close: 'Close', nowords: 'I could not hear any words. Please try again.', offline: 'There is no connection. Your recording is still here.', notsent: 'That did not send. Your recording is still here.', nomic: 'The microphone is blocked. Allow it for this site in your browser settings.', none: 'Nothing recorded yet today.', coming: 'Coming up', arrive: 'arrive by', order: 'To order', ordered: 'Ordered', remove: 'Remove', by: 'from', only: 'parents only', yourweek: 'Your weekly summary', urgent: 'This may be an emergency. If it is happening now, call 911.', out: 'You are signed out. Open your private link again.', old: 'Not connected. This may be out of date.',
    allergies: 'Allergies', noallergies: 'No allergies', inout: 'In and out', in: 'In', outw: 'Out', meals: ['meal', 'meals'], oz: 'oz to drink', poops: ['poop', 'poops'], pees: ['pee', 'pees'], lastpoop: 'Last poop', potty: 'Potty training', toilet: 'in the toilet', accidents: ['accident', 'accidents'], school: 'From school', moods: 'Feelings', miles: 'Milestones', milesby: 'Most children do these by', years: 'years', months: 'months', month: 'month', tapmile: 'Tap one to mark it: once for working on it, twice for doing it.', marked: 'marked as doing it', earlier: 'Earlier list', play: 'Play together', playbig: 'Things to do together', stories: 'Story times', mind: 'Good to know now', growth: 'Growth', care: 'Care and vaccines', due: 'Due', wasdue: 'Was due', lastdone: 'last done', norecord: 'no date recorded', about: 'Details', latest: 'Latest', lookafter: 'Look after', sayPet: (n) => `${n} had a bath today`, how: 'How we do things', food: 'Food for today', likes: 'Likes and dislikes', health: 'Health points', busy: 'Naps and busy times', recent: 'Sleep, health and routine', week: 'Everything this week', focus: 'Focus this week', full: 'See everything', trysay: 'Try saying', lb: 'Weight in pounds', inch: 'Length in inches', experts: 'Your experts', ask: 'Ask anything, or say what happened.', based: 'What this is based on', nostory: 'No story times fit in the next week.', yest: 'yesterday', doing: 'doing it', working: 'working on it', notyet: 'not yet',
    sayFood: (n) => `${n} ate half his lunch and drank 5 ounces`, sayPotty: (n) => `${n} peed in the toilet, and had one accident`, saySchool: (n) => `The teacher said ${n} shared his toys today`, sayMood: (n) => `${n} had a meltdown at pickup, and a hug helped`, sayMile: (n) => `${n} waved bye-bye today`, chat: 'Chat', youare: 'This phone is signed in as', daily: 'Every day', doneby: 'done by', loans: 'Library books to take back', loansby: (n, d) => `${n} by ${d}`, allback: 'All returned', back1: 'Returned', library: 'Library books', plans: 'Plans', whole: 'See the whole plan', step: 'Now', from: 'From', skills: 'Skills that matter now', talkto: 'Talking together', talkabout: 'Talk about', askthem: 'Good questions', duenow: 'Due now', surecare: 'Mark this as done today?', love: 'Keep this one', loved: 'Kept',
    cookweek: (d) => `Week of ${d}`, cookpick: 'Tap the dishes you want.', cooksend: (n) => `Send ${n} on WhatsApp`, cookcopy: 'Copy', cookcopied: 'Copied', cooksent: 'I sent it', cookdone: (d) => `Sent ${d}`, cookhint: 'Want something else? Tap the microphone and say it, such as “Add dal for the cook”.', cookwait: 'Changing it now…', hi: 'What can I help with?', hisub: 'Tap the microphone and talk, or try one of these.', hiday: 'Tell me how today went, or try one of these.', starts: (y, o) => [`What can I do with ${y} right now?`, `What do I say when ${o} has a meltdown?`, 'What should we make for dinner?'], onlyyou: 'Only you can read this chat. What you say about the kids is saved for the whole family.', newchat: 'New chat', past: 'Past chats', family: 'Updates from the family', savedto: (n) => `Saved${n ? ` for ${n}` : ''}`, credit: 'From', theirwords: 'The words this comes from', ournotes: 'From our notes on this expert', own: 'This is my own suggestion. It isn’t from one of your experts.', over: 'Weekly overview', overon: (d) => `Written ${d}. A new one comes every Sunday.`, went: 'How the week went', ahead: 'Focus for the week ahead', weektips: 'Tips for the week', thisfocus: 'This week', calm: { open: 'Breathe', title: 'A moment for you', in: 'Breathe in slowly', out: 'Breathe out even more slowly', stay: 'Stay as long as you like.', words: 'Words for today', ground: 'Come back to the moment', rest: 'One small rest', hard: 'Is this a really hard moment?', say: ['Hand on your heart. Say:', 'I’m a good parent having a hard time. I can do this.', 'I’m good at this, and this is a hard moment. I can do this.'], steps: ['Put the baby somewhere safe, like the crib. They can cry for a minute.', 'Go first to whoever is hurt or in danger.', 'Tell the other one: “I see you. I’m coming.”', 'Get down low, and say very little.'], help: 'Still not calm? Leave them somewhere safe, step away and call someone you trust. If you might hurt yourself or a child, call or text 988.', from: 'Based on Dr. Becky Kennedy, Good Inside, and Tiny Humans, Big Emotions' },
    didit: 'Done', didby: (n) => `Done by ${n}. Something new comes tomorrow.`, wentby: (n) => `${n} went`, pickstory: 'Story times to choose from', tomorrow: 'Tomorrow', indays: (n) => (n < 1 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`),
    kinds: { siblings: 'Brothers and sisters', feeling: 'Feelings', skill: 'Skill', move: 'Moving', play: 'Play', game: 'Five-minute game', cuddle: 'Cuddle time', care: 'A little care' }, soonup: 'Today’s page will be here in a minute.', know: 'Good to know', gotit: 'Got it', gotlist: 'Got in the last day', putback: 'Put back', more: 'More about', wefocus: 'Our focus', hints: { title: 'You could mention', story: 'Did you go to story time? How was it?', card: (t) => `Did you try “${t}”?`, food: 'What did they eat and drink?', potty: 'Any pees or poops? Any accidents?', poop: 'Any poops?', mood: 'Any big feelings? What helped?', walk: 'How were the walks?', buy: 'Is anything running out?' }, vaccines: 'Vaccines and care', menu: 'Menu', back: 'Back', weekplan: 'This week', sizes: 'Height and weight', weight: 'Weight', games: 'Game ideas', meals2: 'Meal ideas', record: 'Food, drinks and diapers', house: 'Household', free: 'Nothing planned', noorder: 'The list is empty.', shop: 'Errands', shophint: 'Shopping, the cook and the library. Tap the microphone and say what you need.', signout: 'Sign out on this phone', dicts: { English: 'English dictionary', Spanish: 'Spanish dictionary' }, dicthint: 'If the app gets a word wrong, say “That’s wrong, I meant…” and it will learn.', always: 'Always put right', sometimes: 'Decided from the sentence', suredict: 'Take this out of the dictionary?', surout: 'Sign out? You will need your private link to get back in.', lists: { groceries: 'Groceries', baby: 'Baby things', cook: 'For the cook', home: 'Everything else' }, hintShop: ['What groceries are running low?', 'Diapers, wipes or formula?', 'What does the cook need?', 'Did the library books go back?'], nocoming: 'Nothing coming up.', nomeals: 'New ideas come every morning.' },
  es: { today: 'Hoy', talk: 'Hablar', hello: 'Hola', tap: 'Toca y habla', stop: 'Listo', listening: 'Escuchando', discard: 'Descartar', sending: 'Escuchando lo que dijiste…', sorting: 'Organizando…', slow: 'Tus palabras están guardadas. Está tardando más de lo normal.', failed: 'Tus palabras están guardadas, pero no pude organizarlas.', again: 'Intentar otra vez', saved: 'Guardado', nothing: 'No había nada nuevo que guardar.', undo: 'Deshacer', undone: 'Deshecho. No se guardó nada de eso.', corrected: 'Corregido', thinking: 'Consultando a los expertos…', close: 'Cerrar', nowords: 'No escuché ninguna palabra. Inténtalo otra vez.', offline: 'No hay conexión. Tu grabación sigue aquí.', notsent: 'No se pudo enviar. Tu grabación sigue aquí.', nomic: 'El micrófono está bloqueado. Permítelo para este sitio en los ajustes del navegador.', none: 'Todavía no hay nada registrado hoy.', coming: 'Próximamente', arrive: 'llegar a las', order: 'Por comprar', ordered: 'Pedido', remove: 'Quitar', by: 'de', only: 'solo padres', yourweek: 'Tu resumen semanal', urgent: 'Puede ser una emergencia. Si está pasando ahora, llama al 911.', out: 'Tu sesión se cerró. Abre tu enlace privado otra vez.', old: 'Sin conexión. Esto puede no estar al día.',
    allergies: 'Alergias', noallergies: 'Sin alergias', inout: 'Comida y pañal', in: 'Entra', outw: 'Sale', meals: ['comida', 'comidas'], oz: 'oz de bebida', poops: ['popó', 'popós'], pees: ['pipí', 'pipís'], lastpoop: 'Último popó', potty: 'Dejar el pañal', toilet: 'en el baño', accidents: ['accidente', 'accidentes'], school: 'De la escuela', moods: 'Emociones', miles: 'Desarrollo', milesby: 'La mayoría lo hace a los', years: 'años', months: 'meses', month: 'mes', tapmile: 'Toca uno para marcarlo: una vez si está practicando, dos si ya lo hace.', marked: 'marcados como ya lo hace', earlier: 'Lista anterior', play: 'Para jugar', playbig: 'Para hacer juntos', stories: 'Hora de cuentos', mind: 'Bueno saber ahora', growth: 'Crecimiento', care: 'Cuidados y vacunas', due: 'Toca', wasdue: 'Tocaba', lastdone: 'última vez', norecord: 'sin fecha registrada', about: 'Datos', latest: 'Lo último', lookafter: 'Cuidado', sayPet: (n) => `Hoy bañamos a ${n}`, how: 'Cómo hacemos las cosas', food: 'Comida de hoy', likes: 'Gustos', health: 'Puntos de salud', busy: 'Siestas y horarios', recent: 'Sueño, salud y rutina', week: 'Todo esta semana', focus: 'Enfoque de la semana', full: 'Ver todo', trysay: 'Prueba decir', lb: 'Peso en libras', inch: 'Estatura en pulgadas', experts: 'Tus expertos', ask: 'Pregunta lo que quieras o cuenta qué pasó.', based: 'En qué se basa', nostory: 'No hay hora de cuentos que quede bien esta semana.', yest: 'ayer', doing: 'ya lo hace', working: 'practicando', notyet: 'todavía no',
    sayFood: (n) => `${n} comió la mitad del almuerzo y tomó 5 onzas`, sayPotty: (n) => `${n} hizo pipí en el baño y tuvo un accidente`, saySchool: (n) => `La maestra dijo que ${n} compartió sus juguetes`, sayMood: (n) => `${n} hizo un berrinche a la salida y un abrazo ayudó`, sayMile: (n) => `${n} dijo adiós con la mano hoy`, chat: 'Chat', youare: 'Este teléfono es de', daily: 'Todos los días', doneby: 'hecho por', loans: 'Libros para devolver a la biblioteca', loansby: (n, d) => `${n} antes del ${d}`, allback: 'Todos devueltos', back1: 'Devuelto', library: 'Libros de la biblioteca', plans: 'Planes', whole: 'Ver todo el plan', step: 'Ahora', from: 'Desde el', skills: 'Habilidades importantes ahora', talkto: 'Para conversar', talkabout: 'Hablen de', askthem: 'Buenas preguntas', duenow: 'Toca ahora', surecare: '¿Marcar como hecho hoy?', love: 'Guardar este', loved: 'Guardado',
    cookweek: (d) => `Semana del ${d}`, cookpick: 'Toca los platos que quieres.', cooksend: (n) => `Enviar ${n} por WhatsApp`, cookcopy: 'Copiar', cookcopied: 'Copiado', cooksent: 'Ya lo envié', cookdone: (d) => `Enviado ${d}`, cookhint: '¿Quieres otra cosa? Toca el micrófono y dilo, por ejemplo «Agrega dal para la cocinera».', cookwait: 'Cambiándolo…', hi: '¿En qué te ayudo?', hisub: 'Toca el micrófono y habla, o prueba una de estas.', hiday: 'Cuéntame cómo fue el día, o prueba una de estas.', starts: (y, o) => [`¿Qué puedo hacer con ${y} ahora?`, `¿Qué digo cuando ${o} hace un berrinche?`, '¿Qué preparamos para la cena?'], onlyyou: 'Solo tú puedes leer este chat. Lo que cuentas de los niños se guarda para toda la familia.', newchat: 'Chat nuevo', past: 'Chats anteriores', family: 'Novedades de la familia', savedto: (n) => `Guardado${n ? ` para ${n}` : ''}`, credit: 'De', theirwords: 'Las palabras en que se basa', ournotes: 'De nuestras notas sobre este experto', own: 'Esta es una sugerencia mía. No viene de uno de tus expertos.', over: 'Resumen de la semana', overon: (d) => `Escrito el ${d}. Cada domingo llega uno nuevo.`, went: 'Cómo fue la semana', ahead: 'En qué enfocarnos esta semana', weektips: 'Ideas para la semana', thisfocus: 'Esta semana', calm: { open: 'Respira', title: 'Un momento para ti', in: 'Inhala despacio', out: 'Exhala todavía más despacio', stay: 'Quédate el tiempo que quieras.', words: 'Palabras para hoy', ground: 'Vuelve al momento', rest: 'Un pequeño descanso', hard: '¿Es un momento muy difícil?', say: ['Mano en el corazón. Di:', 'Soy buena persona y este es un momento difícil. Puedo con esto.', 'Hago bien mi trabajo y este es un momento difícil. Puedo con esto.'], steps: ['Pon al bebé en un lugar seguro, como la cuna. Puede llorar un minuto.', 'Ve primero con quien esté lastimado o en peligro.', 'Dile al otro: “Te veo. Ya voy.”', 'Agáchate a su altura y habla muy poco.'], help: '¿Todavía no te calmas? Déjalos en un lugar seguro, aléjate y llama a alguien de confianza. Si podrías lastimarte o lastimar a un niño, llama o manda un mensaje al 988.', from: 'Basado en Dr. Becky Kennedy, Good Inside, y Tiny Humans, Big Emotions' },
    didit: 'Hecho', didby: (n) => `Lo hizo ${n}. Mañana habrá algo nuevo.`, wentby: (n) => `${n} fue`, pickstory: 'Horas de cuentos para elegir', tomorrow: 'Mañana', indays: (n) => (n < 1 ? 'Hoy' : n === 1 ? 'Mañana' : `En ${n} días`),
    kinds: { siblings: 'Entre hermanos', feeling: 'Emociones', skill: 'Habilidad', move: 'Movimiento', play: 'Para jugar', game: 'Juego de cinco minutos', cuddle: 'Hora de mimos', care: 'Un poco de cuidado' }, soonup: 'La página de hoy estará aquí en un minuto.', know: 'Bueno saber', gotit: 'Listo', gotlist: 'Conseguido en el último día', putback: 'Regresar', more: 'Más sobre', wefocus: 'Nuestro enfoque', hints: { title: 'Puedes contar', story: '¿Fueron a la hora de cuentos? ¿Qué tal?', card: (t) => `¿Probaste “${t}”?`, food: '¿Qué comieron y tomaron?', potty: '¿Hubo pipí o popó? ¿Algún accidente?', poop: '¿Hubo popó?', mood: '¿Hubo emociones fuertes? ¿Qué ayudó?', walk: '¿Cómo estuvieron los paseos?', buy: '¿Se está acabando algo?' }, vaccines: 'Vacunas y cuidados', menu: 'Menú', back: 'Atrás', weekplan: 'Esta semana', sizes: 'Estatura y peso', weight: 'Peso', games: 'Ideas para jugar', meals2: 'Ideas de comida', record: 'Comida, bebida y pañales', house: 'La casa', free: 'Nada planeado', noorder: 'La lista está vacía.', shop: 'Mandados', shophint: 'Compras, la cocinera y la biblioteca. Toca el micrófono y di lo que falta.', signout: 'Cerrar sesión en este teléfono', dicts: { English: 'Diccionario de inglés', Spanish: 'Diccionario de español' }, dicthint: 'Si la aplicación entiende mal una palabra, diga «Eso está mal, quise decir…» y la aprenderá.', always: 'Siempre se corrige', sometimes: 'Se decide según la frase', suredict: '¿Quitar esto del diccionario?', surout: '¿Cerrar sesión? Necesitarás tu enlace privado para volver a entrar.', lists: { groceries: 'Comida', baby: 'Cosas de los niños', cook: 'Para la cocinera', home: 'Todo lo demás' }, hintShop: ['¿Qué comida se está acabando?', '¿Pañales, toallitas o fórmula?', '¿Qué necesita la cocinera?', '¿Ya devolvieron los libros de la biblioteca?'], nocoming: 'No hay nada próximo.', nomeals: 'Cada mañana hay ideas nuevas.' },
};
const TOPICS_ES = { Food: 'Comida', Drinks: 'Bebida', Poop: 'Popó', 'Pee and potty': 'Pipí y baño', Sleep: 'Sueño', 'Story time': 'Hora de cuentos', Mood: 'Emociones', Play: 'Juego', School: 'Escuela', Health: 'Salud', 'New skill': 'Nueva habilidad', Milestone: 'Desarrollo', 'Likes and dislikes': 'Gustos', Routine: 'Rutina', Other: 'Otro', Growth: 'Crecimiento', Focus: 'Enfoque', Instruction: 'Instrucción', Cook: 'Cocinera', 'Allergy list': 'Lista de alergias', 'Allergy cleared': 'Alergia descartada', 'To order': 'Por comprar', Ordered: 'Pedido', 'List changed': 'Lista cambiada', 'Coming up': 'Próximamente', 'Pet care': 'Cuidado', 'Every day': 'Todos los días', Returned: 'Devuelto', Dictionary: 'Diccionario', Weekly: 'Resumen semanal', Reminder: 'Recordatorio', None: 'nada', 'A few bites': 'unos bocados', 'About half': 'la mitad', Most: 'casi todo', All: 'todo', hard: 'duro', soft: 'blando', loose: 'suelto', toilet: 'baño', accident: 'accidente', diaper: 'pañal', 'doing it': 'ya lo hace', 'working on it': 'practicando', 'not yet': 'todavía no', Breakfast: 'Desayuno', Snack: 'Merienda', Lunch: 'Almuerzo', Dinner: 'Cena', Bedtime: 'Antes de dormir' };
const ICON = Object.fromEntries(Object.entries({
  today: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', talk: 'M4 5h16v11H10l-5 4v-4H4z', inout: 'M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 7h3zM17 3v18', potty: 'M6 4v8h12a6 6 0 0 1-6 6H9a5 5 0 0 1-3-6M9 18l-1 3h7l-1-3', school: 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5M21 9v5', moods: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', miles: 'M5 21V4M5 5h12l-2 4 2 4H5', play: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.300 9.300l6.100-.7z', stories: 'M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13', mind: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 2h6s0-1 1-2a6 6 0 0 0-4-10z', growth: 'M4 20h16M6 16l4-5 3 3 6-8M19 6h-4M19 6v4', how: 'M5 4h14v16H5zM9 9h6M9 13h6', coming: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', order: 'M4 5h2l2 10h9l2-7H7M9 19h.01M16 19h.01', care: 'M12 20c-4 0-6-1.500-6-3.500S9 12 12 12s6 2.500 6 4.500S16 20 12 20zM5 12a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM19 12a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM9.500 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4zM14.500 8a1.500 2 0 1 0 0-4 1.500 2 0 0 0 0 4z', recent: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', kid: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500', experts: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4a3.500 3.500 0 0 1 0 7M18 14c2 1 3 3 3 6',
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`]));
let state, version = '', tab = '', menu = '', sent = '', open = '', W = WORDS.en, spanish = false;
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

const heart = (c, x) => (x.key ? `<button class="heart${x.loved ? ' on' : ''}" data-do="love" data-id="${c.id}" data-title="${esc(x.key)}" aria-pressed="${!!x.loved}" aria-label="${x.loved ? W.loved : W.love}: ${esc(x.title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/></svg></button>` : '');
// Everything to do on a front page has the same box to check when it is done.
const check = (act, id, done, title, child = '') => `<button class="check${done ? ' on' : ''}" data-do="${act}" data-id="${esc(id)}" data-child="${child}" data-done="${done ? 0 : 1}" role="checkbox" aria-checked="${!!done}" aria-label="${W.didit}: ${esc(title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button>`;
const card = (x) => `<section class="box card${x.done ? ' did' : ''}"><div class="row"><div class="grow"><p class="lab">${W.kinds[x.kind]}</p><h2>${esc(x.title)}</h2></div>${check('card', x.id, x.done, x.title)}</div>${x.done ? `<p class="m">${W.didby(esc(x.done.by))}</p>` : `<p>${esc(x.text)}</p>${from(x)}`}</section>`;
const todayCards = (c) => `${c.focus ? `<p class="focus">${W.wefocus}: <b>${esc(c.focus)}</b></p>` : ''}${c.page ? c.page.cards.map(card).join('') : `<section class="box"><p class="m">${W.soonup}</p></section>`}`;
// A baby is home on weekdays, so the next few story times are there to choose from.
function storyPick(c) {
  if (c.pet || c.months >= 24) return '';
  // Today's come first, then the ones made for babies.
  const rank = (x) => (x.start.startsWith(state.today) ? 0 : /\b(baby|babies|infant|lapsit)/i.test(x.title) ? 1 : 2);
  const list = c.stories.toSorted((a, b) => rank(a) - rank(b) || a.start.localeCompare(b.start)).slice(0, 3).sort((a, b) => a.start.localeCompare(b.start));
  return section(W.pickstory, lines(list, (x) => `<div class="row"><div class="grow"><b>${near(x.start)}, ${clock(x.start)}</b><br>${esc(x.library)}<br><span class="m">${x.went ? W.wentby(esc(x.went)) : esc(x.title)}</span></div>${x.start.startsWith(state.today) || x.went ? check('story', x.id, x.went, x.title, c.id) : ''}</div>`));
}
// The next things with a date, however far off they are, so that none is a surprise.
const daysTo = (iso) => Math.round((Date.parse(`${iso.slice(0, 10)}T12:00Z`) - Date.parse(`${state.today}T12:00Z`)) / 864e5);
const near = (iso) => [W.today, W.tomorrow][daysTo(iso)] || day(iso, { weekday: 'short', month: 'short', day: 'numeric' });
const comingUp = (c) => section(W.coming, lines(state.coming.filter((x) => x.children.includes(c.id)).slice(0, 3), (x) => `<div class="row"><div class="grow"><b>${esc(x.what)}</b><br>${when(x)}${x.where ? `<br><span class="m">${esc(x.where)}</span>` : ''}</div><span class="due${daysTo(x.start) < 2 ? ' late' : ''}">${W.indays(daysTo(x.start))}</span></div>`));
const fromSchool = (c) => { const u = c.school?.[0]; return u && daysTo(u.when) >= -7 ? section(W.school, `<p>${esc(u.text)}</p><p class="m">${day(u.when)}</p>`) : ''; };
const section = (title, body, cls = '') => (body ? `<section class="box ${cls}"><h2>${title}</h2>${body}</section>` : '');
// What must not be forgotten today. Small, with the amounts and who did it in the menu.
const everyDay = (c) => (c.daily.length ? `<div class="pills" role="group" aria-label="${W.daily}">${c.daily.map((x) => `<button class="${x.done ? 'on' : ''}" data-do="daily" data-id="${x.id}" data-done="${x.done ? 0 : 1}" aria-pressed="${!!x.done}"${x.done ? ` title="${W.doneby} ${esc(x.done.by)}, ${clock(x.done.at)}"` : ''}>${x.done ? '✓ ' : ''}${esc(x.text)}</button>`).join('')}</div>` : '');
// Library books that are still out.
const short = (iso) => day(iso, { weekday: 'long', month: 'short', day: 'numeric' });
const bookList = (list) => `${lines(list, (x) => `<div class="row"><span class="grow"><b>${esc(x.title)}</b><br><span class="m">${x.author ? `${esc(x.author)}. ` : ''}${x.due < state.today ? W.wasdue : W.due} ${short(x.due)}</span></span><button class="pill" data-do="returned" data-id="${x.id}">${W.back1}</button></div>`)}${list.length > 1 ? `<button class="pill" data-do="returned" data-id="${list.map((x) => x.id).join()}">${W.allback}</button>` : ''}`;
function books() {
  const list = state.loans;
  if (!list.length) return '';
  const dates = [...Map.groupBy(list, (x) => x.due)].map(([d, xs]) => W.loansby(xs.length, short(d)));
  return `<section class="box card"><p class="lab">${W.loans}</p><h2>${dates.join('<br>')}</h2>${fold('books', W.library, bookList(list))}</section>`;
}
// A plan shows the step for today, with the rest folded away.
function plan(c, g) {
  const now = g.steps.findLast((x) => x.from && x.from <= state.today), step = (x) => `<b>${esc(x.title)}</b>${x.from ? ` <span class="m">${W.from} ${day(x.from, { month: 'short', day: 'numeric' })}</span>` : ''}<br>${esc(x.text)}`;
  return `<section class="box"><h2>${esc(g.title)}</h2><p>${esc(g.lead)}</p>${now ? `<p class="lab">${W.step}</p><p>${step(now)}</p>` : ''}${fold(`${c.id}${g.id}`, W.whole, lines(g.steps, step) + (g.sources.length ? `<p>${g.sources.map((x) => `<a class="by" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a>`).join(' ')}</p>` : ''))}</section>`;
}
const talking = (t) => t && `<h3>${W.talkabout}</h3>${lines(t.about, esc)}<h3>${W.askthem}</h3>${lines(t.ask, (x) => `“${esc(x.replace(/^["“]|["”]$/g, ''))}”`)}<p>${esc(t.how)}</p>${from(t)}`;
const head = (c) => `<div class="who"><span class="face">${esc(c.name[0])}</span><div class="grow"><h1>${esc(c.name)}</h1><p class="m">${day(state.today, { weekday: 'short', month: 'short', day: 'numeric' })}${c.allergies?.length ? ` <span class="tag hot">${W.allergies}: ${esc(c.allergies.join(', '))}</span>` : ''}</p></div>${burger()}</div>`;
const burger = () => `<button id="calmer" data-do="calm" aria-label="${W.calm.title}">${W.calm.open}</button><button id="burger" data-menu="menu" aria-label="${W.menu}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`;
// The next seven days: school and naps once at the top, then what is on each day.
function weekPlan(c) {
  const days = Array.from({ length: 7 }, (_, n) => new Date(Date.parse(`${state.today}T12:00Z`) + n * 864e5).toISOString().slice(0, 10));
  const on = (d) => [...state.coming.filter((x) => x.children.includes(c.id)).map((x) => ({ at: x.start, what: x.what, where: x.where })), ...(c.stories || []).map((x) => ({ at: x.start, what: x.title, where: x.library }))].filter((x) => x.at.startsWith(d)).sort((a, b) => a.at.localeCompare(b.at));
  const hour = (t) => clock(`2000-01-01T${t}`);
  return `${lines(c.busy, (b) => `<b>${esc(b.what)}</b> <span class="m">${hour(b.from)} – ${hour(b.to)}</span>`)}${days.map((d) => { const list = on(d); return `<h3>${d === state.today ? W.today : day(d)}</h3>${lines(list, (x) => `<b>${clock(x.at)}</b> ${esc(x.what)}${x.where ? `<br><span class="m">${esc(x.where)}</span>` : ''}`) || `<p class="m">${W.free}</p>`}`; }).join('')}`;
}
const gameList = (c) => lines(c.ideas, (x) => `<div class="row"><span class="grow"><b>${esc(x.title)}</b><br>${esc(x.text)}</span>${heart(c, x)}</div>`);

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
    how: [W.how, (c.daily.length ? `<h3>${W.daily}</h3>${lines(c.daily, (x) => `<b>${esc(x.text)}</b>${x.private ? ` <span class="m">${W.only}</span>` : ''}${x.done ? ` <span class="m">✓ ${W.doneby} ${esc(x.done.by)}, ${clock(x.done.at)}</span>` : ''}<br>${clock(`2000-01-01T${x.time}`)}${x.details ? `. ${esc(x.details)}` : ''}`)}` : '') + lines(c.care, (x) => `<b>${esc(word(x.topic))}</b><br>${esc(x.text)}`) + fold(`${c.id}likes`, W.likes, lines(c.likes, esc)) + fold(`${c.id}busy`, W.busy, lines(c.busy, (b) => `<b>${esc(b.what)}</b>, ${clock(`2000-01-01T${b.from}`)} – ${clock(`2000-01-01T${b.to}`)}`)) + fold(`${c.id}recent`, W.recent, lines(c.other, (u) => entry(u, { remove: true }))) + fold(`${c.id}week`, W.week, lines(c.updates, (u) => entry(u, { remove: true })))],
  };
  return {
    week: [W.weekplan, weekPlan(c)],
    talk: [W.talkto, talking(c.page?.talk)],
    plans: [W.plans, c.guides.map((g) => plan(c, g)).join('')],
    skills: [W.skills, lines(c.page?.skills, (x) => `<b>${esc(x.title)}</b><br>${esc(x.how)}`)],
    growth: [W.sizes, parts.growth[1] + history(c)],
    meals: [W.meals2, lines(c.page?.meals, (m) => `<b>${esc(m.name)}</b><br>${esc(m.how)}`) + tips(c, 'food') || `<p class="m">${W.nomeals}</p>`],
    games: [W.games, gameList(c) + tips(c, 'play')],
    miles: parts.miles, potty: parts.potty, record: [W.record, parts.inout[1]], moods: parts.moods, school: parts.school, mind: parts.mind, how: parts.how,
  };
}

function petParts(p) {
  const month = (d) => day(d, { month: 'short', day: 'numeric', year: 'numeric' });
  const parts = {
    care: [W.vaccines, `${lines(p.care, (x) => `<div class="row"><div class="grow"><b>${esc(x.item)}</b><br><span class="m">${x.last ? `${W.lastdone} ${month(x.last)}` : W.norecord}${x.note ? `. ${esc(x.note)}` : ''}</span></div>${x.next_due && (x.again || x.next_due >= state.today) ? `<span class="due">${W.due} ${month(x.next_due)}</span>` : ''}</div>`)}${say(W.sayPet(p.name))}`],
    coming: [W.coming, soon(state.coming.filter((x) => x.children.includes(p.id)))],
    recent: [W.latest, lines(p.updates, (u) => entry(u, { remove: true }))],
    growth: [W.lb, chart(p.growth, 'weight_lb', W.lb)],
    how: [W.about, (p.page?.know ? `<p>${esc(p.page.know)}</p>` : '') + lines(p.facts, (f) => `<b>${esc(f.label)}</b>${f.private ? ` <span class="m">${W.only}</span>` : ''}<br>${esc(f.text)}`)],
  };
  return { growth: [W.weight, parts.growth[1] + history(p)], games: [W.games, gameList(p)], care: parts.care, coming: parts.coming, how: parts.how, recent: parts.recent };
}
// Words the app has learned to hear. A parent can take out a word or one wrong version.
function dictionary({ language, words }) {
  const parent = state.me.role === 'parent', at = (x, heard = '') => `data-do="forget" data-language="${language}" data-word="${esc(x.word)}" data-heard="${esc(heard)}"`;
  const wrong = (x, list, label) => (list.length ? `<p class="m">${label}</p><div class="heard">${list.map((h) => (parent ? `<button class="pill" ${at(x, h)} aria-label="${W.remove}: ${esc(h)}">${esc(h)} ×</button>` : `<span class="pill">${esc(h)}</span>`)).join('')}</div>` : '');
  return `<p class="m">${W.dicthint}</p>${lines(words, (x) => `<div class="row"><div class="grow"><b>${esc(x.word)}</b>${wrong(x, x.heard, W.always)}${wrong(x, x.maybe, W.sometimes)}</div>${parent ? `<button class="x" ${at(x)} aria-label="${W.remove}: ${esc(x.word)}">×</button>` : ''}</div>`)}`;
}
const houseParts = () => ({
  family: [W.family, byDay(state.others.toReversed(), (n) => `<p class="m"><b>${esc(n.by)}</b>, ${clock(n.at)}</p>${savedList(n.saved)}`)],
  past: [W.past, byDay(state.talk.filter((n) => n.here && !n.now), turn)],
  coming: [W.coming, soon(state.coming, true) || `<p class="m">${W.nocoming}</p>`],
  library: [W.library, state.loans.length && bookList(state.loans)],
  ...Object.fromEntries(state.dictionaries.map((d) => [`words${d.language}`, [W.dicts[d.language], dictionary(d)]])),
  experts: [W.experts, lines(state.experts, (e) => `<b>${esc(e.name)}</b><br><span class="m">${esc(e.who)}</span><br>${esc(e.helps_with)}`)],
});
// Dishes to pick for the cook. A parent sends the picks from their own WhatsApp, to whoever they choose there.
function cookMenu() {
  const c = state.cook; if (!c) return '';
  const pick = (d) => `<button class="dish${d.picked ? ' on' : ''}" data-do="cook-pick" data-name="${esc(d.name)}" data-done="${d.picked ? 0 : 1}" aria-pressed="${d.picked}"${c.changing ? ' disabled' : ''}><i aria-hidden="true">${d.picked ? '✓' : ''}</i>${esc(d.name)}</button>`;
  const n = c.dishes.filter((d) => d.picked).length;
  return `<p class="m">${W.cookweek(day(c.week, { month: 'long', day: 'numeric' }))}. ${W.cookpick}</p>${c.dishes.map(pick).join('')}${c.changing ? `<p><b>${W.cookwait}</b></p>` : n ? `<a class="send" href="whatsapp://send?text=${encodeURIComponent(c.text)}">${W.cooksend(n)}</a><div class="acts"><button class="pill" data-do="cook-copy">${W.cookcopy}</button><button class="pill" data-do="cook-sent" data-done="${c.sent ? 0 : 1}">${c.sent ? `✓ ${W.cookdone(stamp(c.sent.at))}` : W.cooksent}</button></div>` : ''}<p class="m">${W.cookhint}</p>`;
}
// Three lists that are always there, and a fourth for anything that fits none of them.
function shopTab() {
  $('#head').innerHTML = `<div class="who"><div class="grow"><h1>${W.shop}</h1><p class="m">${W.shophint}</p></div>${burger()}</div>`;
  const row = (x) => `<div class="row"><span class="grow"><b>${esc(x.item)}</b>${x.urgent ? ' ❗' : ''}${x.details ? ` <span class="m">${esc(x.details)}</span>` : ''}<br><span class="m">${W.by} ${esc(x.by)}</span></span><button class="pill" data-do="ordered" data-id="${x.id}">${W.gotit}</button><button class="x" data-do="unneed" data-id="${x.id}" aria-label="${W.remove}: ${esc(x.item)}">×</button></div>`;
  const got = fold('got', W.gotlist, lines(state.got, (x) => `<div class="row"><span class="grow">${esc(x.item)} <span class="m">${esc(x.by)}</span></span><button class="pill" data-do="back" data-id="${x.id}">${W.putback}</button></div>`));
  // Anything new waits at the top for a few seconds, until its shop is known.
  const byShop = (list) => (list.some((x) => x.shop) ? lines(list.filter((x) => !state.shops.some((y) => y.name === x.shop)), row) + state.shops.map((y) => [y.label, lines(list.filter((x) => x.shop === y.name), row)]).filter((y) => y[1]).map(([label, some]) => `<h3>${esc(label)}</h3>${some}`).join('') : '');
  return `<div class="page">${books()}${Object.entries(W.lists).map(([id, title]) => { const list = state.shopping.filter((x) => x.list === id); return id === 'home' && !list.length ? '' : `<section class="box"><h2>${title}</h2>${id === 'cook' ? cookMenu() : ''}${(id === 'groceries' && byShop(list)) || lines(list, row) || (id === 'cook' && state.cook ? '' : `<p class="m">${W.noorder}</p>`)}</section>`; }).join('')}${got ? `<section class="box">${got}</section>` : ''}</div>`;
}
// Everything that isn't for right now: a list for each child, and one page for each line.
const partsOf = (id) => { const c = kid(id); return c ? (c.pet ? petParts(c) : childParts(c)) : houseParts(); };
function menuPage() {
  if (menu === 'overview' && state.week) return overview();
  const [id, what] = menu.split('/'), c = kid(id), item = what && partsOf(id)[what];
  if (item) {
    $('#head').innerHTML = `<div class="who"><button id="burger" data-menu="menu" aria-label="${W.back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="grow"><h1>${item[0]}</h1>${c ? `<p class="m">${esc(c.name)}${c.age ? `, ${age(esc(c.age))}` : ''}</p>` : ''}</div></div>`;
    return `<div class="page"><section class="box">${item[1]}</section></div>`;
  }
  $('#head').innerHTML = `<div class="who"><div class="grow"><h1>${W.menu}</h1><p class="m">${W.youare} <b>${esc(state.me.name)}</b></p></div><button id="burger" data-menu="" aria-label="${W.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  const rows = (key, parts) => Object.entries(parts).filter(([, p]) => p && p[1]).map(([k, [title]]) => `<button class="line" data-menu="${key}/${k}">${title}</button>`).join('');
  return `<div class="cards">${state.week ? `<section class="box"><button class="line" data-menu="overview">${W.over}</button></section>` : ''}${all().map((x) => `<section class="box ${color(x)}"><h2><span class="face small">${esc(x.name[0])}</span>${esc(x.name)}</h2>${rows(x.id, partsOf(x.id))}</section>`).join('')}<section class="box"><h2>${W.house}</h2>${rows('house', houseParts())}${state.me.weekly ? `<a class="line" href="/weekly">${W.yourweek}</a>` : ''}<button class="line" data-do="signout">${W.signout}</button></section></div>`;
}

// Answers may use short paragraphs, "- " steps and **bold**, and nothing else.
const prose = (text) => esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n{2,}|\n(?=- )|(?<=^- .*)\n(?!- )/m).reduce((out, p) => { const t = p.trim(); if (!t) return out; if (t.startsWith('- ')) { const li = `<li>${t.slice(2)}</li>`; return out.endsWith('</ul>') ? `${out.slice(0, -5)}${li}</ul>` : `${out}<ul class="steps">${li}</ul>`; } return `${out}<p>${t.replace(/\n/g, '<br>')}</p>`; }, '');
// Who an answer comes from. A tap shows the exact words, which the app has checked.
function credits(n) {
  const by = [...Map.groupBy(n.based_on || [], (b) => b.expert)];
  if (!by.length) return '';
  const one = (b) => `<p>${esc(b.idea)}</p>${b.words ? `<p class="m">${b.kind === 'book' ? W.theirwords : W.ournotes}</p><blockquote>${esc(b.words)}</blockquote>` : ''}${b.url ? `<a class="by" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(b.url).hostname.replace(/^www\./, ''))} ↗</a>` : ''}`;
  return `<details class="credit" data-id="${n.id}c"${open.includes(`|${n.id}c|`) ? ' open' : ''}><summary>${W.credit} ${by.map(([e]) => `<b>${esc(e.split(', ')[0])}</b>`).join(', ')}</summary>${by.map(([e, list]) => `<h3>${esc(e)}</h3>${list.map(one).join('')}`).join('')}</details>`;
}
function reply(n) {
  const dots = (text) => `<p class="dots"><i></i><i></i><i></i> <span class="m">${text}</span></p>`;
  if (n.status === 'waiting') return n.slow ? `<p>${W.slow}</p>` : dots(W.sorting);
  if (n.status === 'failed') return `<p>${W.failed}</p><button class="pill" data-do="again" data-id="${n.id}">${W.again}</button>`;
  if (n.status === 'undone') return `<p class="m">${W.undone}</p>`;
  const names = [...new Set((n.saved || []).flatMap((x) => x.children || []))].map((id) => kid(id)?.name).filter(Boolean), did = n.saved?.length || n.corrected;
  const links = (n.sources || []).map((x) => `<a class="by" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a>`).join(' ');
  const saved = did ? `<details class="kept" data-id="${n.id}s"${open.includes(`|${n.id}s|`) ? ' open' : ''}><summary>✓ ${n.saved?.length ? W.savedto(esc(names.join(', '))) : W.corrected}</summary>${lines(n.saved, (x) => `${x.children?.length > 0 && names.length > 1 ? `<b>${esc(x.children.map((id) => kid(id)?.name).join(', '))}:</b> ` : ''}${esc(x.text)}${facts(x) ? ` <span class="m">(${esc(facts(x))})</span>` : ''}${x.start ? `<br><span class="m">${when(x)}</span>` : ''}`)}<button class="pill" data-do="undo" data-id="${n.id}">${W.undo}</button></details>` : '';
  return `${n.urgent ? `<p class="hot tag"><b>${W.urgent}</b></p>` : ''}${saved}${n.answer ? prose(n.answer) : n.asking ? dots(W.thinking) : ''}${n.question ? `<p>${esc(n.question)}</p>` : ''}${credits(n)}${links ? `<p>${links}</p>` : ''}${n.own ? `<p class="m">${W.own}</p>` : ''}${did || n.answer || n.asking || n.question ? '' : `<p class="m">${W.nothing}</p>`}`;
}
// What was saved, in a list. Anything wrong can be taken off.
const savedList = (list) => lines(list, (x) => `<div class="row"><div class="grow"><b>${esc([...(x.children || []).map((id) => kid(id)?.name), word(x.topic)].filter(Boolean).join(' · '))}</b><br>${esc(x.text)}${facts(x) ? ` <span class="m">(${esc(facts(x))})</span>` : ''}${x.start ? `<br><span class="m">${when(x)}</span>` : ''}</div>${x.mine && x.id ? `<button class="x" data-do="delete" data-id="${x.id}" aria-label="${W.remove}: ${esc(x.text)}">×</button>` : ''}</div>`);
// The chat is only the conversation between this person and Village Elder. It opens
// with three things to ask. What others saved, and older chats, are in the menu.
const turn = (n) => `<div class="me"><p>${esc(n.words)}</p></div><div class="elder">${reply(n)}</div>`;
function chatTab() {
  const list = state.talk.filter((n) => n.here && n.now), kids = state.children.toSorted((a, b) => a.months - b.months);
  $('#head').innerHTML = `<div class="who"><div class="grow"><h1>${W.chat}</h1></div>${list.length ? `<button class="pill" data-do="newchat">${W.newchat}</button>` : ''}${burger()}</div>`;
  if (list.length) return `<div class="talk">${list.map(turn).join('')}</div>`;
  return `<div class="hello"><h2>${W.hi}</h2><p>${state.check_in ? W.hiday : W.hisub}</p>${kids.length ? W.starts(kids[0].name, kids.at(-1).name).map((x) => `<button class="start" data-do="ask" data-text="${esc(x)}">${esc(x)}</button>`).join('') : ''}<p class="m">${W.onlyyou}</p></div>`;
}
const byDay = (list, draw) => [...Map.groupBy(list, (n) => n.at.slice(0, 10))].map(([d, xs]) => `<p class="when">${d === state.today ? W.today : day(d)}</p>${xs.map(draw).join('')}`).join('');
// Shows what was just saved, over the tab they are on. A question opens Talk
// instead, because the answer needs the room.
// Shown while someone talks, so they know what is worth saying. Nothing has to be
// answered, and whatever they say is sorted in the same way.
function hints() {
  const c = menu ? undefined : kid(tab), H = W.hints, about = c ? [c] : state.children, told = (topic) => about.some((k) => k.updates.some((u) => u.topic === topic && u.when.startsWith(state.today)));
  const play = c?.page?.cards.find((x) => !x.done);
  const list = tab === 'shopping' && !menu ? W.hintShop : c?.pet ? [play && H.card(play.title), H.walk] : [about.some((k) => k.stories_today?.length) && !told('Story time') && H.story, play && H.card(play.title), !told('Food') && H.food, about.some(training) ? H.potty : H.poop, about.some((k) => k.months >= 18) && H.mood, !c && H.buy];
  return `<div class="it"><p class="lab">${H.title}</p><ul class="hints">${list.filter(Boolean).slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
const inChat = () => !menu && tab === 'chat';
function sheet() {
  if (recorder) { $('#sheet').innerHTML = inChat() ? '' : hints(); return; }
  const n = state.talk.at(-1);
  if (n && n.id === sent && !inChat() && n.chat && n.status === 'done') { sent = ''; menu = ''; tab = 'chat'; draw(); toEnd(); return; }
  $('#sheet').innerHTML = !n || inChat() || n.id !== sent ? '' : `<div class="it"><div class="row"><span class="m grow">“${esc(n.words.length > 90 ? `${n.words.slice(0, 90)}…` : n.words)}”</span><button class="x" data-do="close" aria-label="${W.close}">×</button></div>${reply(n)}</div>`;
}
// A pet's jobs that come around again stay at the top from a few days before until they are done.
const careNow = (p) => { const near = new Date(Date.parse(`${state.today}T12:00Z`) + 3 * 864e5).toISOString().slice(0, 10); return p.care.filter((x) => x.again && x.next_due <= near); };
const petJobs = (p) => careNow(p).map((x) => `<section class="box card"><div class="row"><div class="grow"><p class="lab">${x.next_due <= state.today ? W.duenow : `${W.due} ${short(x.next_due)}`}</p><h2>${esc(x.item)}</h2></div>${check('pet-care', x.id, false, x.item)}</div>${x.note ? `<p>${esc(x.note)}</p>` : ''}</section>`).join('');
// Only what to do now. Everything else is in the menu.
// The week in one page, the same for everyone.
function overview() {
  const w = state.week, next = state.coming.filter((x) => daysTo(x.start) <= 7);
  $('#head').innerHTML = `<div class="who"><button id="burger" data-menu="" aria-label="${W.back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="grow"><h1>${W.over}</h1><p class="m">${W.overon(day(w.on, { month: 'long', day: 'numeric' }))}</p></div></div>`;
  return `<div class="page">${w.kids.map((k) => { const c = kid(k.id); return `<section class="box over ${color(c)}"><h2><span class="face small">${esc(c.name[0])}</span>${esc(c.name)}</h2>${k.see_doctor ? `<p class="tag hot"><b>${esc(k.see_doctor)}</b></p>` : ''}<div class="aim"><p class="lab">${W.ahead}</p><h3>${esc(k.focus.title)}</h3><p>${esc(k.focus.why)}</p></div><p class="lab">${W.weektips}</p>${lines(k.tips, (x) => `${esc(x.text)}${x.expert ? `<br>${from(x)}` : ''}`)}<p class="lab">${W.went}</p>${lines(k.went, esc)}</section>`; }).join('')}${section(W.coming, soon(next, true))}</div>`;
}
const weekLink = (c) => { const k = state.week?.kids.find((x) => x.id === c.id); return k ? `<button class="box weekly" data-menu="overview"><span class="grow"><span class="lab">${W.over}</span><b>${esc(k.focus.title)}</b></span><span aria-hidden="true">›</span></button>` : ''; };
const front = (c) => { $('#head').innerHTML = head(c); return `<div class="page">${c.pet ? petJobs(c) : everyDay(c)}${todayCards(c)}${storyPick(c)}${c.pet ? '' : fromSchool(c)}${comingUp(c)}${weekLink(c)}</div>`; };
// A quiet screen for whoever is looking after them: a slow breath, and a few words,
// a way to feel steady and a small rest that change each day. Help for a really hard
// moment is one tap further down.
let calmTimer;
function calm(on) {
  const C = W.calm, c = state.calm, el = $('#calm'), at = Date.now();
  clearInterval(calmTimer); el.hidden = !on; document.body.classList.toggle('calming', on);
  if (!on) return;
  el.innerHTML = `<div><button class="x" data-do="calm-off" aria-label="${W.close}">×</button><div class="circle" aria-hidden="true"></div><p id="breath" aria-live="off"></p>
<figure><p class="lab">${C.words}</p><blockquote>${esc(c.quote)}</blockquote><figcaption class="m">${esc([c.by, c.from].filter(Boolean).join(', '))}</figcaption></figure>
<section><p class="lab">${C.ground}</p><h2>${esc(c.ground.title)}</h2><p>${esc(c.ground.how)}</p></section><section><p class="lab">${C.rest}</p><p>${esc(c.rest)}</p></section>
<details><summary>${C.hard}</summary><p>${C.say[0]} <b>${state.me.role === 'parent' ? C.say[1] : C.say[2]}</b></p><ul>${C.steps.map((x) => `<li>${x}</li>`).join('')}</ul><p class="m">${C.help}</p><p class="m">${C.from}</p></details></div>`;
  el.className = 'breathing'; el.scrollTop = 0;
  const tick = () => {
    const s = (Date.now() - at) / 1000, line = s > 120 ? C.stay : s % 10 < 4 ? C.in : C.out;
    if ($('#breath').textContent !== line) $('#breath').textContent = line;
    if (s > 120) { clearInterval(calmTimer); el.className = ''; }
  };
  tick(); calmTimer = setInterval(tick, 250); el.querySelector('button').focus();
}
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
const toEnd = () => { if (inChat()) ([...document.querySelectorAll('.me')].at(-1) || $('.talk'))?.scrollIntoView({ block: 'start' }); };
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
  if (b.dataset.tab) { if (state.talk.at(-1)?.status !== 'waiting') sent = ''; tab = b.dataset.tab; menu = ''; try { localStorage.tab = tab; } catch {} draw(); if (tab === 'chat' && $('.me')) toEnd(); else scrollTo(0, 0); }
  if (b.dataset.menu !== undefined) { menu = b.dataset.menu; draw(); scrollTo(0, 0); }
  const act = b.dataset.do, id = b.dataset.id; if (!act) return;
  if (act === 'calm') calm(true);
  if (act === 'calm-off') calm(false);
  if (act === 'signout' && confirm(W.surout)) fetch('/sign-out', { method: 'POST' }).then(() => location.replace('/'));
  if (act === 'cook-pick') post('/cook/pick', { name: b.dataset.name, done: b.dataset.done });
  if (act === 'cook-sent') post('/cook/sent', { done: b.dataset.done });
  if (act === 'cook-copy') navigator.clipboard.writeText(state.cook.text).then(() => { b.textContent = W.cookcopied; });
  if (act === 'daily') post('/daily', { id, done: b.dataset.done });
  if (act === 'card' || act === 'story') post(`/${act}`, { id, child: b.dataset.child, done: b.dataset.done });
  if (act === 'love') post('/love', { id, title: b.dataset.title });
  if (act === 'pet-care' && confirm(W.surecare)) post('/pet-care', { id });
  if (act === 'forget' && confirm(`${b.dataset.heard || b.dataset.word}: ${W.suredict}`)) post('/dictionary/remove', { language: b.dataset.language, word: b.dataset.word, heard: b.dataset.heard });
  if (act === 'returned') post('/returned', id.split(',').map((x) => ['id', x]));
  if (act === 'close') { sent = ''; sheet(); }
  if (act === 'undo') post('/tell/undo', { id });
  if (act === 'ask') { b.disabled = true; post('/ask', { text: b.dataset.text }); }
  if (act === 'newchat') post('/chat/new', {});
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
    const r = await fetch(`/voice?in=${menu ? '' : tab === 'chat' ? tab : tab === 'shopping' ? tab : ''}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: kept });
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
