"use strict";

const JSON_FILE = "./PrivacyPolicy.json";

function fillTemplate(value, data) {
    return String(value ?? "").replace(/\{\{(\w+)\}\}/g, (_, key) => {
        return data[key] === undefined || data[key] === null
            ? ""
            : String(data[key]);
    });
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

function validateData(data) {
    if (!data || typeof data !== "object") {
        throw new Error("Invalid privacy policy JSON data.");
    }

    if (!Array.isArray(data.introduction) ||
        !Array.isArray(data.policyInformation) ||
        !Array.isArray(data.sections)) {
        throw new Error("The JSON file is missing a required array.");
    }

    return data;
}

async function loadPolicyData() {
    const response = await fetch(JSON_FILE, { cache: "no-store" });

    if (!response.ok) {
        throw new Error(`Unable to load PrivacyPolicy.json. HTTP ${response.status}`);
    }

    return validateData(await response.json());
}

function createTextElement(tag, content) {
    const element = document.createElement(tag);
    element.textContent = content;
    return element;
}

function renderIntroduction(data) {
    const container = document.getElementById("policy-introduction");
    container.replaceChildren();

    data.introduction.forEach(paragraph => {
        container.appendChild(
            createTextElement("p", fillTemplate(paragraph, data))
        );
    });
}

function renderPolicyInformation(data) {
    const container = document.getElementById("policy-information");
    container.replaceChildren();

    data.policyInformation.forEach(item => {
        const p = document.createElement("p");
        p.appendChild(createTextElement("strong", `${item.label}:`));
        p.appendChild(document.createTextNode(
            ` ${item.format === "date"
                ? formatDate(fillTemplate(item.value, data))
                : fillTemplate(item.value, data)}`
        ));
        container.appendChild(p);
    });
}

function renderParagraph(content, data) {
    return createTextElement("p", fillTemplate(content.text, data));
}

function renderList(content, data) {
    const ul = document.createElement("ul");

    content.items.forEach(item => {
        const li = document.createElement("li");

        if (item.label) {
            li.appendChild(createTextElement(
                "strong",
                fillTemplate(item.label, data)
            ));
            li.appendChild(document.createTextNode(
                ` ${fillTemplate(item.text, data)}`
            ));
        } else {
            li.textContent = fillTemplate(item.text, data);
        }

        ul.appendChild(li);
    });

    return ul;
}

function renderTable(content, data) {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrapper";

    const table = document.createElement("table");
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    content.headers.forEach(header => {
        headerRow.appendChild(createTextElement(
            "th",
            fillTemplate(header, data)
        ));
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    content.rows.forEach(row => {
        const tr = document.createElement("tr");

        row.forEach(cell => {
            tr.appendChild(createTextElement(
                "td",
                fillTemplate(cell, data)
            ));
        });

        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrapper.appendChild(table);
    return wrapper;
}

function renderSections(data) {
    const container = document.getElementById("policy-sections");
    container.replaceChildren();

    data.sections.forEach((section, index) => {
        const sectionElement = document.createElement("section");
        sectionElement.className = "policy-section";

        sectionElement.appendChild(createTextElement(
            "h2",
            `${index + 1}. ${fillTemplate(section.title, data)}`
        ));

        section.content.forEach(content => {
            let element;

            if (content.type === "paragraph") {
                element = renderParagraph(content, data);
            } else if (content.type === "list") {
                element = renderList(content, data);
            } else if (content.type === "table") {
                element = renderTable(content, data);
            } else {
                console.warn("Unsupported policy content type:", content.type);
                return;
            }

            sectionElement.appendChild(element);
        });

        container.appendChild(sectionElement);
    });
}

function renderFooter(data) {
    document.getElementById("footer-app-name").textContent = data.appName;
    document.getElementById("footer-category").textContent = ` – ${data.category}`;

    document.getElementById("footer-policy-information").textContent = [
        data.footer.policyName,
        `Version ${data.version}`,
        formatDate(data.effectiveDate)
    ].join(" | ");

    document.getElementById("footer-copyright").textContent =
        `© ${new Date().getFullYear()} ${data.appName}. ${data.footer.rightsText}`;
}

function renderDocument(data) {
    document.title = fillTemplate(data.pageTitle, data);
    document.getElementById("meta-description").setAttribute(
        "content",
        fillTemplate(data.metaDescription, data)
    );

    document.getElementById("header-app-name").textContent = data.appName;
    document.getElementById("header-category").textContent = data.category;
    document.getElementById("policy-title").textContent = data.policyTitle;

    renderIntroduction(data);
    renderPolicyInformation(data);
    renderSections(data);
    renderFooter(data);
}

async function initializePolicy() {
    try {
        const data = await loadPolicyData();
        renderDocument(data);
    } catch (error) {
        console.error("Privacy Policy loading error:", error);

        const container = document.getElementById("policy-sections");
        const message = document.createElement("div");
        message.className = "load-error";
        message.textContent =
            "The Privacy Policy could not be loaded. Please try again later.";
        container.replaceChildren(message);
    }
}

initializePolicy();
