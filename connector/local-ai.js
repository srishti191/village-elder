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

// Given silence, a speech model may just repeat the names it was told to expect.
export const onlyNames = (words, names) => !/\p{L}/u.test(names.reduce((left, n) => left.replaceAll(new RegExp(`(?<!\\p{L})${n.replace(/[^\p{L}\s'-]/gu, '.')}(?!\\p{L})`, 'giu'), ''), words));

// The recording is deleted as soon as it has been turned into words.
export async function transcribe(audio, names = [], language) {
  const dir = mkdtempSync(join(tmpdir(), 'village-'));
  try {
    const at = (f) => join(dir, f);
    writeFileSync(at('in'), audio, { mode: 0o600 });
    writeFileSync(at('names.txt'), names.join('\n'));
    await run('ffmpeg', ['-v', 'error', '-protocol_whitelist', 'file', '-format_whitelist', 'matroska,webm,mov,mp4,m4a,3gp,3g2,mj2,ogg,wav', '-i', at('in'), '-t', '900', '-vn', '-ac', '1', '-ar', '16000', at('voice.wav')]);
    const words = (await run('handy-transcribe', [...(language === 'Spanish' ? ['-m', 'Qwen3-ASR-0.6B', '-l', 'es'] : ['-m', 'parakeet-unified-en-0.6b']), ...(names.length ? ['--custom-words', at('names.txt')] : []), at('voice.wav')])).trim();
    return onlyNames(words, names) ? '' : words;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function askClaude({ rules, about, shape, tools = [] }) {
  const { $schema, ...schema } = z.toJSONSchema(shape);
  const out = await run('claude', ['-p', '--model', MODEL, '--system-prompt', rules, '--json-schema', JSON.stringify(schema), '--output-format', 'json', '--tools', [...new Set(tools.map((t) => t.split('(')[0]))].join(','), ...(tools.length ? ['--allowedTools', tools.join(',')] : []), '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence'], { input: JSON.stringify(about), cwd: tmpdir(), timeout: tools.length ? 180_000 : 120_000 });
  const answer = JSON.parse(out);
  if (answer.is_error || !answer.structured_output) throw new Error(`Claude gave no answer (${answer.api_error || answer.subtype || 'unknown'})`);
  return shape.parse(answer.structured_output);
}
