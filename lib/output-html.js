exports.render = function render(commits, groups, totals, options) {
  const since = options.since || 'today';
  const emoji = ['🔨', '🚀', '📦', '⚡', '🎨', '🔧', '🛠️', '📝', '✨', '🐛'];
  const randomEmoji = () => emoji[Math.floor(Math.random() * emoji.length)];

  const firstDate = commits.length > 0 ? new Date(commits[commits.length - 1].date) : new Date();
  const lastDate = commits.length > 0 ? new Date(commits[0].date) : new Date();

  const branchHtml = Object.entries(groups).map(([branch, branchCommits]) => `
    <div class="branch">
      <div class="branch-header">
        <span class="branch-icon">${randomEmoji()}</span>
        <span class="branch-name">${branch}</span>
        <span class="branch-count">${branchCommits.length} commit${branchCommits.length > 1 ? 's' : ''}</span>
      </div>
      ${branchCommits.map(c => {
        const shortHash = c.hash.substring(0, 7);
        const date = new Date(c.date);
        const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const filesList = c.files.length > 0 ? c.files.map(f =>
          `<div class="file"><span class="file-added">+${f.added}</span> <span class="file-removed">-${f.removed}</span> ${f.path}</div>`
        ).join('') : '';

        return `
        <div class="commit">
          <div class="commit-meta">
            <span class="commit-hash">${shortHash}</span>
            <span class="commit-time">${time}</span>
          </div>
          <div class="commit-subject">${c.subject}</div>
          ${c.body ? `<div class="commit-body">${c.body.split('\n').filter(l => l.trim()).slice(0, 3).join('<br>')}</div>` : ''}
          ${filesList ? `<div class="commit-files">${filesList}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
  `).join('');

  const shareText = encodeURIComponent(`I wrote ${totals.commits} commits across ${Object.keys(groups).length} projects today. Track your coding with GitLog.`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta property="og:title" content="GitLog — ${totals.commits} commits, ${Object.keys(groups).length} projects">
  <meta property="og:description" content="${totals.commits} commits · ${totals.files} files · +${totals.added}/-${totals.removed} lines">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_text">
  <meta name="twitter:title" content="GitLog — ${totals.commits} commits today">
  <meta name="twitter:description" content="${totals.commits} commits across ${Object.keys(groups).length} projects · ${totals.files} files changed">
  <title>GitLog — Coding Summary</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: #0d1117;
      color: #c9d1d9;
      line-height: 1.6;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 30px;
      border-bottom: 1px solid #30363d;
    }
    .header h1 {
      font-size: 2em;
      font-weight: 700;
      margin-bottom: 8px;
      color: #58a6ff;
    }
    .header .subtitle {
      font-size: 1.1em;
      color: #8b949e;
    }
    .stats {
      display: flex;
      justify-content: center;
      gap: 40px;
      margin: 30px 0;
    }
    .stat {
      text-align: center;
    }
    .stat-value {
      font-size: 2em;
      font-weight: 700;
      color: #58a6ff;
    }
    .stat-label {
      font-size: 0.85em;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .stat-value.green { color: #3fb950; }
    .stat-value.red { color: #f85149; }
    .branch {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 8px;
      margin-bottom: 20px;
      overflow: hidden;
    }
    .branch-header {
      padding: 14px 18px;
      background: #1c2128;
      border-bottom: 1px solid #30363d;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .branch-icon { font-size: 1.2em; }
    .branch-name {
      font-weight: 600;
      color: #e6edf3;
      font-family: 'SF Mono', 'Fira Code', monospace;
    }
    .branch-count {
      margin-left: auto;
      color: #8b949e;
      font-size: 0.85em;
    }
    .commit {
      padding: 14px 18px;
      border-bottom: 1px solid #21262d;
    }
    .commit:last-child { border-bottom: none; }
    .commit-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 4px;
    }
    .commit-hash {
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 0.8em;
      color: #8b949e;
    }
    .commit-time {
      font-size: 0.8em;
      color: #484f58;
    }
    .commit-subject {
      font-weight: 500;
      color: #e6edf3;
      margin-bottom: 4px;
    }
    .commit-body {
      font-size: 0.9em;
      color: #8b949e;
      margin-bottom: 6px;
    }
    .commit-files {
      margin-top: 6px;
    }
    .file {
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 0.8em;
      color: #8b949e;
      padding: 2px 0;
    }
    .file-added { color: #3fb950; margin-right: 4px; }
    .file-removed { color: #f85149; margin-right: 8px; }
    .footer {
      text-align: center;
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #30363d;
      color: #484f58;
      font-size: 0.85em;
    }
    .footer a {
      color: #58a6ff;
      text-decoration: none;
    }
    .footer a:hover { text-decoration: underline; }
    .share-links {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin-top: 12px;
    }
    .share-btn {
      display: inline-block;
      padding: 8px 18px;
      border-radius: 6px;
      font-size: 0.85em;
      font-weight: 500;
      text-decoration: none;
      transition: opacity 0.2s;
    }
    .share-btn:hover { opacity: 0.8; }
    .share-twitter { background: #1d9bf0; color: white; }
    .share-linkedin { background: #0a66c2; color: white; }
    .timeframe {
      text-align: center;
      color: #8b949e;
      font-size: 0.9em;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📋 GitLog</h1>
    <div class="subtitle">Your coding summary</div>
    <div class="timeframe">
      ${firstDate.toLocaleDateString()} → ${lastDate.toLocaleDateString()}
    </div>
  </div>

  <div class="stats">
    <div class="stat">
      <div class="stat-value">${totals.commits}</div>
      <div class="stat-label">Commits</div>
    </div>
    <div class="stat">
      <div class="stat-value">${totals.files}</div>
      <div class="stat-label">Files</div>
    </div>
    <div class="stat">
      <div class="stat-value green">+${totals.added}</div>
      <div class="stat-label">Added</div>
    </div>
    <div class="stat">
      <div class="stat-value red">-${totals.removed}</div>
      <div class="stat-label">Removed</div>
    </div>
  </div>

  ${branchHtml}

  <div class="footer">
    <p>Generated by <a href="https://github.com/CreativeCodingSolutions/gitlog">GitLog</a> — your daily standup, written by git</p>
    <div class="share-links">
      <a class="share-btn share-twitter" href="https://twitter.com/intent/tweet?text=${shareText}&url=https://github.com/CreativeCodingSolutions/gitlog" target="_blank">Share on Twitter</a>
      <a class="share-btn share-linkedin" href="https://linkedin.com/sharing/share-offsite/?url=https://github.com/CreativeCodingSolutions/gitlog" target="_blank">Share on LinkedIn</a>
    </div>
  </div>
</body>
</html>`;
};
