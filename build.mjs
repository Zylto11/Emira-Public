import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  cleanBuildOutputDir,
  getWorkerAssetsDir,
  writeRootConfig,
  writeWorkerConfig,
} from "@cloudflare/build-output-utils";

const root = path.dirname(fileURLToPath(import.meta.url));
const { default: config } = await import("./cloudflare.config.ts");

const DOCS = [
  {
    slug: "info",
    source: "INFO.md",
    category: "Project",
    title: "Project Dossier & FAQ",
    description: "Overview, core objectives, continuous interaction cycle, safety posture, and full FAQ.",
  },
  {
    slug: "versions",
    source: "docs/VERSIONS.md",
    category: "Project",
    title: "Live Versions & Capabilities",
    description: "Current live stack versions on stream and capability matrix.",
  },
  {
    slug: "languages",
    source: "docs/LANGUAGES.md",
    category: "Project",
    title: "Supported Languages",
    description: "Speaking, singing, and comprehension status across EN, JP, KR, and CN.",
  },
  {
    slug: "collabs",
    source: "docs/COLLABS.md",
    category: "Project",
    title: "Collaborations",
    description: "Collab availability, how to reach out, and important notes before joining.",
  },
  {
    slug: "terms-of-service",
    source: "legal/TERMS_OF_SERVICE.md",
    category: "Legal",
    title: "General Terms of Service",
    description: "General terms governing interactions, broadcasts, and public Emira-Public materials.",
  },
  {
    slug: "license",
    source: "legal/LICENSE.md",
    category: "Legal",
    title: "Custom License Agreement",
    description: "Ownership, restrictions, and proprietary terms for the private Emira codebase and data.",
  },
  {
    slug: "discord-terms",
    source: "legal/discord-bot/TERMS_OF_SERVICE.md",
    category: "Legal",
    title: "Discord Bot — Terms of Service",
    description: "Private invite-only scope, voice channel participation, and safety policies on Discord.",
  },
  {
    slug: "discord-privacy",
    source: "legal/discord-bot/PRIVACY_POLICY.md",
    category: "Legal",
    title: "Discord Bot — Privacy Policy",
    description: "Broad-collection disclosure, audio/transcript handling, memory, and data erasure requests.",
  },
];

const SOURCE_TO_ROUTE = new Map(
  DOCS.map((doc) => [doc.source.replace(/\\/g, "/").toLowerCase(), `/Emira-public/docs/${doc.slug}`]),
);

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/&/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function resolveDocHref(rawHref, sourceFile) {
  if (/^(https?:\/\/|mailto:|#)/i.test(rawHref)) {
    return rawHref;
  }
  const [rawPath, hash] = rawHref.split("#");
  const resolved = path.posix
    .normalize(path.posix.join(path.posix.dirname(sourceFile.replace(/\\/g, "/")), rawPath))
    .replace(/^\.\//, "")
    .toLowerCase();
  const mapped = SOURCE_TO_ROUTE.get(resolved);
  if (mapped) {
    return hash ? `${mapped}#${hash}` : mapped;
  }
  return rawHref;
}

function renderInline(raw, sourceFile) {
  const codeTokens = [];
  let text = raw.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  text = escapeHtml(text);

  // Links [label](href)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const target = resolveDocHref(href.trim(), sourceFile);
    const isExternal = /^https?:\/\//i.test(target);
    const extra = isExternal ? ` target="_blank" rel="noopener noreferrer"` : "";
    return `<a href="${escapeHtml(target)}"${extra}>${label}</a>`;
  });

  // Bold and italic
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");

  // Restore inline code
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)]);
  return text;
}

