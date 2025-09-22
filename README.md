# Social Saver (React + Node)

This repository contains a minimal **React** frontend and **Node (Express)** backend that together allow users to paste social media post links, fetch a downloadable media URL, preview, and download media through a proxy endpoint.

## What is included
- `server/` - Express server with `/fetch` and `/download` endpoints.
- `client/` - React app (basic) with input, preview and download button.
- `.env.example` for server config.

## How it works (overview)
1. Frontend POSTs {'url'} to `/fetch` on the backend.
2. Backend tries to extract a direct media URL:
   - YouTube: `ytdl-core` is used automatically.
   - Other platforms: your extractor API (set `EXTRACTOR_API` in .env). The extractor should return JSON `{ title, type, downloadUrl }`.
3. Frontend shows preview and offers a Download button that hits `/download?fileUrl=...` which streams the file to the user.

## Running locally (server)
```bash
cd server
# Install dependencies
npm install
# Copy env
cp .env.example .env
# Edit .env to set EXTRACTOR_API if you plan to support non-YouTube links
npm start
```

## Running locally (client)
```bash
cd client
npm install
# optional: set REACT_APP_BACKEND in .env to point to your backend
npm start
```

## Notes & Next steps
- For TikTok / Instagram / X (Twitter) you will likely need a 3rd-party extractor API (RapidAPI or a custom extractor server).
- For production, consider storing downloaded files in object storage (S3 / DigitalOcean Spaces) instead of streaming through your server.
- Add authentication, rate-limiting and caching to avoid abuse.
- The included code is minimal and meant as a starting point; you should audit and secure it before production use.

Enjoy!
