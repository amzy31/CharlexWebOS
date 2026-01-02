# CharleX WebOS

A small Flask desktop app. Static files are served by Vercel CDN; Flask handles the page and API.

## Run locally

```bash
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000.

## Deploy to Vercel

1. Push this folder to GitHub.
2. Import the repository in Vercel.
3. Deploy. Vercel detects `app.py` automatically.

Put browser assets in `public/`. Vercel serves this folder from its CDN; do not route asset requests through Flask.

## API

All endpoints return JSON.

| Method | URL | Purpose |
|---|---|---|
| GET | `/api` | Health check |
| GET | `/api/files?path=/` | List files |
| POST | `/api/files` | Create or update a file |
| GET | `/api/files/<name>?path=/` | Read a file |
| POST | `/api/folders` | Create a folder |
| PATCH | `/api/items` | Rename an item |
| DELETE | `/api/items` | Delete an item |

## Files

```text
app.py          Flask app and API
templates/      HTML
public/         CDN assets (CSS, JS, images)
requirements.txt
vercel.json     Static asset cache headers
```

## Storage

Local files are stored in `./data`. Vercel's `/tmp` storage is temporary and is not suitable for permanent user files.

Developed By: **AMZY31**
