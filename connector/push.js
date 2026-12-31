// Sends each person a reminder on their phone at the time they chose.
import * as webpush from 'web-push';

// Phones only ever give addresses at these services. Refuse anything else, so
// nobody can make this computer send requests somewhere of their choosing.
const SERVICES = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;

export function validSubscription(s) {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && !u.port && SERVICES.test(u.hostname) && s.endpoint.length < 1000
      && /^[\w-]{80,100}=*$/.test(s.keys.p256dh) && /^[\w-]{20,30}=*$/.test(s.keys.auth);
  } catch { return false; }
}

export function pushKeys(store) {
  if (!store.data.push_keys) { store.data.push_keys = webpush.generateVAPIDKeys(); store.save(); }
  return store.data.push_keys;
}

// A parent who gets the weekly summary isn't also asked for an update every day.
export const defaultReminder = (person) => (person.role === 'nanny' ? { time: '15:00', days: [1, 2, 3, 4, 5] } : { time: '20:00', days: person.weekly ? [] : [0, 1, 2, 3, 4, 5, 6] });
const CHECK_IN = { title: 'How was the day?', body: 'Tap, then just talk. Village Elder will sort it out.', url: '/check-in', tag: 'check-in' };
const CHECK_IN_SPANISH = { ...CHECK_IN, title: '¿Cómo estuvo el día?', body: 'Toca y cuéntalo con tus palabras. Village Elder lo organiza.' };

// The text appears on a locked screen, so it never says anything about a child.
export async function notify({ store, base, personId, send = webpush.sendNotification, message }) {
  const keys = pushKeys(store);
  const person = store.data.people.find((p) => p.id === personId);
  const body = JSON.stringify(message || (person?.language === 'Spanish' ? CHECK_IN_SPANISH : CHECK_IN));
  let sent = 0;
  for (const sub of [...(person?.push || [])]) {
    try {
      await send(sub, body, { TTL: 3600, timeout: 10000, vapidDetails: { subject: base, publicKey: keys.publicKey, privateKey: keys.privateKey } });
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        store.load();
        const p = store.data.people.find((x) => x.id === personId);
        if (p) { p.push = (p.push || []).filter((x) => x.endpoint !== sub.endpoint); store.save(); }
      } else console.error(`A reminder could not be sent (${e.statusCode || e.code || 'no answer'}).`);
    }
  }
  return sent;
}

// Runs every half minute. If the program was down at the exact time, it still
// sends the reminder for up to half an hour.
export async function sendDue({ store, base, send, now = new Date() }) {
  store.load();
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const due = store.data.people.filter((p) => {
    if (!p.push?.length || !p.reminder || p.reminded_on === today || !p.reminder.days.includes(now.getDay())) return false;
    const [h, m] = p.reminder.time.split(':').map(Number);
    return minutes >= h * 60 + m && minutes < h * 60 + m + 30;
  });
  for (const p of due) p.reminded_on = today;
  if (due.length) store.save();
  for (const p of due) await notify({ store, base, personId: p.id, send });
  return due.map((p) => p.name);
}
