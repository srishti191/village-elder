import './example-library.js';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createApp } from './app.js';
import { forgetOldNotes, sortNotes } from './organise.js';
import { notify, sendDue, validSubscription } from './push.js';
import { limitedArgs } from './helper-agent.js';
import { checkMeals, EMERGENCY } from './rules.js';
import { openStore } from './store.js';
import { localTime } from './tools.js';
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
    const client = new Client({ name: 'test', version: '1' }, { versionNegotiation: { mode: 'auto' } });
    await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } }, fetch: (u, i) => app(new Request(u, i)) }));
    clients.push(client);
    const call = async (tool, args) => { const r = await client.callTool({ name: tool, arguments: args }); return { bad: !!r.isError, text: r.content[0].text }; };
    const tools = async () => (await client.listTools()).tools.map((t) => t.name);
    const web = (path, form, headers = { origin: base }) => app(new Request(base + path, { headers: { cookie: `ve=${key}`, ...(form ? headers : {}) }, ...(form ? { method: 'POST', body: new URLSearchParams(form) } : {}) }));
    const connectAgain = async () => {
      const c = new Client({ name: 'test', version: '1' }, { versionNegotiation: { mode: 'auto' } });
      await c.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } }, fetch: (u, i) => app(new Request(u, i)) }));
      const text = c.getInstructions();
      await c.close();
      return text;
    };
    return { key, client, call, tools, web, connectAgain };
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
  assert.equal((await f.nanny.web('/add', { child: id, for: id, topic: 'Poop', text: 'Soft <b>poop</b>', when: `${today}T09:15` })).status, 303);
  const maya = JSON.parse((await f.mom.call('look_up_child', { child: 'Maya' })).text);
  assert.match(f.nanny.client.getInstructions(), /children: Maya, Leo/);
  assert.deepEqual(maya.updates.map((u) => u.by).sort(), ['Dad', 'Rosa']);
  const leo = JSON.parse((await f.dad.call('look_up_child', { child: 'Leo' })).text);
  assert.deepEqual(leo.updates.map((u) => u.topic).sort(), ['Poop', 'Story time']);
  const html = await (await f.dad.web(`/?child=${id}`)).text();
  assert.ok(html.includes('Soft &lt;b&gt;poop') && html.includes('Added by Rosa') && html.includes('9:15'));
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
  for (const p of [`/?child=${id}`, `/week/${id}`]) assert.ok(!(await (await f.nanny.web(p)).text()).includes('Secret'));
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
  assert.match((await f.dad.call('add_to_shopping_list', { items: [{ item: 'diapers for leo', details: 'Size 4' }] })).text, /now has 2[^]*Already on it/);
  await f.nanny.call('add_to_shopping_list', { items: [{ item: '<i>Wipes</i>' }] });
  const list = async (p) => JSON.parse((await p.call('read_shopping_list', {})).text);
  const { needed } = await list(f.mom);
  assert.deepEqual(needed.map((x) => [x.item, x.details, x.by]), [['Diapers for Maya', 'Size 5', 'Rosa'], ['Diapers for Leo', 'Size 4', 'Rosa'], ['<i>Wipes</i>', '', 'Rosa']]);
  const html = await (await f.mom.web('/shopping')).text();
  assert.ok(html.includes('&lt;i&gt;Wipes') && html.includes('Mark as ordered'));
  assert.ok(!(await f.nanny.tools()).includes('mark_ordered'));
  await f.nanny.web('/shopping/ordered', { id: needed[0].id });
  assert.equal((await list(f.mom)).needed.length, 3);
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
  const json = (p, s) => f.app(new Request(`${base}/reminders/on`, { method: 'POST', headers: { cookie: `ve=${p.key}`, origin: base, 'content-type': 'application/json' }, body: JSON.stringify(s) })).then((r) => r.status);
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
  await f.nanny.web('/reminders/time', { time: '13:45', day: '6' });
  assert.deepEqual(await at(9, 13, 45), ['Rosa']);
  assert.equal((await f.nanny.web('/reminders/time', { time: '99:99' })).status, 400);
  fail = 410;
  const rosa = f.store.data.people.find((p) => p.name === 'Rosa');
  await notify({ store: f.store, base, personId: rosa.id, send });
  assert.equal(rosa.push.length, 0);
  assert.match(await (await f.nanny.web('/reminders')).text(), /13:45/);
  assert.equal((await f.app(new Request(`${base}/reminders`))).status, 401);
  await f.end();
});

