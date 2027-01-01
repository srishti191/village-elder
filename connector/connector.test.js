import './example-library.js';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createApp } from './app.js';
import { answerQuestions, checkCredits, familyNotes } from './elder.js';
import { EXPERTS, tipsFor } from './experts.js';
import { findPassages } from './library.js';
import { addNote, forgetOldNotes, sortNotes } from './organise.js';
import { translateNew } from './state.js';
import { notify, sendDue, validSubscription } from './push.js';
import { limitedArgs } from './helper-agent.js';
import { listen } from './listen.js';
import { expected, forget, learn, putRight, safeFix, wordsIn } from './dictionary.js';
import { onlyList, readOut } from './local-ai.js';
import { cookText, cookWeek, writeCook } from './cook.js';
import { sortShops } from './shops.js';
import { checkMeals, EMERGENCY } from './rules.js';
import { openStore } from './store.js';
import { clashes, suitsAge } from './storytimes.js';
import { localTime } from './tools.js';
import { readMail } from './mail.js';
import { writeToday } from './today.js';
import { calmFor } from './calm.js';
import { lastDue, writeWeek } from './week.js';
import { sendWeekly } from './weekly.js';

const base = 'http://test.local';
const monthsAgo = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return localTime(d).slice(0, 10); };
const today = localTime().slice(0, 10);
const calendar = async () => Response.json({
  events: { items: ['e1', 'e2', 'e3'] },
  entities: {
    locations: { MA: { name: 'Maple Library' }, OA: { name: 'Oak Library' } }, eventAudiences: { a: { name: 'Kids: Toddlers' } },
    events: {
      e1: { definition: { title: 'Toddler Storytime', start: `${today}T10:30`, end: `${today}T11:00`, branchLocationId: 'MA', audienceIds: ['a'] } },
      e2: { definition: { title: 'Family Storytime', start: `${today}T10:30`, end: `${today}T11:00`, branchLocationId: 'OA' } },
      e3: { definition: { title: 'Tax help', start: `${today}T10:30`, end: `${today}T11:00`, branchLocationId: 'MA' } },
    },
  },
});
const plan = (meal, extra = {}) => ({ child: 'Maya', week_start: today, focus: 'A calm week.', activities: [{ name: 'Sock match', how: 'Find the pairs.', household_items: ['socks'] }], meals: [meal], day_shape: ['Breakfast'], story_time_ids: [], ...extra });
const dal = { name: 'Lentil dal and rice', ingredients: ['lentils', 'rice'], how_to_serve: 'Cook until soft.' };

async function family(get = calendar, send, { ask, hear } = {}) {
  const store = openStore();
  const app = createApp({ store, base, get, send, ask, hear });
  const clients = [];
  const join = async (name, role, options) => {
    const key = store.addPerson(name, role, options);
    const phone = store.addPhone(store.person(key));
    const client = new Client({ name: 'test', version: '1' }, { versionNegotiation: { mode: 'auto' } });
    await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } }, fetch: (u, i) => app(new Request(u, i)) }));
    clients.push(client);
    const call = async (tool, args) => { const r = await client.callTool({ name: tool, arguments: args }); return { bad: !!r.isError, text: r.content[0].text }; };
    const tools = async () => (await client.listTools()).tools.map((t) => t.name);
    const web = (path, form, headers = { origin: base }) => app(new Request(base + path, { headers: { cookie: `ve=${phone}`, ...(form ? headers : {}) }, ...(form ? { method: 'POST', body: new URLSearchParams(form) } : {}) }));
    const connectAgain = async () => {
      const c = new Client({ name: 'test', version: '1' }, { versionNegotiation: { mode: 'auto' } });
      await c.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } }, fetch: (u, i) => app(new Request(u, i)) }));
      const text = c.getInstructions();
      await c.close();
      return text;
    };
    const state = async () => (await web('/state')).json();
    return { key, phone, client, call, tools, web, state, connectAgain };
  };
  const [mom, dad] = [await join('Mom', 'parent', { tests: true }), await join('Dad', 'parent', { weekly: true })];
  await mom.call('save_child', { name: 'Maya', birth_date: monthsAgo(40), allergies: ['egg'] });
  await mom.call('save_child', { name: 'Leo', birth_date: monthsAgo(11), allergies: [] });
  const nanny = await join('Rosa', 'nanny');
  return { store, app, mom, dad, nanny, end: () => Promise.all(clients.map((c) => c.close())) };
}

test('three people share one memory', async () => {
  const f = await family();
  await f.nanny.call('add_update', { children: ['Maya'], topic: 'Food', text: 'Ate all her lentils.' });
  await f.dad.call('add_update', { children: ['maya', 'Leo'], topic: 'Story time', text: 'Went to Maple.' });
  const id = f.store.find('Leo').id;
  await f.nanny.call('add_update', { children: ['Leo'], topic: 'Poop', text: 'Soft <b>poop</b>', when: `${today}T00:01` });
  const maya = JSON.parse((await f.mom.call('look_up_child', { child: 'Maya' })).text);
  assert.match(f.nanny.client.getInstructions(), /children: Maya, Leo/);
  assert.deepEqual(maya.updates.map((u) => u.by).sort(), ['Dad', 'Rosa']);
  const leo = JSON.parse((await f.dad.call('look_up_child', { child: 'Leo' })).text);
  assert.deepEqual(leo.updates.map((u) => u.topic).sort(), ['Poop', 'Story time']);
  const seen = (await f.dad.state()).children.find((c) => c.id === id).updates.find((u) => u.topic === 'Poop');
  assert.deepEqual([seen.by, seen.when, seen.text], ['Rosa', `${today}T00:01`, 'Soft <b>poop</b>']);
  const version = (await f.dad.web('/state')).headers.get('x-version');
  assert.equal((await f.dad.web(`/state?v=${version}`)).status, 204);
  await f.nanny.call('add_update', { children: ['Leo'], topic: 'Mood', text: 'Happy.' });
  assert.equal((await f.dad.web(`/state?v=${version}`)).status, 200);
  await f.end();
});

test('the nanny has less access than the parents', async () => {
  const f = await family();
  const tools = await f.nanny.tools();
  assert.ok(tools.includes('add_update') && !tools.includes('save_child') && !tools.includes('save_week_plan'));
  await f.mom.call('add_update', { children: ['Maya'], topic: 'Health', text: 'Secret visit.', parents_only: true });
  const id = f.store.find('Maya').id;
  assert.ok((await f.dad.call('look_up_child', { child: 'Maya' })).text.includes('Secret'));
  assert.ok(!(await f.nanny.call('look_up_child', { child: 'Maya' })).text.includes('Secret'));
  for (const p of ['/state', `/week/${id}`]) assert.ok(!(await (await f.nanny.web(p)).text()).includes('Secret'));
  const secret = f.store.data.updates[0].id;
  assert.ok((await f.nanny.call('remove_update', { id: secret })).bad);
  await f.nanny.web('/delete', { child: id, id: secret });
  assert.equal(f.store.data.updates.length, 1);
  assert.ok(!(await f.dad.call('remove_update', { id: secret })).bad);
  await f.end();
});

test('growth and allergies are shared, and test results are protected', async () => {
  const f = await family();
  const id = f.store.find('Maya').id;
  assert.ok((await f.mom.tools()).includes('save_test_result'));
  for (const p of [f.dad, f.nanny]) assert.ok(!(await p.tools()).includes('save_test_result'));
  await f.mom.call('save_test_result', { child: 'Maya', date: today, test: 'CBC', result: 'Hemoglobin 11.3', for_everyone: 'Iron is a little low. Offer lentils with fruit.' });
  await f.mom.call('save_test_result', { child: 'Maya', date: today, test: 'Scan', result: 'Hidden scan' });
  const seen = async (p) => (await p.call('look_up_child', { child: 'Maya' })).text + await (await p.web(`/about/${id}`)).text();
  assert.match(await seen(f.dad), /11\.3[^]*Hidden scan/);
  const n = await seen(f.nanny);
  assert.ok(n.includes('Iron is a little low') && !/11\.3|Hidden scan|CBC/.test(n));
  assert.ok(!(await f.nanny.call('add_measurement', { child: 'Maya', date: today, weight_lb: 30 })).bad);
  assert.match((await f.dad.call('add_measurement', { child: 'Maya', date: today, weight_lb: 40 })).text, /before was 30/);
  assert.ok((await f.nanny.call('add_measurement', { child: 'Maya', date: '2999-01-01', weight_lb: 30 })).bad);
  await f.nanny.call('change_allergy', { child: 'Maya', allergy: 'Kiwi', action: 'add' });
  assert.ok((await f.nanny.call('change_allergy', { child: 'Maya', allergy: 'kiwi', action: 'remove' })).bad);
  assert.match((await f.mom.call('change_allergy', { child: 'Maya', allergy: 'kiwi', action: 'remove' })).text, /Rosa added/);
  assert.ok(f.store.find('Maya').allergies.includes('Kiwi'));
  assert.ok(!(await f.mom.call('change_allergy', { child: 'Maya', allergy: 'kiwi', action: 'remove', both_parents_agree: true })).bad);
  assert.deepEqual(f.store.find('Maya').allergies, ['egg']);
  await f.end();
});

test('disagreements are kept or raised, never settled silently', async () => {
  const f = await family();
  const lunch = { children: ['Maya'], topic: 'Food', when: `${today}T12:00` };
  await f.nanny.call('add_update', { ...lunch, text: 'Ate all her pasta.', amount: 'All' });
  assert.match((await f.dad.call('add_update', { ...lunch, when: `${today}T12:20`, text: 'Ate pasta.' })).text, /Rosa already recorded/);
  assert.equal(f.store.data.updates.length, 1);
  await f.dad.call('add_update', { ...lunch, text: 'Left half her pasta.', amount: 'About half', separate: true });
  assert.equal(f.store.data.updates.length, 2);
  assert.ok(!(await f.dad.call('add_update', { ...lunch, when: `${today}T17:30`, text: 'Ate dal.' })).bad);
  await f.mom.call('save_care_instruction', { child: 'Maya', topic: 'Food', text: 'Add ghee to dinner.' });
  assert.match((await f.dad.call('save_care_instruction', { child: 'Maya', topic: 'Food', text: 'No ghee.' })).text, /Add ghee[^]*both want/);
  const old = f.store.find('Maya').care[0].id;
  assert.ok((await f.dad.call('save_care_instruction', { child: 'Maya', topic: 'Food', text: 'x', replaces: old, remove: true })).bad);
  assert.ok(!(await f.dad.call('save_care_instruction', { child: 'Maya', topic: 'Food', text: 'x', replaces: old, remove: true, both_parents_agree: true })).bad);
  assert.deepEqual(f.store.find('Maya').care.map((x) => x.text), ['No ghee.']);
  assert.ok(!(await f.nanny.tools()).includes('save_care_instruction'));
  await f.end();
});

