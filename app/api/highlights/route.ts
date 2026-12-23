import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  try {
    const form = await request.formData();
    const video = form.get('video');

    if (!(video instanceof File) || !video.type.startsWith('video/')) {
      return NextResponse.json(
        { error: 'File video tidak valid.' },
        { status: 400 }
      );
    }

    if (video.size > 18 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Ukuran video maksimal 18 MB.' },
        { status: 413 }
      );
    }

    const base64 = Buffer.from(
      await video.arrayBuffer()
    ).toString('base64');

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: 'Find up to five engaging video highlights. Return JSON only: {"highlights":[{"start":0,"end":15,"title":"Highlight"}]}. Timestamps must be seconds and based on actual video content. Each highlight must be no longer than 60 seconds.'
              },
              {
                inline_data: {
                  mime_type: video.type,
                  data: base64
                }
              }
            ]
          }],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', errorText);

      return NextResponse.json(
        {
          error: 'Gemini gagal menganalisis video.',
          details: errorText
        },
        { status: 502 }
      );
    }

    const result = await response.json();
    const raw = result.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('');

    if (!raw) {
      throw new Error('Respons AI kosong.');
    }

    const parsed = JSON.parse(raw);

    const highlights = (Array.isArray(parsed.highlights)
      ? parsed.highlights
      : []
    ).filter(
      (h: { start: number; end: number; title?: string }) =>
        typeof h.start === 'number' &&
        typeof h.end === 'number' &&
        h.start >= 0 &&
        h.end > h.start &&
        h.end - h.start <= 60
    );

    return NextResponse.json({ highlights });

  } catch (error) {
    console.error('Clippo AI error:', error);

    return NextResponse.json(
      {
        error: 'Terjadi kesalahan saat memproses video.',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