function markdownToHtml(markdown, sourceFile) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code blocks (e.g. conceptual diagrams)
    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      out.push(`<pre class="diagram-block mono"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Horizontal rule (--- or long dashed divider)
    if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed)) {
      out.push("<hr>");
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      const id = slugifyHeading(content);
      out.push(`<h${level} id="${id}">${renderInline(content, sourceFile)}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      out.push(`<blockquote><p>${renderInline(quoteLines.join(" "), sourceFile)}</p></blockquote>`);
      continue;
    }

    // Pipe table
    if (trimmed.startsWith("|") && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
      const parseCells = (row) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());

      const headers = parseCells(lines[i]);
      i += 2; // Skip header + separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseCells(lines[i]));
        i += 1;
      }

      const thead = `<tr>${headers.map((h) => `<th scope="col">${renderInline(h, sourceFile)}</th>`).join("")}</tr>`;
      const tbody = rows
        .map(
          (r) =>
            `<tr>${r
              .map((cell, idx) =>
                idx === 0
                  ? `<th scope="row">${renderInline(cell, sourceFile)}</th>`
                  : `<td>${renderInline(cell, sourceFile)}</td>`,
              )
              .join("")}</tr>`,
        )
        .join("");
      out.push(`<div class="table-wrap"><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></div>`);
      continue;
    }

    // Ordered list (supporting nested bullet items)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^\d+\.\s+/.test(curTrim)) {
          items.push({ text: curTrim.replace(/^\d+\.\s+/, ""), sub: [] });
          i += 1;
        } else if (/^\s+[-*]\s+/.test(cur) && items.length > 0) {
          items[items.length - 1].sub.push(curTrim.replace(/^[-*]\s+/, ""));
          i += 1;
        } else {
          break;
        }
      }
      const htmlItems = items
        .map((item) => {
          const subHtml = item.sub.length
            ? `<ul>${item.sub.map((s) => `<li>${renderInline(s, sourceFile)}</li>`).join("")}</ul>`
            : "";
          return `<li>${renderInline(item.text, sourceFile)}${subHtml}</li>`;
        })
        .join("");
      out.push(`<ol>${htmlItems}</ol>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      out.push(`<ul>${items.map((item) => `<li>${renderInline(item, sourceFile)}</li>`).join("")}</ul>`);
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !lines[i].trim().startsWith("|") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^-{3,}$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(paraLines.join(" "), sourceFile)}</p>`);
  }

  return out.join("\n");
}

