const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync, execFileSync } = require('node:child_process');
const { compare } = require('../skills/ta-benchmark/scripts/paired.cjs');

const repo = path.resolve(__dirname, '..');
const src = path.join(repo, 'skills');
const dirs = fs.readdirSync(src, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
const read = file => fs.readFileSync(file, 'utf8');
const link = (from, to) => fs.symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');

function workspace(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'skills test '));
  const env = { ...process.env, USERPROFILE: home, HOME: home, GIT_TERMINAL_PROMPT: '0' };
  const actual = execFileSync(process.execPath, ['-p', 'require("node:os").homedir()'], {env, encoding:'utf8'}).trim();
  assert.equal(fs.realpathSync(actual), fs.realpathSync(home), 'refuse to touch real user skills');
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const root = path.join(home, '.agents', 'skills');
  function cli(args, status = 0, cwd = repo) {
    const result = spawnSync(process.execPath, ['manage.cjs', ...args], { cwd, env, encoding: 'utf8' });
    assert.equal(result.status, status, JSON.stringify({ args, stdout: result.stdout, stderr: result.stderr }));
    return result.stdout + result.stderr;
  }
  return { home, root, cli };
}

test('each standalone skill resolves its own resources and section links', () => {
  assert.ok(dirs.length > 0);
  const catalog = [...read(path.join(repo, 'README.md')).matchAll(/\]\(skills\/([^/)]+)\/SKILL\.md\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(catalog)].sort(), [...dirs].sort());
  for (const name of dirs) {
    const folder = path.join(src, name);
    const body = read(path.join(folder, 'SKILL.md'));
    assert.equal(body.match(/^name: (.+)$/m)?.[1], name);
    assert.match(body, /^description: .+/m);
    const config = read(path.join(folder, 'agents', 'openai.yaml'));
    const prompt = config.match(/default_prompt: (.+)/)?.[1];
    if (prompt) assert.ok(prompt.includes('$' + name), name);
    const pending = [path.join(folder, 'SKILL.md')];
    const seen = new Set();
    while (pending.length) {
      const file = pending.pop();
      if (seen.has(file)) continue;
      seen.add(file);
      const text = read(file).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
      for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
        if (/^https?:/.test(match[1])) continue;
        const [rel, anchor] = match[1].split('#');
        const target = rel ? path.resolve(path.dirname(file), decodeURIComponent(rel)) : file;
        assert.ok(target.startsWith(folder + path.sep), target);
        assert.ok(fs.statSync(target).isFile(), target);
        if (anchor) {
          const headings = [...read(target).matchAll(/^#+ (.+)$/gm)].map(m => m[1].trim().toLowerCase().replace(/ /g, '-'));
          assert.ok(headings.includes(decodeURIComponent(anchor)), match[1]);
        }
        if (target.endsWith('.md')) pending.push(target);
      }
    }
    const refs = path.join(folder, 'references');
    if (fs.existsSync(refs)) {
      for (const f of fs.readdirSync(refs).filter(x => x.endsWith('.md'))) {
        assert.ok(seen.has(path.join(refs, f)), name + ': unreachable reference ' + f);
      }
    }
  }
});

