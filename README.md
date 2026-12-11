# CGM Engineering Consultants, Inc. — www.cgmengineers.com

Static website for **CGM Engineering Consultants, Inc.** (formerly NicNevol Engineering Services, Inc., nicnevol.com).

Services, offices and phone numbers are unchanged from nicnevol.com; only the legal name, brand and domain change.

## Structure

```
index.html              single-page site (About, Services, Projects, Offices, Contact)
assets/css/styles.css   styles (brand teal #0a4f4e, asphalt gray #5a5a5a, Jost font)
assets/js/main.js       mobile menu + footer year
assets/img/             CGM logos (horizontal + stacked) and favicon
```

## Preview locally

```bash
python3 -m http.server 8000
```

## Before going live

- Confirm the email address `info@cgmengineers.com` (placeholder) and connect the contact form to a real form handler (it currently uses `mailto:`).
- Set up 301 redirects from every `nicnevol.com` URL to `https://www.cgmengineers.com/`.
