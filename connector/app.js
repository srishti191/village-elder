// Decides who is asking, then sends them to the agent tools or the family's pages.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { answerQuestions } from './elder.js';
import { createLock } from './lock.js';
import { addNote, notesFor, sortNotes, undoNote } from './organise.js';
import { STATUSES } from './milestones.js';
import { appPage, lockPage, renderAbout, renderWeek, weeklyPage } from './page.js';
import { defaultReminder, notify, validSubscription } from './push.js';
import { stateFor, translateNew } from './state.js';
import { buildServer, localTime } from './tools.js';

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const ICON = readFileSync(new URL('./icon.png', import.meta.url));
const MANIFEST = JSON.stringify({ name: 'Village Elder', short_name: 'Village', id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: '#f5f1e9', theme_color: '#f5f1e9', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }] });
const SW_JS = `addEventListener('push',e=>{const d=e.data.json();e.waitUntil(registration.showNotification(d.title,{body:d.body,icon:'/icon.png',data:d.url,tag:d.tag}))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data))});`;
const UI_JS = readFileSync(new URL('./ui.js', import.meta.url));

export function createApp({ store, base, get, send: deliver, ask, hear }) {
  const home = new URL(base);
  const lock = createLock(store);
  const mcp = createMcpHandler(({ authInfo }) => buildServer({ store, get, person: authInfo.extra.person, pageUrl: (c) => `${base}/week/${c.id}` }));
  const send = (body, status = 200, headers = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff', 'content-security-policy': CSP, ...(home.protocol === 'https:' ? { 'strict-transport-security': 'max-age=31536000' } : {}), ...headers } });
  // Answers don't hold up the translations, or the other way round.
  const sort = () => { if (ask) sortNotes({ store, ask }).then(() => Promise.all([answerQuestions({ store, ask }), translateNew({ store, ask })])).catch((e) => console.error('Sorting failed:', e.message)); };
  // Enough for any day, and a stop if something goes wrong on a phone.
  const tooMany = (person) => notesFor(store, person).filter((n) => n.at > new Date(Date.now() - 864e5).toISOString()).length >= 60;
  const go = (to) => send(null, 303, { location: to });

  return async (req) => {
    const url = new URL(req.url);
    const origin = req.headers.get('origin');
    if ((req.headers.get('host') || url.host) !== home.host || (origin && origin !== home.origin)) return send('Not allowed', 403);
    if (Number(req.headers.get('content-length')) > (url.pathname === '/voice' ? 15_000_000 : 200_000)) return send('Too large', 413);
    store.load();

    if (url.pathname === '/mcp') {
      // Claude's setup screen may send the key with or without "Bearer".
      const key = (req.headers.get('authorization') || req.headers.get('x-api-key') || '').replace(/^Bearer /i, '').trim();
      const person = store.person(key);
      if (!person) return new Response('Sign in first', { status: 401, headers: { 'www-authenticate': 'Bearer' } });
      return mcp.fetch(req, { authInfo: { token: key, clientId: person.id, scopes: [], extra: { person } } });
    }
    if (url.pathname === '/join') return go('/'); // Private links were used until 31 December 2026.
    if (url.pathname === '/sw.js') return send(SW_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/ui.js') return send(UI_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/manifest.json') return send(MANIFEST, 200, { 'content-type': 'application/manifest+json' });
    if (url.pathname === '/icon.png') return send(ICON, 200, { 'content-type': 'image/png', 'cache-control': 'max-age=86400' });
    // Browsers always send Origin with these, so its absence means something else is calling.
    if (req.method === 'POST' && !origin) return send('Not allowed', 403);
    const cookie = (name) => req.headers.get('cookie')?.match(new RegExp(`(?:^|; )${name}=([\\w-]+)`))?.[1];
    const keep = (name, value, more = '') => `${name}=${value}; Path=/; HttpOnly; SameSite=Strict${more}${home.protocol === 'https:' ? '; Secure' : ''}`;
    // The log says who came in and when someone was stopped. It never holds a number.
    const log = (what) => console.log(`${localTime()} ${what} (${(req.headers.get('user-agent') || '').match(/iPhone|iPad|Android|Macintosh|Windows/)?.[0] || 'other'})`);
    if (url.pathname === '/sign-in' && req.method === 'POST') {
      // Anyone can reach this, so read only something the size of a number.
      if (!(Number(req.headers.get('content-length')) <= 200)) return send('Too large', 413);
      const got = lock.enter(String((await req.formData().catch(() => new FormData())).get('number') || '').replace(/\D/g, ''), cookie('vd'));
      if (!got.person) { log(got.wait ? 'Too many wrong numbers' : 'A wrong number was entered'); return send(lockPage(got.wait ? 'wait' : 'wrong'), got.wait ? 429 : 401); }
      log(`${got.person.name} entered their number`);
      const headers = new Headers({ location: '/', 'cache-control': 'no-store' });
      headers.append('set-cookie', keep('ve', got.token));
      if (got.phone) headers.append('set-cookie', keep('vd', got.phone, '; Max-Age=31536000'));
      return new Response(null, { status: 303, headers });
    }

    const session = cookie('ve'), person = lock.who(session);
    if (url.pathname === '/' && req.method === 'GET') {
      // Coming back from one of the app's own pages is not opening it again.
      const back = /^\/(weekly|week\/|about\/)/.test(req.headers.get('referer')?.startsWith(`${home.origin}/`) ? new URL(req.headers.get('referer')).pathname : '');
      if (person && (lock.first(session) || back)) return send(appPage());
      lock.leave(session);
      log('Someone opened the address and was asked for a number');
      return send(lockPage(), 401);
    }
    if (!person) return send(lockPage(), 401);
    if (url.pathname === '/sign-out' && req.method === 'POST') { lock.leave(session); return send(null, 204); }
    // The record may be read again while a request arrives, so find the person in the newest one before changing them.
    const me = () => store.data.people.find((p) => p.id === person.id) || person;
    if (['/check-in', '/shopping', '/reminders'].includes(url.pathname) && req.method === 'GET') return go('/');
    if (url.pathname === '/state' && req.method === 'GET') {
      const body = JSON.stringify(stateFor(store, person));
      const version = createHash('sha256').update(body).digest('base64url').slice(0, 16);
      return version === url.searchParams.get('v') ? send(null, 204) : send(body, 200, { 'content-type': 'application/json', 'x-version': version });
    }
    if (url.pathname.startsWith('/week/') && req.method === 'GET') {
      const c = store.child(url.pathname.slice(6));
      return c ? send(renderWeek(c, store.updatesFor(person, c.id))) : send('Page not found', 404);
    }
    if (url.pathname === '/reminders/on' && req.method === 'POST') {
      const s = await req.json().catch(() => null);
      if (!validSubscription(s)) return send('Not a phone address', 400);
      const p = me();
      p.push = [...(p.push || []).filter((x) => x.endpoint !== s.endpoint), { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }].slice(-5);
      p.reminder ||= defaultReminder(p);
      store.save();
      return send(String(await notify({ store, base: home.origin, personId: person.id, send: deliver })));
    }
    if (url.pathname === '/voice' && req.method === 'POST') {
      if (!(Number(req.headers.get('content-length')) > 0)) return send('Nothing was sent', 411);
      if (tooMany(person)) return send('Too many notes today', 429);
      const audio = Buffer.from(await req.arrayBuffer());
      let words;
      try { words = await hear(audio, [...store.data.children, ...(store.data.pets || []), ...store.data.people].map((x) => x.name), person.language); } catch (e) { console.error('A recording could not be read:', e.message.slice(0, 200)); return send('Could not listen to that', 500); }
      if (!/\p{L}/u.test(words)) return send('No words', 422);
      store.load();
      const note = addNote(store, person, words, url.searchParams.get('in'));
      sort();
      return send(note.id, 200, { 'content-type': 'text/plain' });
    }
    if (['/tell/undo', '/tell/again'].includes(url.pathname) && req.method === 'POST') {
      const id = String((await req.formData()).get('id'));
      if (url.pathname === '/tell/undo') undoNote(store, person, id);
      else {
        const note = notesFor(store, person).find((n) => n.id === id && ['waiting', 'failed'].includes(n.status));
        if (note) { Object.assign(note, { status: 'waiting', tries: 0, next_try: undefined }); store.save(); sort(); }
      }
      return send(null, 204);
    }
    if (url.pathname === '/weekly' && person.role === 'parent') {
      if (req.method === 'GET') return send(weeklyPage(person));
      const form = await req.formData();
      if (form.has('remove')) store.removeTopics(person, [form.get('remove')]);
      return go('/weekly');
    }
    if (url.pathname.startsWith('/shopping/') && req.method === 'POST') {
      const form = await req.formData();
      if (url.pathname === '/shopping/ordered') store.markOrdered(person, form.getAll('id').map(String));
      if (url.pathname === '/shopping/back') store.needAgain(person, String(form.get('id')));
      if (url.pathname === '/shopping/remove') store.removeShopping(person, form.get('id'));
      return send(null, 204);
    }
    // Small taps: a daily reminder, a pet's job, library books and a game worth keeping.
    if (['/daily', '/pet-care', '/returned', '/love'].includes(url.pathname) && req.method === 'POST') {
      const form = await req.formData(), id = String(form.get('id')), date = localTime().slice(0, 10);
      if (url.pathname === '/daily') store.markDaily(person, id, date, form.get('done') === '1');
      if (url.pathname === '/returned') store.markReturned(person, form.getAll('id').map(String));
      if (url.pathname === '/love') store.love(id, String(form.get('title')));
      if (url.pathname === '/pet-care') for (const p of store.data.pets || []) { const x = p.care.find((y) => y.id === id); if (x) store.petCare(person, p, { item: x.item, done_on: date }); }
      return send(null, 204);
    }
    if (url.pathname.startsWith('/about/') && req.method === 'GET') {
      const c = store.child(url.pathname.slice(7));
      return c ? send(renderAbout(c, person)) : send('Page not found', 404);
    }
    if (url.pathname === '/milestone' && req.method === 'POST') {
      const form = await req.formData();
      const c = store.child(String(form.get('child')));
      const status = String(form.get('status'));
      if (!c || !STATUSES.includes(status) || store.markMilestone(person, c, String(form.get('id')), status) === false) return send('Not on the list', 400);
      return send(null, 204);
    }
    if (url.pathname === '/delete' && req.method === 'POST') return store.removeUpdate(person, String((await req.formData()).get('id'))) ? send(null, 204) : send('Not allowed', 403);
    return send('Page not found', 404);
  };
}