test('fresh install, overlapping profiles, idempotence, and link-only rollback', t => {
  const { cli, root } = workspace(t);
  assert.match(cli(['doctor', '--profile', 'ta'], 1), /AVAILABLE/);
  assert.equal(fs.existsSync(root), false);
  cli(['install', '--profile', 'ta']);
  cli(['doctor', '--profile', 'research']);
  assert.match(cli(['status', '--profile', 'research']), /LINKED .*visual-verification/);
  assert.equal(fs.existsSync(path.join(root, 'harness-engineering')), false);
  cli(['install', '--profile', 'harness']);
  cli(['doctor', '--profile', 'harness']);
  assert.ok(fs.existsSync(path.join(root, 'harness-engineering', 'references', 'work-review.md')));
  assert.equal(fs.lstatSync(path.join(root, 'work-review'), { throwIfNoEntry: false }), undefined);
  cli(['install', '--profile', 'knowledge']);
  cli(['doctor', '--profile', 'knowledge']);
  cli(['install', '--profile', 'all']);
  cli(['install', 'ta-validation', 'ta-validation']);
  cli(['doctor']);
  assert.deepEqual(fs.readdirSync(root).sort(), [...dirs].sort());
  for (const name of dirs) {
    assert.equal(fs.realpathSync(path.join(root, name)), fs.realpathSync(path.join(src, name)));
    assert.equal(read(path.join(root, name, 'SKILL.md')), read(path.join(src, name, 'SKILL.md')));
  }
  cli(['uninstall', 'ta-validation']);
  cli(['uninstall', 'ta-validation']);
  assert.equal(fs.existsSync(path.join(root, 'ta-validation')), false);
  assert.ok(fs.existsSync(path.join(src, 'ta-validation', 'SKILL.md')));
  cli(['doctor', '--profile', 'core']);
  cli(['uninstall', '--profile', 'all']);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('work review is an internal route of the standalone harness skill', t => {
  const { root, cli } = workspace(t);
  const name = 'harness-engineering';
  cli(['install', name]);
  assert.deepEqual(fs.readdirSync(root), [name]);
  assert(!dirs.includes('work-review'));
  const pkg = path.join(root, name);
  const entry = read(path.join(pkg, 'SKILL.md'));
  const design = entry.indexOf('## 先理解设计意图');
  assert(design > 0 && design < entry.indexOf('(references/work-review.md)'));
  assert.match(read(path.join(pkg, 'agents', 'openai.yaml')), /allow_implicit_invocation: false/);
  const ref = f => read(path.join(pkg, 'references', f + '.md'));
  assert.match(ref('work-review'), /只读/);
  const routes = ref('routes');
  const ids = ['core', 'architecture', 'verification', 'practice']
    .flatMap(f => [...ref(f).matchAll(/^## (R\d{2})$/gm)].map(m => m[1]));
  assert.deepEqual(ids, Array.from({length: 24}, (_, i) => 'R' + String(i+1).padStart(2, '0')));
  for (const id of ids) assert(routes.includes('.md#' + id.toLowerCase() + ')'), id);
  const shared = read(path.join(repo, 'config', 'AGENTS.md'));
  assert(shared.includes(name) && !shared.includes('`work-review`'));
  cli(['uninstall', name]);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('TA lead stays explicit and its methods are available to each other', t => {
  const { root, cli } = workspace(t);
  const lead = 'ta-research-lead';
  const entry = name => read(path.join(root, name, 'SKILL.md'));
  const policy = name => read(path.join(root, name, 'agents', 'openai.yaml'));
  cli(['install', lead]);
  assert.deepEqual(fs.readdirSync(root), [lead]);
  assert.match(policy(lead), /^  allow_implicit_invocation: false$/m);

  cli(['install', '--profile', 'ta']);
  const methods = ['task-intake', 'engineering-judgment', 'ta-appearance-fitting', 'ta-prototype',
    'model-driven-experiment-design', 'visual-verification', 'visual-refinement', 'ta-validation', 'ta-benchmark'];
  for (const name of methods) {
    assert.ok(entry(lead).includes('`' + name + '`'), 'missing lead route: ' + name);
    assert.equal(entry(name).match(/^name: (.+)$/m)?.[1], name);
    assert.doesNotMatch(entry(name), /^disable-model-invocation:\s*true/m, name);
    assert.match(policy(name), /^  allow_implicit_invocation: true$/m, name);
  }
  for (const name of ['ta-prototype', 'model-driven-experiment-design']) {
    assert.ok(entry('visual-verification').includes('`' + name + '`'), 'missing visual verification route: ' + name);
  }
});

test('TA developer works alone and ships with TA without installing third-party skills', t => {
  const { cli, root } = workspace(t);
  const name = 'ta-developer';
  cli(['install', name]);
  assert.deepEqual(fs.readdirSync(root), [name]);
  const folder = path.join(root, name);
  const entry = read(path.join(folder, 'SKILL.md'));
  assert.doesNotMatch(entry, /^disable-model-invocation:\s*true/m);
  assert.match(read(path.join(folder, 'agents', 'openai.yaml')), /^  allow_implicit_invocation: true$/m);
  for (const mode of ['feature', 'debugging']) {
    const rel = 'references/' + mode + '.md';
    assert.ok(entry.includes('](' + rel + ')'));
    assert.ok(read(path.join(folder, rel)).trim());
  }
  cli(['uninstall', name]);
  cli(['install', '--profile', 'ta']);
  cli(['doctor', name]);
  assert.equal(fs.existsSync(path.join(root, 'diagnosing-bugs')), false);
});

test('knowledge profile stays explicit, standalone, and separate from user data', t => {
  const { home, root, cli } = workspace(t);
  cli(['install', 'agent-coach']);
  assert.deepEqual(fs.readdirSync(root), ['agent-coach']);
  cli(['install', '--profile', 'knowledge']);
  cli(['doctor', '--profile', 'knowledge']);
  assert.deepEqual(fs.readdirSync(root).sort(), ['agent-coach', 'llm-wiki']);
  for (const name of fs.readdirSync(root)) {
    assert.match(read(path.join(root, name, 'agents', 'openai.yaml')), /allow_implicit_invocation: false/);
  }
  assert.equal(fs.existsSync(path.join(home, 'wiki')), false);
  assert.equal(fs.existsSync(path.join(home, '.agents', 'AGENTS.md')), false);
  cli(['uninstall', '--profile', 'knowledge']);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('full checks and installs report missing packages, entry points and policies before linking', t => {
  const { home, root, cli } = workspace(t);
  for (const [i, missing] of ['catch-up', 'ta-validation/SKILL.md', 'ta-prototype/agents/openai.yaml',
    'ta-developer/references/feature.md', 'ta-developer/references/debugging.md',
    'visual-verification/references/observation-methods.md',
    'visual-verification/references/evaluator-construction.md',
    'visual-verification/references/evaluation-validity.md',
    'visual-verification/references/challenger.md',
    'harness-engineering/references/work-review.md', 'agent-coach', 'agent-coach/references/replay.md', 'llm-wiki/scripts/wiki.py', 'llm-wiki/templates/domain.md'].entries()) {
    const copy = path.join(home, 'incomplete-' + i);
    fs.mkdirSync(copy);
    fs.copyFileSync(path.join(repo, 'manage.cjs'), path.join(copy, 'manage.cjs'));
    fs.cpSync(src, path.join(copy, 'skills'), {
      recursive: true, filter: file => file !== path.join(src, missing)
    });
    for (const args of [['doctor'], ['status'], ['install', '--profile', 'all']]) {
      assert.ok(cli(args, 1, copy).includes(missing), missing);
      assert.equal(fs.existsSync(root), false);
    }
    cli(['status', '--profile', 'core'], 0, copy);
  }
});

test('preflight preserves a local directory, foreign link and dangling link', t => {
  const { home, root, cli } = workspace(t);
  const personal = path.join(root, 'ta-validation');
  fs.mkdirSync(personal, {recursive: true});
  fs.writeFileSync(path.join(personal, 'mine'), 'keep');
  const other = path.join(home, 'other');
  fs.mkdirSync(other);
  link(other, path.join(root, 'ta-prototype'));
  link(path.join(home, 'missing'), path.join(root, 'ta-benchmark'));
  const before = fs.readdirSync(root);
  const result = cli(['install', '--profile', 'ta'], 1);
  assert.match(result, /CONFLICT/);
  assert.match(result, /BROKEN/);
  assert.deepEqual(fs.readdirSync(root), before);
  cli(['install', 'task-intake']);
  cli(['uninstall', 'task-intake', 'ta-prototype'], 1);
  cli(['doctor', 'task-intake']);
  cli(['uninstall', 'ta-validation'], 1);
  cli(['uninstall', 'ta-benchmark'], 1);
  assert.equal(read(path.join(personal, 'mine')), 'keep');
  assert.equal(fs.realpathSync(path.join(root, 'ta-prototype')), fs.realpathSync(other));
  assert.ok(fs.lstatSync(path.join(root, 'ta-benchmark')).isSymbolicLink());
});

test('invalid input and redirected skill root cannot create links', t => {
  const { home, root, cli } = workspace(t);
  for (const args of [[], ['ta-validation', '../invalid'], ['--profile', 'constructor'], ['--profile', 'ta', 'extra']]) {
    cli(['install', ...args], 1);
  }
  assert.equal(fs.existsSync(root), false);
  const other = path.join(home, 'external');
  fs.mkdirSync(other);
  fs.mkdirSync(path.dirname(root));
  link(other, root);
  cli(['install', '--profile', 'all'], 1);
  assert.deepEqual(fs.readdirSync(other), []);
});

test('update refuses overlays, non-main and wrong remotes before pulling', t => {
  const { home, cli } = workspace(t);
  const copy = path.join(home, 'fixture');
  const git = (...args) => execFileSync('git', ['-C', copy, ...args], {stdio:'pipe'});
  fs.mkdirSync(copy);
  fs.copyFileSync(path.join(repo, 'manage.cjs'), path.join(copy, 'manage.cjs'));
  git('init', '-q', '-b', 'main');
  git('add', 'manage.cjs');
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false',
    '-c', 'core.hooksPath=disabled', 'commit', '-qm', 'test fixture');
  git('remote', 'add', 'origin', 'https://example.invalid/other');
  assert.match(cli(['update'], 1, copy), /Check origin/);
  git('switch', '-qc', 'wip');
  assert.match(cli(['update'], 1, copy), /clean checkout/);
  git('switch', '-q', 'main');
  fs.writeFileSync(path.join(copy, 'untracked'), 'local');
  assert.match(cli(['update'], 1, copy), /clean checkout/);
});

function instructions(t) {
  const { home, cli } = workspace(t);
  const repo = path.join(home, 'test clone');
  fs.mkdirSync(repo);
  fs.copyFileSync(path.join(__dirname, '..', 'manage.cjs'), path.join(repo, 'manage.cjs'));
  fs.cpSync(path.join(__dirname, '..', 'config'), path.join(repo, 'config'), { recursive: true });
  const config = (args, code) => cli(['config', ...args], code, repo);
  const file = path.join(home, '.agents', 'AGENTS.md');
  const template = path.join(repo, 'config', 'AGENTS.md');
  const backups = path.join(home, '.agents', 'state', 'skills-config', 'agents');
  return { home, config, file, template, backups };
}

test('config is opt-in, read-only checks, idempotent install, updates and rollback', t => {
  const { config, file, template, backups } = instructions(t);
  const original = read(template);
  assert.match(config(['doctor'], 1), /MISSING/);
  assert.match(config(['diff']), /UTC\+8/);
  assert.equal(fs.existsSync(path.dirname(file)), false);
  assert.match(config(['install']), /INSTALLED/);
  const initial = read(file);
  assert.ok(initial.includes(original));
  assert.match(config(['doctor']), /OPTIONAL missing: harness-engineering/);
  assert.match(config(['install']), /CURRENT/);
  assert.equal(fs.readdirSync(backups).length, 1);
  const local = '私有内容\r\n  keep  ';
  fs.appendFileSync(file, local);
  fs.appendFileSync(template, 'New rule\n');
  assert.match(config(['doctor'], 1), /OUTDATED/);
  const diff = config(['diff']);
  assert.match(diff, /\+ New rule/);
  assert.doesNotMatch(diff, /私有内容|UTC\+8/);
  config(['install']);
  assert.equal(read(file).endsWith(local), true);
  config(['doctor']);
  config(['rollback']);
  assert.equal(read(file), initial + local);
  assert.match(config(['rollback'], 1), /changed since/);
  fs.writeFileSync(file, initial);
  fs.unlinkSync(template);
  config(['rollback']);
  assert.equal(fs.existsSync(file), false);
  config(['rollback'], 1);
});

test('migration binds review to the original, local file, host and template without logging private text', t => {
  const { config, file, home, template } = instructions(t);
  const local = path.join(home, 'private draft.md');
  const original = '\uFEFForiginal-secret\r\n';
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, original);
  fs.writeFileSync(local, 'local-secret');
  const args = ['--local', local];
  const review = config(['diff', ...args]);
  assert.doesNotMatch(review, /original-secret|local-secret/);
  const token = review.match(/--adopt ([a-f0-9]{64})/)[1];
  const install = ['install', ...args, '--adopt', token];
  config(['install'], 1);
  config(['install', '--adopt', token], 1);
  fs.appendFileSync(local, 'extra');
  config(install, 1);
  fs.writeFileSync(local, 'local-secret');
  fs.appendFileSync(file, 'extra');
  config(install, 1);
  fs.writeFileSync(file, original);
  const source = read(template);
  fs.appendFileSync(template, 'another rule\n');
  config(install, 1);
  assert.equal(read(file), original);
  fs.writeFileSync(template, source);
  config(install);
  assert.match(read(file), /^\uFEFF<!-- skills:shared /);
  assert.match(read(file), /\r\nlocal-secret$/);
  config(['doctor']);
  config(['install', ...args], 1);
  config(['rollback']);
  assert.equal(read(file), original);
});

test('recognized hard links keep their inode and local text, unknown links and broken groups stop writes', t => {
  const { home, file, config, template } = instructions(t);
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, 'my preferences');
  const names = ['.codex', '.grok', '.gemini'].map(folder => {
    fs.mkdirSync(path.join(home, folder));
    const alias = path.join(home, folder, 'AGENTS.md');
    fs.linkSync(file, alias);
    return alias;
  });
  const extra = path.join(home, 'unknown');
  fs.linkSync(file, extra);
  assert.match(config(['install'], 1), /Unknown hard link/);
  fs.unlinkSync(extra);
  const token = config(['diff']).match(/--adopt ([a-f0-9]{64})/)[1];
  config(['install', '--adopt', token, '--host', 'codex'], 1);
  config(['install', '--adopt', token]);
  assert.ok(read(file).endsWith('my preferences'));
  for (const alias of names) assert.equal(read(alias), read(file));
  config(['doctor', '--host', 'gemini-agents']);
  fs.appendFileSync(template, 'New shared rule\n');
  config(['install', '--host', 'grok']);
  assert.equal(fs.statSync(file).nlink, 4);
  config(['rollback', '--host', 'codex']);
  assert.doesNotMatch(read(file), /New shared rule/);
  fs.unlinkSync(names[0]);
  assert.match(config(['doctor'], 1), /group changed/);
  config(['install'], 1);
  fs.linkSync(file, names[0]);
  config(['rollback']);
  for (const alias of names) assert.equal(read(alias), 'my preferences');
});

test('config refuses invalid targets, redirected directories and unsafe templates', t => {
  const { home, file, config, template } = instructions(t);
  const external = path.join(home, 'external');
  fs.mkdirSync(external);
  link(external, path.join(home, '.codex'));
  for (const host of ['../other', 'constructor', 'codex']) config(['install', '--host', host], 1);
  assert.deepEqual(fs.readdirSync(external), []);
  config(['install', '--host', 'claude']);
  assert.ok(read(path.join(home, '.claude', 'CLAUDE.md')).includes(read(template)));
  assert.equal(fs.existsSync(file), false);
  link(external, path.join(home, '.agents', 'state', 'skills-config', 'agents'));
  config(['install'], 1);
  assert.deepEqual(fs.readdirSync(external), []);
  fs.writeFileSync(template, '');
  config(['install', '--host', 'gemini'], 1);
  assert.equal(fs.existsSync(path.join(home, '.gemini')), false);
});

test('config protects modified, missing or duplicate blocks, backups and subsequent local edits', t => {
  const { file, config, backups, template } = instructions(t);
  config(['install']);
  const valid = read(file);
  for (const text of [valid.replace('UTC+8', 'UTC'), valid + valid, 'lost marker', Buffer.from([0xff])]) {
    fs.writeFileSync(file, text);
    const before = fs.readFileSync(file);
    config(['doctor'], 1);
    config(['install'], 1);
    assert.deepEqual(fs.readFileSync(file), before);
  }
  fs.writeFileSync(file, valid + read(template));
  assert.match(config(['doctor'], 1), /DUPLICATE/);
  config(['rollback'], 1);
  fs.writeFileSync(file, valid);
  fs.appendFileSync(path.join(backups, fs.readdirSync(backups)[0]), ' ');
  assert.match(config(['rollback'], 1), /Backup changed/);
  assert.equal(read(file), valid);
});

test('matched timing deltas preserve order, sign, and even-sized median', () => {
  assert.deepEqual(compare(['2.6,2.4','3.0,2.8','3.2,3.3']), {
    pairs:3, saved_ms:[0.2,0.2,-0.1], median_saved_ms:0.2, min_saved_ms:-0.1, max_saved_ms:0.2
  });
  assert.equal(compare(['1,0','2,3','12,2','12,6']).median_saved_ms, 3.5);
  assert.equal(compare(['1,1']).median_saved_ms, 0);
  assert.equal(compare(['1,0','2,2','5,1']).median_saved_ms, 1);
  for (const value of ['',',1','2,','1,2,3','NaN,1','1,-1','Infinity,0','2s,1']) {
    assert.throws(() => compare([value]));
  }
  assert.throws(() => compare([]));
});
