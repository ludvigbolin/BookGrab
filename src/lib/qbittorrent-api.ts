import { getServerEnvVariables } from "./env";
import { TorrentClientResponse } from "../types";

let sessionCookie: string | null = null;

async function login(
  baseUrl: string,
  username: string,
  password: string,
): Promise<string> {
  const response = await fetch(`${baseUrl}/api/v2/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username, password }),
    redirect: "manual",
  });

  const text = await response.text();
  if (text !== "Ok.") {
    throw new Error("qBittorrent login failed — check credentials");
  }

  const setCookie = response.headers.get("set-cookie");
  const sid = setCookie?.match(/SID=([^;]+)/)?.[1];
  if (!sid) {
    throw new Error("qBittorrent login succeeded but no SID cookie returned");
  }

  return `SID=${sid}`;
}

async function ensureSession(
  baseUrl: string,
  username: string,
  password: string,
): Promise<string> {
  if (sessionCookie) {
    // Verify session is still valid
    const res = await fetch(`${baseUrl}/api/v2/app/version`, {
      headers: { Cookie: sessionCookie },
    });
    if (res.ok) return sessionCookie;
  }

  sessionCookie = await login(baseUrl, username, password);
  return sessionCookie;
}

export async function addTorrent(
  torrentUrl: string,
  category: "audiobook" | "ebook",
): Promise<TorrentClientResponse> {
  try {
    const {
      QBITTORRENT_URL,
      QBITTORRENT_USERNAME,
      QBITTORRENT_PASSWORD,
      AUDIOBOOK_DESTINATION_PATH,
      EBOOK_DESTINATION_PATH,
    } = getServerEnvVariables();

    const cookie = await ensureSession(
      QBITTORRENT_URL,
      QBITTORRENT_USERNAME,
      QBITTORRENT_PASSWORD,
    );

    const savepath =
      category === "audiobook"
        ? AUDIOBOOK_DESTINATION_PATH
        : EBOOK_DESTINATION_PATH;

    const form = new FormData();
    form.append("urls", torrentUrl);
    form.append("savepath", savepath);
    form.append("category", category);

    const response = await fetch(`${QBITTORRENT_URL}/api/v2/torrents/add`, {
      method: "POST",
      headers: { Cookie: cookie },
      body: form,
    });

    const text = await response.text();

    if (!response.ok || text === "Fails.") {
      // Session may have expired, clear it for next attempt
      sessionCookie = null;
      return {
        success: false,
        message: "Failed to add torrent",
        error: text || `HTTP ${response.status}`,
      };
    }

    return {
      success: true,
      message: "Torrent added successfully",
    };
  } catch (error) {
    console.error("Error adding torrent:", error);
    sessionCookie = null;
    return {
      success: false,
      message: "Failed to add torrent",
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
