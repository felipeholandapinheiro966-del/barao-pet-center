
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const ADMIN_EMAIL = "nfepetbarao@gmail.com";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);

let products = [];
let currentImage = "";
let selectedFile = null;
let removeImage = false;

function showMessage(id, text, success = false) {
  $(id).textContent = text;
  $(id).style.color = success ? "#247443" : "#a32119";
}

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

function authorized(user) {
  return user &&
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

async function checkSession() {
  const { data } = await supabase.auth.getSession();

  if (data.session && authorized(data.session.user)) {
    openDashboard();
  } else if (data.session) {
    await supabase.auth.signOut();
    showMessage("login-message", "E-mail sem autorização para administrar.");
  }
}

function openDashboard() {
  $("login-view").hidden = true;
  $("dashboard").hidden = false;
  loadProducts();
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  showMessage("login-message", "Verificando acesso...", true);

  const email = $("email").value.trim();
  const password = $("password").value;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage("login-message", "E-mail ou senha incorretos.");
    return;
  }

  if (!authorized(data.user)) {
    await supabase.auth.signOut();
    showMessage("login-message", "Este e-mail não está autorizado.");
    return;
  }

  openDashboard();
});

$("logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  $("dashboard").hidden = true;
  $("login-view").hidden = false;
  $("login-form").reset();
});

async function loadProducts() {
  $("products-list").innerHTML = "<p>Carregando produtos...</p>";

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("name");

  if (error) {
    $("products-list").textContent = "Erro ao carregar: " + error.message;
    return;
  }

  products = data || [];
  renderProducts();
}

function renderProducts() {
  const search = $("search").value.trim().toLowerCase();

  const filtered = products.filter(product =>
    `${product.name} ${product.barcode || ""} ${product.brand || ""}`
      .toLowerCase()
      .includes(search)
  );

  $("count").textContent = `${filtered.length} produto(s) encontrado(s).`;

  if (!filtered.length) {
    $("products-list").innerHTML = "<p>Nenhum produto encontrado.</p>";
    return;
  }

  $("products-list").innerHTML = filtered.map(product => `
    <article class="product">
      <div class="product-info">
        ${
          product.image_url
            ? `<img src="${safe(product.image_url)}" alt="">`
            : `<div class="product-placeholder">Sem foto</div>`
        }
        <div>
          <div class="product-name">${safe(product.name)}</div>
          <div class="product-details">
            ${safe(product.category || "Sem categoria")} · ${money(product.price)}
            ${product.active ? "" : " · OCULTO"}
          </div>
        </div>
      </div>

      <div class="product-actions">
        <button class="edit-button" data-edit="${safe(product.id)}">Editar</button>
        <button class="delete-button" data-delete="${safe(product.id)}">Excluir</button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const product = products.find(p => String(p.id) === button.dataset.edit);
      openEditor(product);
    });
  });

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => deleteProduct(button.dataset.delete));
  });
}

$("search").addEventListener("input", renderProducts);

function resetEditor() {
  $("product-form").reset();
  $("product-id").value = "";
  $("editor-title").textContent = "Novo produto";
  $("active").checked = true;

  currentImage = "";
  selectedFile = null;
  removeImage = false;

  $("image-file").value = "";
  $("preview").src = "";
  $("preview").hidden = true;
  $("no-photo").hidden = false;
  $("form-message").textContent = "";
}

function openEditor(product = null) {
  resetEditor();

  if (product) {
    $("editor-title").textContent = "Editar produto";
    $("product-id").value = product.id;
    $("name").value = product.name || "";
    $("brand").value = product.brand || "";
    $("category").value = product.category || "";
    $("barcode").value = product.barcode || "";
    $("weight").value = product.weight || "";
    $("price").value = product.price ?? "";
    $("promo").value = product.promotional_price ?? "";
    $("description").value = product.description || "";
    $("active").checked = !!product.active;

    currentImage = product.image_url || "";

    if (currentImage) {
      $("preview").src = currentImage;
      $("preview").hidden = false;
      $("no-photo").hidden = true;
    }
  }

  $("editor").hidden = false;
  $("editor").scrollIntoView({ behavior: "smooth" });
}

$("new-product").addEventListener("click", () => openEditor());

$("cancel").addEventListener("click", () => {
  $("editor").hidden = true;
});

$("image-file").addEventListener("change", event => {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showMessage("form-message", "Selecione um arquivo de imagem.");
    event.target.value = "";
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    showMessage("form-message", "A imagem deve ter no máximo 8 MB.");
    event.target.value = "";
    return;
  }

  selectedFile = file;
  removeImage = false;

  $("preview").src = URL.createObjectURL(file);
  $("preview").hidden = false;
  $("no-photo").hidden = true;
});

$("remove-photo").addEventListener("click", () => {
  selectedFile = null;
  currentImage = "";
  removeImage = true;

  $("image-file").value = "";
  $("preview").src = "";
  $("preview").hidden = true;
  $("no-photo").hidden = false;
});

async function uploadImage(file) {
  const extension = (file.name.split(".").pop() || "jpg")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const path = `products/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  return data.publicUrl;
}

$("product-form").addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("save");
  button.disabled = true;
  button.textContent = "Salvando...";

  try {
    let imageUrl = currentImage;

    if (selectedFile) {
      imageUrl = await uploadImage(selectedFile);
    }

    if (removeImage) {
      imageUrl = null;
    }

    const payload = {
      name: $("name").value.trim(),
      brand: $("brand").value.trim() || null,
      category: $("category").value.trim() || null,
      barcode: $("barcode").value.trim() || null,
      weight: $("weight").value.trim() || null,
      price: Number($("price").value),
      promotional_price: $("promo").value
        ? Number($("promo").value)
        : null,
      description: $("description").value.trim() || null,
      image_url: imageUrl,
      active: $("active").checked
    };

    const id = $("product-id").value;

    const result = id
      ? await supabase.from("products").update(payload).eq("id", id)
      : await supabase.from("products").insert(payload);

    if (result.error) throw result.error;

    showMessage("form-message", "Produto salvo com sucesso!", true);
    await loadProducts();

    setTimeout(() => {
      $("editor").hidden = true;
    }, 800);

  } catch (error) {
    showMessage("form-message", "Erro ao salvar: " + error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Salvar produto";
  }
});

async function deleteProduct(id) {
  const product = products.find(p => String(p.id) === String(id));

  if (!product) return;

  if (!confirm(`Deseja excluir "${product.name}"?`)) return;

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }

  await loadProducts();
}

checkSession();
