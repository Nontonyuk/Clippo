import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { status: 'missing', message: 'API Key belum dipasang di Vercel.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models',
      {
        method: 'GET',
        headers: {
          'x-goog-api-key': apiKey
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const code = response.status;
      const status =
        code === 401 || code === 403 ? 'invalid' :
        code === 429 ? 'quota' : 'error';

      return NextResponse.json(
        {
          status,
          message:
            status === 'invalid'
              ? 'API Key ditolak. Periksa konfigurasi Gemini.'
              : status === 'quota'
              ? 'Kuota atau batas permintaan Gemini tercapai.'
              : 'Gemini belum dapat dihubungi.'
        },
        { status: 200 }
      );
    }

    const models = (data.models || []).filter(
      (model: { supportedGenerationMethods?: string[] }) =>
        model.supportedGenerationMethods?.includes('generateContent')
    );

    if (!models.length) {
      return NextResponse.json({
        status: 'error',
        message: 'Tidak ditemukan model Gemini yang mendukung generateContent.'
      });
    }

    return NextResponse.json({
      status: 'active',
      message: 'Gemini API berhasil terhubung.',
      checkedAt: new Date().toISOString()
    });
  } catch {
    return NextResponse.json(
      {
        status: 'error',
        message: 'Tidak dapat menghubungi layanan Gemini. Coba lagi.'
      },
      { status: 200 }
    );
  }
}