test('the nanny asks for things and a parent orders them together', async () => {
  const f = await family();
  await f.nanny.call('add_to_shopping_list', { items: [{ item: 'Diapers for Maya', details: 'Size 5', urgent: true }, { item: 'Diapers for Leo' }] });
  await f.mom.call('add_to_shopping_list', { items: [{ item: 'Onions', list: 'cook' }] });
  assert.equal((await f.mom.state()).shopping.find((x) => x.item === 'Onions').list, 'cook');
  await f.mom.call('remove_from_shopping_list', { id: f.store.shopping().needed.find((x) => x.item === 'Onions').id });
  assert.match((await f.dad.call('add_to_shopping_list', { items: [{ item: 'diapers for leo', details: 'Size 4' }] })).text, /now has 2[^]*Already on it/);
  await f.nanny.call('add_to_shopping_list', { items: [{ item: '<i>Wipes</i>' }] });
  const list = async (p) => JSON.parse((await p.call('read_shopping_list', {})).text);
  const { needed } = await list(f.mom);
  assert.deepEqual(needed.map((x) => [x.item, x.details, x.by]), [['Diapers for Maya', 'Size 5', 'Rosa'], ['Diapers for Leo', 'Size 4', 'Rosa'], ['<i>Wipes</i>', '', 'Rosa']]);
  assert.deepEqual((await f.nanny.state()).shopping.map((x) => x.mine), [true, true, true]);
  // The nanny can buy, put back and change anything on it, whoever added it.
  await f.nanny.web('/shopping/ordered', { id: needed[0].id });
  assert.equal((await list(f.mom)).needed.length, 2);
  assert.equal((await f.nanny.state()).got[0].by, 'Rosa');
  await f.nanny.web('/shopping/back', { id: needed[0].id });
  assert.equal((await list(f.mom)).needed.length, 3);
  await f.mom.call('add_to_shopping_list', { items: [{ item: 'Eggs', list: 'groceries' }] });
  const eggs = () => f.store.shopping().needed.find((x) => /eggs/i.test(x.item));
  await f.nanny.call('change_shopping_item', { id: eggs().id, details: 'Two dozen' });
  assert.equal(eggs().details, 'Two dozen');
  addNote(f.store, f.store.data.people.find((p) => p.name === 'Rosa'), 'No eggs');
  await sortNotes({ store: f.store, ask: async (x) => x.shape.parse(sorted({ shopping_changes: [{ id: eggs().id, item: null, details: null, list: null, urgent: null, shop: null, remove: true }] })) });
  assert.equal(eggs(), undefined);
  await f.nanny.web('/tell/undo', { id: (await f.nanny.state()).talk.at(-1).id });
  assert.equal(eggs().details, 'Two dozen');
  await f.nanny.call('remove_from_shopping_list', { id: eggs().id });
  assert.ok((await f.mom.call('mark_ordered', { ids: [needed[0].id, 'nope'] })).bad);
  const both = new URLSearchParams([['id', needed[0].id], ['id', needed[1].id]]);
  await f.mom.web('/shopping/ordered', both);
  assert.deepEqual((await list(f.nanny)).ordered.map((x) => x.ordered_by), ['Mom', 'Mom']);
  assert.ok((await f.mom.connectAgain()).includes('Waiting to be ordered: 1 item.'));
  assert.ok(!(await f.nanny.connectAgain()).includes('Waiting'));
  assert.ok(!(await f.nanny.call('remove_from_shopping_list', { id: needed[2].id })).bad);
  assert.equal((await list(f.mom)).needed.length, 0);
  await f.end();
});

test('each person gets their own reminder, once a day, on their own phone', async () => {
  const sent = [];
  let fail;
  const send = async (sub, body) => { if (fail) throw Object.assign(new Error(), { statusCode: fail }); sent.push([sub.endpoint, body]); };
  const f = await family(calendar, send);
  const phone = (n, host = 'web.push.apple.com') => ({ endpoint: `https://${host}/${n}`, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } });
  const on = (p, s) => p.web('/reminders/on', s).then((r) => r.status);
  const json = (p, s) => f.app(new Request(`${base}/reminders/on`, { method: 'POST', headers: { cookie: `ve=${p.phone}`, origin: base, 'content-type': 'application/json' }, body: JSON.stringify(s) })).then((r) => r.status);
  assert.equal(await on(f.nanny, { x: '1' }), 400);
  for (const h of ['localhost', '127.0.0.1', 'evil.example', 'push.apple.com.evil.example']) assert.equal(await json(f.nanny, phone('x', h)), 400, h);
  assert.ok(!validSubscription({ ...phone('x'), endpoint: 'http://web.push.apple.com/x' }));
  assert.equal(await json(f.nanny, phone('rosa')), 200);
  assert.equal(await json(f.mom, phone('mom')), 200);
  assert.equal(sent.length, 2);
  assert.ok(!/Maya|Leo/.test(sent[0][1]));
  const at = (d, h, m) => sendDue({ store: f.store, base, send, now: new Date(2027, 0, d, h, m) });
  assert.deepEqual(await at(4, 14, 59), []);
  assert.deepEqual(await at(4, 15, 0), ['Rosa']);
  assert.deepEqual(await at(4, 15, 1), []);
  assert.deepEqual(await at(4, 20, 10), ['Mom']);
  assert.deepEqual(await at(5, 15, 31), []);
  assert.deepEqual(await at(9, 15, 0), []);
  assert.deepEqual(sent.slice(2).map((x) => x[0].split('/').pop()), ['rosa', 'mom']);
  Object.assign(f.store.data.people.find((p) => p.name === 'Rosa'), { reminder: { time: '13:45', days: [6] }, reminded_on: undefined });
  assert.deepEqual(await at(9, 13, 45), ['Rosa']);
  fail = 410;
  const rosa = f.store.data.people.find((p) => p.name === 'Rosa');
  await notify({ store: f.store, base, personId: rosa.id, send });
  assert.equal(rosa.push.length, 0);
  assert.equal((await f.app(new Request(`${base}/reminders`))).status, 401);
  await f.end();
});

const sorted = (x) => ({ entries: [], corrects: [], shopping: [], shopping_changes: [], measurements: [], allergies: [], weekly_topics: [], instructions: [], coming_up: [], cancels: [], milestones: [], pet_care: [], focus: [], cook_change: null, ordered: [], daily_done: [], returned: [], answers_check_in: false, reminder: null, fixed_note: null, misheard: [], asks: null, question: null, ...x });
const entry = (children, topic, text, x) => ({ children, topic, text, amount: null, oz: null, stool: null, where: null, times: null, when: `${today}T00:00`, parents_only: false, ...x });
const settle = () => new Promise((r) => setTimeout(r, 20));

test('someone talks, and the note is sorted, shown and can be undone', async () => {
  let reply;
  const asked = [];
  const ask = async (q) => { asked.push(q.about); if (reply instanceof Error) throw reply; return q.shape.parse('question' in q.about ? { kind: 'facts', answer: 'She ate dal.', used: [], sources: [] } : reply); };
  let heard = 'Maya ate most of her dal and we are out of wipes';
  const f = await family(calendar, undefined, { ask, hear: async (audio, names) => { assert.ok(audio.length && names.includes('Maya')); return heard; } });
  const voice = (length = 3) => f.app(new Request(`${base}/voice`, { method: 'POST', headers: { cookie: `ve=${f.nanny.phone}`, origin: base, 'content-length': String(length) }, body: 'abc' }));
  const say = async (words) => { heard = words; return (await voice()).text(); };
  const note = async (p = f.nanny) => (await p.state()).talk.at(-1);
  const form = await (await f.nanny.web('/')).text();
  assert.ok(form.includes('Tap and talk') && !/<(input|textarea|select|form)/.test(form));

  reply = sorted({ entries: [entry(['Maya'], 'Food', 'Ate dal.', { amount: 'Most' }), entry(['Maya', 'Leo'], 'Other', 'Tomorrow?', { when: '2999-01-01T10:00', parents_only: true })], shopping: [{ item: 'Wipes', details: '', urgent: true, list: 'baby' }], measurements: [{ child: 'Leo', weight_lb: 20, height_in: null }], weekly_topics: ['Not for a nanny'] });
  const id = await (await voice()).text();
  await settle();
  const u = f.store.data.updates;
  assert.deepEqual(u.map((x) => [x.topic, x.amount, x.child_ids.length, x.parents_only, x.when <= localTime()]), [['Food', 'Most', 1, false, true], ['Other', undefined, 2, false, true]]);
  assert.equal((await note()).id, id);
  assert.deepEqual((await note()).saved.map((x) => x.text), ['Ate dal.', 'Tomorrow?', '20 lb', 'Wipes']);
  assert.ok(!JSON.stringify(await f.mom.state()).includes('out of wipes'));
  assert.ok(!f.store.data.people.some((p) => p.topics?.length));

  // A correction replaces only the speaker's own entry.
  const mine = u[0].id;
  await f.dad.call('add_update', { children: ['Leo'], topic: 'Mood', text: 'Happy.' });
  const dads = f.store.data.updates.at(-1).id;
  reply = sorted({ corrects: [mine, dads], entries: [entry(['Maya'], 'Food', 'Ate all her dal.', { amount: 'All' })], question: 'Which child had the fever?' });
  const second = await say('Actually she finished it');
  await settle();
  const ids = () => f.store.data.updates.map((x) => x.id);
  assert.ok(!ids().includes(mine) && ids().includes(dads));
  assert.match((await note()).question, /Which child had the fever/);
  await f.mom.web('/tell/undo', { id: second });
  assert.ok(!ids().includes(mine));
  await f.nanny.web('/tell/undo', { id: second });
  assert.ok(ids().includes(mine) && !f.store.data.updates.some((x) => x.text === 'Ate all her dal.'));

  // Words are kept when sorting fails, and an emergency shows at once.
  reply = new Error('offline');
  await say('Leo is choking');
  assert.ok((await note()).urgent);
  await settle();
  assert.deepEqual([(await note()).status, (await note()).slow], ['waiting', true]);
  reply = sorted({ entries: [entry(['Leo'], 'Health', 'Choked.')] });
  await sortNotes({ store: f.store, ask });
  assert.ok(!f.store.data.updates.some((x) => x.text === 'Choked.'));
  await sortNotes({ store: f.store, ask, now: () => Date.now() + 3 * 60_000 });
  assert.ok(f.store.data.updates.some((x) => x.text === 'Choked.'));

  // A question is answered, a reminder moves, and a nanny can't give a parent's instructions.
  await f.nanny.call('add_to_shopping_list', { items: [{ item: 'Snacks' }] });
  const snacks = f.store.shopping().needed.find((x) => x.item === 'Snacks').id;
  reply = sorted({ asks: 'What did Maya eat?', reminder: { time: '15:30', days: null }, instructions: [{ child: 'Maya', topic: 'Food', text: 'Skip dinner.' }], ordered: [snacks] });
  await say('What did Maya eat, and remind me at three thirty');
  await settle();
  assert.equal((await note()).answer, 'She ate dal.');
  assert.ok(!JSON.stringify(asked.at(-1)).includes('parents_only'));
  const rosa = f.store.data.people.find((p) => p.name === 'Rosa');
  assert.deepEqual(rosa.reminder, { time: '15:30', days: [1, 2, 3, 4, 5] });
  // A nanny can say what was bought, but can't set how things are done.
  assert.ok(!f.store.find('Maya').care.length && !f.store.shopping().needed.some((x) => x.id === snacks));
  await f.nanny.web('/tell/undo', { id: (await note()).id });
  assert.equal(rosa.reminder, undefined);
  addNote(f.store, f.store.data.people.find((p) => p.name === 'Mom'), 'I ordered the snacks. From now on, dinner at five.');
  reply = sorted({ instructions: [{ child: 'Maya', topic: 'Food', text: 'Dinner at five.' }], ordered: [snacks, 'nope'] });
  await sortNotes({ store: f.store, ask });
  assert.ok(f.store.find('Maya').care.length === 1 && !f.store.shopping().needed.some((x) => x.id === snacks));
  await f.mom.web('/tell/undo', { id: (await note(f.mom)).id });
  assert.ok(f.store.find('Maya').care.length === 0 && f.store.shopping().needed.some((x) => x.id === snacks));

  heard = ' . ';
  assert.equal((await voice()).status, 422);
  assert.equal((await voice(16_000_000)).status, 413);
  assert.equal((await f.app(new Request(`${base}/voice`, { method: 'POST', headers: { origin: base, 'content-length': '3' }, body: 'abc' }))).status, 401);
  for (const n of f.store.data.notes) n.at = '2020-01-01T00:00:00Z';
  forgetOldNotes(f.store);
  assert.equal(f.store.data.notes.length, 0);
  await f.end();
});

