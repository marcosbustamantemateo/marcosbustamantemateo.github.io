const functions = require("firebase-functions");
const admin = require("firebase-admin");
const express = require("express");
const fetch = require("node-fetch");

admin.initializeApp();

const app = express();
app.use(express.json());

const RECAPTCHA_SECRET =
  functions.config().recaptcha?.secret || process.env.RECAPTCHA_SECRET || "";
const TELEGRAM_TOKEN =
  functions.config().telegram?.token || process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID =
  functions.config().telegram?.chat_id || process.env.TELEGRAM_CHAT_ID || "";

app.post("/contact", async (req, res) => {
  try {
    const { name, email, subject, message, token } = req.body || {};
    if (!token)
      return res.status(400).json({ message: "Missing recaptcha token" });

    // Verify token with Google
    const verifyResp = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `secret=${encodeURIComponent(RECAPTCHA_SECRET)}&response=${encodeURIComponent(token)}`,
      },
    );
    const verifyJson = await verifyResp.json();

    if (!verifyJson.success) {
      return res
        .status(403)
        .json({
          message: "reCAPTCHA verification failed",
          details: verifyJson,
        });
    }

    const score = verifyJson.score || 0;
    if (score < 0.5) {
      return res
        .status(403)
        .json({ message: "reCAPTCHA score too low", score });
    }

    // Save message to Firestore
    const docRef = await admin.firestore().collection("messages").add({
      name,
      email,
      subject,
      message,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      read: false,
    });

    // Send to Telegram if configured
    if (TELEGRAM_TOKEN && TELEGRAM_CHAT_ID) {
      try {
        const telegramMessage = `📧 Nuevo mensaje de contacto\n\n👤 Nombre: ${name}\n📧 Email: ${email}\n📌 Asunto: ${subject}\n\n💬 Mensaje:\n${message}`;
        await fetch(
          `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: Number(TELEGRAM_CHAT_ID),
              text: telegramMessage,
            }),
          },
        );
      } catch (err) {
        console.error("Telegram send failed", err);
      }
    }

    return res.json({ ok: true, id: docRef.id });
  } catch (err) {
    console.error("Error in contact handler", err);
    return res.status(500).json({ message: "Internal error" });
  }
});

exports.api = functions.https.onRequest(app);
