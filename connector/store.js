// Keeps one family's record in one JSON file, shared by everyone who has access.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { lockWith, newNumber, opens, validNumber } from './lock.js';
import { milestoneText } from './milestones.js';

const hash = (key) => createHash('sha256').update(key).digest('hex');
export const newId = () => randomBytes(8).toString('hex');
export const ROLES = ['parent', 'nanny'];

// Before the first change each day, keep a copy of the record as it was. The
// newest 30 copies stay. They are on the same computer, so they help with a
// mistake or a damaged file, but not with a lost computer.
function backUp(file) {
  if (!existsSync(file)) return;
  const folder = join(dirname(file), 'backups');
  const now = new Date();
  const name = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;
  if (existsSync(join(folder, name))) return;
  const record = JSON.parse(readFileSync(file, 'utf8')); // Never keep a damaged copy.
  // People's raw words are deleted after a week, so they don't go into the copies.
  if (record.notes) record.notes = record.notes.filter((n) => ['waiting', 'failed'].includes(n.status));
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  writeFileSync(join(folder, name), JSON.stringify(record, null, 1), { mode: 0o600 });
  const copies = readdirSync(folder).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
  for (const old of copies.slice(0, -30)) unlinkSync(join(folder, old));
}

// The shopping list is kept in these parts. "home" is for anything else.
export const LISTS = ['groceries', 'baby', 'cook', 'home'];

