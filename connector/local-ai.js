// The two helpers that do the listening and the sorting. Speech becomes text on
// this computer. The text then goes to Claude, which can only hand
// back an answer in the shape we asked for. It has no tools, except that it can
// search the web when it answers a question.
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import * as z from 'zod/v4';

const PATH = `${homedir()}/.local/bin:/opt/homebrew/bin:/usr/bin:/bin`;
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';

const run = (command, args, { input, ...options } = {}) => new Promise((resolve, reject) => {
  const child = execFile(command, args, { env: { ...process.env, PATH }, maxBuffer: 5e6, timeout: 120_000, ...options }, (error, out) => {
    // Keep people's words out of the log.
    if (error) reject(Object.assign(new Error(`${command} did not finish (${error.killed ? 'too slow' : error.code})`), { out }));
    else resolve(out);
  });
  child.stdin.on('error', () => {});
  child.stdin.end(input);
});

// Given silence, a speech model may read back the whole list of words it was told
// to expect. A single name is a real answer, such as the reply to "Who ate it?".
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
export const onlyList = (words, expected) => !/\p{L}/u.test(words) || (expected.length > 1 && plain(words) === plain(expected.join('')));

// It can also start reading the list out in the middle of what someone said. Four
// of its words in a row, in the same order, give that away.
export const readOut = (words, expected) => expected.some((_, i) => i + 4 <= expected.length && plain(words).includes(plain(expected.slice(i, i + 4).join(''))));

// The recording is deleted as soon as it has been turned into words. "expected"
// holds the names and products this family says, which the model would otherwise
// misspell. For the language "any", the model works out which one it is hearing. Half a second of silence at each end keeps very short replies clear.
export async function transcribe(audio, expected = [], language) {
  const dir = mkdtempSync(join(tmpdir(), 'village-'));
  try {
    const at = (f) => join(dir, f);
    writeFileSync(at('in'), audio, { mode: 0o600 });
    await run('ffmpeg', ['-v', 'error', '-protocol_whitelist', 'file', '-format_whitelist', 'matroska,webm,mov,mp4,m4a,3gp,3g2,mj2,ogg,wav', '-i', at('in'), '-t', '900', '-vn', '-af', 'adelay=500:all=1,apad=pad_dur=0.5', '-ac', '1', '-ar', '16000', at('voice.wav')]);
    const hear = async (list) => {
      writeFileSync(at('names.txt'), list.join('\n'));
      return (await run('handy-transcribe', ['-m', 'Qwen3-ASR-0.6B', ...(language === 'any' ? [] : ['-l', language === 'Spanish' ? 'es' : 'en']), ...(list.length ? ['--custom-words', at('names.txt')] : []), at('voice.wav')])).trim();
    };
    let words = await hear(expected);
    if (onlyList(words, expected)) return '';
    // Listen again with half the list, and then with none of it.
    for (const list of [expected.slice(0, Math.ceil(expected.length / 2)), []]) if (readOut(words, expected)) words = await hear(list);
    return words;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function askClaude({ rules, about, shape, tools = [] }) {
  const { $schema, ...schema } = z.toJSONSchema(shape);
  const out = await run('claude', ['-p', '--model', MODEL, '--system-prompt', rules, '--json-schema', JSON.stringify(schema), '--output-format', 'json', '--tools', [...new Set(tools.map((t) => t.split('(')[0]))].join(','), ...(tools.length ? ['--allowedTools', tools.join(',')] : []), '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence'], { input: JSON.stringify(about), cwd: tmpdir(), timeout: tools.length ? 180_000 : 120_000 });
  const answer = JSON.parse(out);
  if (answer.is_error || !answer.structured_output) throw new Error(`Claude gave no answer (${answer.api_error || answer.subtype || 'unknown'})`);
  return shape.parse(answer.structured_output);
}