test('appointments are shared, spoken, moved and undone', async () => {
  let reply;
  const ask = async (q) => q.shape.parse(reply);
  const f = await family(calendar, undefined, { ask });
  const year = new Date().getFullYear() + 1;
  const visit = (x) => ({ children: ['Maya'], what: 'Well visit', start: `${year}-01-22T14:00`, arrive_by: '13:45', where: 'Clinic', parents_only: false, ...x });
  const talk = async (who, x) => { addNote(f.store, f.store.data.people.find((p) => p.name === who), 'words'); reply = sorted(x); await sortNotes({ store: f.store, ask }); };
  const seen = async (p) => (await p.state()).coming.map((x) => [x.what, x.start.slice(5)]);

  await talk('Mom', { coming_up: [visit(), visit({ what: 'Surprise', parents_only: true }), visit({ start: '2020-01-01T10:00' }), visit({ start: `${year}-02-31T10:00` })] });
  assert.deepEqual(await seen(f.nanny), [['Well visit', '01-22T14:00']]);
  assert.equal((await seen(f.dad)).length, 2);
  assert.deepEqual((await f.mom.state()).talk.at(-1).saved.map((x) => x.topic), ['Coming up', 'Coming up']);

  // A nanny can't cancel a parent's appointment. A parent can move it, and undo that.
  const id = f.store.data.coming_up[0].id;
  await talk('Rosa', { cancels: [id] });
  assert.equal((await seen(f.dad)).length, 2);
  await talk('Mom', { cancels: [id], coming_up: [visit({ start: `${year}-01-29T14:00` })] });
  assert.deepEqual(await seen(f.nanny), [['Well visit', '01-29T14:00']]);
  await f.mom.web('/tell/undo', { id: (await f.mom.state()).talk.at(-1).id });
  assert.deepEqual(await seen(f.nanny), [['Well visit', '01-22T14:00']]);

  // The same abilities work from a chat with Claude.
  const add = (p, x) => p.call('add_coming_up', { children: ['Leo'], what: 'Dentist', start: `${year}-03-01T09:00`, ...x });
  await add(f.nanny); await add(f.nanny); await add(f.mom, { start: '2020-03-01T09:00' });
  assert.equal((await seen(f.mom)).length, 3);
  assert.ok(JSON.stringify(await f.nanny.call('look_up_child', { child: 'Leo' })).includes('Dentist'));
  await f.nanny.call('remove_coming_up', { id });
  assert.equal((await seen(f.mom)).length, 3);
  await f.end();
});

test('what goes in and out is counted, and milestones are marked and undone', async () => {
  let reply;
  const ask = async (q) => q.shape.parse(reply);
  const f = await family(calendar, undefined, { ask });
  const talk = async (who, x) => { addNote(f.store, f.store.data.people.find((p) => p.name === who), 'words'); reply = sorted(x); await sortNotes({ store: f.store, ask }); };
  const maya = async (p = f.mom) => (await p.state()).children[0];
  await talk('Rosa', { entries: [
    entry(['Maya'], 'Food', 'Ate dal.', { amount: 'Most', stool: 'hard' }), entry(['Maya'], 'Drinks', 'Drank water.', { oz: 5.5 }),
    entry(['Maya'], 'Poop', 'Soft poop.', { stool: 'soft', where: 'toilet' }), entry(['Maya'], 'Pee and potty', 'Peed twice.', { where: 'toilet', times: 2 }),
    entry(['Maya'], 'Pee and potty', 'Wet her pants.', { where: 'accident' }), entry(['Maya'], 'Pee and potty', 'Talked about the potty.'),
  ], milestones: [{ child: 'Maya', id: '36-1', status: 'doing it' }, { child: 'Maya', id: '999-1', status: 'doing it' }] });
  const { date, ...counts } = (await maya(f.dad)).days.at(-1);
  assert.deepEqual([date, counts], [today, { meals: 1, oz: 5.5, poops: 1, pees: 3, toilet: 3, accidents: 1 }]);
  assert.equal(f.store.data.updates[0].stool, undefined);
  const id = f.store.find('Maya').id;
  const mark = async () => (await maya()).milestones.find((m) => m.id === '36-1').status;
  assert.equal(await mark(), 'doing it');
  await f.nanny.web('/tell/undo', { id: (await f.nanny.state()).talk.at(-1).id });
  assert.equal(await mark(), 'not marked');
  assert.equal((await f.nanny.web('/milestone', { child: id, id: '36-1', status: 'not yet' })).status, 204);
  assert.equal(await mark(), 'not yet');

  // Anyone can also tap one, or mark it from a chat with Claude.
  assert.equal((await f.nanny.web('/milestone', { child: id, id: '36-1', status: 'working on it' })).status, 204);
  assert.equal(await mark(), 'working on it');
  assert.equal((await f.nanny.web('/milestone', { child: id, id: 'constructor', status: 'doing it' })).status, 400);
  assert.ok((await f.mom.call('mark_milestone', { child: 'Maya', id: '1-1', status: 'doing it' })).bad);
  assert.ok(!(await f.mom.call('mark_milestone', { child: 'Maya', id: '36-1', status: 'doing it' })).bad);
  await f.end();
});

test('a pet has her own section, and helpers see only what they should', async () => {
  let reply;
  const ask = async (q) => q.shape.parse(reply);
  const f = await family(calendar, undefined, { ask });
  const talk = async (who, x) => { addNote(f.store, f.store.data.people.find((p) => p.name === who), 'words'); reply = sorted(x); await sortNotes({ store: f.store, ask }); };
  const biscuit = async (p) => (await p.state()).pets[0];
  await f.mom.call('save_pet', { name: 'Biscuit', kind: 'dog', birth_date: '2021-06-06', facts: [{ label: 'Diet', text: 'Salmon' }, { label: 'Chip', text: 'SECRET-CHIP', parents_only: true }], care: [{ item: 'Rabies vaccine', last: '2022-09-17', next_due: '2025-09-16' }] });
  assert.ok(!(await f.nanny.tools()).includes('save_pet'));
  assert.ok(!JSON.stringify([await f.nanny.state(), await f.nanny.call('look_up_pet', { name: 'Biscuit' })]).includes('SECRET-CHIP'));
  assert.equal((await biscuit(f.mom)).facts.length, 2);

  await talk('Rosa', { pet_care: [{ pet: 'Biscuit', item: 'rabies vaccine', done_on: today, next_due: null }, { pet: 'Leo', item: 'Bath', done_on: today, next_due: null }], entries: [entry(['Biscuit'], 'Food', 'Ate dinner.')], measurements: [{ child: 'Biscuit', weight_lb: 13.2, height_in: null }] });
  let b = await biscuit(f.dad);
  assert.deepEqual([b.care.length, b.care[0].last, b.care[0].next_due, b.updates[0].text, b.growth[0].weight_lb], [1, today, undefined, 'Ate dinner.', 13.2]);
  assert.ok(!(await f.dad.state()).children.some((c) => c.updates.length));
  await f.nanny.web('/tell/undo', { id: (await f.nanny.state()).talk.at(-1).id });
  b = await biscuit(f.dad);
  assert.deepEqual([b.care[0].last, b.care[0].next_due, b.updates.length, b.growth.length], ['2022-09-17', '2025-09-16', 0, 0]);
  await f.end();
});

test('story times fit the age and the day', () => {
  const at = (title, ages = []) => ({ title, ages });
  assert.deepEqual([[at('Baby Storytime'), 11], [at('Baby Storytime'), 30], [at('Toddler Storytime'), 11], [at('Toddler Storytime'), 13], [at('Family Storytime'), 30], [at('Preschool Storytime'), 40]].map(([e, m]) => suitsAge(e, m)), [true, false, false, true, true, true]);
  const c = { busy: [{ from: '09:00', to: '10:00', what: 'Nap', weekdays_only: false }, { from: '08:30', to: '16:00', what: 'School', weekdays_only: true }] };
  assert.equal(clashes(c, { start: '2027-01-05T10:30', end: '2027-01-05T11:00' }).what, 'School');
  assert.equal(clashes(c, { start: '2027-01-09T10:30', end: '2027-01-09T11:00' }), undefined);
});

