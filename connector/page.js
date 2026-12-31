// Draws the family's pages: the daily log and each child's week.
import { ageText, EMERGENCY } from './rules.js';
import { notesFor } from './organise.js';
import { localTime, summaries } from './tools.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (iso, o = { weekday: 'long', month: 'long', day: 'numeric' }) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString('en-US', o);
const time = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const CSS = `
:root{--bg:#f7f7fc;--card:#fff;--ink:#17173a;--fg:#3a3a55;--muted:#66667f;--line:#e2e2ee;--accent:#4f46e5;--soft:#ebeafc;--lit:#ffd166;--warn:#fff5dc;--warnl:#eccb77}
@media(prefers-color-scheme:dark){:root{--bg:#10101d;--card:#1a1a2b;--ink:#f3f3fb;--fg:#cfcfe2;--muted:#a0a0ba;--line:#30304a;--accent:#8c86f8;--soft:#1d1c3a;--warn:#352a10;--warnl:#75602a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 Outfit,ui-rounded,system-ui,sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:0 20px}header{background:var(--soft);padding-top:36px}
h1,h2{color:var(--ink);line-height:1.15;margin:0}h1{font-size:clamp(34px,7vw,48px);letter-spacing:-.02em}h2{font-size:21px;margin:36px 0 6px}
p{margin:8px 0}svg{display:block;width:100%;height:auto;margin-top:18px}.warn{background:var(--warn);border:1px solid var(--warnl);color:var(--ink);border-radius:12px;padding:11px 15px;margin-top:24px}
ul,ol{list-style:none;margin:0;padding:0}li{padding:13px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}li:last-child{border:0}b{color:var(--ink)}
.muted{color:var(--muted);font-size:14px}a{color:var(--accent)}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}nav a{padding:9px 18px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none}nav a[aria-current]{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}
form.log{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;margin-top:20px}fieldset{border:0;padding:0;margin:0 0 14px;display:flex;flex-wrap:wrap;gap:8px}legend{padding:0;margin-bottom:6px;color:var(--ink);font-weight:600}
.pick{position:relative}.pick input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.pick span{display:block;padding:9px 15px;border:1px solid var(--line);border-radius:99px}.pick input:checked+span{background:var(--soft);border-color:var(--accent);color:var(--ink);font-weight:600}.pick input:focus-visible+span{outline:3px solid var(--accent);outline-offset:2px}
textarea,input[type=text],input[type=time],input[type=datetime-local]{width:100%;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px;margin:4px 0 14px}textarea{min-height:84px}label.l{font-weight:600;color:var(--ink)}
button{font:inherit;cursor:pointer;min-height:44px;border-radius:99px;border:0;padding:0 22px;background:var(--accent);color:var(--bg);font-weight:600}button.q{background:none;color:var(--accent);padding:0;font-weight:400;min-height:32px}.row{display:flex;gap:12px;justify-content:space-between;align-items:flex-start}.row form{flex:none}
.big{width:100%;min-height:84px;font-size:22px;border-radius:24px}
.urgent{border-color:#d33;background:var(--card)}footer{margin-top:44px;border-top:1px solid var(--line);padding:18px 0 36px}`;

const roofs = [[8, 64, 58], [74, 96, 46], [128, 54, 64], [200, 82, 50], [258, 60, 70], [336, 104, 48], [392, 70, 60], [460, 50, 66], [534, 88, 48]];
const village = (lit) => `<svg viewBox="0 0 590 156" aria-hidden="true"><circle cx="310" cy="20" r="12" fill="var(--lit)"/>${roofs.map(([x, h, w], i) => {
  const y = 150 - h;
  return `<path fill="var(--accent)" opacity="${[0.92, 0.72, 0.84][i % 3]}" d="M${x} 150V${y}L${x + w / 2} ${y - 24}L${x + w} ${y}V150Z"/><rect x="${x + w / 2 - 7}" y="${y + 12}" width="14" height="18" rx="2" fill="${i < lit ? 'var(--lit)' : '#fff'}" opacity="${i < lit ? 1 : 0.2}"/>`;
}).join('')}<rect y="149" width="590" height="7" fill="var(--accent)"/></svg>`;

