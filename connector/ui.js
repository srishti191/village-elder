// The app on someone's phone. They talk, and read. There is nothing to fill in.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WORDS = {
  en: { today: 'Today', hello: 'Hello', talk: 'Tap and talk', stop: 'Done', listening: 'Listening', discard: 'Throw away', sending: 'Sending…', sorting: 'Got it. Sorting it out…', slow: 'Your words are safe. Sorting is taking longer than usual.', failed: 'Your words are safe, but I could not sort them.', again: 'Try again', saved: 'Saved', nothing: 'There was nothing new to save.', undo: 'Undo', undone: 'Undone. Nothing from that is saved.', corrected: 'Corrected', thinking: 'Finding the answer…', close: 'Close', nowords: 'I could not hear any words. Please try again.', offline: 'There is no connection. Your recording is still here.', notsent: 'That did not send. Your recording is still here.', nomic: 'The microphone is blocked. Allow it for this app in your phone settings.', none: 'Nothing recorded yet today.', coming: 'Coming up', arrive: 'arrive by', order: 'To order', ordered: 'Ordered', remove: 'Remove', food: 'Food for today', focus: 'Focus this week', activities: 'Things to do', stories: 'Story times', how: 'How we do things', health: 'Health points', likes: 'Likes and dislikes', growth: 'Growth', week: 'Earlier this week', allergies: 'Allergies', noallergies: 'No allergies', busy: 'Naps and busy times', noplan: 'No plan for this week yet.', ate: 'Ate', by: 'from', only: 'parents only', bell: 'Turn on reminders', bellok: 'Reminders are on. A test is on its way.', bellno: 'Notifications are blocked. Allow them for this app in your phone settings.', home: 'To get reminders, first add this page to your Home Screen, then open it from there.', yourweek: 'Your weekly summary', hint: 'Say how the day is going, what you need, or ask a question.', urgent: 'This may be an emergency. If it is happening now, call 911.', said: 'What you said', out: 'You are signed out. Open your private link again.', old: 'Not connected. This may be out of date.' },
  es: { today: 'Hoy', hello: 'Hola', talk: 'Toca y habla', stop: 'Listo', listening: 'Escuchando', discard: 'Descartar', sending: 'Enviando…', sorting: 'Entendido. Organizando…', slow: 'Tus palabras están guardadas. Está tardando más de lo normal.', failed: 'Tus palabras están guardadas, pero no pude organizarlas.', again: 'Intentar otra vez', saved: 'Guardado', nothing: 'No había nada nuevo que guardar.', undo: 'Deshacer', undone: 'Deshecho. No se guardó nada de eso.', corrected: 'Corregido', thinking: 'Buscando la respuesta…', close: 'Cerrar', nowords: 'No escuché ninguna palabra. Inténtalo otra vez.', offline: 'No hay conexión. Tu grabación sigue aquí.', notsent: 'No se pudo enviar. Tu grabación sigue aquí.', nomic: 'El micrófono está bloqueado. Permítelo para esta app en los ajustes del teléfono.', none: 'Todavía no hay nada registrado hoy.', coming: 'Próximamente', arrive: 'llegar a las', order: 'Por comprar', ordered: 'Pedido', remove: 'Quitar', food: 'Comida de hoy', focus: 'Enfoque de la semana', activities: 'Cosas para hacer', stories: 'Hora de cuentos', how: 'Cómo hacemos las cosas', health: 'Puntos de salud', likes: 'Gustos', growth: 'Crecimiento', week: 'Antes en la semana', allergies: 'Alergias', noallergies: 'Sin alergias', busy: 'Siestas y horarios', noplan: 'Todavía no hay plan para esta semana.', ate: 'Comió', by: 'de', only: 'solo padres', bell: 'Activar recordatorios', bellok: 'Los recordatorios están activados. Va una prueba en camino.', bellno: 'Las notificaciones están bloqueadas. Permítelas en los ajustes del teléfono.', home: 'Para recibir recordatorios, primero añade esta página a tu pantalla de inicio y ábrela desde ahí.', yourweek: 'Tu resumen semanal', hint: 'Cuenta cómo va el día, qué hace falta, o haz una pregunta.', urgent: 'Puede ser una emergencia. Si está pasando ahora, llama al 911.', said: 'Lo que dijiste', out: 'Tu sesión se cerró. Abre tu enlace privado otra vez.', old: 'Sin conexión. Esto puede no estar al día.' },
};
const TOPICS_ES = { Food: 'Comida', Poop: 'Popó', 'Pee and potty': 'Pipí y baño', Sleep: 'Sueño', 'Story time': 'Hora de cuentos', Mood: 'Ánimo', Play: 'Juego', Health: 'Salud', 'New skill': 'Nueva habilidad', 'Likes and dislikes': 'Gustos', Routine: 'Rutina', Other: 'Otro', Growth: 'Crecimiento', Instruction: 'Instrucción', 'To order': 'Por comprar', Ordered: 'Pedido', 'Coming up': 'Próximamente', Weekly: 'Resumen semanal', Reminder: 'Recordatorio', None: 'nada', 'A few bites': 'unos bocados', 'About half': 'la mitad', Most: 'casi todo', All: 'todo', Breakfast: 'Desayuno', Snack: 'Merienda', Lunch: 'Almuerzo', Dinner: 'Cena', Bedtime: 'Antes de dormir' };
let state, version = '', tab = 'today', shown = sessionStorage.shown || '', open = '', W = WORDS.en, spanish = false;
const word = (s) => (spanish && TOPICS_ES[s]) || s;
const locale = () => (spanish ? 'es-US' : 'en-US');
const clock = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
const day = (iso) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(locale(), { weekday: 'long', month: 'short', day: 'numeric' });
const name = (id) => state.children.find((c) => c.id === id)?.name;
const part = (title, body) => (body ? `<section><h2>${title}</h2>${body}</section>` : '');
const lines = (list, draw) => (list?.length ? `<ul>${list.map((x) => `<li>${draw(x)}</li>`).join('')}</ul>` : '');
const update = (u) => `<b>${esc(word(u.topic))}</b> <span class="m">${clock(u.when)}</span><br>${esc(u.text)}${u.amount ? ` <span class="m">${W.ate}: ${esc(word(u.amount).toLowerCase())}</span>` : ''}<br><span class="m">${W.by} ${esc(u.by)}${u.private ? `, ${W.only}` : ''}</span>`;
const fold = (id, title, body) => (body ? `<details data-id="${id}"${open.includes(`|${id}|`) ? ' open' : ''}><summary>${title}</summary>${body}</details>` : '');
const meals = (c) => lines(c.plan?.meals, (m) => `<b>${esc(m.meal ? `${word(m.meal)}: ${m.name}` : m.name)}</b><br>${esc(m.how)}`);

