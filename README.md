# Clippo

Clippo is an early web-based short-video clipping studio.

## Included in this starter
- Responsive editor dashboard
- Local video upload and preview (video stays in the browser for preview)
- Manual clip-range selection and clip list
- Aspect-ratio selection (9:16, 1:1, 16:9)
- AI highlight suggestion API using Google Gemini (server-side API key)

## Requirements
- Node.js 20+
- A Google Gemini API key for AI highlight analysis

## Run locally
```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY to .env.local
npm run dev
```
Open http://localhost:3000.

## AI configuration
Set `GEMINI_API_KEY` in `.env.local`. Never put the key in a `NEXT_PUBLIC_` variable and never commit `.env.local`.

The initial AI endpoint accepts videos up to 18 MB. Larger-video processing, actual MP4 clip export, and production deployment hardening are not included yet.

## Upload to GitHub
Upload the contents of this folder to the root of your `Nontonyuk/Clippo` repository. Do not upload `.env.local` or `node_modules`.
