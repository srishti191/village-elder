// Runs on this computer only. See README.md before putting it online.
import { createServer } from 'node:http';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createApp } from './app.js';
import { BASE, PORT, STORE } from './config.js';
import { askClaude, transcribe } from './local-ai.js';
import { forgetOldNotes, sortNotes } from './organise.js';
import { sendDue } from './push.js';
import { openStore } from './store.js';
import { sendWeekly } from './weekly.js';

const store = openStore(STORE);
const jobs = {
  Reminders: () => sendDue({ store, base: BASE }),
  Sorting: () => sortNotes({ store, ask: askClaude }),
  'Weekly summaries': () => sendWeekly({ store, base: BASE, ask: askClaude }),
  'Clearing old notes': async () => { store.load(); forgetOldNotes(store); },
};
setInterval(() => { for (const [name, job] of Object.entries(jobs)) job().catch((e) => console.error(`${name} failed:`, e.message)); }, 30_000);
createServer(toNodeHandler({ fetch: createApp({ store, base: BASE, ask: askClaude, hear: transcribe }) }))
  .listen(PORT, '127.0.0.1', () => console.log(`Village Elder: ${BASE}`));