const when = (x) => `${day(x.start)}, ${clock(x.start)}${x.arrive_by ? `, ${W.arrive} ${clock(`2000-01-01T${x.arrive_by}`)}` : ''}`;
const soon = (list, names) => part(W.coming, lines(list, (x) => `<b>${esc(names ? `${x.children.map(name).join(', ')}: ${x.what}` : x.what)}</b><br>${when(x)}${x.where ? `<br><span class="m">${esc(x.where)}</span>` : ''}${x.private ? `<br><span class="m">${W.only}</span>` : ''}`));

function todayTab() {
  return state.children.map((c) => part(esc(c.name), lines(c.updates.filter((u) => u.when.startsWith(state.today) && u.topic !== 'Likes and dislikes'), update) || `<p class="m">${W.none}</p>`)).join('')
    + soon(state.coming.slice(0, 6), true)
    + part(W.food, state.children.filter((c) => c.plan?.meals.length).map((c) => `<h3>${esc(c.name)}</h3>${meals(c)}`).join(''))
    + part(W.order, lines(state.shopping, (x) => `<div class="row"><span><b>${esc(x.item)}</b>${x.urgent ? ' ❗' : ''}${x.details ? `<br>${esc(x.details)}` : ''}<br><span class="m">${W.by} ${esc(x.by)}</span></span>${state.me.role === 'parent' ? `<button class="s" data-do="ordered" data-id="${x.id}">${W.ordered}</button>` : x.mine ? `<button class="s" data-do="unneed" data-id="${x.id}">${W.remove}</button>` : ''}</div>`))
    + (state.me.phone ? '' : `<section><button class="s" data-do="bell">${W.bell}</button><p class="m" id="bellmsg"></p></section>`)
    + (state.me.weekly ? `<section><a href="/weekly">${W.yourweek}</a></section>` : '');
}
function childTab(c) {
  const earlier = c.updates.filter((u) => !u.when.startsWith(state.today));
  const g = c.growth.find((x) => x.weight_lb) || {}, h = c.growth.find((x) => x.height_in) || {};
  return `<p class="m">${esc(c.age.replace(/years?/, (w) => (spanish ? (w === 'year' ? 'año' : 'años') : w)).replace(/months?/, (w) => (spanish ? (w === 'month' ? 'mes' : 'meses') : w)))}</p><p class="tag${c.allergies.length ? ' hot' : ''}">${c.allergies.length ? `${W.allergies}: ${esc(c.allergies.join(', '))}` : W.noallergies}</p>`
    + part(W.today, lines(c.updates.filter((u) => u.when.startsWith(state.today) && u.topic !== 'Likes and dislikes'), (u) => `<div class="row"><span>${update(u)}</span>${u.mine ? `<button class="s" data-do="delete" data-id="${u.id}">${W.remove}</button>` : ''}</div>`) || `<p class="m">${W.none}</p>`)
    + soon(state.coming.filter((x) => x.children.includes(c.id)))
    + part(W.focus, c.plan ? `<p>${esc(c.plan.focus)}</p>` : `<p class="m">${W.noplan}</p>`)
    + part(W.health, lines(c.health, esc)) + part(W.food, meals(c))
    + part(W.activities, lines(c.plan?.activities, (a) => `<b>${esc(a.name)}</b><br>${esc(a.how)}`))
    + part(W.stories, lines(c.plan?.story_times, (s) => `<b>${esc(s.title)}</b><br>${esc(s.library)}, ${day(s.start)}, ${clock(s.start)}`))
    + `<section>${fold(`${c.id}how`, W.how, lines(c.care, (x) => `<b>${esc(word(x.topic))}</b><br>${esc(x.text)}`))}${fold(`${c.id}likes`, W.likes, lines(c.likes, esc))}${fold(`${c.id}busy`, W.busy, lines(c.busy, (b) => `<b>${esc(b.what)}</b>, ${clock(`2000-01-01T${b.from}`)} – ${clock(`2000-01-01T${b.to}`)}`))}${fold(`${c.id}grow`, W.growth, g.weight_lb || h.height_in ? `<ul>${g.weight_lb ? `<li><b>${Math.floor(g.weight_lb)} lb ${Math.round((g.weight_lb % 1) * 16)} oz</b> <span class="m">${day(g.date)}</span></li>` : ''}${h.height_in ? `<li><b>${h.height_in} in</b> <span class="m">${day(h.date)}</span></li>` : ''}</ul>` : '')}${fold(`${c.id}week`, W.week, lines(earlier, (u) => `<span class="m">${day(u.when)}</span><br>${update(u)}`))}</section>`;
}
function noteCard() {
  const n = state.note;
  if (!n || (shown === n.id && n.status !== 'waiting')) return '';
  const end = `<button class="s" data-do="close">${W.close}</button>`;
  const said = `<details><summary class="m">${W.said}</summary><p>${esc(n.words)}</p></details>`;
  let body;
  if (n.status === 'waiting') body = `<p><b>${n.slow ? W.slow : W.sorting}</b></p>`;
  else if (n.status === 'failed') body = `<p><b>${W.failed}</b></p>${said}<button class="s" data-do="again">${W.again}</button>${end}`;
  else if (n.status === 'undone') body = `<p><b>${W.undone}</b></p>${end}`;
  else {
    const did = n.saved?.length || n.corrected;
    body = `${n.question ? `<p class="ask">${esc(n.question)}</p>` : ''}${n.answer ? `<p class="ask">${esc(n.answer)}</p>` : n.asking ? `<p><b>${W.thinking}</b></p>` : ''}
${n.saved?.length ? `<h2>✓ ${W.saved}</h2>${lines(n.saved, (x) => `<b>${esc([...(x.children || []).map(name), word(x.topic)].join(' · '))}</b><br>${esc(x.text)}${x.start ? `<br><span class="m">${when(x)}</span>` : ''}${x.amount ? ` <span class="m">${W.ate}: ${esc(word(x.amount).toLowerCase())}</span>` : ''}`)}` : n.corrected ? `<h2>✓ ${W.corrected}</h2>` : n.answer || n.asking || n.question ? '' : `<p><b>${W.nothing}</b></p>`}${said}${did ? `<button class="s" data-do="undo">${W.undo}</button>` : ''}${end}`;
  }
  return `<div class="card" role="status">${n.urgent ? `<p class="hot"><b>${W.urgent}</b></p>` : ''}${body}</div>`;
}
function draw() {
  if (!state) return;
  spanish = state.me.language === 'Spanish'; W = spanish ? WORDS.es : WORDS.en; document.documentElement.lang = spanish ? 'es' : 'en';
  const child = state.children.find((c) => c.id === tab);
  $('#title').textContent = child ? child.name : `${W.hello}, ${state.me.name}`;
  $('#note').innerHTML = noteCard();
  $('#view').innerHTML = child ? childTab(child) : todayTab();
  $('#tabs').innerHTML = [['today', W.today], ...state.children.map((c) => [c.id, c.name])].map(([id, label]) => `<button data-tab="${id}"${id === (child ? tab : 'today') ? ' aria-current="page"' : ''}>${esc(label)}</button>`).join('');
  if (!recorder && !kept) idle('');
}
async function refresh(force) {
  if (document.hidden && !force) return;
  try {
    const r = await fetch(`/state?v=${version}`, { cache: 'no-store' });
    if (r.status === 401) { say(W.out); return; }
    $('#old').textContent = '';
    if (r.status !== 200) return;
    version = r.headers.get('x-version'); state = await r.json(); draw();
  } catch { $('#old').textContent = W.old; }
}
const post = async (path, id) => { await fetch(path, { method: 'POST', body: new URLSearchParams({ id }) }).catch(() => {}); refresh(true); };
document.addEventListener('toggle', (e) => { const id = e.target.dataset?.id; if (id) open = e.target.open ? `${open}|${id}|` : open.replaceAll(`|${id}|`, ''); }, true);
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; draw(); scrollTo(0, 0); }
  const act = b.dataset.do, id = b.dataset.id; if (!act) return;
  if (act === 'close') { shown = state.note.id; sessionStorage.shown = shown; draw(); }
  if (act === 'undo') post('/tell/undo', state.note.id);
  if (act === 'again') post('/tell/again', state.note.id);
  if (act === 'delete') post('/delete', id);
  if (act === 'ordered') post('/shopping/ordered', id);
  if (act === 'unneed') post('/shopping/remove', id);
  if (act === 'bell') bell();
});