const sorted = (x) => ({ entries: [], corrects: [], shopping: [], measurements: [], weekly_topics: [], question: null, ...x });
const entry = (children, topic, text, x) => ({ children, topic, text, amount: null, when: `${today}T00:00`, parents_only: false, ...x });
const settle = () => new Promise((r) => setTimeout(r, 20));

test('someone talks, and the note is sorted, shown and can be undone', async () => {
  let reply;
  const asked = [];
  const ask = async (q) => { asked.push(q.about); if (reply instanceof Error) throw reply; return q.shape.parse(reply); };
  let heard = 'Maya ate most of her dal and we are out of wipes';
  const f = await family(calendar, undefined, { ask, hear: async (audio, names) => { assert.ok(audio.length && names.includes('Maya')); return heard; } });
  const voice = (length = 3) => f.app(new Request(`${base}/voice`, { method: 'POST', headers: { cookie: `ve=${f.nanny.key}`, origin: base, 'content-length': String(length) }, body: 'abc' }));
  const page = async (p, id) => (await p.web(`/check-in?note=${id}`)).text();
  const form = await (await f.nanny.web('/check-in')).text();
  assert.ok(form.includes('Tap and talk') && !/type="(radio|checkbox)"|<select/.test(form));
  assert.ok(!/type="(radio|checkbox)"/.test(await (await f.nanny.web('/')).text()));

  reply = sorted({ entries: [entry(['Maya'], 'Food', 'Ate dal.', { amount: 'Most' }), entry(['Maya', 'Leo'], 'Other', 'Tomorrow?', { when: '2999-01-01T10:00', parents_only: true })], shopping: [{ item: 'Wipes', details: '', urgent: true }], measurements: [{ child: 'Leo', weight_lb: 20, height_in: null }], weekly_topics: ['Not for a nanny'] });
  const id = await (await voice()).text();
  await settle();
  const u = f.store.data.updates;
  assert.deepEqual(u.map((x) => [x.topic, x.amount, x.child_ids.length, x.parents_only, x.when <= localTime()]), [['Food', 'Most', 1, false, true], ['Other', undefined, 2, false, true]]);
  assert.match(await page(f.nanny, id), /Saved[^]*Ate dal[^]*20 lb[^]*Wipes/);
  assert.ok(!(await page(f.mom, id)).includes('out of wipes'));
  assert.ok(!f.store.data.people.some((p) => p.topics?.length));

  // A correction replaces only the speaker's own entry.
  const mine = u[0].id;
  await f.dad.call('add_update', { children: ['Leo'], topic: 'Mood', text: 'Happy.' });
  const dads = f.store.data.updates.at(-1).id;
  reply = sorted({ corrects: [mine, dads], entries: [entry(['Maya'], 'Food', 'Ate all her dal.', { amount: 'All' })], question: 'Which child had the fever?' });
  const second = (await f.nanny.web('/tell', { words: 'Actually she finished it' })).headers.get('location').split('=').pop();
  await settle();
  const ids = () => f.store.data.updates.map((x) => x.id);
  assert.ok(!ids().includes(mine) && ids().includes(dads));
  assert.match(await page(f.nanny, second), /Which child had the fever/);
  await f.mom.web('/tell/undo', { id: second });
  assert.ok(!ids().includes(mine));
  await f.nanny.web('/tell/undo', { id: second });
  assert.ok(ids().includes(mine) && !f.store.data.updates.some((x) => x.text === 'Ate all her dal.'));

  // Words are kept when sorting fails, and an emergency shows at once.
  reply = new Error('offline');
  const third = (await f.nanny.web('/tell', { words: 'Leo is choking' })).headers.get('location').split('=').pop();
  assert.match(await page(f.nanny, third), /Call 911/);
  await settle();
  assert.match(await page(f.nanny, third), /words are safe/);
  reply = sorted({ entries: [entry(['Leo'], 'Health', 'Choked.')] });
  await sortNotes({ store: f.store, ask });
  assert.ok(!f.store.data.updates.some((x) => x.text === 'Choked.'));
  await sortNotes({ store: f.store, ask, now: () => Date.now() + 3 * 60_000 });
  assert.ok(f.store.data.updates.some((x) => x.text === 'Choked.'));

  heard = ' . ';
  assert.equal((await voice()).status, 422);
  assert.equal((await voice(16_000_000)).status, 413);
  assert.equal((await f.app(new Request(`${base}/voice`, { method: 'POST', headers: { origin: base, 'content-length': '3' }, body: 'abc' }))).status, 401);
  for (const n of f.store.data.notes) n.at = '2020-01-01T00:00:00Z';
  forgetOldNotes(f.store);
  assert.equal(f.store.data.notes.length, 0);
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
  await f.dad.web('/weekly', { day: '6', time: '09:00' });
  assert.equal(dad.weekly, undefined);
  assert.throws(() => f.store.addPerson('Nan', 'nanny', { weekly: true }));
  await f.end();
});