const list = (title, items, draw) => (items?.length ? `<h2>${title}</h2><ul>${items.map((x) => `<li>${draw(x)}</li>`).join('')}</ul>` : '');

const shell = (title, body, refresh) => `<!doctype html><html lang="en"><head>${refresh ? '<meta http-equiv="refresh" content="3">' : ''}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon.png"><meta name="apple-mobile-web-app-title" content="Village Elder"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
const allergyBox = (c) => `<div class="warn"><b>${c.allergies.length ? `${esc(c.name)}'s allergies: ${esc(c.allergies.join(', '))}. Check every label.` : `${esc(c.name)}: no allergies recorded.`}</b></div>`;

export const joinPage = () => shell('Village Elder', '<main class="wrap"><h1 style="margin-top:48px">Village Elder</h1><p>Signing you in…</p></main><script src="/join.js"></script>');
export const signedOutPage = (wrong) => shell('Village Elder', `<main class="wrap"><h1 style="margin-top:48px">Village Elder</h1><p>${wrong ? 'That link or key no longer works. Check that you copied all of it.' : 'Paste the private link you were given to sign in on this phone.'}</p><form class="log" method="post" action="/sign-in"><label class="l" for="key">Your private link</label><input type="text" id="key" name="key" autocomplete="off" autocapitalize="off" required><button>Sign in</button></form></main>`);
const urgentBox = '<div class="warn urgent" role="alert"><b>This may be an emergency.</b> Call 911 now if it is happening. For a swallowed poison or battery, call Poison Control on 1-800-222-1222.<br><b>Puede ser una emergencia.</b> Llama al 911 ahora.</div>';

// The only way to add something: talk or type freely. Never add fields here.
const tellBox = (hint) => `<section class="log" style="background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;margin-top:20px"><div id="talk" hidden><button type="button" id="rec" class="big">Tap and talk</button><p id="recmsg" role="status" class="muted"></p><button type="button" id="cancel" class="q" hidden>Throw this away</button></div>
<p>${hint}</p><form method="post" action="/tell"><label class="l" for="words">Or type it</label><textarea id="words" name="words" maxlength="20000" required></textarea><button>Send</button></form></section><script src="/record.js" defer></script>`;

function noteResult(store, person, note) {
  const form = (action, label) => `<form method="post" action="${action}"><input type="hidden" name="id" value="${note.id}"><button class="q">${label}</button></form>`;
  const words = `<details><summary class="muted">What you said</summary><p>${esc(note.text)}</p></details>`;
  const alarm = EMERGENCY.test(note.text) ? urgentBox : '';
  if (note.status === 'waiting') return `${alarm}<div class="warn" role="status"><b>${note.tries ? 'Your words are safe, but sorting them is taking longer than usual. You can close this page.' : 'Got it. Sorting it out now…'}</b></div>${words}`;
  if (note.status === 'failed') return `${alarm}<div class="warn" role="status"><b>Your words are safe, but they could not be sorted.</b>${form('/tell/again', 'Try again')}</div>${words}`;
  if (note.status === 'undone') return `<div class="warn" role="status"><b>Undone. Nothing from that note is saved.</b></div>${words}`;
  const { made } = note;
  const updates = store.data.updates.filter((u) => made.updates.includes(u.id));
  const rows = store.data.children.map((c) => list(esc(c.name), [
    ...updates.filter((u) => u.child_ids.includes(c.id)).sort((a, b) => a.when.localeCompare(b.when)).map((u) => `<b>${esc(u.topic)}</b>, ${u.when.startsWith(localTime().slice(0, 10)) ? '' : `${day(u.when, { weekday: 'long' })} `}${time(u.when)}<br>${esc(u.text)}${u.amount ? ` <b>Ate: ${esc(u.amount.toLowerCase())}.</b>` : ''}${u.parents_only ? ' <span class="muted">Parents only</span>' : ''}`),
    ...(c.growth || []).filter((g) => made.growth.includes(g.id)).map((g) => `<b>Growth</b><br>${[g.weight_lb && `${g.weight_lb} lb`, g.height_in && `${g.height_in} in`].filter(Boolean).join(', ')}`),
  ], (x) => x)).join('')
    + list('To order', (store.data.shopping || []).filter((x) => made.shopping.includes(x.id)), (x) => `${esc(x.item)}${x.details ? `, ${esc(x.details)}` : ''}${x.urgent ? ' <b>(running out)</b>' : ''}`)
    + list('For your weekly summary', (person.topics || []).filter((t) => made.topics.includes(t.id)), (t) => esc(t.text));
  return `${alarm}<div class="warn" role="status"><b>${rows ? 'Saved. Thank you.' : made.corrected.length ? 'Corrected.' : 'There was nothing new to save.'}</b></div>${note.question ? `<div class="warn"><b>One question:</b> ${esc(note.question)}</div>` : ''}${rows}${words}${rows || made.corrected.length ? form('/tell/undo', 'Something is wrong. Undo all of this') : ''}`;
}

export function checkInPage(store, person, query) {
  const mine = notesFor(store, person);
  const note = mine.find((n) => n.id === query.get('note'));
  const waiting = note?.status === 'waiting';
  const today = localTime().slice(0, 10);
  const others = mine.filter((n) => n !== note && localTime(new Date(n.at)).startsWith(today));
  const names = store.data.children.map((c) => esc(c.name)).join(' and ');
  return shell('How was today?', `<header><div class="wrap"><h1>${note ? 'Your note' : 'How was today?'}</h1>${village(note?.made ? Math.min(9, note.made.updates.length + note.made.shopping.length) : 0)}</div></header><main class="wrap"><nav><a href="/">Daily log</a><a href="/shopping">To order</a></nav>
