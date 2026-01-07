# GhostMark

A minimalist, single-file, serverless bookmark manager.

- **Runtime:** Vercel Serverless Functions
- **Database:** Secret GitHub Gist
- **Frontend:** SSR HTML with PWA support

## Features

- Dark mode UI with clean, minimal design
- PWA support (installable on iOS/Android)
- CLI for terminal usage
- iOS Shortcut for quick saving from Share Sheet
- Duplicate URL prevention
- No external dependencies (native `fetch` only)

---

## Setup

### 1. Create a Secret Gist

1. Go to [gist.github.com](https://gist.github.com)
2. Create a **Secret** gist with:
   - Filename: `bookmarks.json`
   - Content: `[]`
3. Save and copy the Gist ID from the URL:
   ```
   https://gist.github.com/username/THIS_IS_YOUR_GIST_ID
   ```

### 2. Generate a GitHub Personal Access Token

1. Go to [GitHub Settings → Developer settings → Personal access tokens](https://github.com/settings/tokens)
2. Generate a new token (classic) with the `gist` scope
3. Copy the token

### 3. Generate a Secret Key

```bash
openssl rand -hex 16
```

### 4. Deploy to Vercel

```bash
cd ghostmark
vercel
```

### 5. Set Environment Variables

In your Vercel dashboard (Settings → Environment Variables), add:

| Variable | Value |
|----------|-------|
| `GIST_ID` | Your GitHub Gist ID |
| `GH_TOKEN` | Your GitHub Personal Access Token |
| `GHOSTMARK_KEY` | Your generated secret key |

Redeploy after adding environment variables:

```bash
vercel --prod
```

---

## Usage

### Browser

Visit your deployed URL with your key:

```
https://your-app.vercel.app/?key=YOUR_KEY
```

Add to home screen for PWA experience (removes browser UI on iOS).

### CLI

Add to your `~/.zshrc` or `~/.bashrc`:

```bash
# GhostMark CLI
ghostmark() {
  local endpoint="$GHOSTMARK_URL"
  local key="$GHOSTMARK_KEY"

  if [[ -z "$endpoint" || -z "$key" ]]; then
    echo "Error: GHOSTMARK_URL and GHOSTMARK_KEY must be set"
    return 1
  fi

  if [[ "$1" == "-l" && -n "$2" ]]; then
    response=$(curl -s -X POST "$endpoint" \
      -H "Authorization: Bearer $key" \
      -H "Content-Type: application/json" \
      -d "{\"url\": \"$2\"}")

    if echo "$response" | grep -q '"status":"saved"'; then
      echo "✓ Saved"
    elif echo "$response" | grep -q '"error"'; then
      echo "✗ $(echo "$response" | jq -r '.error')"
    else
      echo "✗ Unknown error"
    fi
  else
    curl -s "$endpoint" \
      -H "Authorization: Bearer $key" \
      -H "Accept: application/json" | \
      jq -r '.[] | "\(.date[0:10])  \(.url)"'
  fi
}

export GHOSTMARK_URL="https://your-app.vercel.app/api"
export GHOSTMARK_KEY="your-secret-key"
```

Then reload your shell:

```bash
source ~/.zshrc
```

**Commands:**

```bash
# Save a bookmark
ghostmark -l https://example.com

# List all bookmarks
ghostmark
```

### iOS Shortcut

1. Open **Shortcuts** app → tap **+**
2. Add: **Receive Input** from Share Sheet → Accept **URLs**
3. Add: **Get Contents of URL**
   - URL: `https://your-app.vercel.app/api?key=YOUR_KEY`
   - Method: `POST`
   - Headers: `Content-Type` = `application/json`
   - Body (JSON): `{"url": "[Shortcut Input]"}`
4. Add: **Show Notification** → Title: `GhostMark`, Body: `Saved`
5. Rename to "Save to GhostMark"
6. Enable **Show in Share Sheet**

---

## API Reference

### Authentication

All requests require authentication via:
- **Header:** `Authorization: Bearer YOUR_KEY`
- **Query param:** `?key=YOUR_KEY`

### Endpoints

#### `GET /api`

List all bookmarks.

**Headers:**
- `Accept: application/json` → Returns JSON array
- Default → Returns HTML page

**Response (JSON):**
```json
[
  { "url": "https://example.com", "date": "2025-01-07T12:00:00.000Z" }
]
```

#### `POST /api`

Add a new bookmark.

**Body:**
```json
{ "url": "https://example.com" }
```

**Response:**
```json
{ "status": "saved" }
```

**Errors:**
- `400` — URL is required
- `401` — Unauthorized
- `409` — URL already bookmarked

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `GIST_ID` | GitHub Gist ID (from gist URL) |
| `GH_TOKEN` | GitHub Personal Access Token (gist scope) |
| `GHOSTMARK_KEY` | Secret key for API authentication |

---

## License

MIT