test('answers are built on the experts, and private notes reach only parents', async () => {
  const dir = mkdtempSync(join(tmpdir(), 've-notes-'));
  const put = (path, words) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), words); };
  put('maya/care.md', 'Maya private dose'); put('leo/care.md', 'Leo private dose'); put('library/book-notes.md', 'Notes on a book'); put('parents/mom.md', 'Mom likes plans'); put('parents/dad.md', 'Dad only');
  put('library/potty-book/book.md', `# Accidents\n\n${'When a child pees on the floor, stay calm and tell them where pee goes. '.repeat(6)}\n\n# Birds\n\n${'Penguins swim well in cold water and eat a lot of fish. '.repeat(6)}`);
  const kids = [{ name: 'Maya' }, { name: 'Leo' }];
  const got = (name, role, q) => familyNotes({ name, role }, kids, q, dir).map((d) => d.text).join('|');
  assert.equal(got('Mom', 'parent', 'What next for Maya?'), 'Maya private dose|Notes on a book|Mom likes plans');
  assert.match(got('Dad', 'parent', 'What next?'), /Maya private.*Leo private.*Dad only/);
  assert.equal(got('Rosa', 'nanny', 'What next for Maya?'), 'Notes on a book');
  assert.deepEqual(findPassages(join(dir, 'library'), 'She peed on the floor. What now?').map((p) => p.heading), ['Accidents']);
  rmSync(dir, { recursive: true });

  // Every tip names a listed expert, and each age has something to do.
  const names = EXPERTS.map((e) => e.name);
  for (let m = 4; m < 60; m++) for (const t of tipsFor(m)) assert.ok(names.includes(t.expert) && t.title && t.text);
  for (const m of [11, 32]) assert.ok(tipsFor(m).filter((t) => t.kind === 'play').length >= 4);

  // A slow answer doesn't hold up someone else's update.
  let release;
  const asked = [];
  const ask = async (q) => {
    if (!('question' in q.about)) return q.shape.parse(q.about.note === 'ask' ? sorted({ asks: 'What next?' }) : sorted({ entries: [entry(['Leo'], 'Food', 'Ate rice.')] }));
    asked.push(q); await new Promise((r) => { release = r; });
    const tip = q.about.expert_tips.find((x) => x.expert === names[3]);
    return q.shape.parse({ kind: 'advice', answer: 'Stay calm.', used: [{ id: tip.id, words: tip.text.slice(0, 60), idea: 'Tell, don’t ask', expert: names[0] }], sources: [] });
  };
  const f = await family(calendar, undefined, { ask });
  const add = (who, words) => addNote(f.store, f.store.data.people.find((p) => p.name === who), words);
  await f.mom.call('save_test_result', { child: 'Maya', date: today, test: 'Iron', result: 'Ferritin 9' });
  add('Rosa', 'ask'); await sortNotes({ store: f.store, ask });
  const answering = answerQuestions({ store: f.store, ask });
  await answerQuestions({ store: f.store, ask });
  add('Mom', 'tell'); await sortNotes({ store: f.store, ask });
  assert.ok(f.store.data.updates.some((u) => u.text === 'Ate rice.'));
  assert.equal((await f.nanny.state()).talk.at(-1).asking, true);
  release(); await answering;
  assert.equal(asked.length, 1);
  assert.ok(!JSON.stringify(asked[0].about).includes('Ferritin') && asked[0].tools.every((t) => t === 'WebSearch' || t.startsWith('WebFetch(domain:')));
  const said = (await f.nanny.state()).talk.at(-1);
  assert.deepEqual([said.answer, said.based_on[0].expert], ['Stay calm.', names[3]]);
  assert.ok(!JSON.stringify(await f.mom.state()).includes('Stay calm.'));
  await f.end();
});

test('an expert is credited only for words that are in their own source', async () => {
  const [becky, jamie, karp] = ['Kennedy', 'Glowacki', 'Karp'].map((n) => EXPERTS.find((e) => e.name.includes(n)).name);
  const items = [
    { id: 'b1', kind: 'book', expert: becky, text: 'Two things are true: I won’t let you hit, and you’re allowed to be mad.' },
    { id: 'b2', kind: 'book', expert: null, text: 'When your baby coos, coo back to her and wait for an answer.' },
    { id: 'n3', kind: 'notes', expert: null, mixed: true, text: `Glowacki prompts at natural breaks such as waking up. ${'Other words here. '.repeat(80)} Offer water with every meal and snack.` },
  ];
  const check = (answer, used, more) => checkCredits({ kind: 'advice', answer, used: used.map(([id, words, expert = null]) => ({ id, words, expert, idea: 'x' })), sources: [], ...more }, items);
  let c = check('Dr. Becky says to hold the limit, as Kennedy puts it.', [['b1', '“I won\'t let you hit, and you\'re allowed to be mad.”', karp]]);
  assert.deepEqual([c.based_on.map((b) => b.expert), c.wrong, c.own], [[becky], [], false]); // The source decides, not the AI.
  c = check('Karp would say it back.', [['b1', 'I won’t let you hit, and you’re allowed to be mad.']]);
  assert.deepEqual(c.wrong, [karp]);
  c = check('Kennedy says to count to ten.', [['b1', 'Count slowly to ten before you answer them.']]);
  assert.deepEqual([c.based_on, c.wrong], [[], [becky]]); // Words that aren't there count for nothing.
  c = check('Coo back.', [['b2', 'When your baby coos, coo back to her', becky]]);
  assert.deepEqual([c.based_on, c.own], [[], true]);
  assert.deepEqual(check('x', [['n3', 'prompts at natural breaks such as waking up', jamie]]).based_on.map((b) => b.expert), [jamie]);
  assert.deepEqual(check('x', [['n3', 'Offer water with every meal and snack.', jamie]]).based_on, []); // Too far from the name.
  c = check('Karp has a page on this.', [], { sources: [{ title: 'a', url: 'https://www.happiestbaby.com/a' }, { title: 'b', url: 'https://evil.example/b' }] });
  assert.deepEqual([c.sources.length, c.wrong], [1, []]);

  // A wrong credit is sent back. If it keeps happening, the answer is not shown.
  let n = 0, good = 2;
  const ask = async (q) => { if (!('question' in q.about)) return q.shape.parse(sorted({ asks: q.about.note })); n++; return q.shape.parse({ kind: 'advice', answer: n < good ? 'Karp says wait.' : 'Wait a little.', used: [], sources: [] }); };
  const f = await family(calendar, undefined, { ask });
  const tap = (text) => f.nanny.web('/ask', { text }), settle = () => new Promise((r) => setTimeout(r, 60));
  assert.equal((await tap('What can I do with Leo right now?')).status, 200);
  await settle();
  let said = (await f.nanny.state()).talk.at(-1);
  assert.deepEqual([said.answer, said.own, said.here, said.now, n], ['Wait a little.', true, true, true, 2]);
  assert.equal((await tap('x'.repeat(201))).status, 400);
  // A new chat starts empty, and the old one is kept.
  await new Promise((r) => setTimeout(r, 5));
  await f.nanny.web('/chat/new', {});
  assert.ok((await f.nanny.state()).talk.every((x) => !x.now));
  await new Promise((r) => setTimeout(r, 5));
  n = 0; good = 9;
  await tap('And now?'); await settle();
  said = (await f.nanny.state()).talk;
  assert.ok(n === 3 && !said.at(-1).answer.includes('Karp') && said.at(-1).now && !said.at(-2).now);
  await f.end();
});

test('a parent gets a private weekly summary of what they asked about', async () => {
  const sent = [];
  let reply = new Error('offline');
  const asked = [];
  const ask = async (q) => { if (reply instanceof Error) throw reply; asked.push(q.about); return q.shape.parse(reply); };
  const f = await family(calendar, async (sub, body) => sent.push(JSON.parse(body)), { ask });
  const dad = f.store.data.people.find((p) => p.name === 'Dad');
  assert.deepEqual(dad.weekly, { day: 0, time: '12:00' });
  assert.ok(!f.store.data.people.find((p) => p.name === 'Mom').weekly);
  dad.push = [{ endpoint: 'https://web.push.apple.com/dad', keys: {} }];
  await f.dad.call('change_weekly_topics', { add: ['New words', 'Iron-rich food'] });
  await f.nanny.call('add_update', { children: ['Leo'], topic: 'New skill', text: 'Said ball.' });
  const at = (d, h, m) => sendWeekly({ store: f.store, base, ask, send: async (s, b) => sent.push(JSON.parse(b)), now: new Date(2027, 0, d, h, m) });
  assert.deepEqual(await at(3, 11, 59), []);
  assert.deepEqual(await at(4, 12, 0), []);
  assert.deepEqual(await at(3, 12, 0), []); // Claude is offline.
  reply = { warning: null, topics: [{ topic: 'New words', answer: 'Leo said <b>ball</b>.' }], highlights: [] };
  assert.deepEqual(await at(3, 12, 5), []);
  assert.deepEqual(await at(3, 12, 11), ['Dad']);
  assert.deepEqual(await at(3, 12, 40), []);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].url === '/weekly' && !/Leo|Maya/.test(JSON.stringify(sent)));
  assert.deepEqual(asked[0].topics, ['New words', 'Iron-rich food']);
  assert.ok(asked[0].this_week.some((u) => u.text === 'Said ball.'));
  assert.match(await (await f.dad.web('/weekly')).text(), /Leo said &lt;b&gt;ball/);
  assert.ok(!(await (await f.mom.web('/weekly')).text()).includes('ball'));
  assert.equal((await f.nanny.web('/weekly')).status, 404);
  assert.ok(!(await f.nanny.tools()).includes('change_weekly_topics'));
  await f.dad.web('/weekly', { remove: dad.topics[0].id });
  assert.deepEqual(dad.topics.map((t) => t.text), ['Iron-rich food']);
  assert.throws(() => f.store.addPerson('Nan', 'nanny', { weekly: true }));
  await f.end();
});

test('a private link can be pasted, and the phone files load', async () => {
  const f = await family();
  const paste = (key) => f.app(new Request(`${base}/sign-in`, { method: 'POST', headers: { origin: base, 'content-length': '80', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ key }) }));
  const rosa = f.store.person(f.nanny.key), code = f.store.invite(rosa);
  assert.equal((await paste(`${base}/join#${code}`)).status, 303);
  assert.equal((await paste(code)).status, 401); // It works once.
  assert.equal((await paste(f.nanny.key)).status, 401); // The key for Claude never opens the app.
  assert.equal((await paste('nope')).status, 401);
  for (const p of ['/manifest.json', '/sw.js', '/icon.png', '/ui.js']) assert.equal((await f.app(new Request(base + p))).status, 200);
  assert.ok(!(await (await f.app(new Request(`${base}/manifest.json`))).text()).includes('join'));
  const icon = (await (await f.nanny.web('/manifest.json')).json()).start_url.split('#')[1];
  assert.equal((await paste(icon)).status, 303); // The Home Screen icon signs in once by itself.
  assert.equal((await paste(icon)).status, 401);
  await f.end();
});

