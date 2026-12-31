// The lock on the app. Each person has their own six-digit number, which also says
// who they are. It is asked for every time the app is opened, and again after a
// quarter of an hour away. Claude's connection doesn't use this. It has its own key.
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';

const AWAY = 15 * 60_000, DAY = 864e5;
const scramble = (number, salt) => scryptSync(number, salt, 32);
const hash = (s) => createHash('sha256').update(s).digest('hex');
export const validNumber = (n) => /^\d{6}$/.test(n) && new Set(n).size > 2 && !'0123456789'.includes(n) && !'9876543210'.includes(n);
export const newNumber = () => { for (;;) { const n = String(randomInt(0, 1e6)).padStart(6, '0'); if (validNumber(n)) return n; } };
export const lockWith = (number) => { const salt = randomBytes(16).toString('hex'); return { salt, hash: scramble(number, salt).toString('hex') }; };
export const opens = (number, lock) => !!lock && timingSafeEqual(scramble(number, lock.salt), Buffer.from(lock.hash, 'hex'));

export function createLock(store, now = () => Date.now()) {
  const sessions = new Map();
  let wrong = []; // When, and from which known phone, or '' for a new one.
  const recent = (device) => wrong.filter((w) => w.device === device && w.at > now() - (device ? AWAY : DAY)).length;
  return {
    // A six-digit number could be guessed with enough tries, so tries are few. All phones
    // that have never been used here share ten wrong tries a day. A family's own phones
    // are counted apart, so that a stranger's guesses never lock the family out.
    enter(number, cookie) {
      const known = cookie && (store.data.devices || []).find((d) => d.hash === hash(cookie)), device = known ? known.hash : '';
      wrong = wrong.filter((w) => w.at > now() - DAY);
      if (recent(device) >= 10) return { wait: true };
      const person = /^\d{6}$/.test(number) && store.data.people.find((p) => opens(number, p.number));
      if (!person) { wrong.push({ at: now(), device }); return {}; }
      wrong = wrong.filter((w) => !device || w.device !== device);
      const token = randomBytes(24).toString('base64url');
      sessions.set(token, { id: person.id, lock: person.number.hash, seen: now(), fresh: true });
      if (known) return { person, token };
      const phone = randomBytes(24).toString('base64url');
      store.data.devices = [...(store.data.devices || []), { hash: hash(phone), at: new Date(now()).toISOString() }].slice(-40);
      store.save();
      return { person, token, phone };
    },
    // Changing someone's number, or removing them, closes the app wherever it is open.
    who(token) {
      const s = sessions.get(token), person = s && store.data.people.find((p) => p.id === s.id);
      if (!s || !person || person.number?.hash !== s.lock || s.seen < now() - AWAY) { sessions.delete(token); return undefined; }
      s.seen = now();
      return person;
    },
    // True only once after the number was entered, so that opening the address again asks again.
    first(token) { const s = sessions.get(token), yes = !!s?.fresh; if (s) s.fresh = false; return yes; },
    leave: (token) => sessions.delete(token),
  };
}
