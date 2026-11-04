import { NextRequest, NextResponse } from "next/server";
import { unlinkSync, readdirSync, rmdirSync } from "fs";
import { join, dirname } from "path";

const EBOOK_DIR = process.env.EBOOK_DESTINATION_PATH || "/data/books/ebooks";

export async function POST(request: NextRequest) {
  try {
    const { path } = await request.json();

    if (!path || path.includes("..") || path.startsWith("/")) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const filePath = join(EBOOK_DIR, path);
    unlinkSync(filePath);

    // Clean up empty parent directories up to EBOOK_DIR
    let dir = dirname(filePath);
    while (dir !== EBOOK_DIR && dir.startsWith(EBOOK_DIR)) {
      const entries = readdirSync(dir);
      if (entries.length === 0) {
        rmdirSync(dir);
        dir = dirname(dir);
      } else {
        break;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete" },
      { status: 500 },
    );
  }
}
