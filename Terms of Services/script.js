// Keep the JSON file beside index.html, style.css, and script.js.
const LOCAL_JSON_URL = "./Terms&Conditions.json";

// This is the published raw JSON fallback. Update it if you move the JSON file.
const RAW_GITHUB_URL =
  "https://raw.githubusercontent.com/smsajawalh/Play-Privacy-Policies/main/Terms%20of%20Services/Terms%26Conditions.json";

function fillTemplate(value, data) {
  return String(value ?? "").replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return data[key] === undefined || data[key] === null ? "" : String(data[key]);
  });
}

function formatDate(value) {
  if (!value) return "";
  // Accept YYYY-MM-DD and other date strings.
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(date);
}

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

function setText(id, value) {
  const element = document.getElementById(id);
  if (element && value !== undefined && value !== null) {
    element.textContent = String(value);
  }
}

function renderIntroduction(data) {
  const container = document.getElementById("introduction");
  container.replaceChildren();

  data.introduction.forEach((paragraphText) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = fillTemplate(paragraphText, data);
    container.appendChild(paragraph);
  });
}

function renderLegalSections(data) {
  const container = document.getElementById("legal-sections");
  container.replaceChildren();

  data.sections.forEach((section) => {
    const sectionElement = document.createElement("section");
    sectionElement.className = "section";
    if (section.id) sectionElement.id = `section-${section.id}`;

    const heading = document.createElement("h2");
    heading.textContent = fillTemplate(section.heading, data);
    sectionElement.appendChild(heading);

    (section.content || []).forEach((item) => {
      if (item.type === "list") {
        const list = document.createElement("ul");
        (item.items || []).forEach((entry) => {
          const listItem = document.createElement("li");
          listItem.textContent = fillTemplate(entry, data);
          list.appendChild(listItem);
        });
        sectionElement.appendChild(list);
      } else {
        const paragraph = document.createElement("p");
        paragraph.textContent = fillTemplate(item.text, data);
        sectionElement.appendChild(paragraph);
      }
    });

    container.appendChild(sectionElement);
  });
}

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
  container.replaceChildren();

  (data.footerButtons || []).forEach((buttonData) => {
    const anchor = document.createElement("a");
    anchor.className = `footer-btn${buttonData.id ? ` btn-${buttonData.id}` : ""}`;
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

async function initializeDocument() {
  try {
    const data = await loadJsonData();
    renderDocument(data);
  } catch (error) {
    console.error("Terms of Service could not be initialized:", error);
    const message = document.createElement("p");
    message.className = "load-error";
    message.textContent =
      "The Terms of Service could not be loaded. Please refresh the page or try again later.";
    document.getElementById("terms-document").prepend(message);
  }
}

initializeDocument();
