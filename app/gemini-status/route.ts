import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json({
      status: 'missing',
      message: 'GEMINI_API_KEY belum dipasang di Vercel.'
      https://clippo-three.vercel.app/api/gemini-status
    });
  }

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: 'Reply with exactly: CLIPPO_GEMINI_OK'
            }]
          }],
          generationConfig: {
            maxOutputTokens: 32
          }
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!response.ok) {
      const code = response.status;

      if (code === 401 || code === 403) {
        return NextResponse.json({
          status: 'invalid',
          message: 'API Key ditolak atau tidak memiliki izin.'
        });
      }

      if (code === 429) {
        return NextResponse.json({
          status: 'quota',
          message: 'Kuota atau batas permintaan Gemini tercapai.'
        });
      }

      return NextResponse.json({
        status: 'error',
        message: code === 404
          ? 'Model Gemini tidak ditemukan atau tidak tersedia.'
          : `Gemini mengalami gangguan (HTTP ${code}).`
      });
    }

    const data = await response.json();
    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('');

    if (!answer?.trim()) {
      return NextResponse.json({
        status: 'error',
        message: 'Gemini merespons tanpa hasil yang valid.'
      });
    }

    return NextResponse.json({
      status: 'active',
      message: 'Gemini 2.5 Flash berhasil terhubung dan merespons.',
      model: 'gemini-2.5-flash',
      checkedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Gemini connection check failed:', error);

    return NextResponse.json({
      status: 'error',
      message: 'Server tidak dapat menghubungi Gemini. Coba lagi.'
    });
  }
}
