const DOMAIN_TERMS = [
  "producto",
  "stock",
  "categoria",
  "tienda",
  "horario",
  "envio",
  "devolucion",
  "sportzone"
];

const SENSITIVE_TERMS = ["api key", "apikey", "token", "clave", "contraseña", "password", "secret"];

export function isDomainQuestion(message) {
  const normalized = message.toLowerCase();
  return DOMAIN_TERMS.some((term) => normalized.includes(term));
}

function asksForSensitiveInfo(message) {
  const normalized = message.toLowerCase();
  return SENSITIVE_TERMS.some((term) => normalized.includes(term));
}

function redactSecrets(text) {
  if (!text) return "";
  let sanitized = text;
  sanitized = sanitized.replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_API_KEY]");
  sanitized = sanitized.replace(/(api[\s_-]?key\s*[:=]\s*)([^\s]+)/gi, "$1[REDACTED]");
  return sanitized;
}

function buildLocalReply(message, products = []) {
  const normalized = message.toLowerCase();
  const activeProducts = products.filter((item) => item.estado === "activo");
  const lowStock = activeProducts.filter((item) => Number(item.stock) > 0).sort((a, b) => a.stock - b.stock);

  if (normalized.includes("stock") || normalized.includes("inventario")) {
    const available = activeProducts.filter((item) => Number(item.stock) > 0);
    const top = available.slice(0, 5).map((item) => `${item.nombre} (${item.stock})`).join(", ");
    if (!available.length) return "En este momento no hay productos con stock disponible.";
    return `Tenemos ${available.length} productos activos con stock. Algunos disponibles son: ${top}.`;
  }

  if (normalized.includes("categoria")) {
    const categories = [...new Set(activeProducts.map((item) => item.categoria))];
    return `Manejamos estas categorias: ${categories.join(", ")}.`;
  }

  if (normalized.includes("horario")) {
    return "Nuestro horario es de lunes a sábado, de 8:00 am a 7:00 pm.";
  }

  if (normalized.includes("producto")) {
    const names = activeProducts.slice(0, 5).map((item) => item.nombre).join(", ");
    return `Algunos productos destacados son: ${names}.`;
  }

  if (lowStock.length) {
    return `Puedo ayudarte con stock, productos, categorias, envios y horarios. Por ejemplo, ${lowStock[0].nombre} tiene ${lowStock[0].stock} unidades.`;
  }
  return "Puedo ayudarte con productos, stock, categorias, tienda, envios y horarios.";
}

export async function askGemini({ message, apiKey, context, products = [] }) {
  if (asksForSensitiveInfo(message)) {
    return "No puedo revelar ni gestionar credenciales. Puedo ayudarte con productos, stock, categorias, tienda y horarios.";
  }
  if (!isDomainQuestion(message)) {
    return "Solo puedo responder preguntas sobre productos, stock, categorías, tienda y horarios.";
  }
  if (!apiKey?.trim()) {
    return buildLocalReply(message, products);
  }

  const prompt = `
Eres Asistente SportZone. Responde de forma breve y profesional.
No respondas temas fuera de la tienda.
Contexto:
${context}
Pregunta: ${message}
  `.trim();

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }]
    })
  });

  if (!response.ok) {
    return buildLocalReply(message, products);
  }

  try {
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const safeText = redactSecrets(text || "");
    return safeText || buildLocalReply(message, products);
  } catch (_error) {
    return buildLocalReply(message, products);
  }
}
