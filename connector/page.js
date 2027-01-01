// Draws the family's pages: the daily log and each child's week.
import { readFileSync } from 'node:fs';
import { ageText } from './rules.js';
import { localTime, summaries } from './tools.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (iso, o = { weekday: 'long', month: 'long', day: 'numeric' }) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString('en-US', o);
const time = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const CSS = `
:root{--bg:#f5f1e9;--card:#fdfbf6;--ink:#2d2a26;--fg:#4a453e;--muted:#726a5f;--line:#e3dbcd;--accent:#3d3a35;--soft:#ebe4d7;--lit:#d9b98a;--warn:#f6ead2;--warnl:#dcc08a}
@media(prefers-color-scheme:dark){:root{--bg:#1e1c19;--card:#282521;--ink:#f0eadf;--fg:#d2cabd;--muted:#a69d8f;--line:#3b3731;--accent:#e6ddce;--soft:#332f29;--lit:#d9b98a;--warn:#3a3020;--warnl:#75602f}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,'Hiragino Sans',sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:0 20px}header{background:var(--soft);padding-top:36px}
h1,h2{color:var(--ink);line-height:1.15;margin:0}h1,h2{font-family:ui-serif,'Iowan Old Style',Georgia,serif;font-weight:500}h1{font-size:clamp(32px,7vw,46px);letter-spacing:-.01em}h2{font-size:21px;margin:36px 0 6px}
p{margin:8px 0}svg{display:block;width:100%;height:auto;margin-top:18px}.warn{background:var(--warn);border:1px solid var(--warnl);color:var(--ink);border-radius:12px;padding:11px 15px;margin-top:24px}
ul,ol{list-style:none;margin:0;padding:0}li{padding:13px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}li:last-child{border:0}b{color:var(--ink)}
.muted{color:var(--muted);font-size:14px}a{color:var(--accent)}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}nav a{padding:9px 18px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none}nav a[aria-current]{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}
form.log{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;margin-top:20px}fieldset{border:0;padding:0;margin:0 0 14px;display:flex;flex-wrap:wrap;gap:8px}legend{padding:0;margin-bottom:6px;color:var(--ink);font-weight:600}
.pick{position:relative}.pick input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.pick span{display:block;padding:9px 15px;border:1px solid var(--line);border-radius:99px}.pick input:checked+span{background:var(--soft);border-color:var(--accent);color:var(--ink);font-weight:600}.pick input:focus-visible+span{outline:3px solid var(--accent);outline-offset:2px}
textarea,input[type=text],input[type=time],input[type=datetime-local]{width:100%;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px;margin:4px 0 14px}textarea{min-height:84px}label.l{font-weight:600;color:var(--ink)}
button{font:inherit;cursor:pointer;min-height:44px;border-radius:99px;border:0;padding:0 22px;background:var(--accent);color:var(--bg);font-weight:600}button.q{background:none;color:var(--accent);padding:0;font-weight:400;min-height:32px}.row{display:flex;gap:12px;justify-content:space-between;align-items:flex-start}.row form{flex:none}
.urgent{border-color:#d33;background:var(--card)}footer{margin-top:44px;border-top:1px solid var(--line);padding:18px 0 36px}`;

const roofs = [[8, 64, 58], [74, 96, 46], [128, 54, 64], [200, 82, 50], [258, 60, 70], [336, 104, 48], [392, 70, 60], [460, 50, 66], [534, 88, 48]];
const village = (lit) => `<svg viewBox="0 0 590 156" aria-hidden="true"><circle cx="310" cy="20" r="12" fill="var(--lit)"/>${roofs.map(([x, h, w], i) => {
  const y = 150 - h;
  return `<path fill="var(--accent)" opacity="${[0.92, 0.72, 0.84][i % 3]}" d="M${x} 150V${y}L${x + w / 2} ${y - 24}L${x + w} ${y}V150Z"/><rect x="${x + w / 2 - 7}" y="${y + 12}" width="14" height="18" rx="2" fill="${i < lit ? 'var(--lit)' : '#fff'}" opacity="${i < lit ? 1 : 0.2}"/>`;
}).join('')}<rect y="149" width="590" height="7" fill="var(--accent)"/></svg>`;

const list = (title, items, draw) => (items?.length ? `<h2>${title}</h2><ul>${items.map((x) => `<li>${draw(x)}</li>`).join('')}</ul>` : '');

const shell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#f5f1e9" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#1e1c19" media="(prefers-color-scheme:dark)"><link rel="manifest" href="/manifest.json" crossorigin="use-credentials"><link rel="apple-touch-icon" href="/icon.png"><meta name="apple-mobile-web-app-title" content="Village Elder"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
const allergyBox = (c) => `<div class="warn"><b>${c.allergies.length ? `${esc(c.name)}'s allergies: ${esc(c.allergies.join(', '))}. Check every label.` : `${esc(c.name)}: no allergies recorded.`}</b></div>`;

