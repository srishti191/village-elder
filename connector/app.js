// Decides who is asking, then sends them to the agent tools or the family's pages.
import { pickDish, writeCook } from './cook.js';
import { sortShops } from './shops.js';
import { count } from './usage.js';
import { expected, forget, languageOf, putRight, saveWord, wordsIn } from './dictionary.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { answerQuestions } from './elder.js';
import { addNote, notesFor, sortNotes, undoNote } from './organise.js';
import { STATUSES } from './milestones.js';
import { appPage, joinPage, welcomePage, renderAbout, renderWeek, signedOutPage, weeklyPage } from './page.js';
import { defaultReminder, notify, validSubscription } from './push.js';
import { stateFor, translateNew } from './state.js';
import { buildServer, localTime } from './tools.js';

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const ICON = readFileSync(new URL('./icon.png', import.meta.url));
// The Home Screen icon carries a code that signs it in once, the first time it opens.
const manifest = (key) => JSON.stringify({ name: 'Village Elder', short_name: 'Village', id: '/', start_url: key ? `/join#${key}` : '/', scope: '/', display: 'standalone', background_color: '#f5f1e9', theme_color: '#f5f1e9', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }] });
const SW_JS = `addEventListener('push',e=>{const d=e.data.json();e.waitUntil(registration.showNotification(d.title,{body:d.body,icon:'/icon.png',data:d.url,tag:d.tag}))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data))});`;
const UI_JS = readFileSync(new URL('./ui.js', import.meta.url));
// The icon keeps its first address for ever, so someone already signed in goes straight on.
// A link waits for a tap, because message apps can open links to draw a preview.
const JOIN_JS = `const k=location.hash.slice(1),p=document.querySelector('p'),b=document.querySelector('button');
const app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
const go=()=>{b.hidden=true;fetch('/sign-in',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:k})}).then(r=>{if(r.ok)location.replace(app?'/':'/welcome');else p.textContent=p.dataset.old},()=>{b.hidden=false})};
b.onclick=go;
fetch('/state').then(r=>{if(r.ok)location.replace('/');else if(!k)p.textContent=p.dataset.old;else if(app)go();else{p.textContent=p.dataset.tap;b.hidden=false}},()=>{p.textContent=p.dataset.tap;b.hidden=false});`;

