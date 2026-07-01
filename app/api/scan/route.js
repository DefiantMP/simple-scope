let cache = null;
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;

export const maxDuration = 60;

export async function POST(request) {
  try {
    const body = await request.json();

    if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
      return Response.json({ ...cache.data, cached: true, cachedAt: cache.ts });
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Anthropic API error:", error);
      return Response.json({ error }, { status: response.status });
    }

    const data = await response.json();
    console.log('[BLOCK TYPES]', data.content?.map(b => ({ type: b.type, name: b.name })));
    const now = Date.now();
    const textBlock = data.content?.findLast((b) => b.type === 'text');
    const jsonMatch = textBlock?.text?.match(/\{[\s\S]*\}/);
    let responseIsValid = false;
    try { if (jsonMatch) { JSON.parse(jsonMatch[0]); responseIsValid = true; } } catch {}
    if (responseIsValid) {
      cache = { data, ts: now };
    }
    return Response.json({ ...data, cached: false, cachedAt: now });
  } catch (err) {
    console.error("Route error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  cache = null;
  return Response.json({ ok: true });
}
