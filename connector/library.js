// Finds the pages of the experts' own books that fit a question. The books are
// the family's own copies, kept in the library folder of their private notes.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const COMMON = new Set('a about after again all also am an and any are as at be because been before being but by can could did do does doing don down for from get go going got had has have he her here him his how i if in into is it its just like make me more my next no not now of off on one or our out over really right say says she should so some still such than that the their them then there these they thing things this to too try up us very want wants was we what when where which while who why will with would you your child children kid kids baby toddler parent'.split(' '));
const stem = (w) => w.replace(/(ing|edly|ed|es|s|ly)$/, '');
const wordsIn = (text) => (text.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !COMMON.has(w)).map(stem).filter((w) => w.length > 2);

let shelf;
function load(folder) {
  if (shelf?.folder === folder) return shelf;
  const passages = [];
  const dirs = (() => { try { return readdirSync(folder).filter((d) => statSync(join(folder, d)).isDirectory()); } catch { return []; } })();
  for (const book of dirs) for (const f of readdirSync(join(folder, book)).filter((x) => /\.(md|txt)$/.test(x))) {
    let heading = '', text = '';
    const keep = () => { if (text.length > 200) passages.push({ book, heading, text: text.trim() }); text = ''; };
    for (const p of readFileSync(join(folder, book, f), 'utf8').split(/\n\s*\n/)) {
      if (/^#/.test(p.trim())) { keep(); heading = p.trim().replace(/^#+\s*/, '').slice(0, 120); continue; }
      if (text.length + p.length > 1500) keep();
      text += `${p.trim().replace(/\s+/g, ' ').slice(0, 3000)}\n`;
    }
    keep();
  }
  const seen = new Map();
  for (const p of passages) {
    p.count = new Map();
    for (const w of wordsIn(`${p.heading} ${p.heading} ${p.text}`)) p.count.set(w, (p.count.get(w) || 0) + 1);
    for (const w of p.count.keys()) seen.set(w, (seen.get(w) || 0) + 1);
  }
  return (shelf = { folder, passages, seen });
}

export function findPassages(folder, question, most = 8, first) {
  const { passages, seen } = load(folder);
  const asked = new Set(wordsIn(question));
  const score = (p) => [...asked].reduce((sum, w) => {
    const n = p.count.get(w) || 0;
    return sum + (n ? Math.log(1 + passages.length / seen.get(w)) * (n * 2.2) / (n + 0.6 + 0.6 * p.text.length / 1300) : 0);
  }, 0);
  const best = passages.map((p) => ({ p, s: score(p) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  // The book the family trusts most on this subject always gets a say.
  const lead = first ? best.filter((x) => x.p.book === first).slice(0, 2) : [];
  // Take no more than half from one book, so that a second expert can be heard.
  const taken = {};
  return [...lead, ...best.filter((x) => x.s > best[0].s * 0.45 && !lead.includes(x))].filter(({ p }) => (taken[p.book] = (taken[p.book] || 0) + 1) <= most / 2).slice(0, most).map(({ p: { book, heading, text } }) => ({ book, heading, text }));
}
