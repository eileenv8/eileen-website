import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONTENT_PATH = path.join(ROOT, "content/home.md");
const TEMPLATE_PATH = path.join(ROOT, "templates/index.html");
const OUTPUT_PATH = path.join(ROOT, "index.html");

const DEFAULTS = {
  name: "Eileen Jubilee",
  page_title: "Eileen Jubilee — strategy, story, and operations",
  meta_description:
    "Eileen Jubilee helps small organizations operate, get clear, and tell their story. Jubilee Studio, San Francisco.",
  og_description:
    "Strategy, story, and operations for small organizations. Jubilee Studio, San Francisco.",
  role: "Strategy, story, and operations",
  lede: "I help small organizations operate, get clear, & tell their story.",
  location: "San Francisco",
  hero_cta: "Get in touch",
  about_eyebrow: "About",
  about_image: "images/eileen-garden.jpg",
  about_image_alt: "",
  about_image_width: "1024",
  about_image_height: "884",
  work_eyebrow: "Work with me",
  contact_eyebrow: "Contact",
  contact_heading: "Say hello.",
  contact_email: "eileen@jubil.ee",
  linkedin_url: "",
  github_url: "",
  footer: "© 2026 Eileen Jubilee",
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;");
}

function formatFormatting(escapedText) {
  return escapedText
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function renderInline(markdown) {
  const linkRe = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let result = "";
  let lastIdx = 0;
  let match;

  while ((match = linkRe.exec(markdown)) !== null) {
    if (match.index > lastIdx) {
      result += formatFormatting(
        escapeHtml(markdown.slice(lastIdx, match.index))
      );
    }
    const label = formatFormatting(escapeHtml(match[1]));
    const href = match[2];
    const isExternal = /^https?:\/\//i.test(href);
    result += isExternal
      ? `<a href="${escapeAttr(href)}" target="_blank" rel="noreferrer">${label}</a>`
      : `<a href="${escapeAttr(href)}">${label}</a>`;
    lastIdx = linkRe.lastIndex;
  }

  if (lastIdx < markdown.length) {
    result += formatFormatting(escapeHtml(markdown.slice(lastIdx)));
  }

  return result;
}

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { meta: { ...DEFAULTS }, body: normalized };
  }

  const meta = { ...DEFAULTS };
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    meta[kv[1]] = value;
  }

  return { meta, body: match[2] };
}

function splitParagraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n+/g, " ").trim())
    .filter(Boolean);
}