${note ? noteResult(store, person, note) : ''}${waiting ? '' : `${note ? `<h2>${note.question ? 'Answer, or add something else' : 'Anything else?'}</h2>` : ''}${tellBox(`Tell me how the day went for ${names || 'the children'}, in any order. Mention anything you are running low on. You can do this as often as you like.`)}
${list('Your notes today', others, (n) => `<a href="/check-in?note=${n.id}">${time(n.at)}</a><br><span class="muted">${esc(n.text.length > 90 ? `${n.text.slice(0, 90)}…` : n.text)}</span>`)}`}
<footer class="muted">Recordings are deleted as soon as they are turned into words. Only you can see your exact words, and they are deleted after a week.</footer></main>`, waiting);
}

export function weeklyPage(person) {
  const p = person.weekly_page;
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const w = person.weekly || { day: 0, time: '12:00' };
  return shell('Your week', `<header><div class="wrap"><h1>Your week</h1>${p ? `<p>Written ${day(localTime(new Date(p.at)))}, from ${p.entries} update${p.entries === 1 ? '' : 's'} this week.</p>` : ''}${village(9)}</div></header><main class="wrap"><nav><a href="/">Daily log</a><a href="/reminders">Notifications</a></nav>
${p?.warning ? `<div class="warn urgent"><b>${esc(p.warning)}</b></div>` : ''}${p ? list('What you wanted to know', p.topics, (t) => `<b>${esc(t.topic)}</b><br>${esc(t.answer)}`) + list('Also this week', p.highlights, esc) : '<p>Your first summary will appear here.</p>'}
<h2>What do you want to know each week?</h2>${person.topics?.length ? `<ul>${person.topics.map((t) => `<li class="row"><div>${esc(t.text)}</div><form method="post" action="/weekly"><button class="q" name="remove" value="${t.id}" aria-label="Remove: ${esc(t.text)}">Remove</button></form></li>`).join('')}</ul>` : '<p>Nothing yet. Until you add something, you get the highlights of the week.</p>'}
${tellBox('Say what you want to know about or keep an eye on. For example: “Each week, tell me how much iron-rich food they ate, and any new words.”')}
<form class="log" method="post" action="/weekly"><fieldset><label class="pick"><input type="checkbox" name="on" value="1"${person.weekly ? ' checked' : ''}><span>Send me a weekly summary</span></label></fieldset><fieldset><legend>Day</legend>${days.map((d, i) => `<label class="pick"><input type="radio" name="day" value="${i}"${w.day === i ? ' checked' : ''}><span>${d}</span></label>`).join('')}</fieldset><label class="l" for="time">Time</label><input type="time" id="time" name="time" value="${w.time}" required><button>Save</button></form>
<footer class="muted">Only you can see this page. It uses only what the family has recorded.</footer></main>`);
}

export function remindersPage(person, reminder, key) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return shell('Reminders', `<header><div class="wrap"><h1>Reminders</h1>${village(9)}</div></header><main class="wrap"><nav><a href="/">Daily log</a><a href="/check-in">Check in now</a></nav>
<p id="msg" role="status">${person.push?.length ? `Notifications are on for ${person.push.length === 1 ? 'one device' : `${person.push.length} devices`}.` : 'Get a notification when it is time to check in.'}</p><button id="on" data-key="${esc(key)}">${person.push?.length ? 'Send a test to this phone' : 'Turn on notifications'}</button>
<form class="log" method="post" action="/reminders/time"><label class="l" for="time">Remind me at</label><input type="time" id="time" name="time" value="${reminder.time}" required><fieldset><legend>On these days</legend>${days.map((d, i) => `<label class="pick"><input type="checkbox" name="day" value="${i}"${reminder.days.includes(i) ? ' checked' : ''}><span>${d}</span></label>`).join('')}</fieldset><button>Save</button></form>
<h2>On an iPhone, do this first</h2><ul><li>Open this page in Safari, tap Share, then Add to Home Screen.</li><li>Open Village Elder from its new icon. If it asks, paste your private link to sign in.</li><li>Come back to Reminders and turn on notifications.</li></ul></main><script src="/reminders.js"></script>`);
}

export function dayPage({ store, person, child, urgent }) {
  if (!child) return shell('Village Elder', `<main class="wrap"><h1 style="margin-top:48px">Hello, ${esc(person.name)}</h1><p>No children are saved yet. A parent can add them by telling Claude.</p></main>`);
  const kids = store.data.children;
  const updates = store.updatesFor(person, child.id).slice(0, 40);
  const today = localTime().slice(0, 10);
  const hidden = (o) => Object.entries(o).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('');
  const visited = (s) => updates.some((u) => u.topic === 'Story time' && u.when === s.start.slice(0, 16));
  const outings = (child.plan?.story_times || []).filter((s) => s.start.slice(0, 10) <= today && !visited(s));
  let last = '';
  const rows = updates.map((u) => {
    const d = u.when.slice(0, 10);
    const head = d === last ? '' : `<h2>${d === today ? 'Today' : day(d)}</h2>`;
    last = d;
    const others = u.child_ids.length > 1 ? `, for ${u.child_ids.map((id) => store.child(id)?.name).filter(Boolean).join(' and ')}` : '';
    return `${head}<div class="row" style="padding:11px 0;border-bottom:1px solid var(--line)"><div style="overflow-wrap:anywhere"><b>${esc(u.topic)}</b>, ${time(u.when)}<br>${esc(u.text)}${u.amount ? ` <b>Ate: ${esc(u.amount.toLowerCase())}.</b>` : ''}<br><span class="muted">Added by ${esc(u.by)}${esc(others)}${u.parents_only ? '. Parents only' : ''}</span></div>${person.role === 'parent' || u.by_id === person.id ? `<form method="post" action="/delete">${hidden({ child: child.id, id: u.id })}<button class="q" aria-label="Delete: ${esc(u.text)}">Delete</button></form>` : ''}</div>`;
  }).join('');
  return shell('Village Elder', `<header><div class="wrap"><h1>Hello, ${esc(person.name)}</h1>${village(Math.min(9, updates.filter((u) => u.when.startsWith(today)).length))}</div></header><main class="wrap">
