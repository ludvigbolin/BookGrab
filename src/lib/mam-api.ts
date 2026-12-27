import { getServerEnvVariables } from "./env";
import { refreshMamSession } from "./mam-session";
import { getMamToken } from "./mam-token";
import { Book, SearchResponse } from "../types";

export async function searchBooks(
  query: string,
  mamToken?: string,
  startNumber: number = 0,
  sortType: string = "seeds",
): Promise<SearchResponse> {
  try {
    const { MAM_TOKEN: envToken } = getServerEnvVariables();
    const MAM_TOKEN = mamToken || envToken;

    if (!MAM_TOKEN) {
      throw new Error(
        "MAM_TOKEN is required. Please configure it in Settings or set it in your environment variables.",
      );
    }

    // Construct the JSON search payload
    const searchPayload = {
      dlLink: "",
      tor: {
        text: query,
        srchIn: {
          title: "true",
          author: "true",
          series: "true",
          tags: "true",
        },
        searchType: "all",
        searchIn: "torrents",
        main_cat: ["14"], // 14 = E-Books
        cat: ["0"],
        sortType: sortType,
        startNumber: startNumber.toString(),
      },
      thumbnail: "true",
    };

    // Use the JSON API endpoint
    const url = "https://www.myanonamouse.net/tor/js/loadSearchJSONbasic.php";

    const fetchWithToken = (token: string) =>
      fetch(url, {
        method: "POST",
        headers: {
          "User-Agent": "BookGrab/1.0",
          "Content-Type": "application/json",
          Cookie: `mam_id=${token}`,
        },
        body: JSON.stringify(searchPayload),
        next: { revalidate: 0 }, // Don't cache this request
      });

    let response = await fetchWithToken(MAM_TOKEN);

    // A 403 usually means the session drifted off our current IP. Re-bind it
    // and retry once so a rotated token heals without any manual step. Skipped
    // when the caller supplied its own token, since we must not overwrite it.
    if (response.status === 403 && !mamToken) {
      console.warn("MAM returned 403 - refreshing session and retrying");
      const refresh = await refreshMamSession();
      const refreshedToken = refresh.success ? getMamToken() : undefined;
      if (refreshedToken) {
        response = await fetchWithToken(refreshedToken);
      } else if (refresh.hint) {
        console.error(`MAM session refresh failed: ${refresh.hint}`);
      }
    }

    if (!response.ok) {
      console.error({ url, status: response.status });
      throw new Error(
        `Failed to fetch from MAM: ${response.status} ${response.statusText}`,
      );
    }

    const jsonData = await response.json();

    if (
      !jsonData.data ||
      !Array.isArray(jsonData.data) ||
      jsonData.data.length === 0
    ) {
      return { books: [], hasMore: false, totalResults: 0 };
    }

    const books: Book[] = jsonData.data.map((item: any) => {
      // Parse author info from JSON string
      let author = "Unknown Author";
      try {
        if (item.author_info) {
          const authorInfo = JSON.parse(item.author_info);
          author = Object.values(authorInfo).join(", ");
        }
      } catch (e) {
        console.error("Error parsing author info:", e);
      }

      // Extract format from filetypes or tags
      let format = item.filetype || "Unknown Format";
      if (!format || format === "Unknown Format") {
        const formatFromTags = extractFormatFromTags(item.tags || "");
        if (formatFromTags) format = formatFromTags;
      }

      return {
        id: item.id.toString(),
        title: item.title || "Unknown Title",
        author,
        format,
        torrentLink: `https://www.myanonamouse.net/tor/download.php/${item.dl}`,
        category: "ebook",
        size: item.size || null,
        seeders: item.seeders || 0,
        leechers: item.leechers || 0,
        added: item.added || null,
        tags: item.tags || null,
        completed: item.times_completed || 0,
        // MAM sends 0/1, but other flags in this API vary between number and string
        vip: Number(item.vip) === 1,
      };
    });

    // MAM API returns the total number of results in the 'found' field
    // Use this to properly determine if there are more results available
    const totalResults = typeof jsonData.found === 'number'
      ? jsonData.found
      : parseInt(String(jsonData.found), 10) || 0;
    const currentEndPosition = startNumber + books.length;
    const hasMore = currentEndPosition < totalResults;

    return {
      books,
      hasMore,
      totalResults
    };
  } catch (error) {
    console.error("Error searching books:", error);
    return {
      books: [],
      error: error instanceof Error ? error.message : "Unknown error occurred",
      hasMore: false,
      totalResults: 0,
    };
  }
}

function extractAuthor(description: string): string {
  const authorMatch = description.match(/Author:\s*([^<]+)/i);
  return authorMatch ? authorMatch[1].trim() : "Unknown Author";
}

function extractFormatFromTags(tags: string): string {
  const commonFormats = [
    "epub",
    "mobi",
    "azw3",
    "pdf",
  ];
  const tagsLower = tags.toLowerCase();

  for (const format of commonFormats) {
    if (tagsLower.includes(format)) {
      return format;
    }
  }

  return "";
}
