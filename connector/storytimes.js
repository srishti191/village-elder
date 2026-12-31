// Reads story times from a library calendar that runs on BiblioCommons.
import { LIBRARY } from './config.js';
const API = `https://gateway.bibliocommons.com/v2/libraries/${LIBRARY.system}/events`;
export const LIBRARIES = LIBRARY.branches;
const NEARBY = LIBRARY.nearby;

export async function findStoryTimes({ libraries, from, to }, get = fetch) {
  const found = [];
  for (let page = 1; page <= 10; page++) {
    const res = await get(`${API}?startDate=${from}&endDate=${to}&limit=100&page=${page}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`The library calendar answered with error ${res.status}.`);
    const { events, entities } = await res.json();
    for (const id of events.items) {
      const e = entities.events[id];
      const d = e?.definition;
      const place = entities.locations?.[d?.branchLocationId]?.name;
      if (!d || !place || d.isCancelled || !/story ?time/i.test(d.title)) continue;
      if (!libraries.some((l) => place.startsWith(l))) continue;
      found.push({
        id, title: d.title, start: d.start, end: d.end, library: place,
        ages: (d.audienceIds || []).map((a) => entities.eventAudiences?.[a]?.name?.replace(/^Kids: /, '')).filter(Boolean),
        url: `https://${LIBRARY.system}.bibliocommons.com/events/${id}`,
      });
    }
    if (events.items.length < 100) break;
  }
  return found.sort((a, b) => a.start.localeCompare(b.start));
}

// The nap or school time that an event runs into, if any.
export function clashes(c, e) {
  const weekend = [0, 6].includes(new Date(`${e.start.slice(0, 10)}T12:00Z`).getUTCDay());
  return (c.busy || []).find((b) => !(weekend && b.weekdays_only) && e.start.slice(11, 16) < b.to && e.end.slice(11, 16) > b.from);
}

// Goes by the title, because libraries describe ages in different ways.
export function suitsAge(e, months) {
  const t = `${e.title} ${(e.ages || []).join(' ')}`;
  if (/bab(y|ies)|infant|pre-?walk/i.test(e.title)) return months < 15;
  if (/toddler/i.test(e.title)) return months >= 12 && months < 36;
  if (/pre-?school/i.test(e.title)) return months >= 36;
  if (/famil|all ages|bedtime/i.test(e.title)) return true;
  return months < 12 ? /bab(y|ies)|infant/i.test(t) : months < 36 ? /toddler/i.test(t) : /pre-?school/i.test(t);
}

// Reads the next eight days twice a day, so that nobody has to look them up.
let trying = 0;
export async function refreshStoryTimes({ store, get, now = new Date() }) {
  if (!LIBRARY.system || !NEARBY.length || +now < trying) return;
  store.load();
  if (store.data.story_times?.at > new Date(+now - 12 * 36e5).toISOString()) return;
  trying = +now + 30 * 60_000;
  const day = (n) => { const d = new Date(+now + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const events = await findStoryTimes({ libraries: NEARBY, from: day(0), to: day(8) }, get);
  store.load();
  store.data.story_times = { at: now.toISOString(), events };
  store.save();
}
