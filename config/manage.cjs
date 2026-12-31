'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { parseArgs } = require('node:util');

const home = os.homedir();
const targets = {
  agents: '.agents/AGENTS.md', codex: '.codex/AGENTS.md', grok: '.grok/AGENTS.md',
  claude: '.claude/CLAUDE.md', gemini: '.gemini/GEMINI.md',
  'gemini-agents': '.gemini/AGENTS.md'
};
const stat = p => fs.lstatSync(p, { bigint: true, throwIfNoEntry: false });
const hash = s => createHash('sha256').update(s).digest('hex');
const marker = '<!-- skills:shared';
const end = marker + ':end -->';
const target = key => path.join(home, targets[key]);

function directory(p) {
  const info = stat(p);
  if (info && !info.isDirectory()) throw Error('Check redirected directory: ' + p);
}

function read(file) {
  if (!stat(file)?.isFile()) throw Error('Expected a regular file: ' + file);
  const data = fs.readFileSync(file);
  const text = data.toString('utf8');
  if (!data.equals(Buffer.from(text)) || text.includes('\0')) throw Error('Expected UTF-8: ' + file);
  return text;
}

// A rename breaks hard links. Only update a shared inode when every name is accounted for.
function inspect(host) {
  const file = target(host);
  directory(path.dirname(file));
  const info = stat(file);
  if (!info) return { links: [host], text: null };
  const text = read(file);
  if (info.nlink === 1n) return { links: [host], text };
  const links = Object.keys(targets).filter(key => {
    const other = target(key);
    const parent = stat(path.dirname(other));
    if (!parent?.isDirectory()) return false;
    const alias = stat(other);
    return alias?.isFile() && alias.dev === info.dev && alias.ino === info.ino;
  });
  if (BigInt(links.length) !== info.nlink) throw Error('Unknown hard link: ' + file);
  return { links, text };
}

function split(text) {
  const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
  const body = text.slice(bom.length);
  if (!body.includes(marker)) return { bom, shared: null, local: body };
  const match = /^<!-- skills:shared ([a-f0-9]{64}) -->\r?\n([\s\S]*?)<!-- skills:shared:end -->(?:\r?\n|$)/.exec(body);
  const local = match && body.slice(match[0].length);
  if (!match || match[2].includes(marker) || local.includes(marker)) throw Error('Malformed or duplicate shared block');
  const shared = match[2].replace(/\r\n/g, '\n');
  if (hash(shared) !== match[1]) throw Error('Shared block edited locally. Save local rules outside the block and restore the original block.');
  return { bom, shared, local };
}

function plan(host, current, localFile) {
  directory(__dirname);
  const shared = read(path.join(__dirname, 'AGENTS.md')).replace(/\r\n/g, '\n');
  if (!shared.trim() || !shared.endsWith('\n') || shared.includes(marker) || shared.startsWith('\uFEFF')) {
    throw Error('Invalid config/AGENTS.md');
  }
  const { bom, shared: previous, local } = split(current.text ?? '');
  const adopt = previous === null && !!current.text;
  if (localFile && !adopt) throw Error('--local is only for migrating existing unmanaged instructions');
  const keep = localFile ? read(localFile).replace(/^\uFEFF/, '') : local;
  if (localFile && (!keep.trim() || keep.includes(marker))) throw Error('Invalid local instructions');
  const newline = current.text?.includes('\r\n') ? '\r\n' : '\n';
  const block = marker + ' ' + hash(shared) + ' -->\n' + shared + end + '\n';
  const output = bom + block.replace(/\n/g, newline) + keep;
  const token = adopt ? hash(JSON.stringify([host, current, output])) : null;
  const state = previous === null ? (adopt ? 'UNMANAGED' : 'MISSING') :
    previous === shared ? 'CURRENT' : 'OUTDATED';
  console.log(state, 'targets:', current.links.join(', '), 'local bytes:', Buffer.byteLength(keep));
  if (localFile) console.log('REPLACE unmanaged text with the reviewed local file. Original bytes:', Buffer.byteLength(current.text));
  if (token) console.log('Review the original and proposed local text privately. To migrate, add --adopt', token);
  return { previous, shared, keep, output, token, state };
}

function diff({ previous, shared }) {
  if (previous === shared) return;
  const a = (previous ?? '').split('\n');
  const b = shared.split('\n');
  let first = 0;
  while (first < a.length && a[first] === b[first]) first++;
  while (a.length > first && b.length > first && a.at(-1) === b.at(-1)) {
    a.pop();
    b.pop();
  }
  console.log('@@ shared line', first + 1, '@@');
  for (const line of a.slice(first)) console.log('-', line);
  for (const line of b.slice(first)) console.log('+', line);
}

function diagnose({ shared, keep, state }) {
  const lines = new Set(shared.split('\n').map(line => line.trim()).filter(Boolean));
  const duplicates = keep.split('\n').filter(line => lines.has(line.trim())).length;
  if (duplicates) console.log('DUPLICATE shared lines in local text:', duplicates);
  for (const name of ['harness-engineering', 'pr', 'technical-writing', 'unslop']) {
    const file = path.join(home, '.agents', 'skills', name, 'SKILL.md');
    if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) console.log('OPTIONAL missing:', name);
  }
  if (state !== 'CURRENT' || duplicates) process.exitCode = 1;
}