export const joinPage = () => shell('Village Elder', '<main class="wrap"><h1 style="margin-top:48px">Village Elder</h1><p data-tap="This link works once. Open it in Safari on an iPhone or Chrome on Android, then tap below. Este enlace funciona una sola vez. Ábrelo en Safari o Chrome y toca el botón." data-old="This link has already been used or has expired. Ask a parent for a new one. Este enlace ya no funciona. Pide uno nuevo.">One moment…</p><form class="log"><button type="button" hidden>Sign in · Entrar</button></form></main><script src="/join.js"></script>');
// Shown once after a link is used, so the app gets onto the phone.
export const welcomePage = (person) => {
  const t = person.language === 'Spanish'
    ? ['Ya entraste', 'Ahora ponla en tu teléfono como una app:', ['En iPhone, toca Compartir y luego “Agregar a inicio”. En Android, abre el menú y toca “Instalar app”.', 'Abre Village Elder desde el ícono nuevo.'], 'El enlace que usaste ya no funciona para nadie más.', 'Abrir ahora']
    : ['You’re in', 'Now put it on your phone as an app:', ['On an iPhone, tap Share, then “Add to Home Screen”. On Android, open the menu and tap “Install app”.', 'Open Village Elder from its new icon.'], 'The link you used no longer works for anyone else.', 'Open it here'];
  return shell('Village Elder', `<main class="wrap"><h1 style="margin-top:48px">${t[0]}, ${esc(person.name)}</h1><p>${t[1]}</p><ol>${t[2].map((x) => `<li>${x}</li>`).join('')}</ol><p>${t[3]}</p><p><a href="/">${t[4]}</a></p></main>`);
};
export const signedOutPage = (wrong) => shell('Village Elder', `<main class="wrap"><h1 style="margin-top:48px">Village Elder</h1><p>${wrong ? 'That link no longer works. Each link works once, so ask a parent for a new one.' : 'Paste the private link you were given to sign in on this phone.'}</p><form class="log" method="post" action="/sign-in"><label class="l" for="key">Your private link</label><input type="text" id="key" name="key" autocomplete="off" autocapitalize="off" required><button>Sign in</button></form></main>`);

const APP_CSS = readFileSync(new URL('./ui.css', import.meta.url), 'utf8');
// The app itself. ui.js fills it in and keeps it up to date.
export const appPage = () => shell('Village Elder', `<style>${APP_CSS}</style><header class="top"><div class="wrap" id="head"></div></header><p id="old" role="status"></p><main class="wrap" id="view"></main>
<div id="sheet" role="status"></div><div id="calm" role="dialog" aria-modal="true" hidden></div><div id="dock"><div id="live"><span id="status" role="status"></span><button id="cancel" type="button" hidden></button></div><nav id="tabs"><span id="left"></span><button id="mic" type="button" aria-label="Tap and talk"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><span id="right"></span></nav></div><script src="/ui.js"></script>`);

export function weeklyPage(person) {
  const p = person.weekly_page;
  return shell('Your week', `<header><div class="wrap"><h1>Your week</h1>${p ? `<p>Written ${day(localTime(new Date(p.at)))}, from ${p.entries} update${p.entries === 1 ? '' : 's'} this week.</p>` : ''}${village(9)}</div></header><main class="wrap"><nav><a href="/">Back</a></nav>
${p?.warning ? `<div class="warn urgent"><b>${esc(p.warning)}</b></div>` : ''}${p ? list('What you wanted to know', p.topics, (t) => `<b>${esc(t.topic)}</b><br>${esc(t.answer)}`) + list('Also this week', p.highlights, esc) : '<p>Your first summary will appear here.</p>'}
<h2>What do you want to know each week?</h2>${person.topics?.length ? `<ul>${person.topics.map((t) => `<li class="row"><div>${esc(t.text)}</div><form method="post" action="/weekly"><button class="q" name="remove" value="${t.id}" aria-label="Remove: ${esc(t.text)}">Remove</button></form></li>`).join('')}</ul>` : '<p>Nothing yet. Until you add something, you get the highlights of the week.</p>'}
<p>To add something, go back and tell the microphone. For example: “Each week, tell me about iron-rich food and any new words.”</p>
<footer class="muted">Only you can see this page. It uses only what the family has recorded.</footer></main>`);
}

export function renderAbout(c, person) {
  const growth = (c.growth || []).toSorted((a, b) => b.date.localeCompare(a.date));
  return shell(`About ${c.name}`, `<header><div class="wrap"><h1>About ${esc(c.name)}</h1><p>${esc(ageText(c.birth_date))} old.</p>${village(9)}</div></header>
<main class="wrap"><nav><a href="/?child=${c.id}">Back</a></nav>${allergyBox(c)}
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
<main class="wrap"><nav><a href="/?child=${child.id}">Back</a></nav>${allergyBox(child)}
${p ? `<p>${esc(p.focus)}</p>` : '<p>There is no plan yet. A parent can ask Claude to make one.</p>'}
${list('Things to do', p?.activities, (a) => `<b>${esc(a.name)}</b><br>${esc(a.how)}${a.household_items.length ? `<br><span class="muted">You need: ${esc(a.household_items.join(', '))}</span>` : ''}`)}
${list('Meals to make', p?.meals, (m) => `<b>${m.day ? `${day(m.day, { weekday: 'long' })}${m.meal ? ` ${m.meal.toLowerCase()}` : ''}: ` : ''}${esc(m.name)}</b><br>${esc(m.how_to_serve)}<br><span class="muted">${esc(m.ingredients.join(', '))}</span>`)}
${list('Story times', p?.story_times, (s) => `<b>${day(s.start)}, ${time(s.start)} to ${time(s.end)}</b><br><a href="${esc(s.url)}" rel="noreferrer">${esc(s.title)}</a>, ${esc(s.library)}${s.ages.length ? `<br><span class="muted">${esc(s.ages.join(', '))}</span>` : ''}`)}
${list('The shape of the day', p?.day_shape, esc)}
${list('Good to know', likes, (u) => esc(u.text))}
<footer class="muted">These are suggestions, not medical advice. Check story times with the library before you go.</footer></main>`);
}
