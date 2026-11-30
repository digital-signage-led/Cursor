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
import { AMEDAS_PLACES } from "./amedas-places.js";

const $ = (id) => document.getElementById(id);

const state = {
  categoryId: "amedas",
  contentId: "amedas_temp",
  areaSlug: "tokyo",
  placeId: ""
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

function amedasPlaces() {
  const area = currentArea();
  if (area.slug === "japan") {
    return Object.entries(AMEDAS_PLACES).flatMap(([pref, list]) => {
      const hit = list.find((item) => item.def) || list[0];
      return hit ? [{ ...hit, pref }] : [];
    });
  }
  const key = currentContent().id === "amedas_temp"
    ? "hasTemp"
    : currentContent().id === "amedas_precip"
      ? "hasPrecip"
      : "hasWind";
  return (AMEDAS_PLACES[area.slug] || []).filter((item) => item[key] !== false);
}

function placesForCurrent() {
  const category = currentCategory();
  const area = currentArea();
  if (category.id === "amedas") {
    return amedasPlaces().map((item) => ({
      id: item.id,
      label: `${item.name}（${item.id}）`,
      name: item.name
    }));
  }
  if (category.id === "wbgt") {
    const siteId = WBGT_SITE_BY_PREF[area.slug] || "tokyo";
    return [{
      id: siteId,
      label: `${WBGT_SITE_LABEL[siteId] || siteId}（${siteId}）`,
      name: WBGT_SITE_LABEL[siteId] || siteId
    }];
  }
  return [{
    id: area.slug,
    label: area.name,
    name: area.name
  }];
}

function currentPlace() {
  const places = placesForCurrent();
  return places.find((item) => item.id === state.placeId) || places[0] || null;
}

function ensureArea() {
  const areas = areasFor(currentCategory(), currentContent().id);
  if (!areas.some((item) => item.slug === state.areaSlug)) {
    state.areaSlug = areas[0]?.slug || "tokyo";
  }
}

function ensurePlace() {
  const places = placesForCurrent();
  if (!places.some((item) => item.id === state.placeId)) {
    state.placeId = places[0]?.id || "";
  }
}

function publicUrl() {
  const category = currentCategory();
  const place = currentPlace();
  if (category.id === "amedas") {
    return category.buildUrl(currentArea().slug, currentContent().id, {
      pointId: place?.id || ""
    });
  }
  return category.buildUrl(currentArea().slug, currentContent().id);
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

function renderPlaceBoard() {
  const places = placesForCurrent();
  const selected = currentPlace();
  $("place-board").innerHTML = places.map((item) => `
    <button type="button" class="place-chip${item.id === selected?.id ? " is-active" : ""}" data-place="${item.id}">${item.label}</button>
  `).join("");
}

function renderCrumb() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const place = currentPlace();
  $("area-crumb").innerHTML = `
    <span class="crumb-place">${category.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${content.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-place">${area.name}</span>
    <span class="crumb-sep">/</span>
    <span class="crumb-chip is-active">${place?.label || area.name}</span>
  `;
}

function renderNote() {
  const category = currentCategory();
  const content = currentContent();
  const area = currentArea();
  const place = currentPlace();
  $("place-note").textContent = `${area.name}｜${place?.label || place?.name || ""}｜${content.name}`;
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
  if (state.placeId) params.set("place", state.placeId);
  const next = `${location.pathname}?${params.toString()}`;
  if (`${location.pathname}${location.search}` !== next) {
    history.replaceState(null, "", next);
  }
}

function renderAll() {
  ensureArea();
  ensurePlace();
  renderCategoryNav();
  renderContentNav();
  renderSideArea();
  renderPlaceBoard();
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
  state.placeId = params.get("place") || params.get("point") || "";
}

function selectCategory(id) {
  const category = getCategory(id);
  state.categoryId = category.id;
  state.contentId = category.contents[0].id;
  state.areaSlug = areasFor(category, state.contentId)[0]?.slug || "tokyo";
  state.placeId = "";
  renderAll();
}

function selectContent(id) {
  state.contentId = getContent(currentCategory(), id).id;
  state.placeId = "";
  renderAll();
}

function selectArea(slug) {
  state.areaSlug = resolveArea(currentCategory(), state.contentId, slug).slug;
  state.placeId = "";
  renderAll();
}

function selectPlace(id) {
  state.placeId = id;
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

$("place-board").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-place]");
  if (btn) selectPlace(btn.dataset.place);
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
