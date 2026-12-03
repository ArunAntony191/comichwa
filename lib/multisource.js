const ANILIST_URL = "https://graphql.anilist.co";
const MANGAUPDATES_URL = "https://api.mangaupdates.com/v1";

function mapCountryToType(country) {
  if (country === "KR") return "Manhwa";
  if (country === "CN" || country === "TW") return "Manhua";
  return "Manga";
}

function mapAniListStatus(status) {
  const map = {
    RELEASING: "ongoing",
    FINISHED: "completed",
    HIATUS: "hiatus",
    CANCELLED: "cancelled",
  };
  return map[status] || "unknown";
}

function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export async function searchAniList(query, limit = 15, { languages = [], contentRatings = [] } = {}) {
  if (!query || !query.trim()) return [];

  const allowAdult = Array.isArray(contentRatings) && contentRatings.includes("erotica");
  const countryMap = { ja: "JP", ko: "KR", zh: "CN" };
  const country = languages.length === 1 ? countryMap[languages[0]] : undefined;

  const gql = `
    query ($search: String, $perPage: Int, $isAdult: Boolean, $country: CountryCode) {
      Page(page: 1, perPage: $perPage) {
        media(
          search: $search,
          type: MANGA,
          format_not: NOVEL,
          isAdult: $isAdult,
          countryOfOrigin: $country,
          sort: SEARCH_MATCH
        ) {
          id
          title {
            romaji
            english
            native
          }
          description(asHtml: false)
          status
          countryOfOrigin
          startDate { year }
          coverImage { large extraLarge }
          genres
          staff(perPage: 1) {
            edges {
              node { name { full } }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch(ANILIST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: gql,
        variables: {
          search: query.trim(),
          perPage: limit,
          isAdult: allowAdult ? undefined : false,
          country,
        },
      }),
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = data?.data?.Page?.media || [];

    return items.map((m) => {
      const mainTitle = m.title?.english || m.title?.romaji || m.title?.native || "Unknown";
      const altRomaji = m.title?.romaji && m.title.romaji !== mainTitle ? m.title.romaji : null;
      return {
        id: `al-${m.id}`,
        title: altRomaji || mainTitle,
        englishTitle: m.title?.english && m.title.english !== (altRomaji || mainTitle) ? m.title.english : null,
        description: stripHtml(m.description),
        status: mapAniListStatus(m.status),
        year: m.startDate?.year || null,
        coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || "https://placehold.co/300x430/1e293b/94a3b8?text=No+Cover",
        author: m.staff?.edges?.[0]?.node?.name?.full || "Unknown",
        tags: m.genres || [],
        type: mapCountryToType(m.countryOfOrigin),
        officialLinks: [{ name: "AniList", url: `https://anilist.co/manga/${m.id}`, type: "info" }],
        sourceApi: "anilist",
      };
    });
  } catch {
    return [];
  }
}

export async function searchMangaUpdates(query, limit = 15, { contentRatings = [] } = {}) {
  if (!query || !query.trim()) return [];

  const allowAdult = Array.isArray(contentRatings) && contentRatings.includes("erotica");

  try {
    const res = await fetch(`${MANGAUPDATES_URL}/series/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        search: query.trim(),
        perpage: limit,
        exclude_genre: allowAdult ? [] : ["Hentai", "Smut", "Adult"],
      }),
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const results = data?.results || [];

    return results
      .map((entry) => entry.record)
      .filter((r) => r && r.type !== "Novel")
      .map((r) => ({
        id: `mu-${r.series_id}`,
        title: r.title || "Unknown",
        englishTitle: null,
        description: stripHtml(r.description),
        status: r.completed ? "completed" : "ongoing",
        year: r.year ? Number(r.year) || null : null,
        coverUrl: r.image?.url?.original || r.image?.url?.thumb || "https://placehold.co/300x430/1e293b/94a3b8?text=No+Cover",
        author: "Unknown",
        tags: (r.genres || []).map((g) => g.genre).filter(Boolean),
        type: r.type === "Manhwa" ? "Manhwa" : r.type === "Manhua" ? "Manhua" : "Manga",
        officialLinks: r.url ? [{ name: "MangaUpdates", url: r.url, type: "info" }] : [],
        sourceApi: "mangaupdates",
      }));
  } catch {
    return [];
  }
}

export async function getAniListById(alId) {
  const numericId = Number(String(alId).replace(/^al-/, ""));
  if (!numericId || isNaN(numericId)) return null;

  const gql = `
    query ($id: Int) {
      Media(id: $id, type: MANGA) {
        id
        title { romaji english native }
        synonyms
        description(asHtml: false)
        status
        countryOfOrigin
        startDate { year }
        coverImage { extraLarge large }
        genres
        siteUrl
        staff(perPage: 2) {
          edges {
            role
            node { name { full } }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch(ANILIST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: gql, variables: { id: numericId } }),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const m = data?.data?.Media;
    if (!m) return null;

    const mainTitle = m.title?.english || m.title?.romaji || m.title?.native || "Unknown";
    return {
      id: `al-${m.id}`,
      title: m.title?.romaji || mainTitle,
      englishTitle: m.title?.english && m.title.english !== m.title?.romaji ? m.title.english : null,
      description: stripHtml(m.description),
      status: mapAniListStatus(m.status),
      year: m.startDate?.year || null,
      coverUrl: m.coverImage?.extraLarge || m.coverImage?.large || "https://placehold.co/300x430/1e293b/94a3b8?text=No+Cover",
      author: m.staff?.edges?.[0]?.node?.name?.full || "Unknown",
      tags: m.genres || [],
      type: mapCountryToType(m.countryOfOrigin),
      officialLinks: m.siteUrl ? [{ name: "AniList", url: m.siteUrl, type: "info" }] : [],
      synonyms: m.synonyms || [],
      sourceApi: "anilist",
    };
  } catch {
    return null;
  }
}

export async function getMangaUpdatesById(muId) {
  const numericId = String(muId).replace(/^mu-/, "");
  if (!numericId) return null;

  try {
    const res = await fetch(`${MANGAUPDATES_URL}/series/${numericId}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const r = await res.json();
    if (!r?.series_id) return null;

    return {
      id: `mu-${r.series_id}`,
      title: r.title || "Unknown",
      englishTitle: r.associated?.[0]?.title || null,
      description: stripHtml(r.description),
      status: r.completed ? "completed" : "ongoing",
      year: r.year ? Number(r.year) || null : null,
      coverUrl: r.image?.url?.original || r.image?.url?.thumb || "https://placehold.co/300x430/1e293b/94a3b8?text=No+Cover",
      author: r.authors?.[0]?.name || "Unknown",
      tags: (r.genres || []).map((g) => g.genre).filter(Boolean),
      type: r.type === "Manhwa" ? "Manhwa" : r.type === "Manhua" ? "Manhua" : "Manga",
      officialLinks: r.url ? [{ name: "MangaUpdates", url: r.url, type: "info" }] : [],
      sourceApi: "mangaupdates",
    };
  } catch {
    return null;
  }
}
