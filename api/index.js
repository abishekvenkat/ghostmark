const GIST_API = 'https://api.github.com/gists';

async function fetchGist() {
  const res = await fetch(`${GIST_API}/${process.env.GIST_ID}`, {
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch gist');
  const data = await res.json();
  const content = data.files['bookmarks.json']?.content || '[]';
  return JSON.parse(content);
}

async function updateGist(bookmarks) {
  const res = await fetch(`${GIST_API}/${process.env.GIST_ID}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      files: {
        'bookmarks.json': {
          content: JSON.stringify(bookmarks, null, 2),
        },
      },
    }),
  });
  if (!res.ok) throw new Error('Failed to update gist');
}

function renderHTML(bookmarks) {
  const manifest = {
    name: 'GhostMark',
    short_name: 'GhostMark',
    start_url: '/',
    display: 'standalone',
    background_color: '#111111',
    theme_color: '#111111',
  };
  const manifestDataUri = `data:application/json,${encodeURIComponent(JSON.stringify(manifest))}`;

  const rows = bookmarks.length === 0
    ? '<tr><td colspan="2" style="text-align:center;color:#666;padding:40px 0;">No bookmarks yet</td></tr>'
    : bookmarks.map(b => {
        const date = b.date.slice(0, 10);
        const displayUrl = b.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
        return `<tr>
          <td style="color:#888;white-space:nowrap;padding-right:24px;">${date}</td>
          <td><a href="${b.url}" target="_blank" rel="noopener">${displayUrl}</a></td>
        </tr>`;
      }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="theme-color" content="#111111">
  <link rel="manifest" href="${manifestDataUri}">
  <title>GhostMark</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
      background: #111;
      color: #eee;
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
    }
    h1 {
      font-size: 14px;
      font-weight: 500;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 24px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 500;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding-bottom: 12px;
      border-bottom: 1px solid #333;
    }
    th:first-child { padding-right: 24px; }
    td {
      padding: 12px 0;
      border-bottom: 1px solid #222;
      font-size: 14px;
      vertical-align: top;
    }
    a {
      color: #3b82f6;
      text-decoration: none;
      word-break: break-all;
      display: inline-block;
      min-height: 44px;
      line-height: 20px;
    }
    a:hover { text-decoration: underline; }
    tr:last-child td { border-bottom: none; }
  </style>
</head>
<body>
  <div class="container">
    <h1>GhostMark</h1>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Link</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  </div>
</body>
</html>`;
}

export default async function handler(req, res) {
  // Authentication: Bearer token or query param
  const authKey = req.headers.authorization?.replace('Bearer ', '') || req.query.key;
  if (authKey !== process.env.GHOSTMARK_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'POST') {
      const { url } = req.body || {};
      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      const bookmarks = await fetchGist();

      // Check for duplicates
      if (bookmarks.some(b => b.url === url)) {
        return res.status(409).json({ error: 'URL already bookmarked' });
      }

      // Prepend new bookmark
      bookmarks.unshift({
        url,
        date: new Date().toISOString(),
      });

      await updateGist(bookmarks);
      return res.status(200).json({ status: 'saved' });
    }

    // GET request
    const bookmarks = await fetchGist();
    const accept = req.headers.accept || '';

    if (accept.includes('application/json')) {
      return res.status(200).json(bookmarks);
    }

    // Return HTML
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(renderHTML(bookmarks));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
