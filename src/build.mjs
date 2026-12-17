// Static site generator for www.cgmengineers.com (no dependencies).
//   node src/build.mjs               -> preview build (noindex, safe to view online)
//   node src/build.mjs --production  -> launch build (indexable by Google)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, offices, services, credentials, homeFaqs, fdotWorkTypes, team, clients, certLogos } from './data.mjs';

const leaders = ['Webert', 'Bensa'].map((n) => team.find((t) => t.name.startsWith(n)));
const SRC = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(SRC, '..', 'docs');
const PRODUCTION = process.argv.includes('--production');
const fl = JSON.parse(fs.readFileSync(path.join(SRC, 'florida.json'), 'utf8'));
const projects = JSON.parse(fs.readFileSync(path.join(SRC, 'content', 'projects.json'), 'utf8'));
const articles = JSON.parse(fs.readFileSync(path.join(SRC, 'content', 'articles.json'), 'utf8'));
const year = new Date().getFullYear();
const ASSET_VERSION = Date.now().toString(36);

// ---------- text helpers ----------
const HYPH = /\b([A-Za-z0-9]+)-(?=[A-Za-z]*[a-z])(?!Dade|Horn)([A-Za-z]+)\b/g;
const unhyph = (m, a, b) => /^(pre|post|multi|over|re|co|non|sub|semi|mid)$/i.test(a) ? a + b.toLowerCase() : a + ' ' + b;
// No dashes in visible copy: ranges become "to", spaced dashes become commas.
const clean = (s) => String(s)
  .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2')
  .replace(/([A-Za-z])[–—]([A-Za-z])/g, '$1 to $2')
  .replace(/\s+[–—-]\s+/g, ', ')
  .replace(/[–—]/g, ' ')
  // Hyphenated words: "pre-construction" -> "preconstruction", "long-term" -> "long term".
  // Codes (I-10, A-2-6, FC-5) and names (Miami-Dade, Kimley-Horn) keep their hyphen.
  .replace(HYPH, unhyph).replace(HYPH, unhyph)
  .replace(/\s{2,}/g, ' ')
  .trim();
