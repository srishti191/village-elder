// Runs on this computer only. See README.md before putting it online.
import { createApp } from './app.js';
import { BASE, PORT, STORE } from './config.js';
import { writeCook } from './cook.js';
import { answerQuestions } from './elder.js';
import { listen } from './listen.js';
import { askClaude, transcribe } from './local-ai.js';
import { forgetOldNotes, sortNotes } from './organise.js';
import { readMail } from './mail.js';
import { sendDue } from './push.js';
import { translateNew } from './state.js';
import { openStore } from './store.js';
import { sortShops } from './shops.js';
import { refreshStoryTimes } from './storytimes.js';
import { writeToday } from './today.js';
import { writeWeek } from './week.js';
import { sendWeekly } from './weekly.js';

const store = openStore(STORE);
const jobs = {
  Reminders: () => sendDue({ store, base: BASE }),
  Sorting: () => sortNotes({ store, ask: askClaude }),
  Answering: () => answerQuestions({ store, ask: askClaude }),
  'Story times': () => refreshStoryTimes({ store }),
  "Today's pages": () => writeToday({ store, ask: askClaude }),
  'Weekly overview': () => writeWeek({ store, ask: askClaude }),
  "Cook's message": () => writeCook({ store, ask: askClaude }),
  Shops: () => sortShops({ store, ask: askClaude }),
  Mail: () => readMail({ store, ask: askClaude }),
  Translating: () => translateNew({ store, ask: askClaude }),
  'Weekly summaries': () => sendWeekly({ store, base: BASE, ask: askClaude }),
  'Clearing old notes': async () => { store.load(); forgetOldNotes(store); },
};
setInterval(() => { for (const [name, job] of Object.entries(jobs)) job().catch((e) => console.error(`${name} failed:`, e.message)); }, 30_000);
listen(createApp({ store, base: BASE, ask: askClaude, hear: transcribe }), PORT, () => console.log(`Village Elder: ${BASE}`));
