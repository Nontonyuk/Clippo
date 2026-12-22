# Clippo

Clippo is a Next.js starter for turning long videos into short clips.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Set `GEMINI_API_KEY` in `.env.local` to enable AI highlight suggestions. Never commit `.env.local`.

## Current status
- Video upload and browser preview
- Manual clip range selection
- AI highlight endpoint (Gemini; initial 18 MB inline upload limit)
- MP4 export is not implemented yet