function renderShell({
  title,
  description,
  canonical = null,
  noindex = false,
  activeNav = "docs",
  eyebrow,
  heading,
  bodyHtml,
  extraTopMeta = "",
}) {
  const navCurrent = (key) => (activeNav === key ? ` class="is-current" aria-current="page"` : "");
  const robotsTag = noindex ? `\n  <meta name="robots" content="noindex">` : "";
  const canonicalTag = canonical ? `\n  <link rel="canonical" href="${escapeHtml(canonical)}">` : "";
  const ogUrlTag = canonical ? `\n  <meta property="og:url" content="${escapeHtml(canonical)}">` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — Emira-public · zyltoai.dev</title>
  <meta name="description" content="${escapeHtml(description)}">${robotsTag}
  <meta name="theme-color" content="#08090e">${canonicalTag}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="zyltoai.dev">
  <meta property="og:title" content="${escapeHtml(title)} — Emira-public">
  <meta property="og:description" content="${escapeHtml(description)}">${ogUrlTag}
  <meta property="og:image" content="https://zyltoai.dev/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@Zylto11">
  <meta name="twitter:creator" content="@Zylto11">
  <meta name="twitter:title" content="${escapeHtml(title)} — Emira-public">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="https://zyltoai.dev/og.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/Emira-public/style.css">
  <noscript><link rel="stylesheet" href="/noscript.css"></noscript>
</head>
<body class="intro-active">
  <div class="ambient" aria-hidden="true"></div>
  <a href="#top" class="skip-link">Skip to content</a>

  <header class="topbar reveal-after-intro">
    <div class="topbar-inner">
      <div class="brand-group">
        <a href="/" class="brand" aria-label="zyltoai.dev home">
          <span class="brand-dot" aria-hidden="true"></span>
          <span class="brand-text">zyltoai.dev</span>
        </a>
        <span class="brand-slash mono" aria-hidden="true">/</span>
        <a href="/Emira-public/" class="brand-sub mono">Emira-public</a>
      </div>

      <nav class="nav-links" aria-label="Emira-public navigation">
        <a href="/Emira-public/">Overview</a>
        <a href="/Emira-public/docs/"${navCurrent("docs")}>Docs</a>
        <a href="/Emira-public/docs/info"${navCurrent("dossier")}>Dossier</a>
        <a href="/Emira-public/docs/terms-of-service"${navCurrent("terms")}>Terms</a>
      </nav>

      <div class="lang-switcher" role="group" aria-label="Language links">
        <a href="/Emira-public/" class="lang-btn" data-lang="en" lang="en">EN</a>
        <a href="/Emira-public/zh" class="lang-btn" data-lang="zh" lang="zh-Hans">中文</a>
        <a href="/Emira-public/ja" class="lang-btn" data-lang="ja" lang="ja">日本語</a>
        <a href="/Emira-public/ko" class="lang-btn" data-lang="ko" lang="ko">한국어</a>
      </div>
    </div>
  </header>

  <main id="top" class="container container--doc">
    <div class="back-row reveal-after-intro">
      <a href="/Emira-public/" class="g-btn g-btn--compact">← Project Emira</a>
      <a href="/Emira-public/docs/" class="g-btn g-btn--compact">All Docs</a>
      <a href="/" class="g-btn g-btn--compact">zyltoai.dev</a>
    </div>

    <section class="hero" aria-labelledby="doc-title">
      <div class="sweep-stage">
        <div class="sweep-line sweep-line--eyebrow">
          <div class="sweep-mask">
            <span class="eyebrow mono">${escapeHtml(eyebrow)}</span>
          </div>
          <span class="sweep-beam" aria-hidden="true"></span>
        </div>

        <div class="sweep-line sweep-line--title">
          <div class="sweep-mask">
            <h1 id="doc-title" class="doc-title">${escapeHtml(heading)}</h1>
          </div>
          <span class="sweep-beam" aria-hidden="true"></span>
        </div>
      </div>
      ${extraTopMeta}
    </section>

    <div class="reveal-after-intro">
      ${bodyHtml}
    </div>
  </main>

  <footer class="site-footer reveal-after-intro">
    <div class="site-footer-inner">
      <div class="footer-brand mono">zyltoai.dev / Emira-public</div>

      <nav class="footer-links mono" aria-label="Footer links">
        <a href="/">zyltoai.dev</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="/Emira-public/">Emira-public</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="/Emira-public/docs/">Docs</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="/advice">Advice</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="https://github.com/Zylto11/Emira-Public" target="_blank" rel="noopener noreferrer">GitHub</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="https://x.com/Zylto11" target="_blank" rel="noopener noreferrer">X</a>
        <span class="footer-sep" aria-hidden="true">·</span>
        <a href="https://www.twitch.tv/zylto11" target="_blank" rel="noopener noreferrer">Twitch</a>
      </nav>

      <div class="footer-email-row mono">
        <span>Email</span>
        <span class="footer-sep" aria-hidden="true">—</span>
        <span class="footer-email-addr">zylto@zyltoai.dev</span>
        <button type="button" class="footer-copy-btn mono" data-copy-text="zylto@zyltoai.dev" data-copied-label="Copied">
          <span>Copy</span>
        </button>
      </div>

      <p class="footer-copy mono">© 2026 Zylto11 · Project Emira</p>
    </div>
  </footer>

  <div id="live-announcer" class="sr" aria-live="polite" aria-atomic="true"></div>
  <script type="module" src="/Emira-public/emira.js"></script>
</body>
</html>
`;
}

// 1. Clean and write Cloudflare Build Output Specification v0
await cleanBuildOutputDir(root);
await writeRootConfig(root, undefined, { isPreview: false });
await writeWorkerConfig({ root, config: config.worker });

const assetsRoot = getWorkerAssetsDir(root);
const emiraDir = path.join(assetsRoot, "Emira-public");
const docsDir = path.join(emiraDir, "docs");
await fs.mkdir(docsDir, { recursive: true });

// 2. Copy core Emira-public web assets
for (const file of ["index.html", "ja.html", "ko.html", "zh.html", "style.css", "emira.js"]) {
  await fs.copyFile(path.join(root, file), path.join(emiraDir, file));
}

// 3. Render every Markdown doc from the repo into /Emira-public/docs/<slug>/index.html
const renderedDocs = new Map();

for (const doc of DOCS) {
  const mdPath = path.join(root, doc.source);
  const rawMd = await fs.readFile(mdPath, "utf8");
  const proseHtml = markdownToHtml(rawMd, doc.source);
  const githubSourceUrl = `https://github.com/Zylto11/Emira-Public/blob/main/${doc.source}`;
  renderedDocs.set(doc.slug, { ...doc, proseHtml, githubSourceUrl });

  const activeNav = doc.slug === "info" ? "dossier" : doc.slug === "terms-of-service" ? "terms" : "docs";
  const pageHtml = renderShell({
    title: doc.title,
    description: doc.description,
    canonical: `https://zyltoai.dev/Emira-public/docs/${doc.slug}`,
    activeNav,
    eyebrow: `zyltoai.dev / Emira-public / docs / ${doc.slug}`,
    heading: doc.title,
    extraTopMeta: `
      <div class="doc-meta-bar reveal-after-intro">
        <span class="g-tag mono">${escapeHtml(doc.category)}</span>
        <span class="g-tag mono">${escapeHtml(doc.source)}</span>
        <a href="${escapeHtml(githubSourceUrl)}" target="_blank" rel="noopener noreferrer" class="g-btn g-btn--compact">View source on GitHub ↗</a>
      </div>`,
    bodyHtml: `<article class="g-card prose-card prose">\n${proseHtml}\n</article>`,
  });

  const outDir = path.join(docsDir, doc.slug);
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, "index.html"), pageHtml, "utf8");
}