function splitSections(markdown) {
  const cleaned = markdown
    .replace(/\n*\x60{3}dataviewjs\b[\s\S]*?\n\x60{3}[ \t]*\n*/g, "\n\n")
    .trim();
  const sections = [];
  let heading = null;
  let buffer = [];

  for (const line of cleaned.split("\n")) {
    const match = line.match(/^##\s+(.+?)\s*$/);
    if (match) {
      if (heading !== null) {
        sections.push({ heading, body: buffer.join("\n").trim() });
      }
      heading = match[1].trim();
      buffer = [];
    } else if (heading !== null) {
      buffer.push(line);
    }
  }

  if (heading !== null) {
    sections.push({ heading, body: buffer.join("\n").trim() });
  }

  return sections;
}

function splitSubsections(sectionBody) {
  const subsections = [];
  let heading = null;
  let buffer = [];

  for (const line of sectionBody.split("\n")) {
    const match = line.match(/^###\s+(.+?)\s*$/);
    if (match) {
      if (heading !== null) {
        subsections.push({ heading, body: buffer.join("\n").trim() });
      }
      heading = match[1].trim();
      buffer = [];
    } else if (heading !== null) {
      buffer.push(line);
    }
  }

  if (heading !== null) {
    subsections.push({ heading, body: buffer.join("\n").trim() });
  }

  return subsections;
}

function renderAboutProse(sectionBody) {
  const lines = sectionBody.split("\n");
  const blocks = [];
  const rest = [];

  for (const line of lines) {
    const headingMatch = line.match(/^###\s+(.+?)\s*$/);
    if (headingMatch && blocks.length === 0 && rest.length === 0) {
      blocks.push(`      <h2>${renderInline(headingMatch[1].trim())}</h2>`);
    } else {
      rest.push(line);
    }
  }

  for (const para of splitParagraphs(rest.join("\n"))) {
    blocks.push(`      <p>${renderInline(para)}</p>`);
  }

  return blocks.join("\n");
}

function renderWorkSection(sectionBody) {
  const subsections = splitSubsections(sectionBody);
  const sprintItemsHtml = [];
  const notesParagraphs = [];

  for (const sub of subsections) {
    if (/^notes$/i.test(sub.heading)) {
      for (const para of splitParagraphs(sub.body)) {
        notesParagraphs.push(`      <p>${renderInline(para)}</p>`);
      }
      continue;
    }

    const lines = sub.body.split("\n");
    const terms = [];
    const bodyLines = [];
    let collectingTerms = true;

    for (const line of lines) {
      const trimmed = line.trim();
      if (collectingTerms && trimmed === "") {
        continue;
      }
      const termMatch = trimmed.match(/^-\s*([^:]+):\s*(.+)$/);
      if (collectingTerms && termMatch) {
        terms.push({
          key: termMatch[1].trim(),
          value: termMatch[2].trim(),
        });
      } else {
        collectingTerms = false;
        bodyLines.push(line);
      }
    }

    const paragraphs = splitParagraphs(bodyLines.join("\n"));
    const bodyHtml = paragraphs
      .map((para, index) => {
        const cls =
          index > 0 && para.trim().startsWith("**")
            ? ' class="sprint__addon"'
            : "";
        return `          <p${cls}>${renderInline(para)}</p>`;
      })
      .join("\n");

    const termsHtml = terms
      .map(({ key, value }) => {
        const isPrice =
          value.includes("$") || /^(starting|price|rate|cost)/i.test(key);
        const dd = isPrice
          ? `<dd class="sprint__price">${renderInline(value)}</dd>`
          : `<dd>${renderInline(value)}</dd>`;
        return `          <div><dt>${renderInline(key)}</dt>${dd}</div>`;
      })
      .join("\n");

    const itemLines = [
      `      <li class="sprint">`,
      `        <div class="sprint__body">`,
      `          <h3>${renderInline(sub.heading)}</h3>`,
    ];
    if (bodyHtml) {
      itemLines.push(bodyHtml);
    }
    itemLines.push(`        </div>`);
    if (termsHtml) {
      itemLines.push(`        <dl class="sprint__terms">`);
      itemLines.push(termsHtml);
      itemLines.push(`        </dl>`);
    }
    itemLines.push(`      </li>`);

    sprintItemsHtml.push(itemLines.join("\n"));
  }

  return {
    sprintsHtml: sprintItemsHtml.join("\n\n"),
    notesHtml: notesParagraphs.join("\n"),
  };
}

function build() {
  const rawContent = fs.readFileSync(CONTENT_PATH, "utf8");
  const template = fs.readFileSync(TEMPLATE_PATH, "utf8");
  const { meta, body } = parseFrontmatter(rawContent);
  const sections = splitSections(body);

  const aboutSection = sections.find((s) => /^about$/i.test(s.heading));
  const workSection = sections.find((s) =>
    /^(work|work with me|offerings)$/i.test(s.heading)
  );
  const contactSection = sections.find((s) => /^contact$/i.test(s.heading));

  const aboutProseHtml = aboutSection ? renderAboutProse(aboutSection.body) : "";
  const aboutImageHtml = meta.about_image
    ? [
        ``,
        `    <figure class="about__image">`,
        `      <img src="${escapeAttr(meta.about_image)}" alt="${escapeAttr(
          meta.about_image_alt
        )}" width="${escapeAttr(meta.about_image_width)}" height="${escapeAttr(
          meta.about_image_height
        )}" loading="lazy">`,
        `    </figure>`,
      ].join("\n")
    : "";

  const { sprintsHtml, notesHtml } = workSection
    ? renderWorkSection(workSection.body)
    : { sprintsHtml: "", notesHtml: "" };

  const contactExtraHtml = contactSection
    ? splitParagraphs(contactSection.body)
        .map((p) => `    <p>${renderInline(p)}</p>\n`)
        .join("")
    : "";

  const elsewhereItems = [];
  if (meta.linkedin_url) {
    elsewhereItems.push(
      `      <li><a href="${escapeAttr(meta.linkedin_url)}">LinkedIn</a></li>`
    );
  }
  if (meta.github_url) {
    elsewhereItems.push(
      `      <li><a href="${escapeAttr(meta.github_url)}">GitHub</a></li>`
    );
  }

  const replacements = {
    "{{PAGE_TITLE}}": escapeHtml(meta.page_title),
    "{{META_DESCRIPTION}}": escapeAttr(meta.meta_description),
    "{{AUTHOR_NAME}}": escapeAttr(meta.name),
    "{{OG_TITLE}}": escapeAttr(meta.name),
    "{{OG_DESCRIPTION}}": escapeAttr(meta.og_description),
    "{{NAV_NAME}}": escapeHtml(meta.name),
    "{{HERO_NAME}}": escapeHtml(meta.name),
    "{{HERO_ROLE}}": renderInline(meta.role),
    "{{HERO_LEDE}}": renderInline(meta.lede),
    "{{HERO_LOCATION}}": escapeHtml(meta.location),
    "{{HERO_CTA}}": escapeHtml(meta.hero_cta),
    "{{ABOUT_EYEBROW}}": escapeHtml(meta.about_eyebrow),
    "{{ABOUT_PROSE_HTML}}": aboutProseHtml,
    "{{ABOUT_IMAGE_HTML}}": aboutImageHtml,
    "{{WORK_EYEBROW}}": escapeHtml(meta.work_eyebrow),
    "{{WORK_SPRINTS_HTML}}": sprintsHtml,
    "{{WORK_NOTES_HTML}}": notesHtml,
    "{{CONTACT_EYEBROW}}": escapeHtml(meta.contact_eyebrow),
    "{{CONTACT_HEADING}}": renderInline(meta.contact_heading),
    "{{CONTACT_EXTRA_HTML}}": contactExtraHtml,
    "{{CONTACT_EMAIL_ATTR}}": escapeAttr(meta.contact_email),
    "{{CONTACT_EMAIL}}": escapeHtml(meta.contact_email),
    "{{CONTACT_ELSEWHERE_HTML}}": elsewhereItems.join("\n"),
    "{{FOOTER_TEXT}}": escapeHtml(meta.footer),
  };

  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.replaceAll(token, () => value);
  }

  const unresolved = html.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (unresolved) {
    throw new Error(`Unresolved template placeholders: ${unresolved.join(", ")}`);
  }

  fs.writeFileSync(OUTPUT_PATH, html, "utf8");
  console.log("Built index.html from content/home.md");
}

build();
