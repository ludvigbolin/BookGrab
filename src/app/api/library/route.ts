import { NextRequest, NextResponse } from "next/server";
import { readdirSync, statSync } from "fs";
import { join, extname, relative } from "path";

const EBOOK_DIR = process.env.EBOOK_DESTINATION_PATH || "/books/ebooks";

interface LibraryBook {
  filename: string;
  path: string;
  size: number;
  format: string;
  modified: string;
}

function scanDirectory(dir: string, rootDir: string): LibraryBook[] {
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    const books: LibraryBook[] = [];

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);

      if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase();
        if ([".epub", ".mobi", ".azw3", ".pdf", ".cbz", ".cbr", ".fb2", ".txt"].includes(ext)) {
          const stat = statSync(fullPath);
          books.push({
            filename: entry.name,
            path: relative(rootDir, fullPath),
            size: stat.size,
            format: ext.slice(1).toUpperCase(),
            modified: stat.mtime.toISOString(),
          });
        }
      } else if (entry.isDirectory()) {
        books.push(...scanDirectory(fullPath, rootDir));
      }
    }

    return books;
  } catch {
    return [];
  }
}

export async function GET(_request: NextRequest) {
  const books = scanDirectory(EBOOK_DIR, EBOOK_DIR);
  books.sort((a, b) => a.filename.localeCompare(b.filename));
  return NextResponse.json({ books });
}