// 4. Generate Docs Page at /Emira-public/docs/index.html:
//    General Terms of Service rendered in full at the top, followed by all other documents inline below.
const generalTos = renderedDocs.get("terms-of-service");
const otherDocSlugs = [
  "license",
  "discord-terms",
  "discord-privacy",
  "info",
  "versions",
  "languages",
  "collabs",
];
const otherDocs = otherDocSlugs.map((slug) => renderedDocs.get(slug)).filter(Boolean);

const quickNavLinks = [
  `<a href="#general-tos" class="g-btn g-btn--compact g-btn--primary">General Terms of Service</a>`,
  ...otherDocs.map(
    (doc) => `<a href="#doc-${doc.slug}" class="g-btn g-btn--compact">${escapeHtml(doc.title)}</a>`,
  ),
].join("\n");

const otherDocsHtml = otherDocs
  .map(
    (doc) => `
      <details id="doc-${doc.slug}" class="g-card doc-accordion">
        <summary>
          <div class="doc-summary-main">
            <div class="doc-summary-top">
              <span class="doc-summary-title">${escapeHtml(doc.title)}</span>
              <span class="g-tag mono">${escapeHtml(doc.category)}</span>
              <span class="g-tag mono">${escapeHtml(doc.source)}</span>
            </div>
            <span class="doc-summary-desc">${escapeHtml(doc.description)}</span>
          </div>
          <div class="doc-summary-right">
            <span class="doc-summary-toggle" aria-hidden="true"></span>
          </div>
        </summary>
        <div class="doc-accordion-body">
          <div class="doc-inline-toolbar">
            <span class="doc-card-path mono pt-0">${escapeHtml(doc.source)}</span>
            <div class="hero-actions">
              <a href="/Emira-public/docs/${doc.slug}" class="g-btn g-btn--compact">Standalone page ↗</a>
              <a href="${escapeHtml(doc.githubSourceUrl)}" target="_blank" rel="noopener noreferrer" class="g-btn g-btn--compact">GitHub source ↗</a>
            </div>
          </div>
          <div class="prose">
            ${doc.proseHtml}
          </div>
        </div>
      </details>`,
  )
  .join("\n");

