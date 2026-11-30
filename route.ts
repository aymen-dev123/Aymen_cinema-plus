import { NextRequest, NextResponse } from "next/server";

const BASE = "https://api.opensubtitles.com/api/v1";

function headers() {
  const key = process.env.OPENSUBTITLES_API_KEY;
  if (!key) throw new Error("OPENSUBTITLES_API_KEY مازال ما تزادش فإعدادات الموقع.");
  return { "Api-Key": key, "User-Agent": "AymenCinemaPlus v2.1", "Accept": "application/json" };
}

function srtToVtt(input: string) {
  let value = input.replace(/^\uFEFF/, "").replace(/\r/g, "");
  value = value.replace(/^(\d+)\n(\d{2}:\d{2}:\d{2}),(\d{3}) -->/gm, "$1\n$2.$3 -->");
  return "WEBVTT\n\n" + value.replace(/^\d+\n(?=\d{2}:\d{2}:\d{2}\.\d{3} -->)/gm, "");
}

export async function GET(request: NextRequest) {
  try {
    const p = request.nextUrl.searchParams;
    const fileId = p.get("file_id");
    if (fileId) {
      if (!/^\d+$/.test(fileId)) return NextResponse.json({ error: "معرّف الترجمة غير صالح." }, { status: 400 });
      const response = await fetch(`${BASE}/download`, {
        method: "POST",
        headers: { ...headers(), "Content-Type": "application/json" },
        body: JSON.stringify({ file_id: Number(fileId), force_download: true }),
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok || !data.link) return NextResponse.json({ error: data.message || "ما قدرناش نحملو الترجمة." }, { status: response.status || 502 });
      const subtitleResponse = await fetch(data.link, { cache: "no-store", redirect: "follow" });
      if (!subtitleResponse.ok) return NextResponse.json({ error: "تعذر جلب ملف الترجمة." }, { status: 502 });
      const raw = await subtitleResponse.text();
      const vtt = srtToVtt(raw);
      return new NextResponse(vtt, { headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "no-store" } });
    }

    const query = p.get("q")?.trim();
    const tmdbId = p.get("tmdb_id");
    const type = p.get("type") === "tv" ? "episode" : "movie";
    const year = p.get("year");
    if (!query && !tmdbId) return NextResponse.json({ error: "خاص اسم الفيلم أو TMDB ID." }, { status: 400 });

    const url = new URL(`${BASE}/subtitles`);
    url.searchParams.set("languages", "ar");
    url.searchParams.set("type", type);
    if (tmdbId && /^\d+$/.test(tmdbId)) url.searchParams.set(type === "episode" ? "parent_tmdb_id" : "tmdb_id", tmdbId);
    if (query) url.searchParams.set("query", query.toLowerCase());
    if (year && /^\d{4}$/.test(year)) url.searchParams.set("year", year);
    url.searchParams.set("ai_translated", "include");
    url.searchParams.set("machine_translated", "exclude");
    url.searchParams.set("order_by", "download_count");
    url.searchParams.set("order_direction", "desc");

    const response = await fetch(url, { headers: headers(), cache: "no-store", redirect: "follow" });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data.message || "فشل البحث على الترجمة." }, { status: response.status });
    const results = (data.data || []).flatMap((entry: any) => {
      const a = entry.attributes || {};
      const feature = a.feature_details || {};
      return (a.files || []).map((file: any) => ({
        fileId: file.file_id,
        fileName: file.file_name,
        release: a.release || "",
        title: feature.title || feature.movie_name || "",
        year: feature.year || null,
        downloads: a.download_count || 0,
        trusted: !!a.from_trusted,
        exactMatch: !!a.moviehash_match,
        aiTranslated: !!a.ai_translated,
        language: a.language
      }));
    }).filter((x: any) => x.fileId);
    return NextResponse.json({ results, total: data.total_count || results.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "حدث خطأ غير معروف.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
