// Decides who is asking, then sends them to the agent tools or the family's pages.
import { readFileSync } from 'node:fs';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { addNote, notesFor, sortNotes, undoNote } from './organise.js';
import { checkInPage, dayPage, joinPage, remindersPage, renderAbout, renderWeek, shoppingPage, signedOutPage, weeklyPage } from './page.js';
import { defaultReminder, notify, pushKeys, validSubscription } from './push.js';
import { EMERGENCY } from './rules.js';
import { buildServer, localTime, TOPICS } from './tools.js';

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const ICON = readFileSync(new URL('./icon.png', import.meta.url));
const MANIFEST = JSON.stringify({ name: 'Village Elder', short_name: 'Village', start_url: '/', scope: '/', display: 'standalone', background_color: '#ebeafc', theme_color: '#4f46e5', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }] });
const SW_JS = `addEventListener('push',e=>{const d=e.data.json();e.waitUntil(registration.showNotification(d.title,{body:d.body,icon:'/icon.png',data:d.url,tag:d.tag}))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data))});`;
const RECORD_JS = readFileSync(new URL('./record.js', import.meta.url));
const REMIND_JS = `const b=document.querySelector('#on'),m=document.querySelector('#msg'),ok='serviceWorker'in navigator&&'PushManager'in window;
if(!ok){b.hidden=true;m.textContent='Save this page to your Home Screen first, then open it from there. The steps are below.'}
b.onclick=async()=>{try{if(await Notification.requestPermission()!=='granted'){m.textContent='Notifications are blocked. Turn them on for Village Elder in your phone settings.';return}
await navigator.serviceWorker.register('/sw.js');const r=await navigator.serviceWorker.ready;
const k=Uint8Array.from(atob(b.dataset.key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
const x=await fetch('/reminders/on',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(s)});
if(!x.ok)throw 0;m.textContent='Notifications are on for this phone. A test is on its way.'}catch(e){m.textContent='That did not work. Please try again.'}};`;
const JOIN_JS = `const k=location.hash.slice(1)||'';history.replaceState(null,'','/join');
fetch('/sign-in',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:k})}).then(r=>{if(r.ok)location.replace('/');else document.querySelector('p').textContent='This link no longer works. Ask a parent for a new one.'});`;

