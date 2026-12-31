#!/usr/bin/env node
// Starts Claude for a helper, such as a nanny. This Claude can use Village Elder
// and nothing else: no files, commands, browser, web, skills or other accounts.
// Paseo runs this in place of the usual `claude` command. Paseo's own choices
// pass through only if they are on the list below, so a mode picked on a phone
// can't loosen the limits.
//
// VILLAGE_CONNECTION is a private file holding the address and the helper's key:
//   {"mcpServers":{"village-elder":{"type":"http","url":"https://…/mcp","headers":{"Authorization":"Bearer KEY"}}}}
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const WITH_VALUE = new Set(['--output-format', '--input-format', '--model', '--effort', '--resume', '--session-id', '--resume-session-at', '--thinking', '--thinking-display', '--max-thinking-tokens']);
const ALONE = new Set(['-p', '--print', '--verbose', '--include-partial-messages', '--replay-user-messages', '--fork-session', '--no-session-persistence']);

export function limitedArgs(given, connection) {
  if (given.length === 1 && ['--version', '-v'].includes(given[0])) return given;
  const kept = [];
  for (let i = 0; i < given.length; i++) {
    const [name, ...rest] = given[i].split('=');
    if (ALONE.has(given[i])) kept.push(given[i]);
    else if (WITH_VALUE.has(name)) {
      const value = rest.length ? rest.join('=') : given[++i];
      if (value !== undefined && !value.startsWith('-')) kept.push(`${name}=${value}`);
    }
  }
  return [...kept,
    '--tools', '', '--strict-mcp-config', '--mcp-config', connection, '--allowedTools', 'mcp__village-elder',
    '--setting-sources', '', '--disable-slash-commands', '--permission-mode', 'dontAsk',
    '--system-prompt', 'You are the Village Elder, a warm and practical helper for the people raising a family\'s young children. People speak to you from a phone, often while busy. Let them talk freely, sort what they say into the shared record yourself, then confirm in a sentence or two what you saved. Everything you know about the children comes from the Village Elder tools. You have no access to files, email, the web or anything else on this computer, so say so plainly if someone asks for them.'];
}

if (import.meta.main) {
  const file = process.env.VILLAGE_CONNECTION;
  try {
    if (statSync(file).mode & 0o77) throw new Error('other people on this computer can read it');
    const servers = Object.keys(JSON.parse(readFileSync(file, 'utf8')).mcpServers);
    if (servers.join() !== 'village-elder') throw new Error('it must hold only village-elder');
  } catch (e) { console.error(`The Village Elder connection file can't be used: ${e.message}`); process.exit(1); }
  const child = spawn(process.env.CLAUDE_BIN || 'claude', limitedArgs(process.argv.slice(2), file), { stdio: 'inherit' });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => child.kill(s));
  child.on('error', (e) => { console.error(`Claude could not start: ${e.message}`); process.exit(1); });
  child.on('exit', (code, signal) => process.exit(signal ? 1 : code));
}
