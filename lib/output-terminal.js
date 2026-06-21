exports.render = function render(commits, groups, totals, options) {
  const timeframe = options.since || 'today';

  console.log('');
  console.log(`  GitLog — ${timeframe}`);
  console.log(`  ${'─'.repeat(50)}`);
  console.log(`  ${totals.commits} commits · ${totals.files} files · +${totals.added} / -${totals.removed} lines`);
  console.log('');

  for (const [branch, branchCommits] of Object.entries(groups)) {
    console.log(`  [${branch}]`);
    console.log('');

    for (const c of branchCommits) {
      const shortHash = c.hash.substring(0, 7);
      const date = new Date(c.date);
      const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const filesSummary = c.files.length > 0
        ? ` (${c.files.length} file${c.files.length > 1 ? 's' : ''})`
        : '';

      console.log(`    ${shortHash}  ${time}  ${c.subject}${filesSummary}`);

      if (c.body) {
        const lines = c.body.split('\n').filter(l => l.trim());
        for (const line of lines.slice(0, 3)) {
          console.log(`           ${line}`);
        }
        if (lines.length > 3) console.log(`           ...`);
      }
      console.log('');
    }
  }

  const totalBranches = Object.keys(groups).length;
  const timespan = totals.commits > 0
    ? `Between ${commits[commits.length - 1].date.substring(0, 10)} and ${commits[0].date.substring(0, 10)}`
    : '';

  console.log('');
  console.log(`  Summary: ${totals.commits} commits across ${totalBranches} branch${totalBranches > 1 ? 'es' : ''}`);
  console.log(`  ${totals.files} files changed, +${totals.added} / -${totals.removed} lines`);
  console.log(`  ${timespan}`);
  console.log('');
  console.log(`  Copy this: "${totals.commits} commits across ${totalBranches} project${totalBranches > 1 ? 's' : ''}"`);
  console.log('');
};
