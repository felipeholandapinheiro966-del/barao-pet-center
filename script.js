
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const WHATSAPP = "5511945556065";

const grid = document.getElementById("product-grid");
const searchInput = document.getElementById("product-search");
const categoryCards = document.querySelectorAll(".category-card");

const yearElement = document.getElementById("currentYear");
if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

let products = [];
let selectedCategory = "Todas";

function money(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function renderProducts() {
    const search = searchInput.value.trim().toLowerCase();

    const filtered = products.filter(product => {
        const matchesCategory =
            selectedCategory === "Todas" ||
            product.category === selectedCategory;

        const matchesSearch =
            `${product.name} ${product.brand || ""} ${product.barcode || ""}`
                .toLowerCase()
                .includes(search);

        return matchesCategory && matchesSearch;
    });

    if (!filtered.length) {
        grid.innerHTML = `
            <div class="empty-state">
                Nenhum produto encontrado.<br>
                Tente outra busca ou categoria.
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map(product => {
        const price = Number(product.price || 0);
        const promo = Number(product.promotional_price || 0);
        const hasPromo = promo > 0 && promo < price;
        const finalPrice = hasPromo ? promo : price;

        const message = encodeURIComponent(
            `Olá! Tenho interesse no produto ${product.name}. Valor: ${money(finalPrice)}. Poderia me ajudar?`
        );

        return `
            <article class="product-card">
                <div class="product-image">
                    ${
                        product.image_url
                            ? `<img src="${safe(product.image_url)}" alt="${safe(product.name)}" loading="lazy">`
                            : `<span class="product-placeholder">🐾</span>`
                    }
                </div>

                <div class="product-info">
                    <span class="product-brand">${safe(product.brand || "Barão Pet Center")}</span>
                    <h3>${safe(product.name)}</h3>
                    <span class="product-weight">${safe(product.weight || "")}</span>

                    <div class="product-price">
                        ${hasPromo ? `<span class="old-price">${money(price)}</span>` : ""}
                        <span class="current-price">${money(finalPrice)}</span>
                    </div>

                    <a
                        class="buy-button"
                        href="https://wa.me/${WHATSAPP}?text=${message}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Consultar pelo WhatsApp ↗
                    </a>
                </div>
            </article>
        `;
    }).join("");
}

function showError(message) {
    grid.innerHTML = `<div class="error-state">${safe(message)}</div>`;
}

async function loadProducts() {
    try {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
            throw new Error("URL ou chave do Supabase não configurada.");
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("active", true)
            .order("name");

        if (error) throw error;

        products = data || [];
        renderProducts();

    } catch (error) {
        console.error("Erro ao carregar produtos:", error);
        showError("Erro ao carregar os produtos. Verifique a conexão com o catálogo.");
    }
}

categoryCards.forEach(card => {
    card.addEventListener("click", () => {
        selectedCategory = card.dataset.category;

        categoryCards.forEach(item => item.classList.remove("active"));
        card.classList.add("active");

        renderProducts();
    });
});

searchInput.addEventListener("input", renderProducts);

loadProducts();