${urgent ? urgentBox : ''}
<nav aria-label="Choose a child">${kids.map((k) => `<a href="/?child=${k.id}"${k === child ? ' aria-current="page"' : ''}>${esc(k.name)}</a>`).join('')}<a href="/week/${child.id}">${esc(child.name)}'s week</a><a href="/about/${child.id}">Growth and care</a><a href="/shopping">To order${store.shopping().needed.length ? ` (${store.shopping().needed.length})` : ''}</a><a href="/check-in">Your notes</a>${person.role === 'parent' ? '<a href="/weekly">Your week</a>' : ''}<a href="/reminders">Reminders</a></nav>${allergyBox(child)}
${list('Food for today', (child.plan?.meals || []).filter((m) => m.day === today), (m) => `<b>${esc(m.meal ? `${m.meal}: ${m.name}` : m.name)}</b><br>${esc(m.how_to_serve)}`)}
${tellBox('Say how it went, for one child or all of them.')}
${outings.length ? `<h2>Did ${esc(child.name)} go?</h2>${outings.map((s) => `<div class="row" style="padding:11px 0"><div><b>${esc(s.title)}</b><br><span class="muted">${esc(s.library)}, ${day(s.start)}</span></div><form method="post" action="/add">${hidden({ child: child.id, for: child.id, topic: 'Story time', text: `Went to ${s.title} at ${s.library}`, when: s.start.slice(0, 16) })}<button>We went</button></form></div>`).join('')}` : ''}
${rows || '<p>Nothing has been added yet.</p>'}<footer class="muted">Updates are shared with everyone who has access, unless a parent marks one as parents only.</footer></main>`);
}

export function shoppingPage({ needed, ordered }, person) {
  const parent = person.role === 'parent';
  const line = (x) => `<b>${esc(x.item)}</b>${x.urgent ? ' <b>(running out)</b>' : ''}${x.details ? `<br>${esc(x.details)}` : ''}<br><span class="muted">Asked for by ${esc(x.by)}, ${day(x.added_at, { month: 'short', day: 'numeric' })}</span>`;
  const rows = needed.map((x) => (parent
    ? `<li><label style="display:flex;gap:14px;align-items:flex-start"><input type="checkbox" name="id" value="${x.id}" style="width:24px;height:24px;flex:none"><span>${line(x)}</span></label></li>`
    : `<li class="row"><div>${line(x)}</div>${x.by === person.name ? `<form method="post" action="/shopping/remove"><input type="hidden" name="id" value="${x.id}"><button class="q" aria-label="Remove ${esc(x.item)}">Remove</button></form>` : ''}</li>`)).join('');
  return shell('To order', `<header><div class="wrap"><h1>To order</h1>${village(Math.min(9, needed.length))}</div></header><main class="wrap"><nav><a href="/">Back to the daily log</a></nav>
