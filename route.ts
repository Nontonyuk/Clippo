import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_INLINE_BYTES = 18 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "AI is not configured. Add GEMINI_API_KEY to the server environment." }, { status: 503 });
  }

  try {
    const form = await request.formData();
    const video = form.get("video");
    if (!(video instanceof File) || !video.type.startsWith("video/")) {
      return NextResponse.json({ error: "A valid video file is required." }, { status: 400 });
    }
    if (video.size > MAX_INLINE_BYTES) {
      return NextResponse.json({ error: "This AI preview supports videos up to 18 MB. Larger-video processing is planned for a later milestone." }, { status: 413 });
    }

    const base64 = Buffer.from(await video.arrayBuffer()).toString("base64");
    const prompt = [
      "You are a short-form video editor. Identify up to five compelling, self-contained moments suitable for social media clips.",
      "Return only JSON in this exact shape: {\"highlights\":[{\"start\":number,\"end\":number,\"title\":string}]}",
      "Timestamps must be seconds from the beginning. Each moment should be 8 to 60 seconds. Prefer strong hooks, useful explanations, surprising moments, emotional reactions, or complete ideas. Do not invent moments."
    ].join(" ");

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: video.type, data: base64 } }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      }),
      signal: AbortSignal.timeout(55000)
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Gemini API error:", response.status, detail.slice(0, 400));
      return NextResponse.json({ error: "The AI service could not analyze this video. Try an MP4 file or try again later." }, { status: 502 });
    }

    const payload = await response.json();
    const output = payload.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
    const parsed = JSON.parse(output);
    const highlights = Array.isArray(parsed.highlights) ? parsed.highlights
      .filter((item: { start?: unknown; end?: unknown }) =>
        typeof item.start === "number" && typeof item.end === "number" &&
        Number.isFinite(item.start) && Number.isFinite(item.end) &&
        item.start >= 0 && item.end > item.start && item.end - item.start <= 60
      ).slice(0, 5)
      .map((item: { start: number; end: number; title?: string }) => ({
        start: item.start, end: item.end,
        title: typeof item.title === "string" ? item.title.slice(0, 90) : "AI highlight"
      })) : [];

    return NextResponse.json({ highlights });
  } catch (error) {
    console.error("Highlight analysis failed:", error);
    return NextResponse.json({ error: "Video analysis failed. Check the file and try again." }, { status: 500 });
  }
}
