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

function fillSelect(el, items, getValue, getLabel, selected) {
  el.innerHTML = items.map((item) => {
    const value = getValue(item);
    return `<option value="${value}" ${value === selected ? "selected" : ""}>${getLabel(item)}</option>`;
  }).join("");
}

function renderCategoryNav() {
  const category = currentCategory();
  $("category-nav").innerHTML = CATEGORIES.map((item) => `
    <button type="button" class="side-link${item.id === category.id ? " is-active" : ""}" data-category="${item.id}">${item.name}</button>
  `).join("");
  if ($("main-title")) $("main-title").textContent = category.name;
}

function syncSelects() {
  const category = currentCategory();
  fillSelect($("category-select"), CATEGORIES, (c) => c.id, (c) => c.name, category.id);
  fillSelect($("content-select"), category.contents, (c) => c.id, (c) => c.name, currentContent().id);
  const areas = areasFor(category, currentContent().id);
  if (!areas.some((item) => item.slug === state.areaSlug)) {
    state.areaSlug = areas[0]?.slug || "tokyo";
  }
  fillSelect($("area-select"), areas, (a) => a.slug, (a) => a.name, currentArea().slug);
  renderCategoryNav();
}

function renderCrumb() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  $("area-crumb").innerHTML = `
    <span class="crumb-place">${content.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-chip is-active">${area.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${category.name}</span>
  `;
}

function renderBoard() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const groups = areasByRegion(areasFor(category, content.id));

  const contentRow = `
    <div class="area-row is-content">
      <div class="area-region">コンテンツ</div>
      <div class="area-links">
        ${category.contents.map((item) => `
          <button type="button" class="content-link${item.id === content.id ? " is-active" : ""}" data-content="${item.id}">${item.name}</button>
        `).join("")}
      </div>
    </div>
  `;

  const areaRows = groups.map((group) => `
    <div class="area-row">
      <div class="area-region">${group.name}</div>
      <div class="area-links">
        ${group.areas.map((item) => `
          <button type="button" class="area-link${item.slug === area.slug ? " is-active" : ""}" data-area="${item.slug}">${item.name}</button>
        `).join("")}
      </div>
    </div>
  `).join("");

  $("area-board").innerHTML = `${contentRow}${areaRows}`;
}

function renderNote() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  let extra = "";
  if (category.id === "wbgt") {
    const siteId = WBGT_SITE_BY_PREF[area.slug] || "tokyo";
    extra = `会場: ${WBGT_SITE_LABEL[siteId] || siteId}（site_id=${siteId}）`;
  } else if (category.id === "disaster" && content.id === "typhoon") {
    extra = "台風情報は全国表示のみです（prefecture=national）";
  } else if (category.id === "kikikuru") {
    extra = "土砂→浸水→洪水を自動切替";
  } else if (category.id === "amedas") {
    extra = "地点の細指定は各管理画面の市町村一覧を使います";
  }
  $("place-note").innerHTML = `
    <div><strong>${category.name}</strong> / ${content.name}</div>
    <div>地域: ${area.name}</div>
    <div>フォルダ: ${category.folder}</div>
    ${extra ? `<div>${extra}</div>` : ""}
  `;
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
  syncSelects();
  renderCrumb();
  renderBoard();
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

$("category-select").addEventListener("change", () => selectCategory($("category-select").value));
$("content-select").addEventListener("change", () => selectContent($("content-select").value));
$("area-select").addEventListener("change", () => selectArea($("area-select").value));

$("category-nav").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-category]");
  if (!btn) return;
  selectCategory(btn.dataset.category);
});

$("area-board").addEventListener("click", (event) => {
  const contentBtn = event.target.closest("[data-content]");
  if (contentBtn) {
    selectContent(contentBtn.dataset.content);
    return;
  }
  const areaBtn = event.target.closest("[data-area]");
  if (areaBtn) selectArea(areaBtn.dataset.area);
});

$("btn-copy-url").addEventListener("click", async () => {
  const url = publicUrl();
  try {
    await navigator.clipboard.writeText(url);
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