${!needed.length ? '<p>Nothing is waiting to be ordered.</p>' : parent ? `<form method="post" action="/shopping/ordered"><p>Tick what you have ordered.</p><ul>${rows}</ul><button style="margin-top:12px">Mark as ordered</button></form>` : `<ul>${rows}</ul>`}
${tellBox('Say what you need, with the size if it matters.')}
${list('Ordered in the last week', ordered, (x) => `<b>${esc(x.item)}</b><br><span class="muted">Ordered by ${esc(x.ordered_by)}, ${day(x.ordered_at, { month: 'short', day: 'numeric' })}</span>`)}</main>`);
}

export function renderAbout(c, person) {
  const growth = (c.growth || []).toSorted((a, b) => b.date.localeCompare(a.date));
  return shell(`About ${c.name}`, `<header><div class="wrap"><h1>About ${esc(c.name)}</h1><p>${esc(ageText(c.birth_date))} old.</p>${village(9)}</div></header>
<main class="wrap"><nav><a href="/?child=${c.id}">Back to the daily log</a></nav>${allergyBox(c)}
${list('Health points to act on', summaries(c), (t) => `${esc(t.summary)}<br><span class="muted">${day(t.date, { month: 'long', day: 'numeric', year: 'numeric' })}</span>`)}
${list('How we do things', c.care, (x) => `<b>${esc(x.topic)}</b><br>${esc(x.text)}<br><span class="muted">From ${esc(x.by)}</span>`)}
${list('Naps and busy times', c.busy, (b) => `<b>${esc(b.what)}</b>, ${time(`2000-01-01T${b.from}`)} to ${time(`2000-01-01T${b.to}`)}${b.weekdays_only ? ', weekdays' : ''}`)}
${list('Growth', growth, (g) => `<b>${[g.weight_lb && `${g.weight_lb} lb`, g.height_in && `${g.height_in} in`].filter(Boolean).join(', ')}</b><br><span class="muted">${day(g.date, { month: 'long', day: 'numeric', year: 'numeric' })}, added by ${esc(g.by)}</span>`)}
${person.role === 'parent' ? list('Test results, parents only', c.tests, (t) => `<b>${esc(t.test)}</b>, ${day(t.date, { month: 'long', day: 'numeric', year: 'numeric' })}<br>${esc(t.result)}`) : ''}
<footer class="muted">Tell Claude about anything that needs to change.</footer></main>`);
}

export function renderWeek(child, updates) {
  const p = child.plan;
  const likes = updates.filter((u) => u.topic === 'Likes and dislikes').slice(0, 6);
  return shell(`${child.name}'s week`, `<header><div class="wrap"><h1>${esc(child.name)}'s week</h1><p>${esc(ageText(child.birth_date))} old${p ? `. Week of ${day(p.week_start, { month: 'long', day: 'numeric' })}` : ''}.</p>${village(9)}</div></header>
