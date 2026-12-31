// Gives someone access, or takes it away.
//   node people.js add "Mom" parent tests     ("tests" lets this parent add test results)
//   node people.js add "Dad" parent weekly   ("weekly" sends this parent a summary on Sundays at noon)
//   node people.js add "Rosa" nanny spanish  ("spanish" talks to this person in Spanish and saves in English)
//   node people.js number "Rosa"            (gives them a new number for opening the app. Add six digits to choose it)
//   node people.js remove "Rosa"
import { BASE, STORE } from './config.js';
import { openStore } from './store.js';

const [action, name, role, ...extra] = process.argv.slice(2);
const store = openStore(STORE);
if (action === 'add' && name) {
  const key = store.addPerson(name, role, { tests: extra.includes('tests'), weekly: extra.includes('weekly'), language: extra.includes('spanish') ? 'Spanish' : undefined });
  console.log(`${name} opens ${BASE} with the number ${store.setNumber(name)}\n${name}'s key for Claude: ${key}\nThese are shown once. Give them only to ${name}.`);
} else if (action === 'number' && name) console.log(`${name}'s number is now ${store.setNumber(name, role)}`);
else if (action === 'remove' && name) console.log(store.removePerson(name) ? `${name} no longer has access.` : `Nobody called ${name} has access.`);
else console.log(store.data.people.map((p) => `${p.name} (${p.role}${p.adds_tests ? ', adds test results' : ''}${p.weekly ? ', weekly summary' : ''}${p.language ? `, ${p.language}` : ''})`).join('\n') || 'Nobody has access yet.');