export function createApp({ store, base, get, send: deliver, ask, hear }) {
  const home = new URL(base);
  const mcp = createMcpHandler(({ authInfo }) => buildServer({ store, get, person: authInfo.extra.person, pageUrl: (c) => `${base}/week/${c.id}` }));
  const send = (body, status = 200, headers = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff', 'content-security-policy': CSP, ...(home.protocol === 'https:' ? { 'strict-transport-security': 'max-age=31536000' } : {}), ...headers } });
  const sort = () => { if (ask) sortNotes({ store, ask }).catch((e) => console.error('Sorting failed:', e.message)); };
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
    if (url.pathname === '/join') return send(joinPage());
    if (url.pathname === '/join.js') return send(JOIN_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/sw.js') return send(SW_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/reminders.js') return send(REMIND_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/record.js') return send(RECORD_JS, 200, { 'content-type': 'text/javascript' });
    if (url.pathname === '/manifest.json') return send(MANIFEST, 200, { 'content-type': 'application/manifest+json' });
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
      if (!store.person(key)) return typed ? send(signedOutPage(true), 401) : send('No', 401);
      return send(null, typed ? 303 : 204, { ...(typed ? { location: '/' } : {}), 'set-cookie': `ve=${key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000${home.protocol === 'https:' ? '; Secure' : ''}` });
    }

    const person = store.person(req.headers.get('cookie')?.match(/(?:^|; )ve=([\w-]+)/)?.[1]);
    if (!person) return send(signedOutPage(), 401);
    const first = store.data.children[0];
    // The record may be read again while a request arrives, so find the person in the newest one before changing them.
    const me = () => store.data.people.find((p) => p.id === person.id) || person;
    if (url.pathname === '/' && req.method === 'GET') {
      return send(dayPage({ store, person, child: store.child(url.searchParams.get('child')) || first, urgent: url.searchParams.has('urgent') }));
    }
    if (url.pathname.startsWith('/week/') && req.method === 'GET') {
      const c = store.child(url.pathname.slice(6));
      return c ? send(renderWeek(c, store.updatesFor(person, c.id))) : send('Page not found', 404);
    }
    if (url.pathname === '/reminders' && req.method === 'GET') return send(remindersPage(person, person.reminder || defaultReminder(person), pushKeys(store).publicKey));
    if (url.pathname === '/reminders/on' && req.method === 'POST') {
      const s = await req.json().catch(() => null);
      if (!validSubscription(s)) return send('Not a phone address', 400);
      const p = me();
      p.push = [...(p.push || []).filter((x) => x.endpoint !== s.endpoint), { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }].slice(-5);
      p.reminder ||= defaultReminder(p);
      store.save();
      return send(String(await notify({ store, base: home.origin, personId: person.id, send: deliver })));
    }
    if (url.pathname === '/reminders/time' && req.method === 'POST') {
      const form = await req.formData();
      const time = String(form.get('time') || '');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return send('Choose a time.', 400);
      const p = me();
      p.reminder = { time, days: [...new Set(form.getAll('day').map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) };
      delete p.reminded_on;
      store.save();
      return go('/reminders');
    }
    if (url.pathname === '/check-in' && req.method === 'GET') return send(checkInPage(store, person, url.searchParams));
    // Talking and typing end up in the same place: words to be sorted.
    if (url.pathname === '/voice' && req.method === 'POST') {
      if (!(Number(req.headers.get('content-length')) > 0)) return send('Nothing was sent', 411);
      if (tooMany(person)) return send('Too many notes today', 429);
      const audio = Buffer.from(await req.arrayBuffer());
      let words;
      try { words = await hear(audio, [...store.data.children, ...store.data.people].map((x) => x.name), person.language); } catch (e) { console.error('A recording could not be read:', e.message.slice(0, 200)); return send('Could not listen to that', 500); }
      if (!/[a-z]/i.test(words)) return send('No words', 422);
      store.load();
      const note = addNote(store, person, words);
      sort();
      return send(note.id, 200, { 'content-type': 'text/plain' });
    }
    if (url.pathname === '/tell' && req.method === 'POST') {
      const words = String((await req.formData()).get('words') || '').trim();
      if (!words) return go('/check-in');
      if (tooMany(person)) return send('Too many notes today', 429);
      const note = addNote(store, person, words);
      sort();
      return go(`/check-in?note=${note.id}`);
    }
    if (['/tell/undo', '/tell/again'].includes(url.pathname) && req.method === 'POST') {
      const id = String((await req.formData()).get('id'));
      if (url.pathname === '/tell/undo') undoNote(store, person, id);
      else {
        const note = notesFor(store, person).find((n) => n.id === id && ['waiting', 'failed'].includes(n.status));
        if (note) { Object.assign(note, { status: 'waiting', tries: 0, next_try: undefined }); store.save(); sort(); }
      }
      return go(`/check-in?note=${id}`);
    }
    if (url.pathname === '/weekly' && person.role === 'parent') {
      if (req.method === 'GET') return send(weeklyPage(person));
      const form = await req.formData();
      if (form.has('remove')) store.removeTopics(person, [form.get('remove')]);
      if (form.has('topic')) store.addTopics(person, String(form.get('topic')).split('\n').map((x) => x.trim().slice(0, 300)).filter(Boolean));
      if (form.has('time')) {
        const [time, day] = [String(form.get('time')), Number(form.get('day'))];
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(day) || day < 0 || day > 6) return send('Choose a day and a time.', 400);
        const p = me();
        if (form.has('on')) p.weekly = { day, time }; else delete p.weekly;
        store.save();
      }
      return go('/weekly');
    }
    if (url.pathname === '/shopping' && req.method === 'GET') return send(shoppingPage(store.shopping(), person));
    if (url.pathname.startsWith('/shopping/') && req.method === 'POST') {
      const form = await req.formData();
      if (url.pathname === '/shopping/ordered') store.markOrdered(person, form.getAll('id').map(String));
      if (url.pathname === '/shopping/remove') store.removeShopping(person, form.get('id'));
      return go('/shopping');
    }
    if (url.pathname.startsWith('/about/') && req.method === 'GET') {
      const c = store.child(url.pathname.slice(7));
      return c ? send(renderAbout(c, person)) : send('Page not found', 404);
    }
    if (req.method === 'POST' && ['/add', '/delete'].includes(url.pathname)) {
      const form = await req.formData();
      const child = store.child(form.get('child')) || first;
      if (url.pathname === '/delete') { store.removeUpdate(person, form.get('id')); return go(`/?child=${child.id}`); }
      const ids = form.getAll('for').filter((id) => store.child(id));
      const text = String(form.get('text') || '').trim().slice(0, 600);
      const topic = form.get('topic');
      const when = String(form.get('when') || '');
      if (!ids.length || !text || !TOPICS.includes(topic)) return send('Choose a child and say what happened, then try again.', 400);
      store.addUpdate(person, { child_ids: ids, topic, text, when: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when) ? when : localTime() });
      return go(`/?child=${child.id}${EMERGENCY.test(text) ? '&urgent' : ''}`);
    }
    return send('Page not found', 404);
  };
}
