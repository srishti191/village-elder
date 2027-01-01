// The family's own dictionaries: names, products and dishes that a speech model
// is likely to get wrong. There is one for each language people speak to the app
// in, and each person uses and teaches only their own. An entry has:
//   word   the right spelling
//   heard  wrong versions that never mean anything else, which are always replaced
//   maybe  ordinary words it sometimes comes out as, judged from the sentence
//   seen   mistakes met once, which are learned if they happen again
//   never  wrong versions a parent took out, so they aren't learned again
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const tidy = (words) => [...new Map(words.map((w) => w.trim()).filter(Boolean).map((w) => [w.toLowerCase(), w])).values()];
const bare = (word) => ({ word, heard: [], maybe: [] });
// What a caregiver says every day. Without these, "popó" is heard as "poco".
const STARTERS = { Spanish: [{ ...bare('popó'), maybe: ['poco'] }, ...['pipí', 'pañal', 'pañales', 'toallitas', 'bacinica', 'estreñido', 'siesta', 'biberón', 'fórmula', 'merienda', 'babero', 'chupón', 'fiebre', 'vómito'].map(bare)] };

export const languageOf = (person) => person.language || 'English';
// The first version kept one list, in English.
export const wordsIn = (data, language) => (data.dictionaries?.[language] || (language === 'English' && data.dictionary) || STARTERS[language] || []).map((x) => ({ ...bare(x.word), ...x }));
function keep(data, language, list) {
  (data.dictionaries ||= {})[language] = list;
  if (language === 'English') delete data.dictionary;
}

// Everything the model should expect this person to say. Reminders and the
// shopping list are in English, so they only help someone who speaks English. Keep
// this short: given many long phrases, the model may read them out instead of listening.
export function expected(store, person) {
  const d = store.data, language = languageOf(person);
  const names = [...d.children, ...(d.pets || []), ...d.people].map((x) => x.name);
  const now = language === 'English' ? [...d.children.flatMap((c) => store.dailyFor(person, c).map((x) => x.text)), ...store.shopping().needed.map((x) => x.item)] : [];
  return tidy([...names, ...wordsIn(d, language).map((x) => x.word), ...now]).slice(0, 60);
}

const whole = (list) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
// Puts known mistakes right. Only whole words match, and the longest go first.
export function putRight(text, words) {
  const pairs = words.flatMap((x) => x.heard.map((h) => [h, x.word])).sort((a, b) => b[0].length - a[0].length);
  if (!pairs.length) return text;
  const right = new Map(pairs.map(([h, w]) => [h.toLowerCase(), w]));
  return text.replace(whole(pairs.map(([h]) => h)), (m) => right.get(m.toLowerCase()) ?? m);
}

// The sorter may put misheard words right, but may not reword what someone said:
// every word it adds has to come from the words the family uses.
const split = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
export function safeFix(before, after, known) {
  if (!after) return false;
  const allowed = new Set([...split(before), ...known.flatMap(split)]);
  const [a, b] = [split(before), split(after)];
  return b.every((w) => allowed.has(w)) && Math.abs(a.length - b.length) <= Math.max(3, a.length * 0.1);
}

// Learns from the mistakes the sorter found in what someone said. One is kept
// when it happens a second time, or straight away if the person pointed it out.
export function learn(store, person, found, said) {
  const language = languageOf(person), list = wordsIn(store.data, language), learned = [];
  // Words that only parents may see never get into a dictionary this way.
  const known = expected(store, { ...person, role: 'nanny' });
  for (const { heard, word: meant, ordinary, told } of found) {
    const word = known.find((w) => same(w, meant)), bad = heard.trim();
    if (!word || !bad || bad.length > 40 || known.some((w) => same(w, bad)) || !said.some((t) => t.search(whole([bad])) >= 0)) continue;
    let x = list.find((y) => same(y.word, word));
    if (!x) list.push(x = bare(word));
    if ([...x.heard, ...x.maybe, ...(x.never || [])].some((h) => same(h, bad)) || list.some((y) => y.heard.some((h) => same(h, bad)))) continue;
    if (told || x.seen?.some((h) => same(h, bad))) {
      x[ordinary ? 'maybe' : 'heard'].push(bad);
      x.seen = x.seen?.filter((h) => !same(h, bad));
      learned.push({ language, word, heard: bad });
    } else x.seen = [...(x.seen || []), bad].slice(-20);
  }
  if (found.length) keep(store.data, language, list);
  return learned;
}

export function saveWord(store, person, { language = languageOf(person), word, heard = [], sometimes = [], remove = false }) {
  const list = wordsIn(store.data, language), old = list.find((x) => same(x.word, word)), rest = list.filter((x) => x !== old);
  if (!remove) {
    const maybe = tidy([...(old?.maybe || []), ...sometimes]).filter((h) => h !== word);
    const never = (old?.never || []).filter((h) => ![...heard, ...sometimes].some((y) => same(y, h)));
    rest.push({ word, ...(never.length ? { never } : {}), maybe, heard: tidy([...(old?.heard || []), ...heard]).filter((h) => h !== word && !sometimes.some((m) => same(m, h))), by: person.name });
  }
  keep(store.data, language, rest);
  store.save();
}

// Takes out one wrong version and doesn't learn it again. Undoing a note only takes it out.
export function forget(store, { language, word, heard }, forever = true) {
  const list = wordsIn(store.data, language), x = list.find((y) => same(y.word, word));
  if (!x) return;
  for (const k of ['heard', 'maybe']) x[k] = x[k].filter((h) => !same(h, heard));
  if (forever) x.never = [...(x.never || []), heard];
  keep(store.data, language, list);
  store.save();
}
