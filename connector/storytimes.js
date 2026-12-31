// Reads story times from a library calendar that runs on BiblioCommons.
import { LIBRARY } from './config.js';
const API = `https://gateway.bibliocommons.com/v2/libraries/${LIBRARY.system}/events`;
export const LIBRARIES = LIBRARY.branches;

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