const esc = (s) => clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (s) => clean(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const title = (s) => String(s).replace(/\s+[–—-]\s+/g, ': ').replace(/[–—]/g, ' ');
const tel = (p) => 'tel:+1' + p.replace(/\D/g, '');
const svcByKey = Object.fromEntries(services.map((s) => [s.key, s]));
const officeByKey = Object.fromEntries(offices.map((o) => [o.key, o]));
const fullAddress = (o) => `${o.street}, ${o.locality}, FL ${o.zip}`;
const mapsLink = (o) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(fullAddress(o));
const mapsEmbed = (o) => 'https://maps.google.com/maps?q=' + encodeURIComponent(fullAddress(o)) + '&z=15&output=embed';
const regionName = (r) => (officeByKey[r] ? officeByKey[r].region : 'Statewide');

function webpSize(file) {
  const b = fs.readFileSync(file);
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  return { w: 1200, h: 800 };
}
const pimg = (rel) => { const f = path.join(SRC, 'assets', 'img', rel); return fs.existsSync(f) ? { src: 'assets/img/' + rel, ...webpSize(f) } : null; };
const img = (R, i, alt, cls = '', extra = '') => i ? `<img${cls ? ` class="${cls}"` : ''} src="${R}${i.src}" width="${i.w}" height="${i.h}" alt="${attr(alt)}" loading="lazy" decoding="async"${extra}>` : '';

const icons = {
  drill: '<path d="M24 4v24M17 9h14M19 28h10l-5 9zM5 42h38"/><path d="M9 46h30" stroke-dasharray="4 4"/>',
  flask: '<path d="M18 4h12M20 4v14L8 40a3 3 0 0 0 3 4h26a3 3 0 0 0 3-4L28 18V4M13 32h22"/>',
  clipboard: '<path d="M14 8h-4v36h28V8h-4M16 4h16v8H16zM16 22l4 4 8-8M16 34h16"/>',
  road: '<path d="M14 44 20 4M34 44 28 4M24 8v5M24 19v5M24 30v5M24 41v3"/>',
  phone: '<path d="M10 6h8l4 10-5 3a24 24 0 0 0 12 12l3-5 10 4v8a4 4 0 0 1-4 4C19 42 6 29 6 10a4 4 0 0 1 4-4z"/>',
  mail: '<path d="M6 10h36v28H6zM6 10l18 16 18-16"/>',
  pin: '<path d="M24 44s14-13 14-24a14 14 0 0 0-28 0c0 11 14 24 14 24z"/><circle cx="24" cy="20" r="5"/>',
  arrow: '<path d="M8 24h32M28 12l12 12-12 12"/>',
  clock: '<circle cx="24" cy="24" r="18"/><path d="M24 14v10l7 5"/>',
  check: '<path d="M10 25l9 9 19-19"/>',
  linkedin: '<rect x="6" y="6" width="36" height="36" rx="6"/><path d="M15 21v13M15 15v.5M22 34V21M22 27c0-4 3-6 6-6s5 2 5 6v7"/>',
};
const icon = (name, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${icons[name]}</svg>`;

// ---------- signature geotech graphics ----------
// Animated soil cross section: drill rig on the surface, auger drilling through Florida strata.
let groundId = 0;
function groundSection(cls = '') {
  const id = 'g' + groundId++;
  const W = 1440, H = 260;
  const wave = (y, a, f, ph) => { let d = `M0 ${y}`; for (let x = 0; x <= W; x += 40) d += ` L${x} ${(y + Math.sin(x / f + ph) * a).toFixed(1)}`; return d; };
  const band = (y, a, f, ph) => `${wave(y, a, f, ph)} L${W} ${H} L0 ${H}Z`;
  const flights = Array.from({ length: 22 }, (_, i) => `L1048 ${-145 + i * 10} L1032 ${-140 + i * 10}`).join(' ');
  const grass = Array.from({ length: 72 }, (_, i) => `L${i * 20 + 6} 52 L${i * 20 + 9} 46 L${i * 20 + 12} 52`).join(' ');
  return `
<div class="ground ${cls}" aria-hidden="true">
  <svg viewBox="0 -90 ${W} ${H + 90}" preserveAspectRatio="xMidYMax slice">
    <defs>
      <pattern id="${id}-sand" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#e6d3a7"/><circle cx="3" cy="4" r="1.1" fill="#c3a874"/><circle cx="10" cy="10" r="1" fill="#c9b07e"/><circle cx="11" cy="3" r=".7" fill="#b89a63"/></pattern>
      <pattern id="${id}-silt" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#c7b48a"/><path d="M1 6h7" stroke="#a8956b" stroke-width="1"/><circle cx="13" cy="3" r="1" fill="#a8956b"/><circle cx="14" cy="9" r=".8" fill="#a8956b"/></pattern>
      <pattern id="${id}-clay" width="22" height="9" patternUnits="userSpaceOnUse"><rect width="22" height="9" fill="#9c8268"/><path d="M0 4.5h22" stroke="#86705a" stroke-width="1.2"/></pattern>
      <pattern id="${id}-lime" width="40" height="22" patternUnits="userSpaceOnUse"><rect width="40" height="22" fill="#d9d6cc"/><path d="M0 11h40M20 0v11M6 11v11M32 11v11" stroke="#b3afa3" stroke-width="1.3"/></pattern>
      <clipPath id="${id}-bore"><rect x="1031" y="54" width="18" height="206"/></clipPath>
    </defs>
    <path d="${band(52, 4, 160, 0)}" fill="#5b4a3b"/>
    <path d="${band(62, 5, 140, 1)}" fill="url(#${id}-sand)"/>
    <path d="${band(108, 6, 120, 2)}" fill="url(#${id}-silt)"/>
    <path d="${band(150, 7, 170, 3)}" fill="url(#${id}-clay)"/>
    <path d="${band(198, 6, 110, 4)}" fill="url(#${id}-lime)"/>
    <ellipse class="karst" cx="330" cy="228" rx="46" ry="17"/>
    <text class="karst-label" x="330" y="232" text-anchor="middle">karst void</text>
    <path class="water" d="${wave(92, 2.5, 30, 0)}"/>
    <text class="gt-label" x="16" y="86">▼ Groundwater</text>
    <g class="strata-labels">
      <text x="${W - 16}" y="88" text-anchor="end">Fine sand · SP</text>
      <text x="${W - 16}" y="134" text-anchor="end">Silty sand · SM</text>
      <text x="${W - 16}" y="178" text-anchor="end">Clayey sand · SC</text>
      <text x="${W - 16}" y="234" text-anchor="end">Limestone</text>
    </g>
    <rect x="1033" y="54" width="14" height="206" fill="#2b2d2e" opacity=".16"/>
    <g clip-path="url(#${id}-bore)"><g class="auger"><rect x="1036" y="-150" width="8" height="210" fill="#6b6f70"/><path d="M1032 -150 ${flights}" fill="none" stroke="#8d9192" stroke-width="2.5"/></g></g>
    <g class="spt">
      <g class="n n1"><circle cx="1072" cy="86" r="4"/><text x="1082" y="90">N = 9</text></g>
      <g class="n n2"><circle cx="1072" cy="130" r="4"/><text x="1082" y="134">N = 6</text></g>
      <g class="n n3"><circle cx="1072" cy="176" r="4"/><text x="1082" y="180">N = 17</text></g>
      <g class="n n4"><circle cx="1072" cy="226" r="4"/><text x="1082" y="230">N = 50+</text></g>
    </g>
    <g class="rig">
      <rect x="1034" y="-72" width="12" height="100" fill="none" stroke="#f2b33d" stroke-width="3"/>
      <path d="M1034 -60 l12 12 M1046 -48 l-12 12 M1034 -36 l12 12 M1046 -24 l-12 12 M1034 -12 l12 12" stroke="#f2b33d" stroke-width="2"/>
      <rect x="958" y="22" width="108" height="20" rx="3" fill="#eef2f3"/>
      <rect x="1000" y="8" width="32" height="16" rx="2" fill="#f2b33d"/>
      <rect x="962" y="6" width="30" height="18" rx="3" fill="#eef2f3"/>
      <rect x="967" y="10" width="14" height="8" fill="#9fd0cc"/>
      <circle cx="978" cy="46" r="7" fill="#2b2d2e"/><circle cx="1046" cy="46" r="7" fill="#2b2d2e"/>
    </g>
    <g class="spoil"><circle cx="1026" cy="50" r="2.4"/><circle cx="1054" cy="50" r="2"/><circle cx="1030" cy="49" r="1.6"/><circle cx="1050" cy="48" r="1.8"/></g>
    <path d="M0 52 ${grass} L${W} 52" fill="none" stroke="#3c7a3e" stroke-width="2"/>
  </svg>
</div>`;
}

// Layered strata edge used to separate sections.
const strataEdge = () => `<div class="strata-edge" aria-hidden="true"><svg viewBox="0 0 1440 46" preserveAspectRatio="none"><path d="M0 18 C240 4 420 30 720 16 S1200 2 1440 14 V46 H0Z" fill="#e6d3a7"/><path d="M0 28 C260 16 480 40 760 26 S1180 14 1440 24 V46 H0Z" fill="#c7b48a"/><path d="M0 38 C300 28 520 46 820 36 S1220 28 1440 36 V46 H0Z" fill="#9c8268"/></svg></div>`;

// ---------- layout ----------
function header(R, current) {
  const svcLinks = services.map((s) => `<a href="${R}services/${s.slug}/" role="menuitem">${icon(s.icon)}<span><strong>${esc(s.name)}</strong><small>${esc(s.tagline)}</small></span></a>`).join('');
  const locLinks = offices.map((o) => `<a href="${R}locations/${o.slug}/" role="menuitem"><span class="code">${o.code}</span><span><strong>${esc(o.city)}</strong><small>${esc(o.street)}</small></span></a>`).join('');
  const cur = (k) => (current === k ? ' aria-current="page"' : '');
  return `
<a class="skip-link" href="#main">Skip to content</a>
<div class="topbar">
  <div class="container topbar-inner">
    <p><strong>NicNevol Engineering Services is now CGM Engineering Consultants.</strong> <span>Same team, same services, same offices.</span> <a href="${R}about/#new-name">Learn more</a></p>
    <p class="topbar-contact"><a href="${tel(site.mainPhone)}">${icon('phone')} ${site.mainPhone}</a><a href="mailto:${site.email}">${icon('mail')} ${site.email}</a></p>
  </div>
</div>
<header class="site-header">
  <div class="container header-inner">
    <a href="${R || './'}" class="brand" aria-label="CGM Engineering Consultants home">
      <img src="${R}assets/img/cgm-logo-horizontal.webp" alt="CGM Engineering Consultants" width="2000" height="368">
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav"><span class="sr-only">Menu</span><span class="bars" aria-hidden="true"></span></button>
    <nav class="site-nav" id="site-nav" aria-label="Main">
      <div class="nav-item has-menu">
        <a href="${R}services/"${cur('services')} class="nav-link">Services</a>
        <button class="submenu-toggle" aria-expanded="false" aria-label="Show services"><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg></button>
        <div class="menu" role="menu">${svcLinks}</div>
      </div>
      <a href="${R}projects/"${cur('projects')} class="nav-link">Projects</a>
      <div class="nav-item has-menu">
        <a href="${R}locations/"${cur('locations')} class="nav-link">Locations</a>
        <button class="submenu-toggle" aria-expanded="false" aria-label="Show locations"><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg></button>
        <div class="menu" role="menu">${locLinks}</div>
      </div>
      <a href="${R}about/"${cur('about')} class="nav-link">About</a>
      <a href="${R}insights/"${cur('insights')} class="nav-link">Insights</a>
      <a href="${R}contact/"${cur('contact')} class="btn btn-primary nav-cta">Request a Proposal</a>
    </nav>
  </div>
</header>
<div class="depth-gauge" aria-hidden="true"><div class="depth-track"><div class="depth-fill"></div><div class="depth-bit"></div></div><p class="depth-read"><span class="depth-ft">0</span><span class="unit">ft</span><small class="depth-layer">Surface</small></p></div>`;
}

function footer(R) {
  const officeCols = offices.map((o) => `
      <div class="footer-office">
        <h3>${esc(o.city)}${o.badge === 'Headquarters' ? ' <small>HQ</small>' : ''}</h3>
        <p class="f-addr">${esc(o.street)}<span class="f-sep">, </span><br>${esc(o.locality)}, FL ${o.zip}</p>
        <p class="f-phones">${o.phones.map((p, i) => `<a href="${tel(p)}"${i ? ' class="alt"' : ''}>${p}</a>`).join('<br>')}${o.fax ? `<br><span class="muted fax">Fax ${o.fax}</span>` : ''}</p>
      </div>`).join('');
  return `
<section class="cta-band">
  <div class="container cta-inner">
    <div>
      <h2>Ready to break ground?</h2>
      <p>Tell us about your project and get a proposal from our team.</p>
    </div>
    <div class="cta-actions">
      <a href="${R}contact/" class="btn btn-light">Request a Proposal</a>
      <a href="${tel(site.mainPhone)}" class="btn btn-outline-light">${icon('phone')} ${site.mainPhone}</a>
    </div>
  </div>
  ${strataEdge()}
</section>
<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <img src="${R}assets/img/cgm-logo-stacked.webp" alt="CGM Engineering Consultants" width="2000" height="986" loading="lazy">
      <p class="f-tag">Geotechnical engineering, materials testing, CEI and civil design across Florida.</p>
      <p class="muted small">Formerly ${esc(site.formerName)}</p>
      <p><a class="f-social" href="${site.linkedin}" target="_blank" rel="noopener">${icon('linkedin')} LinkedIn</a></p>
    </div>
    <div class="f-col">
      <h3>Services</h3>
      <ul>${services.map((s) => `<li><a href="${R}services/${s.slug}/"><span class="f-long">${esc(s.name)}</span><span class="f-short">${esc(s.short)}</span></a></li>`).join('')}</ul>
    </div>
    <div class="f-col">
      <h3>Company</h3>
      <ul><li><a href="${R}about/">About us</a></li><li><a href="${R}projects/">Projects</a></li><li><a href="${R}insights/">Insights</a></li><li><a href="${R}careers/">Careers</a></li><li><a href="${R}contact/">Contact</a></li></ul>
    </div>
    <div class="footer-offices">${officeCols}
      <p class="muted small footer-hours">${icon('clock')} ${esc(site.hours)} · <a href="mailto:${site.email}">${site.email}</a></p>
    </div>
  </div>
  <div class="container footer-bottom">
    <p>© ${year} ${esc(site.name)} All rights reserved.</p>
    <p>FDOT Prequalified · Certified DBE · SBE · JSEB</p>
  </div>
</footer>
<nav class="mobile-bar" aria-label="Quick contact">
  <a href="${tel(site.mainPhone)}">${icon('phone')}<span>Call</span></a>
  <a href="mailto:${site.email}">${icon('mail')}<span>Email</span></a>
  <a href="${R}locations/">${icon('pin')}<span>Offices</span></a>
  <a href="${R}contact/" class="accent">${icon('arrow')}<span>Proposal</span></a>
</nav>`;
}

function breadcrumbs(R, crumbs) {
  const items = [['Home', '']].concat(crumbs);
  const html = `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items.map(([n, p], i) => i === items.length - 1 ? `<li aria-current="page">${esc(title(n))}</li>` : `<li><a href="${R}${p}">${esc(n)}</a></li>`).join('')}</ol></nav>`;
  const schema = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: clean(title(n)), item: site.domain + '/' + p })) };
  return { html, schema };
}

const faqSchema = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: clean(q), acceptedAnswer: { '@type': 'Answer', text: clean(a) } })) });
const faqBlock = (faqs, heading = 'Frequently asked questions') => `
<section class="section faq-section">
  <div class="container narrow">
    <p class="eyebrow reveal">FAQ</p>
    <h2 class="reveal">${esc(heading)}</h2>
    <div class="faq">${faqs.map(([q, a]) => `<details class="reveal"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>`;

function localBusiness(o) {
  return {
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': `${site.domain}/locations/${o.slug}/#office`,
    name: `${site.name} ${o.city}`,
    url: `${site.domain}/locations/${o.slug}/`,
    image: `${site.domain}/assets/img/og-image.png`,
    telephone: '+1 ' + o.phones[0],
    ...(o.fax ? { faxNumber: '+1 ' + o.fax } : {}),
    email: site.email,
    openingHours: site.hoursSchema,
    address: { '@type': 'PostalAddress', streetAddress: o.street, addressLocality: o.locality, addressRegion: 'FL', postalCode: o.zip, addressCountry: 'US' },
    geo: { '@type': 'GeoCoordinates', latitude: o.geo[0], longitude: o.geo[1] },
    areaServed: o.counties.map((c) => ({ '@type': 'AdministrativeArea', name: `${c} County, FL` })),
    parentOrganization: { '@id': `${site.domain}/#organization` },
  };
}

const orgSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${site.domain}/#organization`,
  name: site.name,
  alternateName: [site.formerName, 'CGM Engineering', 'NicNevol Engineering'],
  url: site.domain + '/',
  logo: `${site.domain}/assets/img/cgm-logo-stacked.webp`,
  email: site.email,
  telephone: '+1 904.423.1083',
  foundingDate: site.founded,
  areaServed: { '@type': 'State', name: 'Florida' },
  knowsAbout: services.map((s) => s.name).concat(fdotWorkTypes.map(([, n]) => n)),
  employee: leaders.map((t) => ({ '@type': 'Person', name: t.name, jobTitle: t.role })),
  department: offices.map(localBusiness),
};

const sitemap = [];
function page(urlPath, { title: pageTitle, desc, body, schemas = [], current = '', bodyClass = '', ogImage = '' }) {
  const depth = urlPath ? urlPath.split('/').filter(Boolean).length : 0;
  const R = '../'.repeat(depth);
  const canonical = site.domain + '/' + urlPath;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add('js')</script>
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(desc)}">
${PRODUCTION ? '<meta name="robots" content="index, follow">' : '<meta name="robots" content="noindex, nofollow">'}
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${attr(site.name)}">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.domain}/${ogImage || 'assets/img/og-image.png'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a4f4e">
<link rel="icon" href="${R}assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="${R}assets/img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Overpass:ital,wght@0,300..900;1,400..700&family=Overpass+Mono:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${R}assets/css/styles.css?v=${ASSET_VERSION}">
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>
<body class="${bodyClass}">
${header(R, current)}
<main id="main">
${body(R)}
</main>
${footer(R)}
<script src="${R}assets/js/main.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>
`;
  const file = path.join(OUT, urlPath, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  sitemap.push(canonical);
}

// ---------- shared blocks ----------
const svcPhoto = { geo: 'site/drill-rig-sky.webp', cmt: 'site/lab-testing.webp', cei: 'site/cei-inspector.webp', civil: 'site/civil-design.webp' };
const serviceCard = (R, s, i = 0) => `
<a class="service-card reveal" style="--d:${i * 80}ms" href="${R}services/${s.slug}/">
  <span class="service-photo">${img(R, pimg(svcPhoto[s.key]), '')}</span>
  <span class="service-body">
    <span class="service-icon">${icon(s.icon)}</span>
    <h3>${esc(s.name)}</h3>
    <p>${esc(s.summary)}</p>
    <span class="more">Explore ${esc(s.short)} ${icon('arrow')}</span>
  </span>
</a>`;

const shortLoc = (p) => { const parts = p.location.split(',').map((x) => x.trim()).filter(Boolean); return parts.length > 2 ? parts.slice(-2).join(', ') : p.location; };
const projectCard = (R) => (p, i = 0) => `
<a class="project-card reveal" style="--d:${(i % 3) * 80}ms" href="${R}projects/${p.slug}/" data-services="${p.services.join(' ')}" data-region="${p.region}">
  <span class="project-photo">${img(R, p.image, '')}<span class="project-tags">${p.services.map((k) => `<span class="tag">${esc(svcByKey[k].short)}</span>`).join('')}</span></span>
  <span class="project-body">
    <h3>${esc(title(p.name))}</h3>
    <dl><div><dt>Client</dt><dd>${esc(p.client || 'Private owner')}</dd></div><div><dt>Location</dt><dd>${esc(shortLoc(p))}</dd></div></dl>
    <span class="more">View project ${icon('arrow')}</span>
  </span>
</a>`;

const officeCard = (R, o, { link = true } = {}) => `
<address class="office-card" data-office="${o.key}">
  <p class="office-code">${o.code}</p>
  <h3>${esc(o.city)} <small>${esc(o.badge)}</small></h3>
  <p>${icon('pin')}<span>${esc(o.street)}<br>${esc(o.locality)}, FL ${o.zip}</span></p>
  <p>${icon('phone')}<span>${o.phones.map((p) => `<a href="${tel(p)}">${p}</a>`).join('<br>')}${o.fax ? `<br><span class="muted">Fax ${o.fax}</span>` : ''}</span></p>
  <div class="office-actions">
    <a class="btn btn-small" href="${mapsLink(o)}" target="_blank" rel="noopener">Directions</a>
    ${link ? `<a class="btn btn-small btn-ghost" href="${R}locations/${o.slug}/">${esc(o.city)} services</a>` : ''}
  </div>
</address>`;

function floridaMap(R) {
  const pins = offices.map((o) => {
    const [x, y] = fl.pts[o.key];
    return `<g class="map-pin" data-office="${o.key}" tabindex="0" role="button" aria-label="${attr(o.city)} office" transform="translate(${x} ${y})">
      <circle class="pulse" r="10"/><circle class="dot" r="9"/><text y="-18" text-anchor="middle">${o.code}</text></g>`;
  }).join('');
  return `
<div class="map-wrap">
  <div class="map-figure reveal">
    <svg viewBox="0 0 ${fl.W} ${fl.H}" role="img" aria-label="Map of Florida showing CGM offices in Jacksonville, Gainesville and Sunrise">
      <path class="fl-shape" d="${fl.d}"/>
      <path class="fl-route" d="M${fl.pts.jax.join(' ')} L${fl.pts.gvl.join(' ')} Q ${+fl.pts.gvl[0] + 60} ${+fl.pts.gvl[1] + 160} ${fl.pts.sf.join(' ')}"/>
      ${pins}
    </svg>
  </div>
  <div class="map-cards">
    <div class="office-tabs" role="tablist">${offices.map((o, i) => `<button role="tab" data-office="${o.key}" aria-selected="${i === 0}">${esc(o.city)}</button>`).join('')}</div>
    ${offices.map((o, i) => `<div class="office-panel${i === 0 ? ' active' : ''}" data-office="${o.key}">${officeCard(R, o)}</div>`).join('')}
  </div>
</div>`;
}

const fdotBlock = () => `
<section class="fdot-section" id="fdot-prequalification">
  <div class="container fdot-inner">
    <div class="fdot-title reveal">
      <p class="eyebrow">FDOT Prequalified</p>
      <h2>${fdotWorkTypes.length} work types</h2>
    </div>
    <ul class="fdot-list reveal">
      ${fdotWorkTypes.map(([c, n]) => `<li><span class="fdot-code">${c}</span>${esc(n)}</li>`).join('')}
    </ul>
  </div>
</section>`;

const logoWall = (R, heading = 'Trusted by agencies, contractors and engineers') => `
<section class="logos-section" aria-label="Clients and partners">
  <div class="container"><p class="logos-title">${esc(heading)}</p></div>
  <div class="marquee"><div class="marquee-track">
    ${[...clients, ...clients].map(([k, n], i) => `<span class="logo-chip"${i >= clients.length ? ' aria-hidden="true"' : ''}><img src="${R}assets/img/clients/${k}.webp" alt="${i >= clients.length ? '' : attr(n)}" loading="lazy" decoding="async"></span>`).join('')}
  </div></div>
</section>`;

const certStrip = (R) => `<ul class="cert-logos">${certLogos.map(([k, n]) => `<li class="reveal"><img src="${R}assets/img/certs/${k}.webp" alt="${attr(n)}" loading="lazy"><span>${esc(n)}</span></li>`).join('')}</ul>`;

// ---------- pages ----------
function home() {
  const choices = [
    { label: 'Roads & bridges', svcs: ['geo', 'cmt', 'cei', 'civil'] },
    { label: 'Commercial building', svcs: ['geo', 'cmt'] },
    { label: 'Residential', svcs: ['geo', 'cmt'] },
    { label: 'Public infrastructure', svcs: ['cei', 'cmt', 'civil'] },
    { label: 'Airports', svcs: ['geo', 'cmt', 'civil'] },
  ];
  const journey = [
    ['geo', '01', 'Explore the ground', 'Soil borings, SPT and groundwater data tell us what your site can support.'],
    ['civil', '02', 'Design the work', 'Roadway, drainage and utility plans shaped by real subsurface conditions.'],
    ['cmt', '03', 'Test the materials', 'Accredited lab and field testing of soils, concrete and asphalt as it is placed.'],
    ['cei', '04', 'Inspect to closeout', 'Independent inspection and documentation until the final punch list is done.'],
  ];
  const hero = pimg('site/hero-drill-rig.webp');
  page('', {
    title: 'CGM Engineering Consultants | Geotechnical, Materials Testing, CEI & Civil Engineering in Florida',
    desc: 'CGM Engineering Consultants (formerly NicNevol Engineering Services) provides geotechnical engineering, construction materials testing, CEI and civil and roadway design across Florida. FDOT prequalified.',
    schemas: [orgSchema, faqSchema(homeFaqs), { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.domain + '/' }],
    bodyClass: 'home',
    body: (R) => `
<section class="hero">
  <div class="hero-photo" aria-hidden="true"><img src="${R}${hero.src}" alt="" width="${hero.w}" height="${hero.h}" fetchpriority="high"></div>
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow light">Florida engineering firm · Since ${site.founded}</p>
      <h1>We know what lies <em>beneath</em> Florida.</h1>
      <p class="lead">Geotechnical engineering, materials testing, construction inspection and civil design, from the first soil boring to final closeout. Offices in Jacksonville, Gainesville and South Florida.</p>
      <div class="hero-actions">
        <a href="${R}contact/" class="btn btn-light">Request a Proposal</a>
        <a href="${R}projects/" class="btn btn-outline-light">See our work</a>
      </div>
    </div>
    <div class="chooser reveal" aria-labelledby="chooser-title">
      <div class="wo-head"><span>Field work order</span><span>CGM · Form 01</span></div>
      <div class="wo-body">
        <p class="wo-step"><b>1</b> Project type</p>
        <h2 id="chooser-title">What are you building?</h2>
        <div class="wo-options" role="group" aria-label="Project type">
          ${choices.map((c, i) => `<button type="button" class="wo-opt chip" aria-pressed="${i === 0}" data-svcs="${c.svcs.join(' ')}"><span class="box" aria-hidden="true"></span>${esc(c.label)}</button>`).join('')}
        </div>
        <p class="wo-step"><b>2</b> Recommended scope <span class="wo-count" aria-live="polite"></span></p>
        <ul class="chooser-results">
          ${services.map((s) => `<li data-svc="${s.key}"><a href="${R}services/${s.slug}/"><span class="wo-code">${{ geo: 'GEO', cmt: 'CMT', cei: 'CEI', civil: 'CIV' }[s.key]}</span><span class="wo-name">${esc(s.name)}</span><span class="wo-stamp" aria-hidden="true"></span></a></li>`).join('')}
        </ul>
        <a class="btn btn-primary wo-cta" href="${R}contact/" data-base="${R}contact/">Request a proposal for this scope ${icon('arrow')}</a>
      </div>
    </div>
  </div>
  <div class="container">
    <ul class="hero-stats">
      <li><strong data-count="40">40</strong><b>+</b><span>years of combined engineering experience</span></li>
      <li><strong data-count="${projects.length}">${projects.length}</strong><b>+</b><span>featured projects across Florida</span></li>
      <li><strong data-count="${fdotWorkTypes.length}">${fdotWorkTypes.length}</strong><span>FDOT prequalified work types</span></li>
      <li><strong data-count="3">3</strong><span>offices: Jacksonville, Gainesville, South Florida</span></li>
    </ul>
  </div>
  ${groundSection('hero-ground')}
</section>

${logoWall(R)}

<section class="section">
  <div class="container">
    <div class="section-head">
      <div><p class="eyebrow reveal">What we do</p><h2 class="reveal">Four disciplines. One accountable team.</h2></div>
      <a class="link-arrow reveal" href="${R}services/">All services ${icon('arrow')}</a>
    </div>
    <div class="service-grid">${services.map((s, i) => serviceCard(R, s, i)).join('')}</div>
  </div>
</section>

${fdotBlock()}

<section class="section journey-section">
  <div class="container">
    <div class="section-head center"><div><p class="eyebrow reveal">How we work</p><h2 class="reveal">From the ground up to final closeout</h2><p class="reveal muted">Follow the road: our teams hand off seamlessly at every phase of your project.</p></div></div>
    <div class="journey" data-journey>
      <div class="journey-road" aria-hidden="true"><div class="journey-progress"></div></div>
      ${journey.map(([k, n, t, d]) => `
      <div class="journey-stop">
        <span class="journey-marker">${n}</span>
        <a class="journey-card" href="${R}services/${svcByKey[k].slug}/">
          <span class="service-icon small">${icon(svcByKey[k].icon)}</span>
          <h3>${t}</h3><p>${d}</p><span class="more">${esc(svcByKey[k].name)} ${icon('arrow')}</span>
        </a>
      </div>`).join('')}
    </div>
  </div>
</section>

<section class="section photo-band">
  ${strataEdge()}
  <div class="container photo-band-grid">
    <figure class="reveal">${img(R, pimg('site/drill-rig-riverfront.webp'), 'CGM drill rig performing a soil boring on the St. Johns River waterfront in Jacksonville')}</figure>
    <div class="reveal">
      <p class="eyebrow light">In the field</p>
      <h2>Our own rigs. Our own labs. Our own people.</h2>
      <p class="big">From riverfront borings in downtown Jacksonville to karst investigations in Levy County, our crews drill, sample and test with equipment we own and operate, so your schedule never waits on a subcontractor.</p>
      <a class="btn btn-light" href="${R}services/${svcByKey.geo.slug}/">Geotechnical services ${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Where we are</p><h2 class="reveal">Three offices. Statewide reach.</h2></div><a class="link-arrow reveal" href="${R}locations/">All locations ${icon('arrow')}</a></div>
    ${floridaMap(R)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Our work</p><h2 class="reveal">Featured projects</h2></div><a class="link-arrow reveal" href="${R}projects/">All ${projects.length} projects ${icon('arrow')}</a></div>
    <div class="project-grid">${projects.slice(0, 6).map(projectCard(R)).join('')}</div>
  </div>
</section>

<section class="section rename">
  <div class="container rename-grid">
    <div class="reveal">
      <p class="eyebrow">A new name</p>
      <h2>NicNevol Engineering Services is now CGM Engineering Consultants.</h2>
      <p>Our legal name is now <strong>${esc(site.name)}</strong> The people you work with, the services we provide, our offices and our phone numbers stay exactly the same, and existing contracts continue without interruption.</p>
      <a class="link-arrow" href="${R}about/#new-name">Read about the change ${icon('arrow')}</a>
    </div>
    <div class="rename-visual reveal" aria-hidden="true">
      <span class="old-name">NicNevol</span>
      <svg viewBox="0 0 120 24"><path d="M0 12h110M100 4l10 8-10 8"/></svg>
      <img src="${R}assets/img/cgm-logo-stacked.webp" alt="" width="2000" height="986" loading="lazy">
    </div>
  </div>
</section>
${faqBlock(homeFaqs)}`,
  });
}

function servicesIndex() {
  page('services/', {
    title: 'Engineering Services in Florida | Geotechnical, CMT, CEI & Civil Design | CGM',
    desc: 'CGM Engineering Consultants services: geotechnical engineering, construction materials testing and inspection, CEI, and civil and roadway design throughout Florida.',
    current: 'services',
    schemas: [breadcrumbs('', [['Services', 'services/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Services', 'services/']]).html}
    <h1>Engineering services for every phase of construction</h1>
    <p class="lead">Geotechnical engineering, materials testing, inspection and design, delivered by one team that knows Florida ground.</p>
  </div>
</section>
<section class="section">
  <div class="container">
    ${services.map((s, i) => `
    <article class="service-row reveal${i % 2 ? ' flip' : ''}">
      <a class="service-row-photo" href="${R}services/${s.slug}/" tabindex="-1">${img(R, pimg(svcPhoto[s.key]), s.name)}</a>
      <div>
        <span class="service-icon">${icon(s.icon)}</span>
        <h2><a href="${R}services/${s.slug}/">${esc(s.name)}</a></h2>
        <p class="tagline">${esc(s.tagline)}</p>
        <p>${esc(s.summary)}</p>
        <ul class="pill-list">${s.items.slice(0, 5).map(([n]) => `<li>${esc(n)}</li>`).join('')}</ul>
        <a class="btn btn-primary" href="${R}services/${s.slug}/">Learn more</a>
      </div>
    </article>`).join('')}
  </div>
</section>
${fdotBlock()}`,
  });
}

function geoInteractive(R) {
  const layers = [
    { name: 'Topsoil', code: 'Organic', from: 0, to: 1, cls: 'l1', n: 'none', text: 'Organic topsoil is stripped before construction. Its thickness affects earthwork quantities and site preparation costs.' },
    { name: 'Fine sand', code: 'SP', from: 1, to: 8, cls: 'l2', n: '8 to 15', text: 'Clean fine sands are common across Florida and usually support shallow foundations after proper compaction.' },
    { name: 'Silty sand', code: 'SM', from: 8, to: 15, cls: 'l3', n: '5 to 10', text: 'Looser silty sands below the water table may need deeper compaction, ground improvement or deep foundations.' },
    { name: 'Clayey sand', code: 'SC', from: 15, to: 25, cls: 'l4', n: '10 to 20', text: 'Clay content lowers permeability and can cause long term settlement, which matters for ponds and heavily loaded structures.' },
    { name: 'Limestone', code: 'Rock', from: 25, to: 35, cls: 'l5', n: '50+', text: 'Florida limestone can provide strong bearing for deep foundations, but voids and karst features must be identified.' },
  ];
  const H = 35;
  return `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Interactive</p><h2 class="reveal">Read a Florida soil boring</h2><p class="muted reveal">Tap each layer of this illustrative boring log to see what it means for your design.</p></div></div>
    <div class="boring reveal" data-boring>
      <div class="boring-col">
        <div class="boring-scale">${[0, 5, 10, 15, 20, 25, 30, 35].map((d) => `<span style="top:${(d / H) * 100}%">${d} ft</span>`).join('')}</div>
        <div class="boring-layers">
          ${layers.map((l, i) => `<button class="layer ${l.cls}${i === 1 ? ' active' : ''}" style="height:${((l.to - l.from) / H) * 100}%" data-i="${i}"><span>${l.name} <em>${l.code}</em></span></button>`).join('')}
          <div class="water-table" style="top:${(5 / H) * 100}%"><span>▼ Groundwater ≈ 5 ft</span></div>
        </div>
      </div>
      <div class="boring-info" aria-live="polite">
        ${layers.map((l, i) => `<div class="layer-info${i === 1 ? ' active' : ''}" data-i="${i}">
          <p class="eyebrow">${l.from} to ${l.to} ft · ${l.code}</p>
          <h3>${l.name}</h3>
          <div class="n-value"><strong>${l.n}</strong><span>SPT N value (blows per foot)</span></div>
          <p>${l.text}</p></div>`).join('')}
        <p class="small muted">Illustrative example only. Every site is different, that is why we drill.</p>
      </div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <h2 class="reveal">Our drilling crews at work</h2>
    <div class="gallery">
      ${['site/hero-drill-rig.webp', 'site/drill-rig-sky.webp', 'site/drill-rig-street.webp', 'site/drill-truck.webp'].map((p, i) => `<figure class="reveal" style="--d:${i * 70}ms">${img(R, pimg(p), 'CGM geotechnical drill rig on a Florida project site')}</figure>`).join('')}
    </div>
  </div>
</section>`;
}

const cmtInteractive = (R, s) => `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Testing menu</p><h2 class="reveal">What we test in the field and lab</h2></div></div>
    <div class="tabs reveal" data-tabs>
      <div class="tab-list" role="tablist">${s.tabs.map((t, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${i}">${esc(t.name)}</button>`).join('')}</div>
      ${s.tabs.map((t, i) => `<div class="tab-panel${i === 0 ? ' active' : ''}" role="tabpanel" data-tab="${i}"><ul class="test-list">${t.tests.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>
</section>
<section class="section"><div class="container"><div class="gallery three">${['site/lab-testing.webp', 'site/materials-clipboard.webp', 'site/asphalt-roller.webp'].map((p, i) => `<figure class="reveal" style="--d:${i * 70}ms">${img(R, pimg(p), 'CGM construction materials testing')}</figure>`).join('')}</div></div></section>`;

const ceiInteractive = (R, s) => `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Project lifecycle</p><h2 class="reveal">CEI support at every phase</h2></div></div>
    <div class="phases reveal" data-tabs>
      <div class="phase-track" role="tablist">${s.phases.map((p, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(p.name)}</button>`).join('')}</div>
      ${s.phases.map((p, i) => `<div class="tab-panel${i === 0 ? ' active' : ''}" role="tabpanel" data-tab="${i}"><ul class="test-list">${p.tasks.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>
</section>
<section class="section"><div class="container"><div class="gallery three">${['site/cei-inspector.webp', 'site/cei-site.webp', 'site/bridge-underside.webp'].map((p, i) => `<figure class="reveal" style="--d:${i * 70}ms">${img(R, pimg(p), 'CGM construction engineering and inspection')}</figure>`).join('')}</div></div></section>`;

const civilInteractive = (R) => `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Under one roof</p><h2 class="reveal">Design informed by the field</h2></div></div>
    <div class="roof-grid">
      ${['geo', 'cmt', 'cei'].map((k, i) => `<a class="roof-card reveal" style="--d:${i * 80}ms" href="${R}services/${svcByKey[k].slug}/">${icon(svcByKey[k].icon)}<h3>${esc(svcByKey[k].name)}</h3><p>${esc(svcByKey[k].summary)}</p></a>`).join('')}
    </div>
  </div>
</section>
<section class="section"><div class="container"><div class="gallery two">${['site/civil-design.webp', 'site/plans.webp'].map((p, i) => `<figure class="reveal" style="--d:${i * 70}ms">${img(R, pimg(p), 'CGM civil and roadway design')}</figure>`).join('')}</div></div></section>`;

const fdotFor = { geo: ['9.1', '9.2', '9.4.1', '9.5'], cmt: ['9.2', '9.3', '10.3'], cei: ['10.1', '10.3'], civil: ['3.1', '7.1'] };

function servicePage(s) {
  const url = `services/${s.slug}/`;
  const bc = [['Services', 'services/'], [s.name, url]];
  const related = projects.filter((p) => p.services.includes(s.key));
  const interactive = { geo: geoInteractive, cmt: cmtInteractive, cei: ceiInteractive, civil: civilInteractive }[s.key];
  const wt = fdotWorkTypes.filter(([c]) => fdotFor[s.key].includes(c));
  page(url, {
    title: s.seoTitle + ' | CGM',
    desc: s.seoDesc,
    current: 'services',
    ogImage: 'assets/img/' + svcPhoto[s.key],
    schemas: [
      breadcrumbs('', bc).schema,
      faqSchema(s.faqs),
      { '@context': 'https://schema.org', '@type': 'Service', name: s.name, serviceType: s.name, description: clean(s.seoDesc), provider: { '@id': `${site.domain}/#organization` }, areaServed: offices.map((o) => ({ '@type': 'City', name: `${o.locality}, FL` })).concat([{ '@type': 'State', name: 'Florida' }]) },
    ],
    body: (R) => `
<section class="page-hero has-photo">
  <div class="page-hero-photo" aria-hidden="true">${img(R, pimg(svcPhoto[s.key]), '', '', ' fetchpriority="high"')}</div>
  <div class="container">
    ${breadcrumbs(R, bc).html}
    <h1>${esc(s.name)} in Florida</h1>
    <p class="lead">${esc(s.tagline)}</p>
    <div class="hero-actions"><a class="btn btn-light" href="${R}contact/?service=${s.key}">Request a Proposal</a><a class="btn btn-outline-light" href="${tel(site.mainPhone)}">${icon('phone')} ${site.mainPhone}</a></div>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal"><p class="eyebrow">Overview</p><p class="big">${esc(s.intro)}</p></div>
    <aside class="side-card reveal">
      <h2>FDOT prequalified</h2>
      <ul class="fdot-mini">${wt.map(([c, n]) => `<li><span class="fdot-code">${c}</span><span>${esc(n)}</span></li>`).join('')}</ul>
      <h2 class="mt">Offices</h2>
      <ul class="side-offices">${offices.map((o) => `<li><a href="${R}locations/${o.slug}/"><strong>${esc(o.city)}</strong><span>${o.phones[0]}</span></a></li>`).join('')}</ul>
    </aside>
  </div>
</section>
<section class="section pt0">
  <div class="container">
    <h2 class="reveal">What we provide</h2>
    <div class="item-grid">${s.items.map(([n, d], i) => `<div class="item reveal" style="--d:${(i % 3) * 60}ms"><span class="item-num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(n)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
  </div>
</section>
${interactive(R, s)}
${related.length ? `<section class="section section-tint"><div class="container"><div class="section-head"><div><h2 class="reveal">${esc(s.short)} projects</h2></div><a class="link-arrow reveal" href="${R}projects/?service=${s.key}">All ${related.length} ${esc(s.short)} projects ${icon('arrow')}</a></div><div class="project-grid">${related.slice(0, 6).map(projectCard(R)).join('')}</div></div></section>` : ''}
<section class="section">
  <div class="container">
    <h2 class="reveal">${esc(s.short)} services near you</h2>
    <div class="loc-links">${offices.map((o) => `<a class="loc-link reveal" href="${R}locations/${o.slug}/"><span class="code">${o.code}</span><span><strong>${esc(s.short)} in ${esc(o.city)}</strong><small>${o.counties.slice(0, 4).join(', ')} counties</small></span>${icon('arrow')}</a>`).join('')}</div>
  </div>
</section>
${faqBlock(s.faqs, `${s.short} questions`)}
<section class="section pt0"><div class="container"><h2 class="reveal">Other services</h2><div class="service-grid three">${services.filter((x) => x !== s).map((x, i) => serviceCard(R, x, i)).join('')}</div></div></section>`,
  });
}

function locationsIndex() {
  page('locations/', {
    title: 'Office Locations | Jacksonville, Gainesville & South Florida | CGM Engineering',
    desc: 'CGM Engineering Consultants offices in Jacksonville (3728 Philips Hwy), Gainesville (4131 NW 28th Ln) and Sunrise, South Florida (5405 NW 102nd Ave). Addresses, phones and directions.',
    current: 'locations',
    schemas: [breadcrumbs('', [['Locations', 'locations/']]).schema, { '@context': 'https://schema.org', '@graph': offices.map(localBusiness) }],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Locations', 'locations/']]).html}
    <h1>Our offices across Florida</h1>
    <p class="lead">Local teams in Northeast, North Central and South Florida, close to your site and ready to mobilize.</p>
  </div>
</section>
<section class="section">
  <div class="container">${floridaMap(R)}</div>
</section>
<section class="section pt0">
  <div class="container office-grid">${offices.map((o) => officeCard(R, o)).join('')}</div>
</section>`,
  });
}

function locationPage(o) {
  const url = `locations/${o.slug}/`;
  const bc = [['Locations', 'locations/'], [o.city, url]];
  const local = projects.filter((p) => p.region === o.key);
  const faqs = [
    [`Where is your ${o.city} office?`, `Our ${o.city} office is located at ${fullAddress(o)}. Call ${o.phones[0]} or email ${site.email}.`],
    [`Which areas does your ${o.city} office serve?`, `Our ${o.city} team serves ${o.counties.join(', ')} counties, including ${o.cities.slice(0, 6).join(', ')} and surrounding communities.`],
    [`What services are available from the ${o.city} office?`, 'Geotechnical engineering, construction materials testing and inspection, construction engineering and inspection (CEI), and civil and roadway design.'],
    ['What are your office hours?', `${site.hours}.`],
  ];
  page(url, {
    title: `${o.seoTitle} | CGM`,
    desc: o.seoDesc,
    current: 'locations',
    schemas: [breadcrumbs('', bc).schema, { '@context': 'https://schema.org', ...localBusiness(o) }, faqSchema(faqs)],
    body: (R) => `
<section class="page-hero">
  <div class="container page-hero-grid">
    <div>${breadcrumbs(R, bc).html}
      <h1>${esc(o.seoTitle.replace(/ \(Sunrise, FL\)/, ''))}</h1>
      <p class="lead">${esc(site.name)} · ${esc(o.badge)} office</p>
      <div class="hero-actions"><a class="btn btn-light" href="${tel(o.phones[0])}">${icon('phone')} ${o.phones[0]}</a><a class="btn btn-outline-light" href="${mapsLink(o)}" target="_blank" rel="noopener">Get directions</a></div>
    </div>
    <div class="page-hero-code" aria-hidden="true">${o.code}</div>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal"><p class="big">${esc(o.intro)}</p><p>${esc(o.lab)}</p></div>
    ${officeCard(R, o, { link: false })}
  </div>
</section>
<section class="section pt0">
  <div class="container">
    <div class="map-embed reveal"><iframe title="Map to CGM ${attr(o.city)} office" src="${mapsEmbed(o)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
  </div>
</section>
<section class="section section-tint">
  <div class="container">
    <h2 class="reveal">Services in ${esc(o.city)}</h2>
    <div class="service-grid">${services.map((s, i) => serviceCard(R, s, i)).join('')}</div>
  </div>
</section>
<section class="section">
  <div class="container areas">
    <div class="reveal"><h2>Areas we serve</h2><p class="muted">Our ${esc(o.city)} team works throughout ${esc(o.region)}.</p></div>
    <div class="reveal"><h3>Counties</h3><ul class="pill-list">${o.counties.map((c) => `<li>${c} County</li>`).join('')}</ul>
    <h3>Communities</h3><ul class="pill-list">${o.cities.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>
  </div>
</section>
${local.length ? `<section class="section pt0"><div class="container"><div class="section-head"><div><h2 class="reveal">Projects in ${esc(o.region)}</h2></div><a class="link-arrow reveal" href="${R}projects/?region=${o.key}">All ${local.length} projects ${icon('arrow')}</a></div><div class="project-grid">${local.slice(0, 6).map(projectCard(R)).join('')}</div></div></section>` : ''}
${faqBlock(faqs, `${o.city} office questions`)}
<section class="section pt0"><div class="container"><h2 class="reveal">Other offices</h2><div class="office-grid two">${offices.filter((x) => x !== o).map((x) => officeCard(R, x)).join('')}</div></div></section>`,
  });
}

function projectsPage() {
  const regions = ['jax', 'gvl', 'sf', 'Florida'].filter((r) => projects.some((p) => p.region === r));
  page('projects/', {
    title: 'Projects | Geotechnical, CMT, CEI & Design Experience in Florida | CGM Engineering',
    desc: `${projects.length} projects by CGM Engineering Consultants for FDOT, City of Jacksonville, JTA, University of Florida, FDEP, airports, counties and private owners across Florida.`,
    current: 'projects',
    schemas: [breadcrumbs('', [['Projects', 'projects/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Projects', 'projects/']]).html}
    <h1>Project experience across Florida</h1>
    <p class="lead">${projects.length} projects for FDOT, cities, counties, transit and aviation authorities, universities and private owners.</p>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="filter-bar">
      <div class="filters" data-filter-group="service" role="group" aria-label="Filter by service">
        <span class="filter-label">Service</span>
        <button class="chip" aria-pressed="true" data-filter="all">All</button>
        ${services.map((s) => `<button class="chip" aria-pressed="false" data-filter="${s.key}">${esc(s.short)}</button>`).join('')}
      </div>
      <div class="filters" data-filter-group="region" role="group" aria-label="Filter by region">
        <span class="filter-label">Region</span>
        <button class="chip" aria-pressed="true" data-filter="all">All</button>
        ${regions.map((r) => `<button class="chip" aria-pressed="false" data-filter="${r}">${esc(regionName(r))}</button>`).join('')}
      </div>
    </div>
    <p class="result-count muted" aria-live="polite"></p>
    <div class="project-grid" data-filter-target>${projects.map(projectCard(R)).join('')}</div>
    <p class="empty-state" hidden>No projects match those filters yet. <button class="link-button" data-reset>Show all projects</button></p>
  </div>
</section>`,
  });
}

function projectPage(p) {
  const url = `projects/${p.slug}/`;
  const name = title(p.name);
  const bc = [['Projects', 'projects/'], [name, url]];
  const similar = projects.filter((x) => x !== p && x.services.some((k) => p.services.includes(k))).slice(0, 3);
  const office = officeByKey[p.region];
  // Old pages put "CGM Responsibilities" inside a paragraph: split it into its own heading.
  const sections = [];
  for (const s of p.sections) {
    const idx = s.paragraphs.findIndex((x) => /Responsibilities:?$/i.test(x.trim()));
    if (idx >= 0) {
      if (idx > 0) sections.push({ heading: s.heading, paragraphs: s.paragraphs.slice(0, idx), items: [] });
      sections.push({ heading: 'Our responsibilities', paragraphs: s.paragraphs.slice(idx + 1), items: s.items });
    } else sections.push(s);
  }
  page(url, {
    title: `${name} | ${p.services.map((k) => svcByKey[k].short).join(' & ')} | CGM Engineering`,
    desc: clean(p.desc).slice(0, 155),
    current: 'projects',
    ogImage: p.image ? p.image.src : '',
    schemas: [breadcrumbs('', bc).schema],
    body: (R) => `
<section class="page-hero has-photo">
  <div class="page-hero-photo" aria-hidden="true">${img(R, p.image, '', '', ' fetchpriority="high"')}</div>
  <div class="container">${breadcrumbs(R, bc).html}
    <div class="project-top">${p.services.map((k) => `<span class="tag light">${esc(svcByKey[k].name)}</span>`).join('')}</div>
    <h1>${esc(name)}</h1>
    <p class="lead">${esc(p.location)}</p>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="project-content">
      ${p.image ? `<figure class="project-figure reveal">${img(R, p.image, name)}</figure>` : ''}
      ${sections.map((s) => `
      <div class="reveal">
        ${s.heading ? `<h2>${esc(s.heading)}</h2>` : ''}
        ${s.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('')}
        ${s.items.length ? `<ul class="check-list">${s.items.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
      </div>`).join('')}
    </div>
    <aside class="side-card sticky reveal">
      <h2>Project facts</h2>
      <dl class="glance">
        <div><dt>Client</dt><dd>${esc(p.client || 'Private owner')}</dd></div>
        <div><dt>Location</dt><dd>${esc(p.location)}</dd></div>
        ${p.markets ? `<div><dt>Markets</dt><dd>${esc(p.markets.replace(/ · /g, ', '))}</dd></div>` : ''}
        ${p.serviceList ? `<div><dt>Services</dt><dd>${esc(p.serviceList)}</dd></div>` : ''}
        ${p.duration ? `<div><dt>Duration</dt><dd>${esc(p.duration)}</dd></div>` : ''}
        ${office ? `<div><dt>Office</dt><dd><a href="${R}locations/${office.slug}/">${esc(office.city)}</a></dd></div>` : ''}
      </dl>
      <a class="btn btn-primary full" href="${R}contact/?service=${p.services[0]}">Discuss a similar project</a>
    </aside>
  </div>
</section>
${similar.length ? `<section class="section section-tint"><div class="container"><div class="section-head"><div><h2 class="reveal">Similar projects</h2></div><a class="link-arrow reveal" href="${R}projects/">All projects ${icon('arrow')}</a></div><div class="project-grid">${similar.map(projectCard(R)).join('')}</div></div></section>` : ''}`,
  });
}

function aboutPage() {
  const faqs = homeFaqs.slice(0, 1).concat([
    ['Do I need to update contracts, W-9s or vendor records?', 'Because our legal name has changed, we will provide updated documentation for your vendor records. Contact us at info@cgmengineers.com and we will send what you need.'],
    ['Are your certifications still valid?', 'Yes. Our FDOT prequalification, DBE, SBE, LSBE and JSEB certifications and our laboratory accreditations continue under CGM Engineering Consultants, Inc.'],
  ]);
  page('about/', {
    title: 'About CGM Engineering Consultants (formerly NicNevol Engineering Services)',
    desc: 'CGM Engineering Consultants, Inc., formerly NicNevol Engineering Services, Inc., is a multidisciplinary engineering firm based in Jacksonville, founded in 2015 and serving all of Florida.',
    current: 'about',
    schemas: [breadcrumbs('', [['About', 'about/']]).schema, faqSchema(faqs)],
    body: (R) => `
<section class="page-hero has-photo">
  <div class="page-hero-photo" aria-hidden="true">${img(R, pimg('site/drill-rig-riverfront.webp'), '', '', ' fetchpriority="high"')}</div>
  <div class="container">${breadcrumbs(R, [['About', 'about/']]).html}
    <h1>Reliable solutions from a team with 40+ years of experience</h1>
    <p class="lead">A multidisciplinary engineering firm based in Jacksonville and serving Florida since ${site.founded}.</p>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal">
      <p class="eyebrow">Who we are</p>
      <p class="big">CGM Engineering Consultants, Inc. was founded in 2015, as NicNevol Engineering Services, to deliver high quality geotechnical engineering, construction engineering and inspection (CEI), materials testing, and civil and transportation design across Florida.</p>
      <p class="eyebrow mt">Our philosophy</p>
      <p>We believe lasting results come from honesty, integrity and commitment. We foster collaboration, respect every voice, and build strong partnerships that strengthen both our company and the communities we serve.</p>
    </div>
    <aside class="side-card reveal">
      <h2>At a glance</h2>
      <dl class="glance">
        <div><dt>Founded</dt><dd>${site.founded}</dd></div>
        <div><dt>Headquarters</dt><dd>Jacksonville, FL</dd></div>
        <div><dt>Offices</dt><dd>Jacksonville · Gainesville · Sunrise</dd></div>
        <div><dt>FDOT work types</dt><dd>${fdotWorkTypes.length} prequalified</dd></div>
        <div><dt>Certifications</dt><dd>DBE · SBE · LSBE · JSEB</dd></div>
      </dl>
    </aside>
  </div>
</section>
<section class="section section-tint" id="team">
  <div class="container">
    <p class="eyebrow reveal">Leadership</p>
    <h2 class="reveal">Meet our leadership</h2>
    <div class="leader-grid">
      ${leaders.map((t, i) => `
      <article class="person leader reveal" style="--d:${i * 80}ms">
        <div class="person-photo">${img(R, pimg(t.photo), t.name)}</div>
        <div class="person-body">
          <h3>${esc(t.name)}</h3>
          <p class="person-role">${esc(t.role)}</p>
          <p>${esc(t.bio)}</p>
          ${t.creds && t.creds.length ? `<details><summary>Credentials</summary><ul>${t.creds.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></details>` : ''}
        </div>
      </article>`).join('')}
    </div>
    <div class="team-cta reveal">
      <div>
        <h3>Behind every project is a team of engineers, geologists, inspectors and technicians.</h3>
        <p>Meet more of our people on LinkedIn, or join us.</p>
      </div>
      <div class="team-cta-actions">
        <a class="btn btn-primary" href="${site.linkedin}" target="_blank" rel="noopener">${icon('linkedin')} Meet our team on LinkedIn</a>
        <a class="btn btn-ghost" href="mailto:${site.email}?subject=${encodeURIComponent('Resume: career opportunity')}">${icon('mail')} Join our team: send your resume</a>
      </div>
    </div>
  </div>
</section>
<section class="section" id="new-name">
  <div class="container rename-grid">
    <div class="reveal">
      <p class="eyebrow">Our new name</p>
      <h2>NicNevol Engineering Services, Inc. is now CGM Engineering Consultants, Inc.</h2>
      <p>Our new name reflects who we have become: a multidisciplinary engineering consultancy serving all of Florida. Only the name and website have changed.</p>
      <ul class="check-list">
        <li>${icon('check')}<span>Same team and project managers</span></li>
        <li>${icon('check')}<span>Same services and laboratories</span></li>
        <li>${icon('check')}<span>Same offices and phone numbers</span></li>
        <li>${icon('check')}<span>Existing contracts continue without interruption</span></li>
        <li>${icon('check')}<span>New website cgmengineers.com and email ${site.email}</span></li>
      </ul>
    </div>
    <div class="rename-visual reveal" aria-hidden="true">
      <span class="old-name">NicNevol</span>
      <svg viewBox="0 0 120 24"><path d="M0 12h110M100 4l10 8-10 8"/></svg>
      <img src="${R}assets/img/cgm-logo-stacked.webp" alt="" width="2000" height="986" loading="lazy">
    </div>
  </div>
</section>
<section class="section section-tint">
  <div class="container">
    <p class="eyebrow reveal">Certifications</p>
    <h2 class="reveal">Government and business certifications</h2>
    <p class="muted reveal">Recognized by federal, state and local agencies for meeting high standards of quality and diversity.</p>
    ${certStrip(R)}
    <div class="cred-grid">${credentials.map(([a, b], i) => `<div class="cred-card reveal" style="--d:${(i % 4) * 60}ms"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('')}</div>
  </div>
</section>
${fdotBlock()}
${logoWall(R, 'Clients and partners')}
${faqBlock(faqs, 'About the name change')}`,
  });
}

const articleCard = (R) => (a, i = 0) => `
<a class="article-card reveal" style="--d:${(i % 3) * 70}ms" href="${R}insights/${a.slug}/">
  <span class="article-photo">${img(R, a.cover, '')}</span>
  <span class="article-body"><span class="tag">${esc(a.category)}</span><h3>${esc(a.title)}</h3><span class="more">Read article ${icon('arrow')}</span></span>
</a>`;

function insightsIndex() {
  page('insights/', {
    title: 'Insights | Geotechnical, Materials Testing & CEI Articles | CGM Engineering',
    desc: 'Articles from CGM Engineering Consultants on geotechnical engineering, soil borings, construction materials testing and CEI in Florida.',
    current: 'insights',
    schemas: [breadcrumbs('', [['Insights', 'insights/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Insights', 'insights/']]).html}
    <h1>Insights from the field</h1>
    <p class="lead one-line">Practical guidance on Florida soils, testing and inspection from our engineers.</p>
  </div>
</section>
<section class="section">
  <div class="container"><div class="article-grid">${articles.map(articleCard(R)).join('')}</div></div>
</section>`,
  });
}

function articlePage(a) {
  const url = `insights/${a.slug}/`;
  const bc = [['Insights', 'insights/'], [a.title, url]];
  const first = a.body.find(([t]) => t === 'p');
  const others = articles.filter((x) => x !== a).slice(0, 3);
  const render = (R) => {
    let html = '', list = false, imgI = 0, h2s = 0;
    for (const [t, x] of a.body) {
      if (t === 'li') { if (!list) { html += '<ul class="check-list">'; list = true; } html += `<li>${icon('check')}<span>${esc(x)}</span></li>`; continue; }
      if (list) { html += '</ul>'; list = false; }
      if (t === 'h2' || t === 'h3' || t === 'h4') {
        const tag = t === 'h4' ? 'h3' : t;
        if (t === 'h2' && h2s++ > 0 && a.images[imgI]) html += `<figure>${img(R, a.images[imgI++], 'CGM engineering work in Florida')}</figure>`;
        html += `<${tag}>${esc(x)}</${tag}>`;
      } else html += `<p>${esc(x)}</p>`;
    }
    if (list) html += '</ul>';
    while (a.images[imgI]) html += `<figure>${img(R, a.images[imgI++], 'CGM engineering work in Florida')}</figure>`;
    return html;
  };
  page(url, {
    title: `${a.title} | CGM Engineering`,
    desc: clean(first ? first[1] : a.title).slice(0, 155),
    current: 'insights',
    ogImage: a.cover ? a.cover.src : '',
    schemas: [breadcrumbs('', bc).schema, { '@context': 'https://schema.org', '@type': 'Article', headline: clean(a.title), ...(a.cover ? { image: `${site.domain}/${a.cover.src}` } : {}), author: { '@id': `${site.domain}/#organization` }, publisher: { '@id': `${site.domain}/#organization` } }],
    body: (R) => `
<section class="page-hero has-photo">
  <div class="page-hero-photo" aria-hidden="true">${img(R, a.cover, '', '', ' fetchpriority="high"')}</div>
  <div class="container">${breadcrumbs(R, bc).html}
    <span class="tag light">${esc(a.category)}</span>
    <h1>${esc(a.title)}</h1>
  </div>
</section>
<section class="section">
  <div class="container narrow article">${render(R)}
    <div class="article-cta"><p><strong>Have a project that needs this?</strong> Our engineers can help.</p><a class="btn btn-primary" href="${R}contact/">Talk to an engineer</a></div>
  </div>
</section>
<section class="section section-tint"><div class="container"><h2 class="reveal">More insights</h2><div class="article-grid">${others.map(articleCard(R)).join('')}</div></div></section>`,
  });
}

function careersPage() {
  page('careers/', {
    title: 'Careers | Engineering Jobs in Jacksonville, Gainesville & South Florida | CGM',
    desc: 'Grow your career with CGM Engineering Consultants, a company built on trust and collaboration. Geotechnical, materials testing, CEI and design careers in Florida.',
    schemas: [breadcrumbs('', [['Careers', 'careers/']]).schema],
    body: (R) => `
<section class="page-hero has-photo">
  <div class="page-hero-photo" aria-hidden="true">${img(R, pimg('site/drill-rig-street.webp'), '', '', ' fetchpriority="high"')}</div>
  <div class="container">${breadcrumbs(R, [['Careers', 'careers/']]).html}
    <h1>Grow your career with us</h1>
    <p class="lead">A company built on trust and collaboration.</p>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal">
      <p class="big">We are always looking for engineers, geologists, inspectors and technicians who care about doing the work right. Join a team that drills, tests, designs and inspects across Florida.</p>
      <ul class="check-list">
        <li>${icon('check')}<span>Geotechnical engineers and geologists</span></li>
        <li>${icon('check')}<span>CEI inspectors and project engineers</span></li>
        <li>${icon('check')}<span>Materials testing technicians (ACI, FDOT CTQP)</span></li>
        <li>${icon('check')}<span>Roadway design engineers</span></li>
        <li>${icon('check')}<span>Drill crews</span></li>
      </ul>
    </div>
    <aside class="side-card reveal">
      <h2>Apply</h2>
      <p>Send your resume and the position you are interested in.</p>
      <a class="btn btn-primary full" href="mailto:${site.email}?subject=${encodeURIComponent('Career opportunity')}">${icon('mail')} Email your resume</a>
    </aside>
  </div>
</section>`,
  });
}

function contactPage() {
  page('contact/', {
    title: 'Contact CGM Engineering Consultants | Request a Proposal',
    desc: 'Request a proposal or contact CGM Engineering Consultants. Jacksonville 904.423.1083 · Gainesville 352.363.2907 · South Florida 954.406.0082 · info@cgmengineers.com.',
    current: 'contact',
    schemas: [breadcrumbs('', [['Contact', 'contact/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Contact', 'contact/']]).html}
    <h1>Let's talk about your project</h1>
    <p class="lead">Request a proposal, schedule testing or ask a question. ${esc(site.hours)}.</p>
  </div>
</section>
<section class="section">
  <div class="container contact-grid">
    <form class="contact-form reveal" data-contact novalidate>
      <h2>Request a proposal</h2>
      <div class="field-row">
        <label>Name *<input name="name" required autocomplete="name"></label>
        <label>Company<input name="company" autocomplete="organization"></label>
      </div>
      <div class="field-row">
        <label>Email *<input type="email" name="email" required autocomplete="email"></label>
        <label>Phone<input type="tel" name="phone" autocomplete="tel"></label>
      </div>
      <fieldset>
        <legend>Services needed</legend>
        <div class="check-chips">${services.map((s) => `<label class="check-chip"><input type="checkbox" name="service" value="${attr(s.name)}" data-key="${s.key}"><span>${esc(s.short)}</span></label>`).join('')}</div>
      </fieldset>
      <div class="field-row">
        <label>Project location<input name="location" placeholder="City or county"></label>
        <label>Nearest office<select name="office">${offices.map((o) => `<option>${esc(o.city)}</option>`).join('')}</select></label>
      </div>
      <label>Project details *<textarea name="message" rows="5" required placeholder="Project type, size, schedule"></textarea></label>
      <button class="btn btn-primary" type="submit">Send request ${icon('arrow')}</button>
      <p class="form-note small muted">Submitting opens your email app with the message ready to send to ${site.email}.</p>
      <p class="form-error" role="alert" hidden>Please fill in your name, a valid email and project details.</p>
    </form>
    <div class="contact-side">
      <div class="quick-contact reveal">
        <a href="${tel(site.mainPhone)}">${icon('phone')}<span><small>Call headquarters</small>${site.mainPhone}</span></a>
        <a href="mailto:${site.email}">${icon('mail')}<span><small>Email</small>${site.email}</span></a>
        <p>${icon('clock')}<span><small>Hours</small>${esc(site.hours)}</span></p>
      </div>
      ${offices.map((o) => officeCard(R, o)).join('')}
    </div>
  </div>
</section>`,
  });
}

function notFound() {
  page('404/', {
    title: 'Page not found | CGM Engineering Consultants',
    desc: 'The page you are looking for could not be found.',
    body: (R) => `
<section class="page-hero"><div class="container"><h1>We hit rock here.</h1><p class="lead">The page you are looking for has moved. If you followed a link from NicNevol, everything now lives here at CGM Engineering Consultants.</p>
<div class="hero-actions"><a class="btn btn-light" href="${R || './'}">Go to home</a><a class="btn btn-outline-light" href="${R}projects/">See projects</a></div></div></section>`,
  });
  sitemap.pop();
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });

home();
servicesIndex();
services.forEach(servicePage);
locationsIndex();
offices.forEach(locationPage);
projectsPage();
projects.forEach(projectPage);
aboutPage();
insightsIndex();
articles.forEach(articlePage);
careersPage();
contactPage();
notFound();
fs.writeFileSync(path.join(OUT, '404.html'), fs.readFileSync(path.join(OUT, '404', 'index.html'), 'utf8').replace(/(href|src)="\.\.\//g, '$1="/'));

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), PRODUCTION
  ? `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`
  : '# Preview build: keep search engines out until launch.\nUser-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
if (PRODUCTION) fs.writeFileSync(path.join(OUT, 'CNAME'), 'www.cgmengineers.com\n');

// 301 redirect map from the old nicnevol.com URLs (for the domain move).
const S = (k) => `/services/${svcByKey[k].slug}/`;
const redirects = [
  ['/', '/'], ['/about/', '/about/'], ['/services/', '/services/'],
  ['/geotechnical-engineering-services/', S('geo')],
  ['/construction-materials-testing-cmt-inspection/', S('cmt')],
  ['/construction-engineering-and-inspection-cei/', S('cei')],
  ['/civil-and-roadway-designs/', S('civil')], ['/civil-transportation-designs/', S('civil')],
  ['/contact-2/', '/contact/'], ['/request-a-proposal/', '/contact/'], ['/career-opportunities/', '/careers/'],
  ['/blog/', '/insights/'], ['/nicnevol-blog/', '/insights/'], ['/portfolio/', '/projects/'],
  ['/project/gale-lemerand-stadium-road-uf-2/', '/projects/'],
  ...projects.map((p) => [`/project/${p.oldSlug}/`, `/projects/${p.slug}/`]),
  ...articles.map((a) => [`/${a.oldPath.replace(/^\/|\/$/g, '')}/`, `/insights/${a.slug}/`]),
];
fs.writeFileSync(path.join(SRC, '..', 'nicnevol-redirects.csv'), 'old_url,new_url\n' + redirects.map(([a, b]) => `https://nicnevol.com${a},https://www.cgmengineers.com${b}`).join('\n') + '\n');

// Netlify _redirects: once nicnevol.com (and www) are added to the Netlify site as
// domain aliases, every old URL 301s to its new page; anything unknown goes home.
if (PRODUCTION) {
  const hosts = ['nicnevol.com', 'www.nicnevol.com'].flatMap((h) => [`https://${h}`, `http://${h}`]);
  const lines = ['# Generated by src/build.mjs --production. Old nicnevol.com URLs -> www.cgmengineers.com'];
  for (const h of hosts) {
    for (const [a, b] of redirects) lines.push(`${h}${a}  https://www.cgmengineers.com${b}  301!`);
    lines.push(`${h}/*  https://www.cgmengineers.com/  301!`);
  }
  fs.writeFileSync(path.join(OUT, '_redirects'), lines.join('\n') + '\n');
}

console.log(`Built ${sitemap.length} pages into docs/ (${PRODUCTION ? 'PRODUCTION' : 'preview, noindex'})`);
