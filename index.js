#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const terminal = require('./lib/output-terminal');
const html = require('./lib/output-html');

function parseArgs() {
  const args = process.argv.slice(2);
  const flags = { format: 'terminal', days: null, since: null, output: null };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--html': flags.format = 'html'; break;
      case '--today': flags.days = 1; break;
      case '--yesterday': flags.since = 'yesterday'; flags.until = 'midnight'; break;
      case '--week': flags.days = 7; break;
      case '--since':
        flags.since = args[++i];
        break;
      case '--output':
      case '-o':
        flags.output = args[++i];
        break;
      case '--help':
      case '-h':
        showHelp();
        process.exit(0);
      default:
        if (!isNaN(parseInt(args[i]))) {
          flags.days = parseInt(args[i]);
        }
    }
  }
  return flags;
}

function showHelp() {
  console.log(`
  gitlog — your daily standup, written by git

  USAGE
    npx gitlog [options]

  OPTIONS
    --today               Show today's commits (default)
    --yesterday           Show yesterday's commits
    --week                Show last 7 days
    --since "<date>"      Show commits since a date
    --html                Generate beautiful HTML output
    --output, -o <file>   Write HTML output to file
    --help, -h            Show this help

  EXAMPLES
    npx gitlog                    Today's commits (terminal)
    npx gitlog --yesterday        Yesterday's commits
    npx gitlog --week --html      Generate weekly HTML report
    npx gitlog 14 --html -o ~/Desktop/report.html  Last 14 days as HTML
  `);
}

function exec(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf-8', cwd: process.cwd() });
  } catch {
    return '';
  }
}

function isGitRepo() {
  return exec('git rev-parse --is-inside-work-tree 2>/dev/null').trim() === 'true';
}

function getGitLog(since, until) {
  const dateFmt = '%ai';
  const format = [
    'COMMIT%n%H%n%an%n%ae%n' + dateFmt + '%n%s%n%b%n---',
  ].join('%n');

  let cmd = `git log --all --format="${format}" --no-merges`;
  if (since) cmd += ` --since="${since}"`;
  if (until) cmd += ` --until="${until}"`;

  const raw = exec(cmd);
  return parseCommits(raw);
}

function parseCommits(raw) {
  const blocks = raw.split('\n---\n').filter(b => b.trim());
  return blocks.map(block => {
    const lines = block.trim().split('\n');
    if (lines.length < 6) return null;

    const ref = lines[0];
    if (ref !== 'COMMIT') return null;

    return {
      hash: lines[1] || '',
      author: lines[2] || '',
      email: lines[3] || '',
      date: lines[4] || '',
      subject: lines[5] || '',
      body: lines.slice(6).join('\n').trim(),
      branch: '',
      files: [],
    };
  }).filter(Boolean);
}

function enrichCommits(commits) {
  const hashSet = new Set(commits.map(c => c.hash));
  if (hashSet.size === 0) return [];

  const hashList = Array.from(hashSet).join(' ');
  const branchMap = {};

  for (const hash of hashSet) {
    const branches = exec(`git branch --contains ${hash} --format="%(refname:short)" 2>/dev/null`)
      .split('\n')
      .map(b => b.trim())
      .filter(b => b && !b.startsWith('origin/'));

    const mainBranch = branches.find(b => b === 'main' || b === 'master') || branches[0] || 'unknown';
    branchMap[hash] = mainBranch;
  }

  for (const commit of commits) {
    commit.branch = branchMap[commit.hash] || 'unknown';

    const diff = exec(`git diff-tree --no-commit-id -r --numstat ${commit.hash} 2>/dev/null`);
    const fileLines = diff.trim().split('\n').filter(l => l);

    for (const line of fileLines) {
      const parts = line.split('\t');
      if (parts.length >= 3) {
        commit.files.push({
          added: parts[0] === '-' ? 0 : parseInt(parts[0]) || 0,
          removed: parts[1] === '-' ? 0 : parseInt(parts[1]) || 0,
          path: parts[2],
        });
      }
    }
  }

  return commits;
}

function groupByBranch(commits) {
  const groups = {};
  for (const c of commits) {
    const b = c.branch || 'unknown';
    if (!groups[b]) groups[b] = [];
    groups[b].push(c);
  }
  const ordered = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  const result = {};
  for (const [key, val] of ordered) {
    result[key] = val.sort((a, b) => new Date(b.date) - new Date(a.date));
  }
  return result;
}

function getTotals(commits) {
  let files = 0, added = 0, removed = 0;
  for (const c of commits) {
    files += c.files.length;
    for (const f of c.files) {
      added += f.added;
      removed += f.removed;
    }
  }
  return { commits: commits.length, files, added, removed };
}

async function main() {
  const flags = parseArgs();

  if (!isGitRepo()) {
    console.error('Error: Not inside a git repository');
    process.exit(1);
  }

  let since, until;
  if (flags.days) {
    since = `${flags.days} days ago`;
  } else if (flags.since) {
    since = flags.since;
    until = flags.until;
  } else {
    since = 'midnight';
  }

  const raw = getGitLog(since, until);
  if (raw.length === 0) {
    console.log('No commits found in this timeframe.');
    process.exit(0);
  }

  const commits = enrichCommits(raw);
  const groups = groupByBranch(commits);
  const totals = getTotals(commits);

  if (flags.format === 'html') {
    const htmlOutput = html.render(commits, groups, totals, { since, until });
    if (flags.output) {
      fs.writeFileSync(flags.output, htmlOutput, 'utf-8');
      console.log(`Written to ${flags.output}`);
    } else {
      console.log(htmlOutput);
    }
  } else {
    terminal.render(commits, groups, totals, { since, until });
  }
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