export function createApp({ store, base, get, send: deliver, ask, hear }) {
  const home = new URL(base), seen = new Map();
  const mcp = createMcpHandler(({ authInfo }) => buildServer({ store, get, person: authInfo.extra.person, pageUrl: (c) => `${base}/week/${c.id}`, joinUrl: (code) => `${base}/join#${code}` }));
  const send = (body, status = 200, headers = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff', 'content-security-policy': CSP, ...(home.protocol === 'https:' ? { 'strict-transport-security': 'max-age=31536000' } : {}), ...headers } });
  // Answers don't hold up the translations, or the other way round.
  const sort = () => { if (ask) sortNotes({ store, ask }).then(() => Promise.all([answerQuestions({ store, ask }), translateNew({ store, ask }), writeCook({ store, ask }), sortShops({ store, ask })])).catch((e) => console.error('Sorting failed:', e.message)); };
  // Enough for any day, and a stop if something goes wrong on a phone.
  const tooMany = (person) => notesFor(store, person).filter((n) => n.at > new Date(Date.now() - 864e5).toISOString()).length >= 60;
  const phoneKey = (req) => req.headers.get('cookie')?.match(/(?:^|; )ve=([\w-]+)/)?.[1];
  const cookie = (key) => `ve=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${key ? 31536000 : 0}${home.protocol === 'https:' ? '; Secure' : ''}`;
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
    if (url.pathname === '/join') return send(joinPage());
    if (url.pathname === '/join.js') return send(JOIN_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/sw.js') return send(SW_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/ui.js') return send(UI_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/manifest.json') { const p = store.onPhone(phoneKey(req)); return send(manifest(p && store.invite(p, 'icon')), 200, { 'content-type': 'application/manifest+json' }); }
    if (url.pathname === '/icon.png') return send(ICON, 200, { 'content-type': 'image/png', 'cache-control': 'max-age=86400' });
    // Browsers always send Origin with these, so its absence means something else is calling.
    if (req.method === 'POST' && !origin) return send('Not allowed', 403);
    if (url.pathname === '/sign-in' && req.method === 'POST') {
      // Anyone can reach this, so read only something the size of a key.
      if (!(Number(req.headers.get('content-length')) <= 500)) return send('Too large', 413);
      const typed = !req.headers.get('content-type')?.includes('json');
      const raw = typed ? (await req.formData().catch(() => new FormData())).get('key') : (await req.json().catch(() => ({}))).key;
      // A Home Screen app starts signed out, so its page accepts the whole link or just the key.
      const key = typeof raw === 'string' ? raw.trim().split('#').pop() : '';
      const used = store.useInvite(key);
      if (!used) return typed ? send(signedOutPage(true), 401) : send('No', 401);
      return send(null, typed ? 303 : 204, { ...(typed ? { location: '/' } : {}), 'set-cookie': cookie(used.key) });
    }

    // Phones that signed in before links expired are moved to their own sign-in when they next open the app.
    const before = store.person(phoneKey(req)), old = before?.old_sign_in_until > new Date().toISOString() ? before : undefined;
    const person = store.onPhone(phoneKey(req)) || old;
    // The log says who opened the app, or that a visitor was stopped here. It never holds a key.
    if (url.pathname === '/') console.log(`${localTime()} ${person ? `${person.name} opened the app` : 'A visitor without a key saw only the sign-in page'} (${(req.headers.get('user-agent') || '').match(/iPhone|iPad|Android|Macintosh|Windows/)?.[0] || 'other'})`);
    if (!person) return send(signedOutPage(), 401);
    if (url.pathname === '/sign-out' && req.method === 'POST') { store.removePhone(phoneKey(req)); return send(null, 204, { 'set-cookie': cookie('') }); }
    // The record may be read again while a request arrives, so find the person in the newest one before changing them.
    const me = () => store.data.people.find((p) => p.id === person.id) || person;
    if (url.pathname === '/' && req.method === 'GET') return send(appPage(), 200, old ? { 'set-cookie': cookie(store.addPhone(old)) } : {});
    if (url.pathname === '/welcome' && req.method === 'GET') return send(welcomePage(person));
    if (['/check-in', '/shopping', '/reminders'].includes(url.pathname) && req.method === 'GET') return go('/');
    if (url.pathname === '/state' && req.method === 'GET') {
      // The open page asks every few seconds, so a visit is the first time in half an hour.
      if (!(Date.now() - seen.get(person.id) < 30 * 60_000)) count(store, person, 'visits');
      seen.set(person.id, Date.now());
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
      let words, other;
      // Someone who uses the app in another language may switch to English halfway, so that is listened for too.
      try {
        const list = expected(store, person), mine = wordsIn(store.data, languageOf(person));
        const [first, second] = await Promise.all([hear(audio, list, person.language), person.language ? hear(audio, list, 'any').catch(() => '') : '']);
        words = putRight(first, mine); other = putRight(second, [...mine, ...wordsIn(store.data, 'English')]);
      } catch (e) { console.error('A recording could not be read:', e.message.slice(0, 200)); return send('Could not listen to that', 500); }
      if (!/\p{L}/u.test(words)) return send('No words', 422);
      store.load();
      const note = addNote(store, person, words, url.searchParams.get('in'));
      if (other && other !== words) { note.other = other.slice(0, 20_000); store.save(); }
      count(store, person, 'notes');
      sort();
      return send(note.id, 200, { 'content-type': 'text/plain' });
    }
    // A tapped suggestion is asked in the same way as something said aloud.
    if (url.pathname === '/ask' && req.method === 'POST') {
      const words = String((await req.formData()).get('text') || '').trim();
      if (!words || words.length > 200) return send('Nothing to ask', 400);
      if (tooMany(person)) return send('Too many notes today', 429);
      const note = addNote(store, person, words, 'chat');
      count(store, person, 'notes');
      sort();
      return send(note.id, 200, { 'content-type': 'text/plain' });
    }
    if (url.pathname === '/chat/new' && req.method === 'POST') { me().chat_from = new Date().toISOString(); store.save(); return send(null, 204); }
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
      if (url.pathname === '/shopping/ordered') count(store, person, 'checks');
      if (url.pathname === '/shopping/ordered') store.markOrdered(person, form.getAll('id').map(String));
      if (url.pathname === '/shopping/back') store.needAgain(person, String(form.get('id')));
      if (url.pathname === '/shopping/remove') store.removeShopping(person, form.get('id'));
      return send(null, 204);
    }
    // Small taps: a daily reminder, a pet's job, library books and a game worth keeping.
    if (['/daily', '/card', '/story', '/pet-care', '/returned', '/love'].includes(url.pathname) && req.method === 'POST') {
      const form = await req.formData(), id = String(form.get('id')), date = localTime().slice(0, 10);
      const done = form.get('done') === '1';
      if (url.pathname !== '/love' && form.get('done') !== '0') count(store, person, 'checks');
      if (url.pathname === '/daily') store.markDaily(person, id, date, done);
      if (url.pathname === '/card') store.markCard(person, id, date, done);
      if (url.pathname === '/story') store.markStory(person, String(form.get('child')), id, date, done);
      if (url.pathname === '/returned') store.markReturned(person, form.getAll('id').map(String));
      if (url.pathname === '/love') store.love(id, String(form.get('title')));
      if (url.pathname === '/pet-care') for (const p of store.data.pets || []) { const x = p.care.find((y) => y.id === id); if (x) store.petCare(person, p, { item: x.item, done_on: date }); }
      return send(null, 204);
    }
    if (url.pathname === '/cook/pick' && person.role === 'parent' && req.method === 'POST') {
      const form = await req.formData();
      return send(null, pickDish(store, String(form.get('name')), form.get('done') === '1') ? 204 : 400);
    }
    if (url.pathname === '/cook/sent' && person.role === 'parent' && req.method === 'POST') {
      const done = (await req.formData()).get('done') === '1', c = store.data.cook;
      if (c) { if (done) { c.sent = { by: person.name, at: new Date().toISOString() }; count(store, person, 'checks'); } else delete c.sent; store.save(); }
      return send(null, 204);
    }
    if (url.pathname === '/dictionary/remove' && person.role === 'parent' && req.method === 'POST') {
      const form = await req.formData(), x = Object.fromEntries(['language', 'word', 'heard'].map((k) => [k, String(form.get(k) || '')]));
      if (x.heard) forget(store, x); else if (wordsIn(store.data, x.language).some((y) => y.word === x.word)) saveWord(store, person, { language: x.language, word: x.word, remove: true });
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
