import { NextRequest, NextResponse } from "next/server";
import { createTransport } from "nodemailer";
import { readFileSync } from "fs";
import { join, basename, extname } from "path";

const MIME_TYPES: Record<string, string> = {
  ".epub": "application/epub+zip",
  ".mobi": "application/x-mobipocket-ebook",
  ".azw3": "application/vnd.amazon.ebook",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

const EBOOK_DIR = process.env.EBOOK_DESTINATION_PATH || "/data/books/ebooks";

export async function POST(request: NextRequest) {
  try {
    const { filename } = await request.json();

    if (!filename || filename.includes("..") || filename.startsWith("/")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const kindleEmail = process.env.KINDLE_EMAIL;
    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_PASSWORD;

    if (!kindleEmail || !smtpUser || !smtpPassword) {
      return NextResponse.json(
        { error: "Email not configured. Set KINDLE_EMAIL, SMTP_USER, and SMTP_PASSWORD." },
        { status: 500 },
      );
    }

    const filePath = join(EBOOK_DIR, filename);
    const fileContent = readFileSync(filePath);

    const transporter = createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });

    const name = basename(filename);
    const ext = extname(name).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    await transporter.sendMail({
      from: smtpUser,
      to: kindleEmail,
      subject: "",
      text: "",
      html: "<div><br></div>",
      attachments: [
        {
          filename: name,
          content: fileContent,
          contentType,
          contentDisposition: "attachment",
        },
      ],
    });

    return NextResponse.json({ success: true, message: "Sent to Kindle" });
  } catch (error) {
    console.error("Send to Kindle error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send" },
      { status: 500 },
    );
  }
}