test('a private link can be pasted, and the phone files load', async () => {
  const f = await family();
  const paste = (key) => f.app(new Request(`${base}/sign-in`, { method: 'POST', headers: { origin: base, 'content-length': '80', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ key }) }));
  assert.equal((await paste(`${base}/join#${f.nanny.key}`)).status, 303);
  assert.equal((await paste('nope')).status, 401);
  for (const p of ['/manifest.json', '/sw.js', '/icon.png', '/record.js']) assert.equal((await f.app(new Request(base + p))).status, 200);
  await f.end();
});

test('strangers, removed people and other sites are kept out', async () => {
  const f = await family();
  const id = f.store.find('Maya').id;
  const form = { child: id, for: id, topic: 'Food', text: 'x' };
  for (const headers of [{ origin: 'https://evil.example' }, {}]) assert.equal((await f.nanny.web('/add', form, headers)).status, 403);
  assert.equal(f.store.data.updates.length, 0);
  for (const p of ['/', `/week/${id}`, '/mcp']) assert.equal((await f.app(new Request(base + p))).status, 401, p);
  assert.equal((await f.app(new Request(base, { headers: { host: 'evil.example' } }))).status, 403);
  const signIn = (key, length = 60) => f.app(new Request(`${base}/sign-in`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json', 'content-length': String(length) }, body: JSON.stringify({ key }) }));
  assert.equal((await signIn('x'.repeat(900), 910)).status, 413);
  assert.equal((await signIn('wrong')).status, 401);
  assert.match((await signIn(f.nanny.key)).headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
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
  assert.ok((await (await f.nanny.web(`/?child=${c.id}`)).text()).includes('We went'));
  await f.nanny.web('/add', { child: c.id, for: c.id, topic: 'Story time', text: 'Went to Toddler Storytime', when: `${today}T10:30` });
  assert.ok(!(await (await f.nanny.web(`/?child=${c.id}`)).text()).includes('We went'));
  await f.nanny.call('change_allergy', { child: 'Maya', allergy: 'lentils', action: 'add' });
  assert.equal(c.plan.meals.length, 0);
  await f.end();
});

test('bad dates, urgent updates and a broken calendar are reported', async () => {
  const f = await family(async () => new Response('', { status: 503 }));
  for (const birth_date of ['2999-01-01', '2024-02-31', monthsAgo(90)]) assert.ok((await f.mom.call('save_child', { name: 'A', birth_date, allergies: [] })).bad, birth_date);
  assert.match((await f.mom.call('find_story_times', { libraries: ['Maple'], week_start: today })).text, /503/);
  assert.match((await f.nanny.call('add_update', { children: ['Leo'], topic: 'Health', text: 'He is choking' })).text, /911/);
  const id = f.store.find('Leo').id;
  const r = await f.nanny.web('/add', { child: id, for: id, topic: 'Health', text: 'His lips are swelling' });
  assert.ok((await (await f.nanny.web(r.headers.get('location'))).text()).includes('Call 911'));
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
  await f.end();
});

test("a helper's Claude can't be given more than Village Elder", () => {
  const args = limitedArgs(['--output-format', 'stream-json', '--model=x', '--dangerously-skip-permissions', '--allow-dangerously-skip-permissions', '--permission-mode', 'bypassPermissions', '--tools', 'Bash', '--allowedTools', 'Bash', '--add-dir', '/', '--mcp-config', '{}', '--setting-sources=user', '--settings', '{}', '--append-system-prompt', 'x', '--resume', '--tools'], '/key.json').join(' ');
  assert.ok(args.startsWith('--output-format=stream-json --model=x --tools  --strict-mcp-config --mcp-config /key.json'), args);
  assert.ok(!/bypass|dangerous|Bash|add-dir|user|--settings|--resume|append/.test(args), args);
});
