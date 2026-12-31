import { fileURLToPath } from 'node:url';
export const PORT = Number(process.env.PORT || 8787);
export const BASE = process.env.BASE_URL || `http://localhost:${PORT}`;
export const STORE = process.env.STORE || fileURLToPath(new URL('./local-data/store.json', import.meta.url));
// Where to look for story times. It stays off until a family sets its own
// library. See guides/story-times.md.
export const LIBRARY = {
  system: process.env.LIBRARY_SYSTEM || '',
  // The app lists only these. The others can still be searched by asking.
  nearby: (process.env.LIBRARY_NEARBY || process.env.LIBRARY_BRANCHES || '').split(',').map((x) => x.trim()).filter(Boolean),
  branches: (process.env.LIBRARY_BRANCHES || '').split(',').map((x) => x.trim()).filter(Boolean),
};
// A folder of the family's own notes, which only parents' answers may use. It
// holds a folder for each child, a library folder and a parents folder.
export const NOTES = process.env.FAMILY_NOTES || '';
