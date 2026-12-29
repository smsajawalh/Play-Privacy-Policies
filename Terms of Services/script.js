// Keep the JSON file beside index.html, style.css, and script.js.
const LOCAL_JSON_URL = "./Terms&Conditions.json";

// This is the published raw JSON fallback. Update it if you move the JSON file.
const RAW_GITHUB_URL =
  "https://raw.githubusercontent.com/smsajawalh/Play-Privacy-Policies/main/Terms%20of%20Service/Terms%26Conditions.json";

// ===== TEMPLATE HELPERS =====
function fillTemplate(value, data) {
  return String(value ?? "").replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return data[key] === undefined || data[key] === null ? "" : String(data[key]);
  });
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(date);
}

// ===== VALIDATION =====
function validateData(data) {
  if (!data || typeof data !== "object") {
    throw new Error("The JSON root must be an object.");
  }
  if (!Array.isArray(data.sections)) {
    throw new Error('The JSON must contain a "sections" array.');
  }
  if (!Array.isArray(data.introduction)) {
    throw new Error('The JSON must contain an "introduction" array.');
  }
  return data;
}

// ===== FETCH =====
async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load ${url}: HTTP ${response.status}`);
  return response.json();
}

async function loadJsonData() {
  try {
    return validateData(await fetchJson(LOCAL_JSON_URL));
  } catch (localError) {
    console.warn("Local JSON load failed; trying the published fallback.", localError);
    try {
      return validateData(await fetchJson(RAW_GITHUB_URL));
    } catch (fallbackError) {
      throw new Error(
        `Could not load the Terms JSON. Local: ${localError.message}. Fallback: ${fallbackError.message}`
      );
    }
  }
}

// ===== DOM HELPERS =====
function setText(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined && value !== null) {
    el.textContent = String(value);
  }
}

function createElement(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== undefined) el.textContent = textContent;
  return el;
}

// ===== RENDER INTRODUCTION =====
function renderIntroduction(data) {
  const container = document.getElementById("introduction");
  if (!container) return;
  container.replaceChildren();

  data.introduction.forEach((paragraphText) => {
    const p = createElement("p", null, fillTemplate(paragraphText, data));
    container.appendChild(p);
  });
}

// ===== RENDER SECTIONS =====
function renderLegalSections(data) {
  const container = document.getElementById("legal-sections");
  if (!container) return;
  container.replaceChildren();

  data.sections.forEach((section) => {
    const sectionEl = createElement("section", "section");
    if (section.id) sectionEl.id = `section-${section.id}`;

    const heading = createElement("h2", null, fillTemplate(section.heading, data));
    sectionEl.appendChild(heading);

    (section.content || []).forEach((item) => {
      if (item.type === "list") {
        const ul = createElement("ul");
        (item.items || []).forEach((entry) => {
          const li = createElement("li", null, fillTemplate(entry, data));
          ul.appendChild(li);
        });
        sectionEl.appendChild(ul);
      } else {
        const p = createElement("p", null, fillTemplate(item.text, data));
        sectionEl.appendChild(p);
      }
    });

    container.appendChild(sectionEl);
  });
}

// ===== RENDER TABLE OF CONTENTS =====
function renderToc(data) {
  const tocList = document.getElementById("toc-list");
  if (!tocList) return;
  tocList.replaceChildren();

  // Introduction link
  const introLi = createElement("li");
  const introLink = createElement("a", null, "Introduction");
  introLink.href = "#introduction";
  introLi.appendChild(introLink);
  tocList.appendChild(introLi);

  // Section links
  (data.sections || []).forEach((section) => {
    if (!section.heading) return;
    const li = createElement("li");
    const a = createElement("a", null, fillTemplate(section.heading, data));
    a.href = `#section-${section.id || ""}`;
    li.appendChild(a);
    tocList.appendChild(li);
  });
}

// ===== RENDER FOOTER BUTTONS =====
function isSafeExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function renderFooterButtons(data) {
  const container = document.getElementById("footer-links");
  if (!container) return;
  container.replaceChildren();

  (data.footerButtons || []).forEach((buttonData) => {
    const anchor = createElement("a", "footer-btn");
    if (buttonData.id) anchor.classList.add(`btn-${buttonData.id}`);
    anchor.textContent = buttonData.label || "Open link";

    if (buttonData.type === "whatsapp") {
      const phone = String(buttonData.phone || "").replace(/[^\d]/g, "");
      if (!phone) return;
      const message = encodeURIComponent(fillTemplate(buttonData.message, data));
      anchor.href = `https://wa.me/${phone}?text=${message}`;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    } else if (buttonData.type === "email") {
      if (!buttonData.email) return;
      const subject = encodeURIComponent(fillTemplate(buttonData.subject, data));
      anchor.href = `mailto:${buttonData.email}?subject=${subject}`;
    } else if (buttonData.type === "link") {
      if (!isSafeExternalUrl(buttonData.url)) return;
      anchor.href = buttonData.url;
      if (buttonData.newTab) {
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
      }
    } else {
      console.warn("Unsupported footer button type:", buttonData.type);
      return;
    }

    container.appendChild(anchor);
  });
}

// ===== MAIN RENDER =====
function renderDocument(data) {
  const title = data.documentTitle || "Terms of Service";
  document.title = `${title} | ${data.appName || "Applications"}`;

  const meta = document.getElementById("meta-description");
  if (meta && data.metaDescription) meta.content = data.metaDescription;

  setText("document-label", data.documentLabel);
  setText("document-title", title);
  setText("subtitle-prefix", data.subtitlePrefix);
  setText("app-name-subtitle", data.appName);
  setText("app-name-detail", data.appName);
  setText("developer-name", data.developerName);
  setText("effective-date", formatDate(data.effectiveDate));
  setText("update-date", formatDate(data.updateDate));

  renderIntroduction(data);
  renderLegalSections(data);
  renderToc(data);
  renderFooterButtons(data);

  const footer = data.footer || {};
  setText("footer-document-name", footer.documentName || title);
  setText("footer-app-label", footer.appLabel || "Applicable to");
  setText("footer-app-name", data.appName);
  setText("footer-effective-label", footer.effectiveDateLabel || "Effective Date");
  setText("footer-updated-label", footer.updatedDateLabel || "Last Updated");
  setText("footer-effective-date", formatDate(data.effectiveDate));
  setText("footer-update-date", formatDate(data.updateDate));
  setText("footer-developer-name", data.developerName);
  setText("footer-rights-text", footer.rightsText || "All rights reserved.");
  setText("current-year", new Date().getFullYear());
}

// ===== INITIALIZE =====
async function initializeDocument() {
  try {
    const data = await loadJsonData();
    renderDocument(data);
  } catch (error) {
    console.error("Terms of Service could not be initialized:", error);
    const message = createElement("p", "load-error",
      "The Terms of Service could not be loaded. Please refresh the page or try again later."
    );
    const doc = document.getElementById("terms-document");
    if (doc) doc.prepend(message);
  }
}

initializeDocument();
