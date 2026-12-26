/**
 * Opcional: avisa por Telegram cuando llega un mensaje del formulario.
 * La web funciona sin esto; los mensajes siempre quedan en el panel.
 *
 *   firebase functions:secrets:set TELEGRAM_BOT_TOKEN
 *   firebase functions:secrets:set TELEGRAM_CHAT_ID
 *   firebase deploy --only functions
 */
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");

const token = defineSecret("TELEGRAM_BOT_TOKEN");
const chatId = defineSecret("TELEGRAM_CHAT_ID");

exports.notifyContact = onDocumentCreated(
  { document: "messages/{id}", secrets: [token, chatId], maxInstances: 2 },
  async (event) => {
    const { name, email, message } = event.data.data();
    const response = await fetch(`https://api.telegram.org/bot${token.value()}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId.value(),
        // Telegram admite 4096 caracteres; sin parse_mode, el texto no puede inyectar formato.
        text: `Nuevo mensaje de ${name} (${email})\n\n${message}`.slice(0, 4000),
      }),
    });
    if (!response.ok) console.error("Telegram respondió", response.status);
  },
);
