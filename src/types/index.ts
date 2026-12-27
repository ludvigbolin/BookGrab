export interface Book {
  id: string;
  title: string;
  author: string;
  format: string;
  torrentLink: string;
  category: "ebook";
  size?: string; // Size of the torrent
  seeders?: number; // Number of seeders
  leechers?: number; // Number of leechers
  added?: string; // Date added
  tags?: string; // Tags associated with the book
  completed?: number; // Number of times completed/snatched
  vip: boolean; // Whether MAM marks the torrent as VIP
}

export interface SearchResponse {
  books: Book[];
  error?: string;
  hasMore?: boolean;
  totalResults?: number;
}

export interface TorrentClientResponse {
  success: boolean;
  message: string;
  error?: string;
}