const docsIndexHtml = renderShell({
  title: "Documentation & Legal",
  description: "General Terms of Service, license, Discord bot policies, and project documentation for Project Emira.",
  canonical: "https://zyltoai.dev/Emira-public/docs/",
  eyebrow: "zyltoai.dev / Emira-public / docs",
  heading: "Documentation & Legal",
  extraTopMeta: `
    <p class="hero-lead reveal-after-intro">General Terms of Service are shown in full below, followed by the rest of the legal and project documents from <span class="mono">Zylto11/Emira-Public</span>.</p>
    <nav class="doc-quicknav reveal-after-intro" aria-label="Jump to document">
      ${quickNavLinks}
    </nav>`,
  bodyHtml: `
    <section id="general-tos" class="section">
      <div class="section-header section-header--split">
        <div class="section-header-left">
          <span class="section-index mono">01</span>
          <h2 class="section-title">General Terms of Service</h2>
        </div>
        <div class="hero-actions">
          <a href="/Emira-public/docs/terms-of-service" class="g-btn g-btn--compact">Standalone page ↗</a>
          <a href="${escapeHtml(generalTos.githubSourceUrl)}" target="_blank" rel="noopener noreferrer" class="g-btn g-btn--compact">GitHub source ↗</a>
        </div>
      </div>
      <article class="g-card prose-card prose mt-0">
        ${generalTos.proseHtml}
      </article>
    </section>

    <div class="divider" aria-hidden="true"></div>

    <section id="other-docs" class="section">
      <div class="section-header section-header--split">
        <div class="section-header-left">
          <span class="section-index mono">02</span>
          <h2 class="section-title">Other Documents &amp; Policies</h2>
        </div>
        <button type="button" id="toggle-all-docs" class="g-btn g-btn--compact mono">Expand all</button>
      </div>
      <div class="doc-accordion-list">
        ${otherDocsHtml}
      </div>
    </section>
  `,
});

await fs.writeFile(path.join(docsDir, "index.html"), docsIndexHtml, "utf8");

// 5. Write matching 404.html, _redirects (case-insensitive entry), and _headers
const notFoundHtml = renderShell({
  title: "404",
  description: "Page not found under /Emira-public.",
  canonical: null,
  noindex: true,
  activeNav: null,
  eyebrow: "zyltoai.dev / Emira-public · error 404",
  heading: "Page not found",
  extraTopMeta: `<p class="hero-lead reveal-after-intro">That page or document doesn't exist under Emira-public.</p>`,
  bodyHtml: `
    <div class="hero-actions">
      <a href="/Emira-public/" class="g-btn g-btn--primary">← Back to Emira-public</a>
      <a href="/Emira-public/docs/" class="g-btn">Browse Docs</a>
      <a href="/" class="g-btn">zyltoai.dev</a>
    </div>
  `,
});

await fs.writeFile(path.join(assetsRoot, "404.html"), notFoundHtml, "utf8");

await fs.writeFile(
  path.join(assetsRoot, "_redirects"),
  [
    "/Emira-Public /Emira-public/ 301",
    "/Emira-Public/* /Emira-public/:splat 301",
    "/emira-public /Emira-public/ 301",
    "/emira-public/* /Emira-public/:splat 301",
    "",
  ].join("\n"),
  "utf8",
);

await fs.writeFile(
  path.join(assetsRoot, "_headers"),
  [
    "/*",
    "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: DENY",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
    "  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
    "  Cache-Control: public, max-age=0, must-revalidate",
    "",
    "/Emira-public/style.css",
    "  ! Cache-Control",
    "  Cache-Control: public, max-age=3600, stale-while-revalidate=86400",
    "",
    "/Emira-public/emira.js",
    "  ! Cache-Control",
    "  Cache-Control: public, max-age=3600, stale-while-revalidate=86400",
    "",
  ].join("\n"),
  "utf8",
);

console.log(`Built Emira-public site + ${DOCS.length} rendered docs into .cloudflare/output/v0/`);