function checkSame(host, expected) {
  if (JSON.stringify(inspect(host)) !== JSON.stringify(expected)) throw Error('Target changed during preflight');
}

function replace(host, current, output) {
  const file = target(host);
  checkSame(host, current);
  if (output === null) {
    if (current.links.length !== 1) throw Error('Refusing to unlink a shared file');
    fs.unlinkSync(file);
    return;
  }
  if (current.text === null) {
    fs.writeFileSync(file, output, { flag: 'wx', mode: 0o600 });
  } else if (current.links.length === 1) {
    const tmp = file + '.' + randomUUID() + '.tmp';
    fs.writeFileSync(tmp, output, { flag: 'wx', mode: 0o600 });
    checkSame(host, current);
    fs.renameSync(tmp, file);
  } else {
    const fd = fs.openSync(file, 'r+');
    try {
      const opened = fs.fstatSync(fd, { bigint: true });
      checkSame(host, current);
      const info = stat(file);
      if (opened.dev !== info.dev || opened.ino !== info.ino) throw Error('Target replaced');
      fs.writeFileSync(fd, output);
      fs.ftruncateSync(fd, Buffer.byteLength(output));
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
  }
  checkSame(host, { links: current.links, text: output });
}

function history(key) {
  let dir = home;
  for (const name of ['.agents', 'state', 'skills-config', key]) {
    dir = path.join(dir, name);
    directory(dir);
  }
  return dir;
}

function install(host, current, plan, adopt) {
  if (plan.token !== (adopt ?? null)) throw Error('Expected the matching --adopt value from config diff');
  if (plan.state === 'CURRENT') return;
  const dir = history(current.links[0]);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.mkdirSync(path.dirname(target(host)), { recursive: true, mode: 0o700 });
  checkSame(host, current);
  const snapshot = JSON.stringify({ current, after: hash(plan.output) });
  const backup = path.join(dir, Date.now() + '-' + hash(snapshot) + '.json');
  const fd = fs.openSync(backup, 'wx', 0o600);
  try {
    fs.writeFileSync(fd, snapshot);
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  console.log('BACKUP', backup);
  try {
    replace(host, current, plan.output);
  } catch (error) {
    // A failed write must not become the next rollback point.
    fs.renameSync(backup, backup + '.failed');
    throw Error(error.message + ' — check ' + backup + '.failed');
  }
  console.log('INSTALLED', target(host));
}

function latest(current) {
  const dir = history(current.links[0]);
  const last = stat(dir) && fs.readdirSync(dir).filter(f => /^\d+-[a-f0-9]{64}\.json$/.test(f)).sort().at(-1);
  if (!last) return null;
  const file = path.join(dir, last);
  const snapshot = read(file);
  if (!last.endsWith('-' + hash(snapshot) + '.json')) throw Error('Backup changed');
  const { current: before, after } = JSON.parse(snapshot);
  if (JSON.stringify(current.links) !== JSON.stringify(before.links)) throw Error('Hard link group changed. Check ' + file);
  return { file, before, after };
}

function rollback(host, current, saved) {
  if (!saved) throw Error('No backup for this target');
  const { file, before, after } = saved;
  if (current.text === null || hash(current.text) !== after) {
    throw Error('Target changed since installation. Review the backup privately: ' + file);
  }
  replace(host, current, before.text);
  fs.renameSync(file, file + '.restored');
  console.log('RESTORED', target(host));
}

module.exports = ([cmd, ...args]) => {
  if (!cmd || ['-h', '--help'].includes(cmd)) {
    console.log('node manage.cjs config diff|doctor|install|rollback [--host ' + Object.keys(targets).join('|') + ']');
    console.log('First migration: diff [--local <file>], then install with the same options and --adopt <digest>');
    return;
  }
  const { values: { host = 'agents', local, adopt } } = parseArgs({ args, options: {
    host: { type: 'string' }, local: { type: 'string' }, adopt: { type: 'string' }
  } });
  if (!Object.hasOwn(targets, host) || !['diff', 'install', 'doctor', 'rollback'].includes(cmd) ||
      (local !== undefined && (!local || !['diff', 'install'].includes(cmd))) ||
      (adopt !== undefined && cmd !== 'install')) throw Error('Check config --help');
  const current = inspect(host);
  const saved = latest(current);
  if (cmd === 'rollback') return rollback(host, current, saved);
  if (saved && current.text === null) throw Error('Managed file missing. Check ' + saved.file);
  const next = plan(host, current, local);
  if (cmd === 'doctor') return diagnose(next);
  if (cmd === 'install') {
    if (saved && next.previous === null) throw Error('Managed block missing. Check ' + saved.file);
    return install(host, current, next, adopt);
  }
  diff(next);
};