test('links expire, a lost phone can be signed out, and older phones move over', async () => {
  const f = await family();
  const signIn = (key) => f.app(new Request(`${base}/sign-in`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json', 'content-length': '60' }, body: JSON.stringify({ key }) }));
  const open = (cookie, path = '/state') => f.app(new Request(base + path, { headers: { cookie: `ve=${cookie}` } }));
  const phone = (r) => r.headers.get('set-cookie').match(/^ve=([\w-]+)/)[1];
  const rosa = () => f.store.data.people.find((p) => p.name === 'Rosa');
  const first = f.store.invite(rosa()), second = (await f.mom.call('make_sign_in_link', { name: 'rosa' })).text.match(/join#([\w-]+)/)[1];
  assert.equal((await signIn(first)).status, 401); // The newer link replaced it.
  const mine = phone(await signIn(second));
  assert.equal((await open(mine)).status, 200);
  assert.match(await (await open(mine, '/welcome')).text(), /Rosa/);
  const late = f.store.invite(rosa());
  rosa().invites.at(-1).until = '2020-01-01T00:00:00.000Z';
  assert.equal((await signIn(late)).status, 401);
  assert.ok(!(await f.nanny.tools()).some((t) => ['make_sign_in_link', 'sign_out_phones'].includes(t)));
  assert.ok(!JSON.stringify([f.store.data, await f.nanny.state()]).includes(mine)); // Only a hash is kept.
  // Signing out one phone leaves the other alone. Signing out all of them doesn't.
  await f.app(new Request(`${base}/sign-out`, { method: 'POST', headers: { cookie: `ve=${mine}`, origin: base } }));
  assert.equal((await open(mine)).status, 401);
  assert.equal((await open(f.nanny.phone)).status, 200);
  await f.mom.call('sign_out_phones', { name: 'Rosa' });
  assert.equal((await open(f.nanny.phone)).status, 401);
  assert.equal((await open(f.mom.phone)).status, 200);
  // A phone from before this change is given its own sign-in, for a few days only.
  assert.equal((await open(f.dad.key)).status, 401);
  const dad = f.store.data.people.find((p) => p.name === 'Dad');
  dad.old_sign_in_until = '2999-01-01T00:00:00.000Z';
  assert.equal((await open(phone(await open(f.dad.key, '/')))).status, 200);
  dad.old_sign_in_until = '2020-01-01T00:00:00.000Z';
  assert.equal((await open(f.dad.key)).status, 401);
  await f.end();
});

test('strangers, removed people and other sites are kept out', async () => {
  const f = await family();
  const id = f.store.find('Maya').id;
  await f.nanny.call('add_update', { children: ['Maya'], topic: 'Food', text: 'x' });
  const mine = { id: f.store.data.updates[0].id };
  for (const headers of [{ origin: 'https://evil.example' }, {}]) assert.equal((await f.nanny.web('/delete', mine, headers)).status, 403);
  assert.equal(f.store.data.updates.length, 1);
  for (const p of ['/', '/state', `/week/${id}`, '/mcp']) assert.equal((await f.app(new Request(base + p))).status, 401, p);
  assert.equal((await f.app(new Request(base, { headers: { host: 'evil.example' } }))).status, 403);
  const signIn = (key, length = 60) => f.app(new Request(`${base}/sign-in`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json', 'content-length': String(length) }, body: JSON.stringify({ key }) }));
  assert.equal((await signIn('x'.repeat(900), 910)).status, 413);
  assert.equal((await signIn('wrong')).status, 401);
  assert.match((await signIn(f.store.invite(f.store.person(f.nanny.key)))).headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const list = (headers) => f.app(new Request(`${base}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' })).then((r) => r.status);
  for (const h of [{ authorization: f.nanny.key }, { authorization: `Bearer ${f.nanny.key}` }, { 'x-api-key': f.nanny.key }]) assert.equal(await list(h), 200);
  for (const h of [{ authorization: 'Bearer ' }, { 'x-api-key': 'wrong' }]) assert.equal(await list(h), 401);
  assert.ok(!JSON.stringify(f.store.data).includes(f.nanny.key));
  f.store.removePerson('Rosa');
  assert.equal((await f.nanny.web('/')).status, 401);
  await assert.rejects(f.nanny.call('look_up_child', { child: 'Maya' }));
  await f.end();
});

test('plans are checked, and a story time can be ticked off', async () => {
  const f = await family();
  const events = await f.mom.call('find_story_times', { libraries: ['Maple'], week_start: today });
  assert.deepEqual(JSON.parse(events.text).fits.map((e) => e.id), ['e1']);
  await f.dad.call('set_busy_times', { child: 'Leo', times: [{ from: '09:00', to: '10:45', what: 'Nap', weekdays_only: false }] });
  const clash = JSON.parse((await f.mom.call('find_story_times', { libraries: ['Maple'], week_start: today, children: ['Maya', 'Leo'] })).text);
  assert.ok(clash.fits.length === 0 && /Leo: Nap/.test(clash.left_out[0]));
  assert.ok(!(await f.mom.call('save_week_plan', plan(dal, { story_time_ids: ['e1'] }))).bad);
  for (const p of [plan({ ...dal, name: 'Omelette' }), plan({ ...dal, ingredients: ['mayonnaise'] }), plan(dal, { story_time_ids: ['toString'] })]) assert.ok((await f.mom.call('save_week_plan', p)).bad);
  const c = f.store.find('Maya');
  assert.equal(c.plan.meals[0].name, dal.name);
  assert.ok((await (await f.nanny.web(`/week/${c.id}`)).text()).includes('Toddler Storytime'));
  assert.equal((await f.nanny.state()).children[0].stories[0].title, 'Toddler Storytime');
  await f.nanny.call('change_allergy', { child: 'Maya', allergy: 'lentils', action: 'add' });
  assert.equal(c.plan.meals.length, 0);
  await f.end();
});

test('bad dates, urgent updates and a broken calendar are reported', async () => {
  const f = await family(async () => new Response('', { status: 503 }));
  for (const birth_date of ['2999-01-01', '2024-02-31', monthsAgo(90)]) assert.ok((await f.mom.call('save_child', { name: 'A', birth_date, allergies: [] })).bad, birth_date);
  assert.match((await f.mom.call('find_story_times', { libraries: ['Maple'], week_start: today })).text, /503/);
  assert.match((await f.nanny.call('add_update', { children: ['Leo'], topic: 'Health', text: 'He is choking' })).text, /911/);
  await f.end();
});

test('a damaged record can be restored from the daily copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 've-'));
  const file = join(dir, 'store.json');
  const backups = join(dir, 'backups');
  try {
    const store = openStore(file);
    const key = store.addPerson('Mom', 'parent');
    for (let i = 0; i < 35; i++) store.addUpdate(store.person(key), { child_ids: ['x'], topic: 'Food', text: `Meal ${i}`, when: `${today}T10:00` });
    assert.deepEqual(readdirSync(backups), [`${today}.json`]);
    assert.equal(statSync(join(backups, `${today}.json`)).mode & 0o77, 0);
    writeFileSync(file, 'damaged');
    assert.throws(() => openStore(file));
    cpSync(join(backups, `${today}.json`), file);
    assert.equal(openStore(file).person(key).name, 'Mom');
    rmSync(join(backups, `${today}.json`));
    for (let i = 10; i < 41; i++) writeFileSync(join(backups, `2020-01-${i}.json`), '{}');
    openStore(file).save();
    const kept = readdirSync(backups);
    assert.ok(kept.length === 30 && kept.includes(`${today}.json`) && !kept.includes('2020-01-10.json'));
  } finally { rmSync(dir, { recursive: true }); }
});

test('meal rules', () => {
  const bad = (months, text, allergies = []) => checkMeals({ name: 'X', birth_date: monthsAgo(months), allergies }, [{ name: text, ingredients: ['rice'], how_to_serve: 'Serve.' }]).length > 0;
  for (const [m, t, a] of [[11, 'Oats with honey'], [11, 'Black beans'], [30, 'Popcorn'], [30, 'Corn and rice'], [30, 'Grapes'], [4, 'Porridge'], [30, 'Pasta', ['gluten']], [30, 'Hummus', ['sesame']], [30, 'Prawn curry', ['shellfish']], [30, 'Kiwi slices', ['kiwi']], [30, 'Free-range eggs', ['egg']], [30, 'Dairy-free egg muffins', ['egg']]]) assert.ok(bad(m, t, a), t);
  for (const [m, t, a] of [[30, 'Oats with honey'], [11, 'Mashed black beans'], [30, 'Grapes, quartered lengthwise'], [30, 'Corn tortillas'], [30, 'Roasted eggplant', ['egg']], [30, 'Egg-free pasta', ['eggs']], [30, 'Rice without eggs', ['egg']], [30, 'Butternut squash', ['tree nuts']]]) assert.ok(!bad(m, t, a), t);
});

test('emergencies', () => {
  assert.ok(EMERGENCY.test('Her lips are swelling') && EMERGENCY.test('He swallowed a button battery') && EMERGENCY.test('She is choking'));
  for (const t of ['No está respirando', 'Leo se está ahogando con una uva', 'Se tragó una pila', 'Tiene los labios hinchados', 'Se le hinchó la cara', 'Tuvo una convulsión', 'Se puso morado', 'Le cuesta respirar']) assert.ok(EMERGENCY.test(t), t);
  for (const t of ['Ate all her rice', 'Se tragó toda la sopa', 'Se comió la cara del muñeco de pan', 'Durmió y se despertó contenta']) assert.ok(!EMERGENCY.test(t), t);
});

test('a Spanish speaker is answered in Spanish', async () => {
  const f = await family();
  assert.ok(!(await f.nanny.connectAgain()).includes('Spanish'));
  f.store.data.people.find((p) => p.name === 'Rosa').language = 'Spanish';
  assert.match(await f.nanny.connectAgain(), /Talk to Rosa in Spanish[^]*in English/);
  const sent = [];
  const rosa = f.store.data.people.find((p) => p.name === 'Rosa');
  rosa.push = [{ endpoint: 'https://web.push.apple.com/r', keys: {} }];
  await notify({ store: f.store, base, personId: rosa.id, send: async (s, b) => sent.push(JSON.parse(b)) });
  assert.match(sent[0].title, /Cómo estuvo/);
  await f.mom.call('save_care_instruction', { child: 'Maya', topic: 'Food', text: 'Add butter.' });
  await f.mom.call('add_update', { children: ['Maya'], topic: 'Health', text: 'Secret visit.', parents_only: true });
  const asked = [];
  const ask = async (q) => { asked.push(...q.about.texts.map((t) => t.text)); return { texts: q.about.texts.map(({ id, text }) => ({ id, text: `es:${text}` })) }; };
  await translateNew({ store: f.store, ask });
  await translateNew({ store: f.store, ask });
  assert.deepEqual(asked.slice(0, 2), ['egg', 'Add butter.']);
  assert.ok(!asked.includes('Secret visit.') && new Set(asked).size === asked.length);
  assert.equal((await f.nanny.state()).children[0].care[0].text, 'es:Add butter.');
  assert.equal((await f.mom.state()).children[0].care[0].text, 'Add butter.');
  await f.end();
});

test("a helper's Claude can't be given more than Village Elder", () => {
  const args = limitedArgs(['--output-format', 'stream-json', '--model=x', '--dangerously-skip-permissions', '--allow-dangerously-skip-permissions', '--permission-mode', 'bypassPermissions', '--tools', 'Bash', '--allowedTools', 'Bash', '--add-dir', '/', '--mcp-config', '{}', '--setting-sources=user', '--settings', '{}', '--append-system-prompt', 'x', '--resume', '--tools'], '/key.json').join(' ');
  assert.ok(args.startsWith('--output-format=stream-json --model=x --tools  --strict-mcp-config --mcp-config /key.json'), args);
  assert.ok(!/bypass|dangerous|Bash|add-dir|user|--settings|--resume|append/.test(args), args);
});

test('a recording arrives over the network undamaged', async () => {
  const store = openStore();
  const key = store.addPhone(store.person(store.addPerson('Mom', 'parent')));
  let heard;
  const server = await new Promise((ok) => { const s = listen((req) => app(req), 0, () => ok(s)); });
  const url = `http://localhost:${server.address().port}`;
  const app = createApp({ store, base: url, hear: async (a) => { heard = a; return 'Hello'; } });
  try {
    const audio = Buffer.from(Array.from({ length: 300_000 }, (_, i) => (i * 7) % 256));
    const post = (cookie) => fetch(`${url}/voice`, { method: 'POST', headers: { origin: url, cookie }, body: audio });
    assert.equal((await post('ve=wrong').catch(() => ({ status: 401 }))).status, 401);
    assert.equal(heard, undefined);
    assert.equal((await post(`ve=${key}`)).status, 200);
    assert.ok(heard.equals(audio));
    assert.equal((await fetch(`${url}/mcp`)).status, 401);
    assert.equal((await fetch(`${url}/state`, { headers: { cookie: `ve=${key}` } })).status, 200);
  } finally { server.close(); server.closeAllConnections(); }
});

test("the family's dictionary puts misheard words right and changes nothing else", async () => {
  const d = [{ word: 'Oat Hills', heard: ['oh tills', 'Goat Hills'] }];
  assert.equal(putRight('Maya drank Oh Tills, not goats. Oh tillson.', d), 'Maya drank Oat Hills, not goats. Oh tillson.');
  assert.ok(safeFix('we finished his milk', 'Leo finished his milk', ['Leo']));
  for (const t of [null, 'Leo spilled his milk', 'Leo finished']) assert.ok(!safeFix('we finished his milk and went to bed early', t, ['Leo']));

  let told, about;
  let fixed = 'Maya had Oat Hills and Leo finished his milk';
  const ask = async (q) => { about = q.about; return q.shape.parse(sorted({ fixed_note: fixed })); };
  const f = await family(calendar, undefined, { ask, hear: async (audio, words) => { told = words; return 'Maya had oh tills and we finished his milk'; } });
  assert.ok(!(await f.nanny.tools()).includes('save_word'));
  await f.mom.call('save_word', { word: 'Oat Hills', heard: ['oh tills'] });
  await f.mom.call('save_word', { word: 'Oat Hills', heard: ['goat hills'] });
  assert.deepEqual(wordsIn(f.store.data, 'English').map((x) => [x.word, x.heard]), [['Oat Hills', ['oh tills', 'goat hills']]]);
  const say = async () => { await f.app(new Request(`${base}/voice`, { method: 'POST', headers: { cookie: `ve=${f.nanny.phone}`, origin: base, 'content-length': '3' }, body: 'abc' })); await settle(); return f.store.data.notes.at(-1).text; };
  assert.equal(await say(), fixed);
  assert.ok(told.includes('Oat Hills') && about.note.includes('Oat Hills') && about.family_words.some((x) => x.misheard_as.includes('oh tills')));
  fixed = 'Something else entirely';
  assert.equal(await say(), 'Maya had Oat Hills and we finished his milk');
  await f.mom.call('save_word', { word: 'oat hills', remove: true });
  assert.equal(wordsIn(f.store.data, 'English').length, 0);
});

test('a dictionary learns from repeated and pointed-out mistakes, one language at a time', async () => {
  const f = await family(calendar), s = f.store, people = s.data.people;
  s.data.dictionary = [{ word: 'Oat Hills', heard: ['oh tills'] }];
  const [mom, nanny] = ['parent', 'nanny'].map((r) => people.find((p) => p.role === r));
  nanny.language = 'Spanish';
  const slip = (heard, word, more) => [{ heard, word, ordinary: false, told: false, ...more }];
  assert.deepEqual(learn(s, mom, slip('Liow', 'Leo'), ['Liow ate']), []);
  assert.equal(learn(s, mom, slip('Liow', 'Leo'), ['Liow ate']).length, 1);
  assert.equal(putRight('Liow had oh tills', wordsIn(s.data, 'English')), 'Leo had Oat Hills');
  assert.equal(putRight('Liow', wordsIn(s.data, 'Spanish')), 'Liow');
  // An ordinary word is only ever a hint, and nothing unsaid, unknown or already right is learned.
  learn(s, mom, slip('we', 'Leo', { ordinary: true, told: true }), ['we ate']);
  assert.equal(putRight('we ate', wordsIn(s.data, 'English')), 'we ate');
  assert.deepEqual(wordsIn(s.data, 'English').find((x) => x.word === 'Leo').maybe, ['we']);
  for (const x of [slip('zzz', 'Leo', { told: true }), slip('ate', 'Stranger', { told: true }), slip('Maya', 'Leo', { told: true })]) assert.deepEqual(learn(s, mom, x, ['Maya ate']), []);
  // Spanish starts with everyday words and is used only by people who speak it.
  assert.ok(expected(s, nanny).includes('popó') && !expected(s, nanny).includes('Oat Hills') && !expected(s, mom).includes('popó'));
  assert.equal(learn(s, nanny, slip('Lío', 'Leo', { told: true }), ['Lío comió'])[0].language, 'Spanish');
  // What a parent takes out stays out.
  forget(s, { language: 'English', word: 'Leo', heard: 'Liow' });
  assert.deepEqual(learn(s, mom, slip('Liow', 'Leo', { told: true }), ['Liow']), []);
  await f.mom.call('save_daily_reminder', { child: 'Maya', time: '08:00', text: 'SECRET-DOSE', parents_only: true });
  assert.deepEqual(learn(s, mom, slip('secret toes', 'SECRET-DOSE', { told: true }), ['secret toes']), []);
  assert.deepEqual((await f.nanny.state()).dictionaries.map((d) => d.language), ['Spanish']);
  assert.deepEqual((await f.mom.state()).dictionaries.map((d) => d.language), ['English', 'Spanish']);
  const remove = (p) => f.app(new Request(`${base}/dictionary/remove`, { method: 'POST', headers: { cookie: `ve=${p.phone}`, origin: base }, body: new URLSearchParams({ language: 'Spanish', word: 'Leo', heard: 'Lío' }) }));
  await remove(f.nanny);
  assert.deepEqual(wordsIn(s.data, 'Spanish').find((x) => x.word === 'Leo').heard, ['Lío']);
  assert.equal((await remove(f.mom)).status, 204);
  assert.deepEqual(wordsIn(s.data, 'Spanish').find((x) => x.word === 'Leo').heard, []);
});

test('silence is not mistaken for words, and a single name is an answer', () => {
  const names = ['Maya', 'Leo', 'Rosa'];
  for (const t of ['Maya Leo Rosa.', ' . ', '']) assert.ok(onlyList(t, names), t);
  for (const t of ['Maya.', 'Maya Leo', 'Maya ate.', 'Leonardo', 'Sí']) assert.ok(!onlyList(t, names), t);
  const list = [...names, 'Oat Hills', 'Wipes'];
  assert.ok(readOut('I gave Maya Leo Rosa Oat Hills Wipes', list) && !readOut('Maya, Leo and Rosa had Oat Hills', list));
});

test("each child gets a page for the day, and a new focus rewrites it", async () => {
  const asked = [];
  const ask = async (q) => { asked.push(q.about); return q.shape.parse(q.about.pet ? { cards: q.about.kinds_wanted.map(() => ({ title: 'Towel hunt', text: 'Hide a toy.' })), know: 'Loves people.' } : { school_concern: null, skills: ['Talk', 'Wait', 'Climb'].map((title) => ({ title, how: 'Often.' })), talk: { about: ['a', 'b', 'c'], ask: ['d', 'e', 'f'], how: 'Wait.', expert: null }, cards: q.about.kinds_allowed.map((kind) => ({ kind, title: `Try ${asked.length}`, text: 'Do it.', expert: null })), meals: Array.from({ length: q.about.how_many_meals }, (_, n) => ({ name: n ? 'Egg rice' : 'Soft dal', how_to_serve: 'Mash it.', ingredients: [n ? 'egg' : 'lentils'] })) }); };
  const f = await family(calendar, undefined, { ask });
  await f.mom.call('add_measurement', { child: 'Leo', date: today, weight_lb: 20 });
  const g = f.store.find('Leo').growth.at(-1);
  assert.ok((await f.mom.call('fix_measurement', { child: 'Leo', id: 'nope', weight_lb: 21 })).bad);
  await f.mom.call('fix_measurement', { child: 'Leo', id: g.id, weight_lb: 21 });
  assert.equal(f.store.find('Leo').growth.at(-1).weight_lb, 21);
  assert.ok(!(await f.nanny.tools()).includes('fix_measurement'));
  await f.mom.call('save_pet', { name: 'Biscuit', kind: 'dog', facts: [{ label: 'Chip', text: 'SECRET-CHIP', parents_only: true }] });
  await f.mom.call('add_update', { children: ['Leo'], topic: 'Health', text: 'SECRET-HEALTH', parents_only: true });
  const now = new Date(); now.setHours(9);
  await writeToday({ store: f.store, ask, now });
  const s = await f.nanny.state();
  for (const c of s.children) { assert.deepEqual(c.page.cards.map((x) => x.kind), c.months < 18 ? ['skill', 'play'] : ['move', 'feeling']); assert.equal(!!c.page.talk, c.months >= 18); }
  assert.equal(s.pets[0].page.cards[0].title, 'Towel hunt');
  assert.equal(s.pets[0].page.cards.length, 1);
  assert.ok(s.children.every((c) => c.page.skills.length === 3));
  // Everyone reads these pages, so nothing private may go into them.
  assert.ok(!/SECRET/.test(JSON.stringify(asked)));
  const before = asked.length;
  await writeToday({ store: f.store, ask, now });
  assert.equal(asked.length, before);
  // A card that was done is checked until the next morning and then replaced. The rest stay two days.
  const day = (n) => new Date(+now + n * 864e5), leo = () => f.store.find('Leo'), ids = () => leo().today.cards.map((x) => x.id);
  const [first, second] = ids();
  await f.nanny.web('/card', { id: first, done: '1' });
  assert.deepEqual((await f.mom.state()).children.find((c) => c.name === 'Leo').page.cards.map((x) => x.done?.by), ['Rosa', undefined]);
  await f.nanny.web('/card', { id: first, done: '0' });
  assert.equal(leo().today.cards[0].done, undefined);
  await f.nanny.web('/card', { id: first, done: '1' });
  await writeToday({ store: f.store, ask, now });
  assert.deepEqual(ids(), [first, second]);
  await writeToday({ store: f.store, ask, now: day(1) });
  assert.ok(ids()[0] !== first && ids()[1] === second);
  assert.deepEqual(asked.at(-1).replacing.map((x) => x.done), [true]);
  assert.equal(asked.length, before + 1);
  await writeToday({ store: f.store, ask, now: day(2) });
  assert.ok(!ids().includes(second));
  assert.deepEqual(leo().past.map((x) => !!x.done), [true, false]);
  // The weekly look counts people and cards, and a parent can choose what is shown.
  const usage = JSON.parse((await f.mom.call('read_usage', {})).text);
  assert.ok(usage.people.find((p) => p.name === 'Rosa').things_checked_off >= 2 && usage.people.find((p) => p.name === 'Rosa').times_opened === 1);
  assert.equal(usage.cards.find((x) => x.for === 'Leo').done, 1);
  assert.ok(!(await f.nanny.tools()).some((x) => ['read_usage', 'choose_front_cards'].includes(x)));
  assert.ok((await f.mom.call('choose_front_cards', { name: 'Leo', kinds: ['game'] })).bad);
  await f.mom.call('choose_front_cards', { name: 'Leo', kinds: ['feeling'] });
  await writeToday({ store: f.store, ask, now: day(2) });
  assert.deepEqual(leo().today.cards.map((x) => x.kind), ['feeling']);
  await f.mom.call('choose_front_cards', { name: 'Leo', kinds: [] });
  leo().focus = { text: 'Sharing', by: 'Mom', at: 'x' };
  await writeToday({ store: f.store, ask, now: day(2) });
  assert.equal(asked.at(-1).family_focus, 'Sharing');
  assert.deepEqual(leo().today.cards.map((x) => x.kind), ['skill', 'skill']);
  const game = leo().ideas[0].title;
  await f.nanny.web('/love', { id: leo().id, title: game });
  assert.ok(!(await f.nanny.tools()).includes('set_focus'));
  await f.mom.call('set_focus', { child: 'Leo', text: '' });
  assert.equal(f.store.find('Leo').focus, undefined);
  const ideas = (await f.nanny.state()).children.find((c) => c.name === 'Leo').ideas;
  assert.deepEqual([ideas[0].title, ideas[0].loved, ideas.filter((x) => x.title === game).length], [game, true, 1]);
  await f.end();
});

test('the weekly overview is shared, comes on Sunday and keeps private things out', async () => {
  const f = await family(), asked = [];
  await f.nanny.call('add_update', { children: ['Leo'], topic: 'New skill', text: 'Waved goodbye.' });
  await f.mom.call('add_update', { children: ['Leo'], topic: 'Health', text: 'SECRET worry.', parents_only: true });
  const names = (q) => q.shape.shape.children.element.shape.tips.element.shape.expert.unwrap().options;
  const ask = async (q) => { asked.push(q.about); return q.shape.parse({ children: q.about.children.map((c) => ({ went: [`${c.name} had a week.`], focus: { title: `Focus ${asked.length}`, why: 'It helps.' }, tips: [1, 2, 3].map((n) => ({ text: `Tip ${n}`, expert: n === 1 ? names(q)[0] : null })), see_doctor: null })) }); };
  const at = (d, h) => new Date(2027, 0, d, h); // January 3, 2027 is a Sunday.
  assert.equal(+lastDue(at(6, 9)), +at(3, 16));
  assert.equal(+lastDue(at(3, 15)), +new Date(2026, 11, 27, 16));
  assert.equal((await f.mom.state()).week, undefined);
  await writeWeek({ store: f.store, ask, now: at(2, 9) }); // The first one doesn't wait for Sunday.
  await writeWeek({ store: f.store, ask, now: at(3, 15) });
  assert.equal(asked.length, 1);
  assert.ok(!JSON.stringify(asked).includes('SECRET'));
  await writeWeek({ store: f.store, ask, now: at(3, 16) });
  await writeWeek({ store: f.store, ask, now: at(9, 9) });
  assert.equal(asked.length, 2);
  for (const p of [f.mom, f.nanny]) assert.deepEqual((await p.state()).week.kids.map((k) => [k.focus.title, k.tips.length]), [['Focus 2', 3], ['Focus 2', 3]]);
  // A parent's new focus changes the page without waiting a week.
  f.store.find('Leo').focus = { text: 'Waving', by: 'Mom', at: at(9, 10).toISOString() };
  await writeWeek({ store: f.store, ask, now: at(9, 11) });
  assert.equal(asked.at(-1).children.find((c) => c.name === 'Leo').family_focus, 'Waving');
  // If it can't be written, the last one stays.
  await writeWeek({ store: f.store, ask: async () => { throw new Error('x'); }, now: at(10, 17) });
  assert.equal(f.store.data.week.kids[0].focus.title, 'Focus 3');
  await f.end();
});

test('the quiet screen is new each day, in both languages', async () => {
  const days = Array.from({ length: 28 }, (_, n) => new Date(Date.UTC(2027, 0, 1 + n, 12)).toISOString().slice(0, 10));
  for (const spanish of [false, true]) {
    const all = days.map((d) => calmFor(d, spanish));
    assert.equal(new Set(all.map((x) => x.quote)).size, 28);
    assert.ok(all.every((x, n) => x.by && x.ground.title && x.ground.how && x.rest && (!n || (x.rest !== all[n - 1].rest && x.ground.title !== all[n - 1].ground.title))));
  }
  assert.notEqual(calmFor(days[0]).quote, calmFor(days[0], true).quote);
  const f = await family();
  assert.ok((await f.nanny.state()).calm.quote);
  await f.end();
});

test('the daily question is asked once, and one chat holds everything', async () => {
  const f = await family();
  const person = (n) => f.store.data.people.find((p) => p.name === n);
  let reply = { focus: [{ child: 'Leo', text: 'Sharing.' }], answers_check_in: true };
  const say = async (who, words, x, place = 'chat') => { reply = x; addNote(f.store, person(who), words, place); await sortNotes({ store: f.store, ask: async (q) => q.shape.parse(sorted(reply)) }); };
  assert.equal((await f.mom.state()).check_in, 'day');
  // A question on its own doesn't use up the daily question.
  await say('Mom', 'What can we play?', { asks: 'What can we play?' });
  assert.equal((await f.mom.state()).check_in, 'day');
  await say('Mom', 'A good day, and I am SECRETLY tired.', { focus: [{ child: 'Leo', text: 'Sharing.' }], answers_check_in: true });
  let s = await f.mom.state();
  const told = s.talk.find((n) => n.words.includes('SECRETLY'));
  assert.equal(s.check_in, null);
  assert.ok(told.asking && told.chat);
  assert.equal(s.children.find((c) => c.name === 'Leo').focus, 'Sharing.');
  // Others see what was saved, and never the words or the question.
  const seen = JSON.stringify((await f.nanny.state()).others) + JSON.stringify((await f.dad.state()).others);
  assert.ok(seen.includes('Sharing.') && !/SECRETLY|What can we play/.test(seen));
  await f.mom.web('/tell/undo', { id: told.id });
  assert.equal((await f.mom.state()).children.find((c) => c.name === 'Leo').focus, undefined);
  // An update is saved without a long answer. Something with nothing to save is still answered.
  await say('Rosa', 'We went to the park.', { entries: [entry(['Leo'], 'Play', 'Went to the park.')] });
  await say('Rosa', 'That did not work.', {});
  s = await f.nanny.state();
  assert.deepEqual(Object.fromEntries(s.talk.map((n) => [n.words, n.asking])), { 'We went to the park.': false, 'That did not work.': true });
  assert.deepEqual((await f.dad.state()).others.map((x) => [x.by, x.saved[0].text]), [['Rosa', 'Went to the park.']]);
  // What is kept between the parents stays out of the nanny's chat.
  await say('Dad', 'x', { entries: [entry(['Leo'], 'Health', 'SECRET-HEALTH', { parents_only: true })] });
  await f.dad.call('add_update', { children: ['Leo'], topic: 'Health', text: 'SECRET-TOO', parents_only: true });
  assert.ok(!JSON.stringify(await f.nanny.state()).includes('SECRET'));
  assert.ok(JSON.stringify((await f.mom.state()).others).includes('SECRET-TOO'));
  await f.end();
});

test('daily reminders are ticked once, plans are shown, and private ones stay private', async () => {
  const f = await family();
  const kid = async (p) => (await p.state()).children.find((c) => c.name === 'Maya');
  assert.ok(!(await f.nanny.tools()).some((t) => ['save_daily_reminder', 'save_plan'].includes(t)));
  await f.mom.call('save_daily_reminder', { child: 'Maya', time: '19:00', text: 'Night milk' });
  await f.mom.call('save_daily_reminder', { child: 'Maya', time: '08:00', text: 'SECRET-DOSE', parents_only: true });
  const [dose, milk] = (await kid(f.dad)).daily;
  assert.deepEqual([dose.text, milk.text], ['SECRET-DOSE', 'Night milk']);
  assert.ok(!JSON.stringify([await f.nanny.state(), await f.nanny.call('look_up_child', { name: 'Maya' }), await f.nanny.call('look_up_child', { child: 'Maya' })]).includes('SECRET'));
  await f.nanny.web('/daily', { id: dose.id, done: '1' });
  assert.equal((await kid(f.dad)).daily[0].done, null);
  await f.nanny.web('/daily', { id: milk.id, done: '1' });
  assert.equal((await kid(f.dad)).daily[1].done.by, 'Rosa');
  // Someone else's tick isn't taken over, and undoing a spoken one clears it.
  addNote(f.store, f.store.data.people.find((p) => p.name === 'Dad'), 'Gave both.', 'chat');
  await sortNotes({ store: f.store, ask: async (q) => { assert.deepEqual(q.about.daily_reminders.map((x) => x.id), [dose.id]); return q.shape.parse(sorted({ daily_done: [dose.id, milk.id] })); } });
  assert.deepEqual((await kid(f.dad)).daily.map((x) => x.done.by), ['Dad', 'Rosa']);
  await f.dad.web('/tell/undo', { id: (await f.dad.state()).talk.at(-1).id });
  assert.deepEqual((await kid(f.dad)).daily.map((x) => x.done?.by), [undefined, 'Rosa']);
  assert.ok(!(await f.mom.call('save_plan', { child: 'Maya', title: 'Teething', lead: 'Cold helps.', steps: [{ title: 'Cold cloth', text: 'Chew it.' }] })).bad);
  assert.equal((await kid(f.nanny)).guides[0].steps[0].title, 'Cold cloth');
  // A pet's job that comes around again sets its own next date.
  await f.mom.call('save_pet', { name: 'Biscuit', kind: 'dog', care: [{ item: 'Food topper', next_due: today, every_months: 3 }] });
  await f.nanny.web('/pet-care', { id: (await f.nanny.state()).pets[0].care[0].id });
  const c = (await f.nanny.state()).pets[0].care[0], months = (Date.parse(c.next_due) - Date.parse(today)) / 864e5;
  assert.ok(c.last === today && months >= 89 && months <= 92);
  await f.end();
});

test('library books are listed until someone takes them back', async () => {
  const f = await family();
  const books = async () => (await f.nanny.state()).loans.map((x) => [x.title, x.author, x.due]);
  f.store.addLoans([{ title: 'Baby animals', author: 'A. One', due: '2027-01-03' }, { title: 'Baby Animals', author: 'B. Two', due: '2027-01-02' }]);
  assert.deepEqual(await books(), [['Baby Animals', 'B. Two', '2027-01-02'], ['Baby animals', 'A. One', '2027-01-03']]);
  const [first, second] = (await f.nanny.state()).loans.map((x) => x.id);
  await f.nanny.web('/returned', { id: first });
  assert.equal((await books()).length, 1);
  addNote(f.store, f.store.data.people.find((p) => p.name === 'Rosa'), 'We returned the library books.', 'chat');
  await sortNotes({ store: f.store, ask: async (q) => q.shape.parse(sorted({ returned: q.about.library_books.map((x) => x.id) })) });
  assert.equal((await books()).length, 0);
  await f.nanny.web('/tell/undo', { id: (await f.nanny.state()).talk.at(-1).id });
  assert.deepEqual((await f.nanny.state()).loans.map((x) => x.id), [second]);
  // A renewed book gets its new date instead of a second entry.
  f.store.addLoans([{ title: 'Baby animals /', author: 'A. One', due: '2027-01-24' }]);
  assert.deepEqual(await books(), [['Baby animals', 'A. One', '2027-01-24']]);
  const out = await f.nanny.web('/sign-out', {});
  assert.match(out.headers.get('set-cookie'), /^ve=;.*Max-Age=0/);
  await f.end();
});

test('only the listed senders are read, and each email once', async () => {
  const f = await family();
  const seen = [], queries = [];
  const read = async (...a) => {
    if (a[2] === 'search') { queries.push(a[3]); return { messages: a[3].includes('tadpoles') ? [{ id: 'm1', subject: 'Incident for Leo - 3:35 PM' }, { id: 'm2' }, { id: 'm3', subject: 'Leo at Oak Preschool - 9:58 AM' }] : [] }; }
    return { headers: { from: a[2] === 'm1' ? 'School <updates@tadpoles.com>' : '"updates@tadpoles.com" <bad@example.com>', subject: 'Note', date: 'x' }, body: '<p>Leo shared.</p>' };
  };
  const ask = async (q) => { seen.push(...q.about.emails.map((e) => e.id)); return q.shape.parse({ school: [{ child: 'Leo', text: 'Shared a toy.', when: `${today}T00:00` }], coming_up: [], to_buy: [], bought: [], library_books: [], now_ordered: [] }); };
  const now = new Date().setHours(9, 0, 0, 0);
  await readMail({ store: f.store, ask, read, account: '', now: new Date(now) });
  assert.equal(queries.length, 0);
  await readMail({ store: f.store, ask, read, account: 'a@example.com', now: new Date(now) });
  await readMail({ store: f.store, ask, read, account: 'a@example.com', now: new Date(now + 864e5) });
  const asked = queries.length;
  await readMail({ store: f.store, ask, read, account: 'a@example.com', now: new Date(now + 864e5 + 2 * 36e5) });
  assert.equal(queries.length, asked); // Once a day.
  assert.deepEqual(seen, ['m1']);
  assert.ok(queries.every((q) => /^from:\S+@(tadpoles|costco)\.com /.test(q)));
  assert.equal((await f.nanny.state()).children.find((c) => c.name === 'Leo').school[0].text, 'Shared a toy.');
  await f.end();
});

test('a possible allergy said in the chat joins the list, and only a parent clears it', async () => {
  let change = 'add';
  const ask = async (q) => q.shape.parse('question' in q.about ? { kind: 'chat', answer: 'Noted.', used: [], sources: [] } : sorted({ allergies: [{ child: 'Leo', to: 'Strawberries', change }] }));
  const f = await family(calendar, undefined, { ask }), leo = () => f.store.find('Leo').allergies.filter((a) => a === 'Strawberries').length;
  const say = async (who, text) => { await who.web('/ask', { text }); await settle(); return (await who.state()).talk.at(-1); };
  const first = await say(f.nanny, 'Leo got a rash after strawberries');
  assert.deepEqual([leo(), first.saved[0].topic, first.saved[0].text], [1, 'Allergy list', 'Strawberries']);
  await say(f.nanny, 'Again'); assert.equal(leo(), 1);
  change = 'clear';
  await say(f.nanny, 'He is fine with them'); assert.equal(leo(), 1); // The nanny can't clear one.
  await say(f.mom, 'He is fine with them'); assert.equal(leo(), 1); // Somebody else added it, so both parents decide.
  await f.nanny.web('/tell/undo', { id: first.id }); assert.equal(leo(), 0);
  change = 'add'; await say(f.mom, 'Strawberries again'); assert.equal(leo(), 1);
  change = 'clear'; const gone = await say(f.mom, 'The doctor says he is not allergic'); assert.deepEqual([leo(), gone.saved[0].topic], [0, 'Allergy cleared']);
  await f.mom.web('/tell/undo', { id: gone.id }); assert.equal(leo(), 1);
  await f.end();
});

test("the cook's message is written each week, checked, changed by talking and sent by a parent", async () => {
  const at = (d) => new Date(`${d}T08:00`);
  assert.deepEqual(['2027-01-01', '2027-01-03', '2027-01-04', '2027-01-07', '2027-01-08'].map((d) => cookWeek(at(d))), ['2027-01-04', '2027-01-04', '2027-01-04', '2027-01-04', '2027-01-11']);
  const dish = (name, ...ingredients) => ({ name, ingredients: ingredients.length ? ingredients : ['Paneer'], picked: false });
  const asked = [], replies = [];
  const ask = async (q) => { if (q.about.family_notes) { asked.push(q.about); return q.shape.parse(replies.shift()); } return q.shape.parse('question' in q.about ? { kind: 'chat', answer: 'Ok.', used: [], sources: [] } : sorted({ cook_change: 'Swap the palak paneer for dal.' })); };
  const f = await family(calendar, undefined, { ask }), now = new Date(), rules = 'Two dishes. Keep it mild.';
  f.store.find('Leo').allergies.push('Peanuts');
  await writeCook({ store: f.store, ask, now, rules: '' }); assert.equal(f.store.data.cook, undefined); // No notes about food, no message.
  const good = { dishes: [dish('Palak paneer'), dish('Chicken curry', 'Chicken')] };
  replies.push({ ...good, dishes: [dish('Chaat', 'Roasted peanuts')] }, { dishes: [dish('Soft dal for Leo')] }, good);
  await writeCook({ store: f.store, ask, now, rules });
  assert.match(asked[1].this_was_wrong[0], /allergy/); assert.match(asked[2].this_was_wrong[0], /names Leo/);
  assert.deepEqual([(await f.mom.state()).cook.text, (await f.mom.state()).cook.dishes.length], ['', 2]); // Nothing is sent until something is picked.
  assert.equal((await f.nanny.web('/cook/pick', { name: 'Chicken curry', done: '1' })).status, 404);
  assert.equal((await f.mom.web('/cook/pick', { name: 'Pizza', done: '1' })).status, 400);
  for (const name of ['Palak paneer', 'Chicken curry']) await f.mom.web('/cook/pick', { name, done: '1' });
  assert.equal((await f.mom.state()).cook.text, 'Menu:\nPalak paneer\nChicken curry');
  assert.equal((await f.nanny.state()).cook, null);
  await writeCook({ store: f.store, ask, now, rules }); assert.equal(asked.length, 3); // Once a week.
  assert.equal((await f.nanny.web('/cook/sent', { done: '1' })).status, 404);
  await f.mom.web('/cook/sent', { done: '1' }); assert.equal((await f.mom.state()).cook.sent.by, 'Mom');
  await f.nanny.web('/ask', { text: 'Swap it' }); await settle(); assert.ok(!f.store.data.cook.change); // Only a parent changes it.
  await f.mom.web('/ask', { text: 'Swap the palak paneer for dal' }); await settle();
  const note = (await f.mom.state()).talk.at(-1);
  assert.deepEqual([note.saved[0].topic, (await f.mom.state()).cook.changing], ['Cook', true]);
  replies.push({ ...good, dishes: [{ ...dish('Dal', 'Moong dal'), picked: true }, good.dishes[1]] });
  await writeCook({ store: f.store, ask, now, rules });
  assert.equal(asked.at(-1).menu_now[0].name, 'Palak paneer');
  const after = (await f.mom.state()).cook; assert.ok(after.text.includes('Dal') && !after.changing && !after.sent); // A new message hasn't been sent yet.
  await f.mom.web('/tell/undo', { id: note.id }); assert.ok((await f.mom.state()).cook.text.includes('Palak paneer'));
  // Next week's doesn't repeat this one.
  const later = new Date(+now + 7 * 864e5);
  replies.push(good, { ...good, dishes: [dish('Aloo gobi', 'Potato')] });
  await writeCook({ store: f.store, ask, now: later, rules });
  assert.match(asked.at(-1).this_was_wrong[0], /last menu/); assert.equal(f.store.data.cook.past[0].dishes.length, 2);
  await f.end();
});

test('someone who switches languages is heard both ways', async () => {
  const asked = [], heard = [], ask = async (q) => { if ('question' in q.about) return q.shape.parse({ kind: 'chat', answer: 'Ok.', used: [], sources: [] }); asked.push(q.about); return q.shape.parse(sorted({ fixed_note: 'Cilantro and sweet potatoes', shopping: [{ item: 'Sweet potatoes', details: '', urgent: false, list: 'groceries' }] })); };
  const f = await family(calendar, undefined, { ask, hear: async (a, names, language) => { heard.push(language); return language === 'any' ? 'Cilantro and sweet potatoes' : 'Cilantro anden suet potitos'; } });
  const voice = async (who) => { await f.app(new Request(`${base}/voice`, { method: 'POST', headers: { cookie: `ve=${who.phone}`, origin: base, 'content-length': '3' }, body: 'abc' })); await settle(); };
  await voice(f.nanny); assert.deepEqual([heard.length, asked[0].also_heard_as], [1, undefined]); // She uses the app in English.
  f.store.data.people.find((p) => p.role === 'nanny').language = 'Spanish';
  await voice(f.nanny);
  assert.deepEqual([heard.slice(1), asked[1].note, asked[1].also_heard_as], [['Spanish', 'any'], 'Cilantro anden suet potitos', 'Cilantro and sweet potatoes']);
  const note = f.store.data.notes.at(-1); assert.deepEqual([note.text, note.other], ['Cilantro and sweet potatoes', undefined]);
  await f.end();
});

test('groceries are put under the shop where the family buys them, once', async () => {
  const asked = [], ask = async (q) => { asked.push(q.about.items.map((x) => x.item)); return q.shape.parse({ items: q.about.items.map((x) => ({ id: x.id, shop: x.item === 'Bhindi' ? 'Indian store' : 'Costco' })) }); };
  const f = await family(), rules = 'Food notes.\nShops: Costco, Indian store\n', add = (item, list = 'groceries') => f.store.addShopping({ name: 'Mom' }, { item, list });
  const shown = async () => Object.fromEntries((await f.nanny.state()).shopping.map((x) => [x.item, x.shop]));
  add('Eggs'); add('Bhindi'); add('Wipes', 'baby');
  await sortShops({ store: f.store, ask, rules: 'No shops here.' }); assert.equal(asked.length, 0);
  await sortShops({ store: f.store, ask, rules });
  assert.deepEqual([asked, await shown()], [[['Eggs', 'Bhindi']], { Eggs: 'Costco', Bhindi: 'Indian store', Wipes: undefined }]);
  await sortShops({ store: f.store, ask, rules }); assert.equal(asked.length, 1);
  const eggs = f.store.data.shopping.find((x) => x.item === 'Eggs').id;
  f.store.changeShopping({ name: 'Mom' }, { id: eggs, shop: 'Indian store' }); assert.equal((await shown()).Eggs, 'Indian store');
  f.store.changeShopping({ name: 'Mom' }, { id: eggs, shop: 'Somewhere' }); assert.equal((await shown()).Eggs, 'Indian store');
  await f.end();
});
