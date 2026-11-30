const API = "https://api.themoviedb.org/3";

export type CatalogItem = {
  id: number;
  title: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  date: string;
  mediaType: "movie" | "tv";
  rating: number;
};

export async function tmdb(path: string, params: Record<string, string> = {}) {
  const token = process.env.TMDB_ACCESS_TOKEN;
  if (!token) throw new Error("TMDB_ACCESS_TOKEN is missing. Add it to .env.local.");
  const url = new URL(`${API}${path}`);
  url.searchParams.set("language", "ar-MA");
  url.searchParams.set("page", "1");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    next: { revalidate: 3600 }
  });
  if (!response.ok) throw new Error(`TMDB request failed (${response.status})`);
  return response.json();
}

export function normalize(item: any, mediaType: "movie" | "tv"): CatalogItem {
  return {
    id: item.id,
    title: item.title || item.name || "بدون عنوان",
    overview: item.overview || "",
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
    backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : null,
    date: item.release_date || item.first_air_date || "",
    mediaType,
    rating: Number(item.vote_average || 0)
  };
}
