// Gives someone access, or takes it away.
//   node people.js add "Mom" parent tests     ("tests" lets this parent add test results)
//   node people.js add "Dad" parent weekly   ("weekly" sends this parent a summary on Sundays at noon)
//   node people.js add "Rosa" nanny spanish  ("spanish" talks to this person in Spanish and saves in English)
//   node people.js link "Rosa"      (a new sign-in link, which works once within three days)
//   node people.js sign-out "Rosa"  (signs out all of this person's phones)
//   node people.js remove "Rosa"
import { BASE, STORE } from './config.js';
import { openStore } from './store.js';

const [action, name, role, ...extra] = process.argv.slice(2);
const store = openStore(STORE);
if (action === 'add' && name) {
  const key = store.addPerson(name, role, { tests: extra.includes('tests'), weekly: extra.includes('weekly'), language: extra.includes('spanish') ? 'Spanish' : undefined });
  const person = store.person(key);
  console.log(`${name}'s link, which works once within three days: ${BASE}/join#${store.invite(person)}\n${name}'s key for Claude: ${key}\nThis is shown once. Give it only to ${name}.`);
} else if (['link', 'sign-out'].includes(action) && name) {
  const person = store.data.people.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (!person) console.log(`Nobody called ${name} has access.`);
  else if (action === 'link') console.log(`${BASE}/join#${store.invite(person)}\nThis works once within three days. Give it only to ${person.name}.`);
  else { store.removePhones(person); console.log(`${person.name} is signed out everywhere.`); }
} else if (action === 'remove' && name) console.log(store.removePerson(name) ? `${name} no longer has access.` : `Nobody called ${name} has access.`);
else console.log(store.data.people.map((p) => `${p.name} (${p.role}${p.adds_tests ? ', adds test results' : ''}${p.weekly ? ', weekly summary' : ''}${p.language ? `, ${p.language}` : ''})`).join('\n') || 'Nobody has access yet.');
