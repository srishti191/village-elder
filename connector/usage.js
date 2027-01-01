// How the app is being used, for a weekly look at what helps and what doesn't.
// Only counts are kept, never what anyone said.
import { localTime } from './tools.js';

const dayAgo = (n) => localTime(new Date(Date.now() - n * 864e5)).slice(0, 10);

export function count(store, person, what) {
  const all = (store.data.usage ||= {}), mine = ((all[dayAgo(0)] ||= {})[person.id] ||= {});
  mine[what] = (mine[what] || 0) + 1;
  for (const day of Object.keys(all)) if (day < dayAgo(90)) delete all[day];
  store.save();
}

export function usageReport(store, person, days = 7) {
  const d = store.data, from = dayAgo(days - 1), until = localTime(new Date(Date.now() + 30 * 864e5));
  const week = Object.entries(d.usage || {}).filter(([day]) => day >= from);
  const sum = (id, what) => week.reduce((n, [, x]) => n + (x[id]?.[what] || 0), 0);
  return {
    from, to: dayAgo(0),
    people: d.people.map((p) => ({ name: p.name, role: p.role, days_used: week.filter(([, x]) => x[p.id]).length, times_opened: sum(p.id, 'visits'), voice_notes: sum(p.id, 'notes'), things_checked_off: sum(p.id, 'checks') })),
    cards: [...d.children, ...(d.pets || [])].map((c) => {
      const shown = [...(c.past || []).filter((x) => x.until >= from), ...(c.today?.cards || [])];
      return { for: c.name, now_shown: (c.today?.cards || []).map((x) => x.kind), shown: shown.length, done: shown.filter((x) => x.done).length, list: shown.map((x) => ({ kind: x.kind, title: x.title, done_by: x.done?.by || null })) };
    }),
    daily_reminders: d.children.flatMap((c) => store.dailyFor(person, c).map((x) => ({ for: c.name, what: x.text, days_done: (x.days || []).filter((y) => y >= from).length }))),
    story_times_attended: d.children.map((c) => ({ for: c.name, count: Object.values(c.went || {}).filter((x) => x.date >= from).length })),
    appointments_in_the_next_30_days: store.comingUp(person, dayAgo(0)).filter((x) => x.start <= until).map((x) => ({ for: x.child_ids.map((id) => store.named(id)), what: x.what, start: x.start, arrive_by: x.arrive_by, where: x.where })),
  };
}
