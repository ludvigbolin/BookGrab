"use client";

import { useState, useEffect } from "react";
import { Text } from "@aws-amplify/ui-react";

interface LibraryBook {
  filename: string;
  path: string;
  size: number;
  format: string;
  modified: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Library() {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const [sendStatus, setSendStatus] = useState<Record<string, "sent" | "error">>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/library")
      .then((res) => res.json())
      .then((data) => {
        setBooks(data.books || []);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSendToKindle = async (book: LibraryBook) => {
    setSending(book.filename);
    setSendStatus((prev) => {
      const next = { ...prev };
      delete next[book.filename];
      return next;
    });
    try {
      const res = await fetch("/api/send-to-kindle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: book.path }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSendStatus((prev) => ({ ...prev, [book.filename]: "sent" }));
    } catch {
      setSendStatus((prev) => ({ ...prev, [book.filename]: "error" }));
    } finally {
      setSending(null);
    }
  };

  const handleDelete = async (book: LibraryBook) => {
    if (!confirm(`Delete "${book.filename}"?`)) return;
    setDeleting(book.filename);
    try {
      const res = await fetch("/api/library/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: book.path }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBooks((prev) => prev.filter((b) => b.path !== book.path));
    } catch {
      alert("Failed to delete");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = filter
    ? books.filter((b) =>
        b.filename.toLowerCase().includes(filter.toLowerCase())
      )
    : books;

  if (isLoading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 24px" }}>
        <div
          style={{
            width: "60px",
            height: "60px",
            border: "4px solid rgba(102, 126, 234, 0.2)",
            borderTop: "4px solid #667eea",
            borderRadius: "50%",
            margin: "0 auto 20px",
            animation: "spin 1s linear infinite",
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <Text fontSize="medium" color="#94a3b8" fontWeight="500">
          Loading library...
        </Text>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: "20px",
          background: "rgba(239, 68, 68, 0.15)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          borderRadius: "12px",
          color: "#ef4444",
          fontSize: "15px",
          fontWeight: "500",
        }}
      >
        Error: {error}
      </div>
    );
  }

  return (
    <div>
      {/* Filter input */}
      <div style={{ marginBottom: "16px" }}>
        <input
          type="text"
          placeholder="Filter by title..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{
            width: "100%",
            padding: "12px 16px",
            fontSize: "15px",
            background: "#0f172a",
            border: "1px solid #334155",
            borderRadius: "10px",
            color: "#e5e7eb",
            outline: "none",
          }}
        />
      </div>

      {/* Count */}
      <div
        style={{
          marginBottom: "16px",
          padding: "12px 16px",
          background: "#1e293b",
          borderRadius: "8px",
          border: "1px solid #334155",
        }}
      >
        <Text fontSize="small" color="#94a3b8" fontWeight="medium">
          {filtered.length} book{filtered.length !== 1 ? "s" : ""} in library
        </Text>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 24px" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>📚</div>
          <Text fontSize="large" color="#94a3b8" fontWeight="500">
            {books.length === 0
              ? "Your library is empty."
              : "No books match your filter."}
          </Text>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {filtered.map((book) => (
            <div
              key={book.filename}
              style={{
                padding: "14px 16px",
                background: "#1e293b",
                border: "1px solid #334155",
                borderRadius: "10px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    color: "#f1f5f9",
                    fontSize: "14px",
                    fontWeight: "600",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {book.filename}
                </div>
                <div
                  style={{
                    color: "#64748b",
                    fontSize: "12px",
                    marginTop: "4px",
                  }}
                >
                  {book.format} &middot; {formatSize(book.size)}
                </div>
                {sendStatus[book.filename] === "sent" && (
                  <div style={{ color: "#22c55e", fontSize: "12px", marginTop: "4px", fontWeight: "500" }}>
                    Sent to Kindle
                  </div>
                )}
                {sendStatus[book.filename] === "error" && (
                  <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px", fontWeight: "500" }}>
                    Failed to send
                  </div>
                )}
              </div>
              <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                <button
                  onClick={() => handleSendToKindle(book)}
                  disabled={sending === book.filename}
                  style={{
                    padding: "8px 14px",
                    background: sending === book.filename ? "#1e293b" : "#3b82f6",
                    border: "none",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: sending === book.filename ? "not-allowed" : "pointer",
                    whiteSpace: "nowrap",
                    opacity: sending === book.filename ? 0.6 : 1,
                  }}
                >
                  {sending === book.filename ? "Sending..." : "Send to Kindle"}
                </button>
                <button
                  onClick={() => handleDelete(book)}
                  disabled={deleting === book.filename}
                  style={{
                    padding: "8px 10px",
                    background: deleting === book.filename ? "#1e293b" : "transparent",
                    border: "1px solid #ef4444",
                    borderRadius: "8px",
                    color: "#ef4444",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: deleting === book.filename ? "not-allowed" : "pointer",
                    whiteSpace: "nowrap",
                    opacity: deleting === book.filename ? 0.6 : 1,
                  }}
                >
                  {deleting === book.filename ? "..." : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
