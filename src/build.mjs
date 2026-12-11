// Static site generator for www.cgmengineers.com (no dependencies).
//   node src/build.mjs               -> preview build (noindex, safe to view online)
//   node src/build.mjs --production  -> launch build (indexable by Google)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, offices, services, projects, credentials, homeFaqs } from './data.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(SRC, '..', 'docs');
const PRODUCTION = process.argv.includes('--production');
const fl = JSON.parse(fs.readFileSync(path.join(SRC, 'florida.json'), 'utf8'));
const year = new Date().getFullYear();
const ASSET_VERSION = Date.now().toString(36);

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tel = (p) => 'tel:+1' + p.replace(/\D/g, '');
const featuredSlugs = ['sr-49-us-129-mill-resurface', 'moncrief-creek-bridge-replacement', 'rivers-edge-iii-rivertown-roundabout', 'gale-lemerand-stadium-road-uf', 'williston-airport-bulk-hangar', 'jta-solicitation-20-013'];
const featured = featuredSlugs.map((sl) => projects.find((p) => p.slug === sl));
const svcByKey = Object.fromEntries(services.map((s) => [s.key, s]));
const officeByKey = Object.fromEntries(offices.map((o) => [o.key, o]));
const fullAddress = (o) => `${o.street}, ${o.locality}, FL ${o.zip}`;
const mapsLink = (o) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(fullAddress(o));
const mapsEmbed = (o) => 'https://maps.google.com/maps?q=' + encodeURIComponent(fullAddress(o)) + '&z=15&output=embed';
const regionName = (r) => (officeByKey[r] ? officeByKey[r].region : r);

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
};
const icon = (name, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${icons[name]}</svg>`;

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
      <a href="${R}contact/"${cur('contact')} class="btn btn-primary nav-cta">Request a Proposal</a>
    </nav>
  </div>
</header>`;
}