// Reminders
async function bell() {
  const m = $('#bellmsg');
  if (!('serviceWorker' in navigator && 'PushManager' in window)) { m.textContent = W.home; return; }
  try {
    if (await Notification.requestPermission() !== 'granted') { m.textContent = W.bellno; return; }
    await navigator.serviceWorker.register('/sw.js'); const r = await navigator.serviceWorker.ready;
    const k = Uint8Array.from(atob(document.body.dataset.key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
    const x = await fetch('/reminders/on', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) });
    if (!x.ok) throw 0;
    m.textContent = W.bellok;
  } catch { m.textContent = W.notsent.split('.')[0]; }
}

// Talking. If sending fails, the recording stays here until they try again.
let recorder, chunks, timer, started, kept, lock, thrown;
const mic = $('#mic'), cancel = $('#cancel');
const say = (text) => { $('#status').textContent = text; };
function idle(text) { document.body.classList.remove('on'); mic.disabled = false; mic.setAttribute('aria-label', kept ? W.again : W.talk); $('#miclabel').textContent = kept ? W.again : W.talk; cancel.hidden = !kept; cancel.textContent = W.discard; say(text || W.hint); }
async function send() {
  mic.disabled = true; cancel.hidden = true; document.body.classList.remove('on'); $('#miclabel').textContent = W.sending; say('');
  try {
    const r = await fetch('/voice', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: kept });
    if (r.ok) { kept = null; shown = ''; idle(''); await refresh(true); scrollTo({ top: 0, behavior: 'smooth' }); return; }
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
    const type = recorder.mimeType; recorder = null;
    if (thrown || !chunks.length) { kept = null; idle(''); return; }
    kept = new Blob(chunks, { type }); send();
  };
  recorder.start(1000); started = Date.now(); mic.disabled = false; document.body.classList.add('on');
  mic.setAttribute('aria-label', W.stop); $('#miclabel').textContent = W.stop; cancel.textContent = W.discard; cancel.hidden = false;
  const tick = () => { const s = Math.floor((Date.now() - started) / 1000); say(`${W.listening} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); if (s > 600) recorder?.stop(); };
  tick(); timer = setInterval(tick, 500);
  lock = await navigator.wakeLock?.request('screen').catch(() => null);
}
mic.onclick = () => { if (recorder?.state === 'recording') recorder.stop(); else if (kept) send(); else start(); };
cancel.onclick = () => { if (recorder?.state === 'recording') { thrown = true; recorder.stop(); } else { kept = null; idle(''); } };
document.addEventListener('visibilitychange', () => refresh());
refresh(true); setInterval(() => refresh(), 3000);
