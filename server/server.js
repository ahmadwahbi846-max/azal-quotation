
import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// JSON body size: allow big attachments (up to ~10MB)
app.use(express.json({ limit: "15mb" }));

// CORS
const allowed = process.env.ALLOWED_ORIGIN || "http://localhost:5173";
app.use(cors({ origin: allowed }));

// Health check
app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/send-quotation", async (req, res) => {
  try {
    const { to, subject, text, filename, pdfBase64 } = req.body || {};
    if (!to || !subject || !pdfBase64) {
      return res.status(400).json({ error: "Missing to/subject/pdfBase64" });
    }
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.FROM_EMAIL || process.env.SMTP_USER,
      to,
      subject,
      text: text || "",
      attachments: [
        {
          filename: filename || "quotation.pdf",
          content: Buffer.from(pdfBase64, "base64"),
          contentType: "application/pdf",
        },
      ],
    });

    return res.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error("Email send error:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
});

app.listen(PORT, () => {
  console.log(`Email server listening on http://localhost:${PORT}`);
});
