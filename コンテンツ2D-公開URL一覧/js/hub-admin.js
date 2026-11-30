import {
  CATEGORIES,
  WBGT_SITE_BY_PREF,
  WBGT_SITE_LABEL,
  areasByRegion,
  areasFor,
  getCategory,
  getContent,
  resolveArea
} from "./catalog.js";

const $ = (id) => document.getElementById(id);

const state = {
  categoryId: "amedas",
  contentId: "amedas_temp",
  areaSlug: "tokyo"
};

function currentCategory() {
  return getCategory(state.categoryId);
}

function currentContent() {
  return getContent(currentCategory(), state.contentId);
}

function currentArea() {
  return resolveArea(currentCategory(), state.contentId, state.areaSlug);
}

function publicUrl() {
  return currentCategory().buildUrl(currentArea().slug, currentContent().id);
}

function ensureArea() {
  const areas = areasFor(currentCategory(), currentContent().id);
  if (!areas.some((item) => item.slug === state.areaSlug)) {
    state.areaSlug = areas[0]?.slug || "tokyo";
  }
}

function renderCategoryNav() {
  const category = currentCategory();
  $("category-nav").innerHTML = CATEGORIES.map((item) => `
    <button type="button" class="side-link${item.id === category.id ? " is-active" : ""}" data-category="${item.id}">${item.name}</button>
  `).join("");
  $("main-title").textContent = category.name;
}

function renderContentNav() {
  const category = currentCategory();
  const content = currentContent();
  $("content-nav").innerHTML = category.contents.map((item) => `
    <button type="button" class="side-link${item.id === content.id ? " is-active" : ""}" data-content="${item.id}">${item.name}</button>
  `).join("");
}

function renderSideArea() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const groups = areasByRegion(areasFor(category, content.id));
  $("side-area").innerHTML = groups.map((group) => `
    <div class="side-area-group">
      <div class="side-area-label">${group.name}</div>
      <div class="side-area-links">
        ${group.areas.map((item) => `
          <button type="button" class="side-chip${item.slug === area.slug ? " is-active" : ""}" data-area="${item.slug}">${item.name}</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function renderCrumb() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  $("area-crumb").innerHTML = `
    <span class="crumb-place">${category.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${content.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-chip is-active">${area.name}</span>
  `;
}

function renderNote() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  let extra = "";
  if (category.id === "wbgt") {
    const siteId = WBGT_SITE_BY_PREF[area.slug] || "tokyo";
    extra = `会場: ${WBGT_SITE_LABEL[siteId] || siteId}`;
  } else if (category.id === "disaster" && content.id === "typhoon") {
    extra = "台風は全国表示のみ";
  } else if (category.id === "kikikuru") {
    extra = "土砂→浸水→洪水を自動切替";
  }
  $("place-note").textContent = extra
    ? `${area.name}｜${content.name}｜${extra}`
    : `${area.name}｜${content.name}｜${category.folder}`;
  $("jma-label").textContent = category.jma;
}

function renderUrl() {
  const url = publicUrl();
  $("public-url").textContent = url;
  $("public-url").title = url;
}

function renderPreview() {
  const url = publicUrl();
  const frame = $("preview-frame");
  if (frame.dataset.src !== url) {
    frame.dataset.src = url;
    frame.src = url;
  }
}

function syncBrowserUrl() {
  const params = new URLSearchParams();
  params.set("category", state.categoryId);
  params.set("content", state.contentId);
  params.set("area", state.areaSlug);
  const next = `${location.pathname}?${params.toString()}`;
  if (`${location.pathname}${location.search}` !== next) {
    history.replaceState(null, "", next);
  }
}

function renderAll() {
  ensureArea();
  renderCategoryNav();
  renderContentNav();
  renderSideArea();
  renderCrumb();
  renderNote();
  renderUrl();
  renderPreview();
  syncBrowserUrl();
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => {
    el.hidden = true;
  }, 1600);
}

function readUrlState() {
  const params = new URLSearchParams(location.search);
  const category = getCategory(params.get("category") || state.categoryId);
  state.categoryId = category.id;
  state.contentId = getContent(category, params.get("content") || category.contents[0].id).id;
  state.areaSlug = resolveArea(category, state.contentId, params.get("area") || state.areaSlug).slug;
}

function selectCategory(id) {
  const category = getCategory(id);
  state.categoryId = category.id;
  state.contentId = category.contents[0].id;
  state.areaSlug = areasFor(category, state.contentId)[0]?.slug || "tokyo";
  renderAll();
}

function selectContent(id) {
  state.contentId = getContent(currentCategory(), id).id;
  state.areaSlug = resolveArea(currentCategory(), state.contentId, state.areaSlug).slug;
  renderAll();
}

function selectArea(slug) {
  state.areaSlug = resolveArea(currentCategory(), state.contentId, slug).slug;
  renderAll();
}

$("category-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-category]");
  if (btn) selectCategory(btn.dataset.category);
});

$("content-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-content]");
  if (btn) selectContent(btn.dataset.content);
});

$("side-area").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-area]");
  if (btn) selectArea(btn.dataset.area);
});

$("btn-copy-url").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(publicUrl());
    toast("URLをコピーしました");
  } catch {
    toast("コピーに失敗しました");
  }
});

$("btn-open").addEventListener("click", () => {
  window.open(publicUrl(), "_blank", "noopener");
});

$("btn-native-admin").addEventListener("click", () => {
  window.open(currentCategory().admin, "_blank", "noopener");
});

readUrlState();
renderAll();