function footer(R) {
  const officeCols = offices.map((o) => `
      <div class="footer-office">
        <h3>${esc(o.city)}${o.badge === 'Headquarters' ? ' <small>HQ</small>' : ''}</h3>
        <p>${esc(o.street)}<br>${esc(o.locality)}, FL ${o.zip}</p>
        <p>${o.phones.map((p) => `<a href="${tel(p)}">${p}</a>`).join('<br>')}${o.fax ? `<br><span class="muted">Fax ${o.fax}</span>` : ''}</p>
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
</section>
<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <img src="${R}assets/img/cgm-logo-stacked.webp" alt="CGM Engineering Consultants" width="2000" height="986" loading="lazy">
      <p>Geotechnical engineering, materials testing, CEI and civil design across Florida.</p>
      <p class="muted small">Formerly ${esc(site.formerName)}</p>
    </div>
    <div>
      <h3>Services</h3>
      <ul>${services.map((s) => `<li><a href="${R}services/${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul>
      <h3 class="mt">Company</h3>
      <ul><li><a href="${R}about/">About us</a></li><li><a href="${R}projects/">Projects</a></li><li><a href="${R}contact/">Contact</a></li></ul>
    </div>
    <div class="footer-offices">${officeCols}
      <p class="muted small">${icon('clock')} ${site.hours} · <a href="mailto:${site.email}">${site.email}</a></p>
    </div>
  </div>
  <div class="container footer-bottom">
    <p>© ${year} ${esc(site.name)} All rights reserved.</p>
    <p>Certified DBE · LSBE · JSEB</p>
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
  const html = `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items.map(([n, p], i) => i === items.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${R}${p}">${esc(n)}</a></li>`).join('')}</ol></nav>`;
  const schema = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: site.domain + '/' + p })) };
  return { html, schema };
}

const faqSchema = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqBlock = (faqs, title = 'Frequently asked questions') => `
<section class="section faq-section">
  <div class="container narrow">
    <p class="eyebrow reveal">FAQ</p>
    <h2 class="reveal">${esc(title)}</h2>
    <div class="faq">${faqs.map(([q, a]) => `<details class="reveal"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>`;

function localBusiness(o) {
  return {
    '@type': ['LocalBusiness', 'ProfessionalService'],
    '@id': `${site.domain}/locations/${o.slug}/#office`,
    name: `${site.name} – ${o.city}`,
    url: `${site.domain}/locations/${o.slug}/`,
    image: `${site.domain}/assets/img/og-image.png`,
    telephone: '+1-' + o.phones[0].replace(/\./g, '-'),
    ...(o.fax ? { faxNumber: '+1-' + o.fax.replace(/\./g, '-') } : {}),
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
  telephone: '+1-904-423-1083',
  foundingDate: site.founded,
  areaServed: { '@type': 'State', name: 'Florida' },
  knowsAbout: services.map((s) => s.name),
  department: offices.map(localBusiness),
};

const sitemap = [];
function page(urlPath, { title, desc, body, schemas = [], current = '', bodyClass = '' }) {
  const depth = urlPath ? urlPath.split('/').filter(Boolean).length : 0;
  const R = '../'.repeat(depth);
  const canonical = site.domain + '/' + urlPath;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add('js')</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${PRODUCTION ? '<meta name="robots" content="index, follow">' : '<meta name="robots" content="noindex, nofollow">'}
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.domain}/assets/img/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a4f4e">
<link rel="icon" href="${R}assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="${R}assets/img/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600;700&display=swap" rel="stylesheet">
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
const serviceCard = (R, s, i = 0) => `
<a class="service-card reveal" style="--d:${i * 80}ms" href="${R}services/${s.slug}/">
  <span class="service-icon">${icon(s.icon)}</span>
  <h3>${esc(s.name)}</h3>
  <p>${esc(s.summary)}</p>
  <span class="more">Explore ${esc(s.short)} ${icon('arrow')}</span>
</a>`;

const projectCard = (R) => (p, i = 0) => `
<a class="project-card reveal" style="--d:${(i % 3) * 80}ms" href="${R}projects/${p.slug}/" data-services="${p.services.join(' ')}" data-region="${p.region}">
  <div class="project-top">${p.services.map((k) => `<span class="tag">${esc(svcByKey[k].short)}</span>`).join('')}</div>
  <h3>${esc(p.name)}</h3>
  <p>${esc(p.desc)}</p>
  <dl><div><dt>Client</dt><dd>${esc(p.client || '—')}</dd></div><div><dt>Location</dt><dd>${esc(p.location)}</dd></div></dl>
  <span class="more">View project ${icon('arrow')}</span>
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
    return `<g class="map-pin" data-office="${o.key}" tabindex="0" role="button" aria-label="${esc(o.city)} office" transform="translate(${x} ${y})">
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

// ---------- pages ----------
function home() {
  const choices = [
    { label: 'Roads & bridges', svcs: ['geo', 'cmt', 'cei', 'civil'] },
    { label: 'Commercial building', svcs: ['geo', 'cmt'] },
    { label: 'Residential community', svcs: ['geo', 'cmt', 'civil'] },
    { label: 'Public infrastructure', svcs: ['cei', 'cmt', 'civil'] },
    { label: 'Utilities & drainage', svcs: ['civil', 'geo', 'cei'] },
  ];
  const journey = [
    ['geo', '01', 'Explore the ground', 'Soil borings, SPT and groundwater data tell us what your site can support.'],
    ['civil', '02', 'Design the work', 'Roadway, drainage and utility plans shaped by real subsurface conditions.'],
    ['cmt', '03', 'Test the materials', 'Accredited lab and field testing of soils, concrete and asphalt as it is placed.'],
    ['cei', '04', 'Inspect to closeout', 'Independent inspection and documentation until the final punch list is done.'],
  ];
  page('', {
    title: 'CGM Engineering Consultants | Geotechnical, Materials Testing, CEI & Civil Engineering in Florida',
    desc: 'CGM Engineering Consultants (formerly NicNevol Engineering Services) provides geotechnical engineering, construction materials testing, CEI and civil & roadway design across Florida. Offices in Jacksonville, Gainesville & South Florida.',
    schemas: [orgSchema, faqSchema(homeFaqs), { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.domain + '/' }],
    bodyClass: 'home',
    body: (R) => `
<section class="hero">
  <div class="hero-road" aria-hidden="true">
    <svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
      <path class="road-base" d="M380 900 C 470 700, 520 560, 620 470 S 780 260, 860 -40"/>
      <path class="road-dash" d="M380 900 C 470 700, 520 560, 620 470 S 780 260, 860 -40"/>
    </svg>
  </div>
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow light">Florida engineering firm · Since ${site.founded}</p>
      <h1>Geotechnical, materials testing, CEI <span class="nowrap">&amp; civil</span> engineering for Florida.</h1>
      <p class="lead">From the first soil boring to the final inspection, one integrated team in Jacksonville, Gainesville and South Florida.</p>
      <div class="hero-actions">
        <a href="${R}contact/" class="btn btn-light">Request a Proposal</a>
        <a href="${R}projects/" class="btn btn-outline-light">See our work</a>
      </div>
    </div>
    <div class="chooser reveal" aria-labelledby="chooser-title">
      <p class="chooser-step">Start here</p>
      <h2 id="chooser-title">What are you building?</h2>
      <div class="chooser-options" role="group">
        ${choices.map((c, i) => `<button type="button" class="chip" aria-pressed="${i === 0}" data-svcs="${c.svcs.join(' ')}">${esc(c.label)}</button>`).join('')}
      </div>
      <p class="chooser-label">Services you'll likely need:</p>
      <ul class="chooser-results">
        ${services.map((s) => `<li data-svc="${s.key}"><a href="${R}services/${s.slug}/">${icon(s.icon)}<span>${esc(s.name)}</span>${icon('arrow', 'icon go')}</a></li>`).join('')}
      </ul>
    </div>
  </div>
  <div class="container">
    <ul class="hero-stats">
      <li><strong data-count="40">40</strong><span>+ years combined engineering experience in Florida</span></li>
      <li><strong data-count="100">100</strong><span>+ projects delivered statewide</span></li>
      <li><strong data-count="3">3</strong><span>offices: Jacksonville, Gainesville &amp; South Florida</span></li>
      <li><strong data-count="2">2</strong><span>accredited, FDOT-certified laboratories</span></li>
    </ul>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div><p class="eyebrow reveal">What we do</p><h2 class="reveal">Four disciplines. One accountable team.</h2></div>
      <a class="link-arrow reveal" href="${R}services/">All services ${icon('arrow')}</a>
    </div>
    <div class="service-grid">${services.map((s, i) => serviceCard(R, s, i)).join('')}</div>
  </div>
</section>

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

<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Where we are</p><h2 class="reveal">Three offices. Statewide reach.</h2></div><a class="link-arrow reveal" href="${R}locations/">All locations ${icon('arrow')}</a></div>
    ${floridaMap(R)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Our work</p><h2 class="reveal">Featured projects</h2></div><a class="link-arrow reveal" href="${R}projects/">All projects ${icon('arrow')}</a></div>
    <div class="project-grid">${featured.map(projectCard(R)).join('')}</div>
  </div>
</section>

<section class="credentials-band" aria-label="Certifications and accreditations">
  <div class="marquee"><div class="marquee-track">
    ${[...credentials, ...credentials].map(([a, b]) => `<div class="cred"><strong>${a}</strong><span>${b}</span></div>`).join('')}
  </div></div>
</section>

<section class="section rename">
  <div class="container rename-grid">
    <div class="reveal">
      <p class="eyebrow">A new name</p>
      <h2>NicNevol Engineering Services is now CGM Engineering Consultants.</h2>
      <p>Our legal name is now <strong>${esc(site.name)}</strong>. The people you work with, the services we provide, our offices and our phone numbers stay exactly the same — and existing contracts continue without interruption.</p>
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
    desc: 'Explore CGM Engineering Consultants services: geotechnical engineering, construction materials testing & inspection, CEI, and civil & roadway design throughout Florida.',
    current: 'services',
    schemas: [breadcrumbs('', [['Services', 'services/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Services', 'services/']]).html}
    <h1>Engineering services for every phase of construction</h1>
    <p class="lead">Geotechnical engineering, materials testing, inspection and design — delivered by one team that knows Florida ground.</p>
  </div>
</section>
<section class="section">
  <div class="container">
    ${services.map((s, i) => `
    <article class="service-row reveal${i % 2 ? ' flip' : ''}">
      <div class="service-row-icon">${icon(s.icon)}</div>
      <div>
        <h2><a href="${R}services/${s.slug}/">${esc(s.name)}</a></h2>
        <p class="tagline">${esc(s.tagline)}</p>
        <p>${esc(s.summary)}</p>
        <ul class="pill-list">${s.items.slice(0, 5).map(([n]) => `<li>${esc(n)}</li>`).join('')}</ul>
        <a class="btn btn-primary" href="${R}services/${s.slug}/">Learn more</a>
      </div>
    </article>`).join('')}
  </div>
</section>`,
  });
}

function geoInteractive() {
  const layers = [
    { name: 'Topsoil', code: 'Organic', from: 0, to: 1, cls: 'l1', n: '—', text: 'Organic topsoil is stripped before construction. Its thickness affects earthwork quantities and site preparation costs.' },
    { name: 'Fine sand', code: 'SP', from: 1, to: 8, cls: 'l2', n: '8–15', text: 'Clean fine sands are common across Florida and usually support shallow foundations after proper compaction.' },
    { name: 'Silty sand', code: 'SM', from: 8, to: 15, cls: 'l3', n: '5–10', text: 'Looser silty sands below the water table may need deeper compaction, ground improvement or deep foundations.' },
    { name: 'Clayey sand', code: 'SC', from: 15, to: 25, cls: 'l4', n: '10–20', text: 'Clay content lowers permeability and can cause long-term settlement — key for ponds and heavily loaded structures.' },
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
          <p class="eyebrow">${l.from}–${l.to} ft · ${l.code}</p>
          <h3>${l.name}</h3>
          <div class="n-value"><strong>${l.n}</strong><span>SPT N-value (blows/ft)</span></div>
          <p>${l.text}</p></div>`).join('')}
        <p class="small muted">Illustrative example only. Every site is different — that is why we drill.</p>
      </div>
    </div>
  </div>
</section>`;
}

function cmtInteractive(s) {
  return `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Testing menu</p><h2 class="reveal">What we test in the field and lab</h2></div></div>
    <div class="tabs reveal" data-tabs>
      <div class="tab-list" role="tablist">${s.tabs.map((t, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${i}">${esc(t.name)}</button>`).join('')}</div>
      ${s.tabs.map((t, i) => `<div class="tab-panel${i === 0 ? ' active' : ''}" role="tabpanel" data-tab="${i}"><ul class="test-list">${t.tests.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>
</section>`;
}

function ceiInteractive(s) {
  return `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Project lifecycle</p><h2 class="reveal">CEI support at every phase</h2></div></div>
    <div class="phases reveal" data-tabs>
      <div class="phase-track" role="tablist">${s.phases.map((p, i) => `<button role="tab" aria-selected="${i === 0}" data-tab="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(p.name)}</button>`).join('')}</div>
      ${s.phases.map((p, i) => `<div class="tab-panel${i === 0 ? ' active' : ''}" role="tabpanel" data-tab="${i}"><ul class="test-list">${p.tasks.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>
</section>`;
}

function civilInteractive() {
  return `
<section class="section section-tint">
  <div class="container">
    <div class="section-head"><div><p class="eyebrow reveal">Under one roof</p><h2 class="reveal">Design informed by the field</h2></div></div>
    <div class="roof-grid">
      ${['geo', 'cmt', 'cei'].map((k, i) => `<a class="roof-card reveal" style="--d:${i * 80}ms" href="../${svcByKey[k].slug}/">${icon(svcByKey[k].icon)}<h3>${esc(svcByKey[k].name)}</h3><p>${esc(svcByKey[k].summary)}</p></a>`).join('')}
    </div>
  </div>
</section>`;
}

function servicePage(s) {
  const url = `services/${s.slug}/`;
  const bc = [['Services', 'services/'], [s.name, url]];
  const related = projects.filter((p) => p.services.includes(s.key));
  const interactive = { geo: geoInteractive, cmt: cmtInteractive, cei: ceiInteractive, civil: civilInteractive }[s.key](s);
  page(url, {
    title: s.seoTitle + ' | CGM',
    desc: s.seoDesc,
    current: 'services',
    schemas: [
      breadcrumbs('', bc).schema,
      faqSchema(s.faqs),
      { '@context': 'https://schema.org', '@type': 'Service', name: s.name, serviceType: s.name, description: s.seoDesc, provider: { '@type': 'Organization', name: site.name, url: site.domain + '/' }, areaServed: offices.map((o) => ({ '@type': 'City', name: `${o.locality}, FL` })).concat([{ '@type': 'State', name: 'Florida' }]) },
    ],
    body: (R) => `
<section class="page-hero">
  <div class="container page-hero-grid">
    <div>${breadcrumbs(R, bc).html}
      <h1>${esc(s.name)} in Florida</h1>
      <p class="lead">${esc(s.tagline)}</p>
      <div class="hero-actions"><a class="btn btn-light" href="${R}contact/?service=${s.key}">Request a Proposal</a><a class="btn btn-outline-light" href="${tel(site.mainPhone)}">${icon('phone')} ${site.mainPhone}</a></div>
    </div>
    <div class="page-hero-icon" aria-hidden="true">${icon(s.icon)}</div>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal"><p class="eyebrow">Overview</p><p class="big">${esc(s.intro)}</p></div>
    <aside class="side-card reveal">
      <h2>Offices</h2>
      <ul>${offices.map((o) => `<li><a href="${R}locations/${o.slug}/"><strong>${esc(o.city)}</strong><span>${o.phones[0]}</span></a></li>`).join('')}</ul>
    </aside>
  </div>
</section>
<section class="section pt0">
  <div class="container">
    <h2 class="reveal">What we provide</h2>
    <div class="item-grid">${s.items.map(([n, d], i) => `<div class="item reveal" style="--d:${(i % 3) * 60}ms"><span class="item-num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(n)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
  </div>
</section>
${interactive}
${related.length ? `<section class="section"><div class="container"><h2 class="reveal">Related projects</h2><div class="project-grid">${related.map(projectCard(R)).join('')}</div></div></section>` : ''}
<section class="section pt0">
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
    <p class="lead">Local teams in Northeast, North Central and South Florida — close to your site and ready to mobilize.</p>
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
    [`What services are available from the ${o.city} office?`, `Geotechnical engineering, construction materials testing and inspection, construction engineering and inspection (CEI), and civil and roadway design.`],
    [`What are your office hours?`, `${site.hours}.`],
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
    <div class="map-embed reveal"><iframe title="Map to CGM ${esc(o.city)} office" src="${mapsEmbed(o)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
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
    <h3>Communities</h3><ul class="pill-list">${o.cities.map((c) => `<li>${c}</li>`).join('')}</ul></div>
  </div>
</section>
${local.length ? `<section class="section pt0"><div class="container"><h2 class="reveal">Projects in ${esc(o.region)}</h2><div class="project-grid">${local.map(projectCard(R)).join('')}</div></div></section>` : ''}
${faqBlock(faqs, `${o.city} office questions`)}
<section class="section pt0"><div class="container"><h2 class="reveal">Other offices</h2><div class="office-grid two">${offices.filter((x) => x !== o).map((x) => officeCard(R, x)).join('')}</div></div></section>`,
  });
}

function projectsPage() {
  const regions = ['jax', 'gvl', 'sf', 'Florida'].filter((r) => projects.some((p) => p.region === r));
  page('projects/', {
    title: 'Projects | Geotechnical, CMT & CEI Experience in Florida | CGM Engineering',
    desc: 'Selected projects by CGM Engineering Consultants for FDOT, City of Jacksonville, JTA, University of Florida, St. Johns County and private developers.',
    current: 'projects',
    schemas: [breadcrumbs('', [['Projects', 'projects/']]).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['Projects', 'projects/']]).html}
    <h1>Project experience across Florida</h1>
    <p class="lead">For FDOT, cities, counties, transit and aviation authorities, universities and private developers.</p>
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
  const bc = [['Projects', 'projects/'], [p.name, url]];
  const similar = projects.filter((x) => x !== p && x.services.some((k) => p.services.includes(k))).slice(0, 3);
  const office = officeByKey[p.region];
  page(url, {
    title: `${p.name} | ${p.services.map((k) => svcByKey[k].short).join(' & ')} Project | CGM Engineering`,
    desc: `${p.desc} ${p.location}.`.slice(0, 158),
    current: 'projects',
    schemas: [breadcrumbs('', bc).schema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, bc).html}
    <div class="project-top">${p.services.map((k) => `<span class="tag light">${esc(svcByKey[k].name)}</span>`).join('')}</div>
    <h1>${esc(p.name)}</h1>
    <p class="lead">${esc(p.desc)}</p>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal">
      <h2>Scope of services</h2>
      <ul class="check-list">${p.scope.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
      <p class="muted">Services: ${p.services.map((k) => `<a href="${R}services/${svcByKey[k].slug}/">${esc(svcByKey[k].name)}</a>`).join(' · ')}</p>
    </div>
    <aside class="side-card reveal">
      <h2>Project facts</h2>
      <dl class="glance">
        ${p.client ? `<div><dt>Client</dt><dd>${esc(p.client)}</dd></div>` : ''}
        <div><dt>Location</dt><dd>${esc(p.location)}</dd></div>
        ${p.year ? `<div><dt>Years</dt><dd>${esc(p.year)}</dd></div>` : ''}
        <div><dt>Region</dt><dd>${esc(regionName(p.region))}</dd></div>
        ${office ? `<div><dt>Office</dt><dd><a href="${R}locations/${office.slug}/">${esc(office.city)}</a></dd></div>` : ''}
      </dl>
    </aside>
  </div>
</section>
${similar.length ? `<section class="section section-tint"><div class="container"><div class="section-head"><div><h2 class="reveal">Similar projects</h2></div><a class="link-arrow reveal" href="${R}projects/">All projects ${icon('arrow')}</a></div><div class="project-grid">${similar.map(projectCard(R)).join('')}</div></div></section>` : ''}`,
  });
}

function aboutPage() {
  const faqs = homeFaqs.slice(0, 1).concat([
    ['Do I need to update contracts, W-9s or vendor records?', 'Because our legal name has changed, we will provide updated documentation for your vendor records. Contact us at info@cgmengineers.com and we will send what you need.'],
    ['Are your certifications still valid?', 'Yes. Our DBE, LSBE and JSEB certifications and our laboratory accreditations continue under CGM Engineering Consultants, Inc.'],
  ]);
  page('about/', {
    title: 'About CGM Engineering Consultants (formerly NicNevol Engineering Services)',
    desc: 'CGM Engineering Consultants, Inc., formerly NicNevol Engineering Services, Inc., is a Jacksonville-based multi-disciplinary engineering firm founded in 2015, serving Florida.',
    current: 'about',
    schemas: [breadcrumbs('', [['About', 'about/']]).schema, faqSchema(faqs), orgSchema],
    body: (R) => `
<section class="page-hero">
  <div class="container">${breadcrumbs(R, [['About', 'about/']]).html}
    <h1>About CGM Engineering Consultants</h1>
    <p class="lead">A Jacksonville-based, multi-disciplinary engineering firm serving Florida since ${site.founded}.</p>
  </div>
</section>
<section class="section">
  <div class="container intro-grid">
    <div class="reveal">
      <p class="big">CGM Engineering Consultants, Inc. provides geotechnical engineering, construction materials testing, construction inspection and civil and transportation design services. Our goal is simple: complete every contract with quality and efficiency.</p>
      <p>We support FDOT Districts, county and municipal agencies, aviation authorities, public infrastructure owners and private developers across Florida from offices in Jacksonville, Gainesville and South Florida. With more than 40 years of combined engineering experience in Florida and over 100 completed projects, our team knows the state's soils, standards and schedules.</p>
    </div>
    <aside class="side-card reveal">
      <h2>At a glance</h2>
      <dl class="glance">
        <div><dt>Founded</dt><dd>${site.founded}</dd></div>
        <div><dt>Headquarters</dt><dd>Jacksonville, FL</dd></div>
        <div><dt>Offices</dt><dd>Jacksonville · Gainesville · Sunrise</dd></div>
        <div><dt>Certifications</dt><dd>DBE · LSBE · JSEB</dd></div>
      </dl>
    </aside>
  </div>
</section>
<section class="section section-tint" id="new-name">
  <div class="container rename-grid">
    <div class="reveal">
      <p class="eyebrow">Our new name</p>
      <h2>NicNevol Engineering Services, Inc. is now CGM Engineering Consultants, Inc.</h2>
      <p>Our new name reflects who we have become: a multi-disciplinary engineering consultancy serving all of Florida. Only the name and website have changed.</p>
      <ul class="check-list">
        <li>${icon('check')}Same team and project managers</li>
        <li>${icon('check')}Same services and laboratories</li>
        <li>${icon('check')}Same offices and phone numbers</li>
        <li>${icon('check')}Existing contracts continue without interruption</li>
        <li>${icon('check')}New website: cgmengineers.com · email: ${site.email}</li>
      </ul>
    </div>
    <div class="rename-visual reveal" aria-hidden="true">
      <span class="old-name">NicNevol</span>
      <svg viewBox="0 0 120 24"><path d="M0 12h110M100 4l10 8-10 8"/></svg>
      <img src="${R}assets/img/cgm-logo-stacked.webp" alt="" width="2000" height="986" loading="lazy">
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <p class="eyebrow reveal">Qualifications</p>
    <h2 class="reveal">Certified, accredited, trusted</h2>
    <div class="cred-grid">${credentials.map(([a, b], i) => `<div class="cred-card reveal" style="--d:${(i % 4) * 60}ms"><strong>${a}</strong><span>${b}</span></div>`).join('')}</div>
    <p class="muted reveal">Our Jacksonville laboratory is AASHTO accredited and our South Florida laboratory is CMEC accredited; both are FDOT certified. Technicians hold ACI, FDOT CTQP and NCAT certifications, and our processes are QA/QC certified.</p>
  </div>
</section>
<section class="section section-tint">
  <div class="container">
    <h2 class="reveal">What we value</h2>
    <div class="values">
      <div class="value reveal"><span>01</span><h3>Quality</h3><p>Accredited labs, certified staff and documented QA/QC on every project.</p></div>
      <div class="value reveal" style="--d:80ms"><span>02</span><h3>Efficiency</h3><p>Integrated teams that keep crews moving and schedules on track.</p></div>
      <div class="value reveal" style="--d:160ms"><span>03</span><h3>Local knowledge</h3><p>Engineers who know Florida ground, from First Coast sands to South Florida limestone.</p></div>
    </div>
  </div>
</section>
${faqBlock(faqs, 'About the name change')}`,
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
    <p class="lead">Request a proposal, schedule testing or ask a question. ${site.hours}.</p>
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
        <div class="check-chips">${services.map((s) => `<label class="check-chip"><input type="checkbox" name="service" value="${esc(s.name)}" data-key="${s.key}"><span>${esc(s.short)}</span></label>`).join('')}</div>
      </fieldset>
      <div class="field-row">
        <label>Project location<input name="location" placeholder="City or county"></label>
        <label>Nearest office<select name="office">${offices.map((o) => `<option>${esc(o.city)}</option>`).join('')}</select></label>
      </div>
      <label>Project details *<textarea name="message" rows="5" required placeholder="Project type, size, schedule…"></textarea></label>
      <button class="btn btn-primary" type="submit">Send request ${icon('arrow')}</button>
      <p class="form-note small muted">Submitting opens your email app with the message ready to send to ${site.email}.</p>
      <p class="form-error" role="alert" hidden>Please fill in your name, a valid email and project details.</p>
    </form>
    <div class="contact-side">
      <div class="quick-contact reveal">
        <a href="${tel(site.mainPhone)}">${icon('phone')}<span><small>Call headquarters</small>${site.mainPhone}</span></a>
        <a href="mailto:${site.email}">${icon('mail')}<span><small>Email</small>${site.email}</span></a>
        <p>${icon('clock')}<span><small>Hours</small>${site.hours}</span></p>
      </div>
      ${offices.map((o) => officeCard(R, o)).join('')}
    </div>
  </div>
</section>`,
  });
}

function notFound() {
  // 404 lives at the root and must work from any URL, so use absolute-from-root links.
  const depth = 0;
  page('404/', {
    title: 'Page not found | CGM Engineering Consultants',
    desc: 'The page you are looking for could not be found.',
    body: (R) => `
<section class="page-hero"><div class="container"><h1>This road is closed.</h1><p class="lead">The page you are looking for has moved. If you followed a link from NicNevol, everything now lives here at CGM Engineering Consultants.</p>
<div class="hero-actions"><a class="btn btn-light" href="${R || './'}">Go to home</a><a class="btn btn-outline-light" href="${R}contact/">Contact us</a></div></div></section>`,
  });
  sitemap.pop();
  return depth;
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
contactPage();
notFound();
// GitHub Pages serves /404.html for unknown URLs; it needs root-relative asset paths.
const nf = fs.readFileSync(path.join(OUT, '404', 'index.html'), 'utf8').replace(/(href|src)="\.\.\//g, '$1="/');
fs.writeFileSync(path.join(OUT, '404.html'), nf);

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), PRODUCTION
  ? `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`
  : `# Preview build: keep search engines out until launch.\nUser-agent: *\nDisallow: /\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
if (PRODUCTION) fs.writeFileSync(path.join(OUT, 'CNAME'), 'www.cgmengineers.com\n');

console.log(`Built ${sitemap.length} pages into docs/ (${PRODUCTION ? 'PRODUCTION' : 'preview, noindex'})`);
