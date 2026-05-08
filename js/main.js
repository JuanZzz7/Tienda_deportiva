import { productCardTemplate } from "../components/productCard.js";
import { showModal } from "../components/modal.js";
import { askGemini } from "../services/chatbotService.js";
import { getAuthorProfile } from "../services/authorService.js";
import { bootstrapProducts, getCategories, getProducts } from "../services/productService.js";
import { formatCop } from "../utils/formatters.js";
import { validateContact } from "../utils/validators.js";

const productGrid = document.getElementById("productGrid");
const categoryFilter = document.getElementById("categoryFilter");
const searchInput = document.getElementById("searchInput");
const featuredCategories = document.getElementById("featuredCategories");

function renderCategories() {
  const categories = getCategories();
  categoryFilter.innerHTML = `<option value="">Todas las categorías</option>${categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("")}`;
  featuredCategories.innerHTML = categories
    .slice(0, 5)
    .map((category) => `<span class="chip">${category}</span>`)
    .join("");
}

function renderProducts() {
  const category = categoryFilter.value;
  const query = searchInput.value.toLowerCase().trim();
  const products = getProducts().filter((product) => {
    if (product.estado !== "activo") return false;
    const matchesCategory = !category || product.categoria === category;
    const matchesQuery = !query || product.nombre.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });
  productGrid.innerHTML = products.map(productCardTemplate).join("");
}

function setupProductDetails() {
  productGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action='detail']");
    if (!button) return;
    const product = getProducts().find((item) => item.id === button.dataset.id);
    if (!product) return;
    showModal(`
      <h3>${product.nombre}</h3>
      <img src="${product.imagen}" alt="${product.nombre}" style="width:100%;max-height:220px;object-fit:cover;border-radius:0.5rem;" />
      <p>${product.descripcion}</p>
      <p><strong>Precio:</strong> ${formatCop(product.precio)}</p>
      <p><strong>Stock:</strong> ${product.stock}</p>
      <p><strong>Estado:</strong> ${product.estado}</p>
    `);
  });
}

function setupContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("contactFeedback");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(form).entries());
    const error = validateContact(formData);
    if (error) {
      feedback.textContent = error;
      feedback.style.color = "#cb334f";
      return;
    }
    feedback.textContent = "Mensaje enviado correctamente.";
    feedback.style.color = "#00a86b";
    form.reset();
  });
}

function renderAuthorPublicProfile() {
  const target = document.getElementById("authorPublicCard");
  if (!target) return;
  const author = getAuthorProfile();
  const githubLine = author.github ? `<p><strong>Perfil:</strong> ${author.github}</p>` : "";
  target.innerHTML = `
    <p><strong>Autor:</strong> ${author.nombre}</p>
    <p><strong>Rol:</strong> ${author.rol}</p>
    <p><strong>Email:</strong> ${author.email}</p>
    ${githubLine}
    <p>${author.descripcion}</p>
  `;
}

async function loadGeminiKeyFromEnv() {
  const envPaths = ["./.env", "/.env"];
  for (const envPath of envPaths) {
    try {
      const response = await fetch(envPath, { cache: "no-store" });
      if (!response.ok) continue;
      const envText = await response.text();
      const match = envText.match(/^\s*GEMINI_API_KEY\s*=\s*(.+)\s*$/m);
      if (!match) continue;
      const value = match[1].trim().replace(/^["']|["']$/g, "");
      if (value) return value;
    } catch (_error) {
      // Ignore fetch/parse errors and try the next path.
    }
  }
  return "";
}

async function setupChatbot() {
  const chatbot = document.getElementById("chatbot");
  const toggleBtn = document.getElementById("chatbotToggle");
  const closeBtn = document.getElementById("chatbotClose");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const messages = document.getElementById("chatMessages");
  const CHATBOT_KEY_STORAGE = "sportzone_gemini_key_v1";

  function openChatbot() {
    chatbot.classList.remove("chatbot-hidden");
    toggleBtn.classList.add("chatbot-toggle-hidden");
    chatbot.setAttribute("aria-hidden", "false");
    toggleBtn.setAttribute("aria-expanded", "true");
    setTimeout(() => input.focus(), 60);
  }

  function closeChatbot() {
    chatbot.classList.add("chatbot-hidden");
    toggleBtn.classList.remove("chatbot-toggle-hidden");
    chatbot.setAttribute("aria-hidden", "true");
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  toggleBtn.addEventListener("click", () => {
    const isHidden = chatbot.classList.contains("chatbot-hidden");
    if (isHidden) openChatbot();
    else closeChatbot();
  });
  closeBtn.addEventListener("click", closeChatbot);

  const envKey = await loadGeminiKeyFromEnv();
  if (envKey) {
    localStorage.setItem(CHATBOT_KEY_STORAGE, envKey);
  }
  const storedKey = localStorage.getItem(CHATBOT_KEY_STORAGE) || "";

  function pushMessage(author, text) {
    const bubble = document.createElement("p");
    bubble.textContent = `${author}: ${text}`;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message) return;
    pushMessage("Tú", message);
    input.value = "";
    try {
      const context = `
Tienda: SportZone Pro
Categorias: ${getCategories().join(", ")}
Productos activos: ${getProducts().filter((item) => item.estado === "activo").length}
Horario: Lunes a Sábado, 8:00 am a 7:00 pm
Politicas: Envíos nacionales y devoluciones dentro de 10 días.
      `.trim();
      const reply = await askGemini({
        message,
        apiKey: storedKey || localStorage.getItem(CHATBOT_KEY_STORAGE) || "",
        context,
        products: getProducts()
      });
      pushMessage("Asistente", reply);
    } catch (error) {
      pushMessage("Asistente", "Ocurrió un error al procesar tu solicitud.");
      console.error("Gemini request failed:", error?.message || "unknown error");
    }
  });
}

async function init() {
  await bootstrapProducts();
  renderCategories();
  renderProducts();
  setupProductDetails();
  setupContactForm();
  renderAuthorPublicProfile();
  await setupChatbot();
  categoryFilter.addEventListener("change", renderProducts);
  searchInput.addEventListener("input", renderProducts);
}

init();