export function openStore(file) {
  let data = { people: [], children: [], updates: [], events: {} };
  const store = {
    get data() { return data; },
    // Read the file again before each request, so a removed person loses access at once.
    load() {
      if (!file) return;
      try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    },
    save() {
      if (!file) return;
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      backUp(file);
      writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 1), { mode: 0o600 });
      renameSync(`${file}.tmp`, file);
    },
    find: (name) => data.children.find((c) => c.name.toLowerCase() === name.trim().toLowerCase()),
    child: (id) => data.children.find((c) => c.id === id),
    // Pets share the updates, appointments and weights, but have their own simple record.
    pet: (name) => (data.pets || []).find((p) => p.name.toLowerCase() === name.trim().toLowerCase()),
    anyone: (name) => store.find(name) || store.pet(name),
    named: (id) => [...data.children, ...(data.pets || [])].find((c) => c.id === id)?.name,
    // Marks one of a pet's jobs as done, and gives back what was there before.
    petCare(person, pet, { item, done_on, next_due }) {
      const same = (pet.care ||= []).find((x) => x.item.toLowerCase() === item.toLowerCase());
      const before = same ? { ...same } : null;
      const now = { ...(same || { id: newId(), item }), last: done_on, by: person.name };
      // A job that comes around every few months sets its own next date.
      if (!next_due && now.every_months) { const d = new Date(`${done_on}T12:00Z`), day = d.getUTCDate(); d.setUTCMonth(d.getUTCMonth() + now.every_months); if (d.getUTCDate() !== day) d.setUTCDate(0); next_due = d.toISOString().slice(0, 10); }
      if (next_due) now.next_due = next_due; else delete now.next_due;
      if (same) { for (const k of Object.keys(same)) delete same[k]; Object.assign(same, now); } else pet.care.push(now);
      store.save();
      return { id: now.id, before };
    },
    person: (key) => (key ? data.people.find((p) => p.key_hash === hash(key)) : undefined),
    // Only a hash is kept, so a lost key can be replaced but not read back.
    addPerson(name, role, { tests = false, weekly = false, language } = {}) {
      if (!ROLES.includes(role)) throw new Error(`The role must be ${ROLES.join(' or ')}.`);
      if (data.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) throw new Error(`${name} already has access.`);
      if (weekly && role !== 'parent') throw new Error('Only a parent can get the weekly summary.');
      if (tests && role !== 'parent') throw new Error('Only a parent can be given test results.');
      const key = randomBytes(24).toString('base64url');
      data.people.push({ id: newId(), name, role, adds_tests: tests, ...(language ? { language } : {}), ...(weekly ? { weekly: { day: 0, time: '12:00' } } : {}), key_hash: hash(key) });
      store.save();
      return key;
    },
    // The number that opens the app for one person. Only a scrambled copy is kept. Two people
    // can't share one, because the number says who they are.
    setNumber(name, number) {
      const p = data.people.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!p) throw new Error(`Nobody called ${name} has access.`);
      const taken = (n) => data.people.some((x) => x !== p && opens(n, x.number));
      if (number && (!validNumber(number) || taken(number))) throw new Error('Choose another six-digit number. It must not be too simple.');
      while (!number || taken(number)) number = newNumber();
      p.number = lockWith(number);
      store.save();
      return number;
    },
    removePerson(name) {
      const before = data.people.length;
      data.people = data.people.filter((p) => p.name.toLowerCase() !== name.toLowerCase());
      store.save();
      return data.people.length < before;
    },
    addUpdate(person, { child_ids, topic, text, when, amount, oz, stool, where, times, parents_only = false }) {
      const u = { id: newId(), child_ids, topic, text, when, ...(topic === 'Food' && amount ? { amount } : {}), ...(['Food', 'Drinks'].includes(topic) && oz ? { oz } : {}), ...(topic === 'Poop' && stool ? { stool } : {}), ...(['Poop', 'Pee and potty'].includes(topic) && where ? { where } : {}), ...(times > 1 ? { times } : {}), by: person.name, by_id: person.id, parents_only: person.role === 'parent' && parents_only };
      data.updates.push(u);
      store.save();
      return u;
    },
    // Things to order: everything still needed, plus what was ordered in the last week.
    shopping() {
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
      const all = data.shopping || [];
      return { needed: all.filter((x) => !x.ordered_at).sort((a, b) => b.urgent - a.urgent), ordered: all.filter((x) => x.ordered_at > weekAgo) };
    },
    addShopping(person, { item, details = '', urgent = false, list = 'home' }) {
      const same = store.shopping().needed.find((x) => x.item.toLowerCase() === item.toLowerCase() && (x.list || 'home') === list);
      if (same) {
        if (details) same.details = details;
        same.urgent ||= urgent;
      } else (data.shopping ||= []).push({ id: newId(), item, details, urgent, list, by: person.name, added_at: new Date().toISOString() });
      store.save();
      return !same;
    },
    markOrdered(person, ids) {
      const found = store.shopping().needed.filter((x) => ids.includes(x.id));
      if (found.length !== new Set(ids).size) return null;
      for (const x of found) Object.assign(x, { ordered_at: new Date().toISOString(), ordered_by: person.name });
      store.save();
      return found;
    },
    // For something marked by mistake.
    needAgain(person, id) {
      const x = store.shopping().ordered.find((y) => y.id === id);
      if (!x) return false;
      delete x.ordered_at; delete x.ordered_by;
      store.save();
      return true;
    },
    // Everyone with access shares the list, so anyone can change any of it. Gives back what was there before.
    changeShopping(person, { id, item, details, list, urgent, remove }) {
      const x = store.shopping().needed.find((y) => y.id === id);
      if (!x) return null;
      const before = { ...x };
      if (remove) data.shopping = data.shopping.filter((y) => y !== x);
      else Object.assign(x, item ? { item } : {}, details != null ? { details } : {}, list ? { list } : {}, urgent != null ? { urgent } : {});
      store.save();
      return before;
    },
    removeShopping(person, id) {
      const x = store.shopping().needed.find((y) => y.id === id);
      if (!x) return false;
      data.shopping = data.shopping.filter((y) => y !== x);
      store.save();
      return true;
    },
    // Things done every day, such as a drink that must not be forgotten. A tick lasts for the day,
    // and shows who did it, so that nobody does it twice.
    dailyFor: (person, c) => (c.daily || []).filter((x) => person.role === 'parent' || !x.parents_only).sort((a, b) => a.time.localeCompare(b.time)),
    markDaily(person, id, today, done) {
      const x = data.children.flatMap((c) => store.dailyFor(person, c)).find((y) => y.id === id);
      if (!x || (done && x.done?.date === today)) return false;
      // The days are kept, so that anyone looking for a pattern can see which were missed.
      x.days = (x.days || []).filter((d) => d !== today);
      if (done) { x.done = { date: today, by: person.name, at: new Date().toISOString() }; x.days = [...x.days, today].slice(-90); } else delete x.done;
      store.save();
      return true;
    },
    // Library books to take back. Two books can share a title, so the author counts too.
    loans: () => (data.loans || []).filter((x) => !x.returned_at).sort((a, b) => a.due.localeCompare(b.due)),
    addLoans(list) {
      const key = (x) => `${x.title}|${x.author}`.toLowerCase().replace(/[^a-z0-9|]/g, '');
      for (const x of list) {
        const same = (data.loans ||= []).find((y) => key(y) === key(x));
        // If the library writes about a book again, it hasn't been checked in there.
        if (same) { same.due = x.due; delete same.returned_at; delete same.returned_by; } else data.loans.push({ id: newId(), title: x.title, author: x.author, due: x.due });
      }
      const old = new Date(Date.now() - 60 * 864e5).toISOString();
      data.loans = (data.loans || []).filter((x) => !(x.returned_at < old));
      store.save();
    },
    markReturned(person, ids, back = true) {
      const found = (data.loans || []).filter((x) => ids.includes(x.id) && !!x.returned_at !== back);
      for (const x of found) if (back) Object.assign(x, { returned_at: new Date().toISOString(), returned_by: person.name }); else { delete x.returned_at; delete x.returned_by; }
      if (found.length) store.save();
      return found.map((x) => x.id);
    },
    // Games that someone loved are kept for good, and come back now and then.
    love(childId, title) {
      const c = [...data.children, ...(data.pets || [])].find((x) => x.id === childId);
      if (!c) return false;
      const had = (c.loved || []).some((x) => x.title === title);
      const x = [...(c.today?.cards || []), ...(c.today?.moment ? [c.today.moment] : []), ...(c.ideas || [])].find((y) => y.title === title);
      if (had) c.loved = c.loved.filter((y) => y.title !== title); else if (x) (c.loved ||= []).unshift({ title: x.title, text: x.text }); else return false;
      store.save();
      return true;
    },
    // Gives back what was there before, so that it can be undone. False means it isn't on the list.
    markMilestone(person, c, id, status) {
      if (!milestoneText(id)) return false;
      const before = c.milestones?.[id] || null;
      if (status === 'not marked') { if (c.milestones) delete c.milestones[id]; } else (c.milestones ||= {})[id] = { status, by: person.name, at: new Date().toISOString() };
      store.save();
      return before;
    },
    // Appointments and other dated plans, soonest first. Past ones stop showing the next day.
    comingUp: (person, today) => (data.coming_up || [])
      .filter((x) => x.start.slice(0, 10) >= today && (person.role === 'parent' || !x.parents_only))
      .sort((a, b) => a.start.localeCompare(b.start)),
    addComingUp(person, { child_ids, what, start, arrive_by, where = '', parents_only = false }) {
      const same = (data.coming_up || []).find((x) => x.start === start && x.what.toLowerCase() === what.toLowerCase() && x.child_ids.join() === child_ids.join());
      if (same) return null;
      const x = { id: newId(), child_ids, what, start, ...(arrive_by ? { arrive_by } : {}), where, by: person.name, by_id: person.id, parents_only: person.role === 'parent' && parents_only };
      (data.coming_up ||= []).push(x);
      store.save();
      return x;
    },
    // A parent can cancel anything. A nanny can cancel only what they added.
    removeComingUp(person, id) {
      const x = (data.coming_up || []).find((y) => y.id === id);
      if (!x || (person.role !== 'parent' && x.by_id !== person.id)) return null;
      data.coming_up = data.coming_up.filter((y) => y !== x);
      store.save();
      return x;
    },
    // What one parent wants to hear about each week. Nobody else sees the list.
    addTopics(person, texts) {
      const p = data.people.find((x) => x.id === person.id);
      const added = [];
      for (const text of texts) {
        if ((p.topics ||= []).length >= 20 || p.topics.some((t) => t.text.toLowerCase() === text.toLowerCase())) continue;
        p.topics.push({ id: newId(), text });
        added.push(p.topics.at(-1).id);
      }
      store.save();
      return added;
    },
    removeTopics(person, ids) {
      const p = data.people.find((x) => x.id === person.id);
      p.topics = (p.topics || []).filter((t) => !ids.includes(t.id));
      store.save();
    },
    updatesFor: (person, childId) => data.updates
      .filter((u) => u.child_ids.includes(childId) && (person.role === 'parent' || !u.parents_only))
      .sort((a, b) => b.when.localeCompare(a.when)),
    // Something already recorded for the same child at nearly the same time.
    nearby(person, child_ids, topic, when) {
      const minutes = (s) => Date.parse(`${s}Z`) / 60000;
      return data.updates.find((u) => u.topic === topic && u.child_ids.some((id) => child_ids.includes(id))
        && (person.role === 'parent' || !u.parents_only) && Math.abs(minutes(u.when) - minutes(when)) <= 45);
    },
    // Changes to standing facts are kept, so it is always clear who changed what.
    note(person, child, text) {
      (child.history ||= []).push({ at: new Date().toISOString(), by: person.name, text });
      store.save();
    },
    removeUpdate(person, id) {
      const u = data.updates.find((x) => x.id === id);
      if (!u || (person.role !== 'parent' && u.by_id !== person.id)) return false;
      data.updates = data.updates.filter((x) => x !== u);
      store.save();
      return true;
    },
  };
  store.load();
  return store;
}
