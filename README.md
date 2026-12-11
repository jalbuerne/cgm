# CGM Engineering Consultants, Inc. — www.cgmengineers.com

Website for **CGM Engineering Consultants, Inc.** (formerly NicNevol Engineering Services, Inc.).

## How it is organized

```
src/data.mjs      ← ALL the text: services, offices, phones, projects, FAQs (edit here)
src/build.mjs     ← page templates + SEO (titles, descriptions, schema.org, sitemap)
src/assets/       ← CSS, JavaScript, logos
docs/             ← the generated website (do not edit by hand)
```

After editing anything in `src/`, regenerate the site:

```bash
node src/build.mjs
```

## Pages

- `/` home · `/services/` + one page per service · `/locations/` + one page per office
- `/projects/` (filterable) · `/about/` (includes the NicNevol → CGM name change) · `/contact/`
- `sitemap.xml`, `robots.txt`, `404.html`

## Online preview (GitHub Pages)

Settings → Pages → Source: **Deploy from a branch** → branch `claude/happy-turing-35b1dw`, folder `/docs` → Save.
The preview appears at `https://jalbuerne.github.io/cgm/`.

The preview build is marked **noindex** so Google does not index it before launch.

## Launch checklist (when moving to www.cgmengineers.com)

1. Build for production (indexable, adds `CNAME`): `node src/build.mjs --production`
2. Point the domain to the host and enable HTTPS.
3. 301-redirect every nicnevol.com URL to www.cgmengineers.com (keep nicnevol.com renewed).
4. Submit `https://www.cgmengineers.com/sitemap.xml` in Google Search Console.
5. Update the Google Business Profile for each office (name, website) and directory listings.
6. Optional: connect the contact form to a form service (it currently opens the visitor's email app).
