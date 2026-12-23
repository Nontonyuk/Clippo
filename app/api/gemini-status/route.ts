
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json({
      status: 'missing',
      message: 'GEMINI_API_KEY belum dipasang di Vercel.'
    });
  }

  try {
    const model = 'gemini-3.5-flash-lite';

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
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

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', data);

      return NextResponse.json({
        status: 'error',
        httpCode: response.status,
        message: data.error?.message ||
          'Gemini API gagal memberikan respons.'
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('');

    if (!answer?.trim()) {
      return NextResponse.json({
        status: 'error',
        message: 'Gemini terhubung tetapi tidak memberikan jawaban.'
      });
    }

    return NextResponse.json({
      status: 'active',
      message: 'Gemini AI berhasil terhubung dan merespons!',
      model,
      checkedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Gemini connection error:', error);

    return NextResponse.json({
      status: 'error',
      message: error instanceof Error
        ? error.message
        : 'Gagal menghubungi server Gemini.'
    });
  }
}
