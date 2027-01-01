#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const repo = __dirname;
const source = path.join(repo, 'skills');
const target = path.join(os.homedir(), '.agents', 'skills');
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });
const real = file => fs.realpathSync.native(file);
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();

const core = ['task-intake', 'engineering-judgment', 'restate', 'show-my-work'];
const research = [...core, 'model-driven-experiment-design', 'visual-refinement', 'visual-verification'];
const profiles = {
  core, research,
  knowledge: ['llm-wiki', 'agent-coach'],
  ta: [...research, 'ta-developer', 'ta-research-lead', 'ta-3a-material', 'ta-appearance-fitting', 'ta-prototype', 'ta-validation', 'ta-benchmark'],
  harness: [...core, 'harness-engineering', 'distill-skill']
};
const required = new Set([...Object.values(profiles).flat(), 'catch-up']);

function available() {
  if (!stat(source)?.isDirectory()) throw Error('Expected a local skills directory');
  const found = fs.readdirSync(source, { withFileTypes: true })
    .filter(entry => entry.isDirectory() || entry.isSymbolicLink()).map(entry => entry.name);
  return [...new Set([...required, ...found])].sort();
}

function checkSource(name) {
  const dir = path.join(source, name);
  const agents = path.join(dir, 'agents');
  if (!stat(dir)?.isDirectory()) throw Error('Missing or redirected skill directory: ' + name);
  if (!stat(path.join(dir, 'SKILL.md'))?.isFile()) throw Error('Missing skill entry: ' + name + '/SKILL.md');
  const resources = {
    'ta-developer': ['references/feature.md', 'references/debugging.md'],
    'ta-appearance-fitting': ['references/choices.md'],
    'harness-engineering': [
      'references/work-review.md', 'references/routes.md', 'references/core.md', 'references/architecture.md',
      'references/verification.md', 'references/practice.md', 'references/examples.md',
      'references/diagnosis.md', 'references/evaluate.md', 'NOTICE.txt', 'NOTICE-matt.txt'
    ],
    'visual-verification': [
      'references/observation-methods.md', 'references/evaluator-construction.md',
      'references/evaluation-validity.md', 'references/challenger.md'
    ],
    'llm-wiki': ['scripts/wiki.py', 'templates/domain.md', 'references/conflict.md', 'references/tool.md'],
    'agent-coach': ['references/replay.md', 'references/follow-up.md']
  };
  for (const rel of Object.hasOwn(resources, name) ? resources[name] : []) {
    const file = path.join(dir, rel);
    if (!stat(path.dirname(file))?.isDirectory() || !stat(file)?.isFile()) {
      throw Error('Missing skill resource: ' + name + '/' + rel);
    }
  }
  if (required.has(name) && (!stat(agents)?.isDirectory() || !stat(path.join(agents, 'openai.yaml'))?.isFile())) {
    throw Error('Missing skill configuration: ' + name + '/agents/openai.yaml');
  }
}

function selection(cmd, args) {
  const all = available();
  let names = args;
  if (args[0] === '--profile') {
    if (args.length !== 2) throw Error('Choose one profile');
    const name = args[1];
    if (name !== 'all' && !Object.hasOwn(profiles, name)) throw Error('Unknown profile: ' + name);
    names = name === 'all' ? all : profiles[name];
  } else if (!args.length) {
    if (cmd === 'install' || cmd === 'uninstall') throw Error('Choose a skill or --profile');
    names = all;
  }
  if (!names.length) throw Error('No skills found');
  for (const name of names) {
    if (!all.includes(name)) throw Error('Unknown skill: ' + name);
    checkSource(name);
  }
  return [...new Set(names)];
}

function inspect(name) {
  const from = path.join(source, name);
  const to = path.join(target, name);
  const existing = stat(to);
  let state = 'AVAILABLE';
  if (existing) {
    state = 'CONFLICT';
    if (existing.isSymbolicLink()) {
      if (!fs.existsSync(to)) state = 'BROKEN';
      else if (real(to) === real(from)) state = 'LINKED';
    }
  }
  return { name, from, to, state };
}

function report({ name, from, to, state }) {
  if (state === 'LINKED') console.log(state, to, '->', from);
  else if (state === 'AVAILABLE') console.log(state, name);
  else console.log(state, '(left untouched)', to);
}

function update() {
  if (real(git('rev-parse', '--show-toplevel')) !== real(repo)) throw Error('Use a standalone clone');
  if (git('status', '--porcelain', '--untracked-files=all') || git('branch', '--show-current') !== 'main') {
    throw Error('Expected a clean checkout on main');
  }
  if (!/^(?:https:\/\/github\.com\/|git@github\.com:)dupouyer\/skills(?:\.git)?\/?$/i.test(git('remote', 'get-url', 'origin'))) {
    throw Error('Check origin before updating');
  }
  console.log(git('pull', '--ff-only', 'origin', 'main'));
  console.log('HEAD', git('rev-parse', '--short', 'HEAD'));
}

function run(cmd, args) {
  if (cmd === 'config') return require('./config/manage.cjs')(args);
  if (cmd === 'update') {
    if (args.length) throw Error('update takes no arguments');
    update();
    cmd = 'status';
  }
  if (!['status', 'doctor', 'install', 'uninstall'].includes(cmd)) {
    console.log('node manage.cjs status | doctor | install | uninstall [<skill> ... | --profile core|research|ta|harness|knowledge|all]');
    console.log('node manage.cjs update');
    console.log('node manage.cjs config diff | install | doctor | rollback [--host <name>]  (config --help)');
    if (cmd && !['-h', '--help'].includes(cmd)) process.exitCode = 1;
    return;
  }
  const entries = selection(cmd, args).map(inspect);
  const mutate = cmd === 'install' || cmd === 'uninstall';
  if (mutate) {
    for (const root of [path.dirname(target), target]) {
      if (stat(root) && !stat(root).isDirectory()) throw Error('Check redirected skill root: ' + root);
    }
  }
  const conflict = entries.some(e => ['CONFLICT', 'BROKEN'].includes(e.state));
  if (conflict || !mutate) {
    entries.forEach(report);
    if (conflict || (cmd === 'doctor' && entries.some(e => e.state !== 'LINKED'))) process.exitCode = 1;
    return;
  }
  if (cmd === 'install') fs.mkdirSync(target, { recursive: true });
  for (const entry of entries) {
    const { name, to, from, state } = entry;
    if (inspect(name).state !== state) throw Error('Link changed during preflight: ' + to);
    if (cmd === 'install' && state === 'AVAILABLE') {
      fs.symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');
    } else if (cmd === 'uninstall' && state === 'LINKED') {
      fs.unlinkSync(to); // Never traverse or remove the source directory.
    }
    const after = inspect(name);
    if (after.state !== (cmd === 'install' ? 'LINKED' : 'AVAILABLE')) throw Error('Verify link: ' + to);
    report(after);
  }
}

try { run(process.argv[2], process.argv.slice(3)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