<main class="wrap"><nav><a href="/?child=${child.id}">Back to the daily log</a></nav>${allergyBox(child)}
${p ? `<p>${esc(p.focus)}</p>` : '<p>There is no plan yet. A parent can ask Claude to make one.</p>'}
${list('Things to do', p?.activities, (a) => `<b>${esc(a.name)}</b><br>${esc(a.how)}${a.household_items.length ? `<br><span class="muted">You need: ${esc(a.household_items.join(', '))}</span>` : ''}`)}
${list('Meals to make', p?.meals, (m) => `<b>${m.day ? `${day(m.day, { weekday: 'long' })}${m.meal ? ` ${m.meal.toLowerCase()}` : ''}: ` : ''}${esc(m.name)}</b><br>${esc(m.how_to_serve)}<br><span class="muted">${esc(m.ingredients.join(', '))}</span>`)}
${list('Story times', p?.story_times, (s) => `<b>${day(s.start)}, ${time(s.start)} to ${time(s.end)}</b><br><a href="${esc(s.url)}" rel="noreferrer">${esc(s.title)}</a>, ${esc(s.library)}${s.ages.length ? `<br><span class="muted">${esc(s.ages.join(', '))}</span>` : ''}`)}
${list('The shape of the day', p?.day_shape, esc)}
${list('Good to know', likes, (u) => esc(u.text))}
<footer class="muted">These are suggestions, not medical advice. Check story times with the library before you go.</footer></main>`);
}
