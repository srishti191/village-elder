// The family's own dictionary: names, products and dishes that a speech model is
// likely to get wrong. Each entry has the right spelling in "word" and, in
// "heard", ways it has come out wrong. It is used three times: the model is told
// to expect the words, known mistakes are put right, and the sorter uses the
// rest of the sentence to catch the others.
const tidy = (words) => [...new Map(words.map((w) => w.trim()).filter(Boolean).map((w) => [w.toLowerCase(), w])).values()];
const namesIn = (d) => [...d.children, ...(d.pets || []), ...d.people].map((x) => x.name);

export const expected = (store, person) => tidy([...namesIn(store.data), ...(store.data.dictionary || []).map((x) => x.word), ...store.data.children.flatMap((c) => store.dailyFor(person, c).map((x) => x.text))]);

// Puts known mistakes right. Only whole words match, and the longest go first.
export function putRight(text, dictionary = []) {
  const pairs = dictionary.flatMap((x) => x.heard.map((h) => [h, x.word])).sort((a, b) => b[0].length - a[0].length);
  if (!pairs.length) return text;
  const right = new Map(pairs.map(([h, w]) => [h.toLowerCase(), w]));
  const any = pairs.map(([h]) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?![\\p{L}\\p{N}])`, 'giu'), (m) => right.get(m.toLowerCase()) ?? m);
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

export function saveWord(store, person, { word, heard = [], remove = false }) {
  const d = store.data;
  const same = (x) => x.word.toLowerCase() === word.toLowerCase();
  const old = (d.dictionary || []).find(same);
  d.dictionary = (d.dictionary || []).filter((x) => !same(x));
  if (!remove) d.dictionary.push({ word, heard: tidy([...(old?.heard || []), ...heard]).filter((h) => h !== word), by: person.name });
  store.save();
}
