# The Unkept Rules — Netlify 2-Page Site & Auto-Synced YouTube Hub

## What's Inside
- `index.html` — 1st website (`your-site.netlify.app`): The Keyhole Archive hub, live 3 AM clock, interactive 8 rules, and auto-synced YouTube Case Files.
- `play/index.html` — 2nd website (`your-site.netlify.app/play`): **The Keyhole Shift** original survival game (4 real Case Files + Endless 3 AM Shift + downloadable PNG Incident Card).
- `netlify/functions/videos.js` — Serverless function that automatically pulls all existing and future uploads from `@theunkeptrules` (`UCWQzGmOhuBITxVihQcLMYsA`) via YouTube's official RSS feed (no API key needed).
- `netlify.toml` — Pre-configured Netlify routing and functions setup.

## Deploy to Netlify (Free, 2 Minutes)
1. Push this unzipped folder to a GitHub repository (recommended so `netlify/functions/videos.js` activates automatically).
2. In Netlify, click **Add new site -> Import an existing project**, select your repo, and click **Deploy**.
3. Your 1st site is live at `https://your-site.netlify.app` and your 2nd game site is live at `https://your-site.netlify.app/play`. Every new YouTube video you upload will appear automatically within ~5 minutes.
