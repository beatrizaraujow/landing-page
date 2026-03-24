// Servidor Express com rastreamento server-side
require("dotenv").config();
const express = require("express");
const path = require("path");
const fetch = require("node-fetch");

const app = express();
const PORT = process.env.PORT || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL;

// Pixel GIF transparente 1x1 em buffer
const PIXEL_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

// Middleware para parsear body de formulários
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Servir arquivos estáticos da pasta /public
app.use(express.static(path.join(__dirname, "public")));

// Função utilitária para obter o IP real do visitante
function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    // Pegar apenas o primeiro IP da lista (IP original do cliente)
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}

// Função para enviar dados ao webhook configurado no .env
async function sendWebhook(data) {
  if (!WEBHOOK_URL || WEBHOOK_URL === "https://sua-url-de-webhook-aqui") {
    console.log("[Webhook] URL não configurada. Dados:", JSON.stringify(data));
    return;
  }

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    console.log(`[Webhook] Enviado — status: ${response.status}`);
  } catch (err) {
    console.error("[Webhook] Erro ao enviar:", err.message);
  }
}

// Rota GET /track — rastreamento via pixel
app.get("/track", async (req, res) => {
  const { event, page, ref } = req.query;
  const ip = getClientIp(req);
  const userAgent = req.headers["user-agent"] || "unknown";
  const timestamp = new Date().toISOString();

  const trackData = { type: "track", event, page, ref, ip, userAgent, timestamp };
  console.log("[Track]", JSON.stringify(trackData));

  // Enviar ao webhook de forma assíncrona (não bloqueia a resposta)
  sendWebhook(trackData);

  // Retornar pixel GIF transparente 1x1
  res.set({
    "Content-Type": "image/gif",
    "Content-Length": PIXEL_GIF.length,
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  });
  res.end(PIXEL_GIF);
});

// Rota POST /submit — receber dados do formulário de leads
app.post("/submit", async (req, res) => {
  const { nome, email, telefone } = req.body;
  const ip = getClientIp(req);
  const userAgent = req.headers["user-agent"] || "unknown";
  const timestamp = new Date().toISOString();

  const leadData = { type: "lead", nome, email, telefone, ip, userAgent, timestamp };
  console.log("[Lead]", JSON.stringify(leadData));

  // Enviar ao webhook
  await sendWebhook(leadData);

  // Redirecionar para a página de obrigado
  res.redirect("/obrigado.html");
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📡 Webhook URL: ${WEBHOOK_URL || "(não configurada)"}\n`);
});
