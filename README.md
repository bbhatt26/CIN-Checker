# FileSure — CIN & LLPIN Checker

A responsive browser-based tool to check the structure of Indian Corporate Identity Numbers (CIN) and LLP Identification Numbers (LLPIN). Built with React, TypeScript, Vite and Tailwind CSS v4.

## Features

- Batch input: one identifier per line, up to 500 entries.
- CIN structural checks and field decoding: listing indicator, industry code, state/jurisdiction code, incorporation year, company type and ROC registration number.
- LLPIN format checks, with clear notice that state, listing status and incorporation year are not encoded in the identifier.
- Field-level error messages, expandable result cards and summary counts.
- Input safeguards: maximum 60,000 characters, 500 non-empty identifiers per batch, and lines over 100 characters are marked invalid (only the first 100 are shown).
- CSV formula-injection protection for leading ASCII and full-width formula characters, tabs and carriage returns.
- Sample data, clear input, copy summary and CSV export.
- Responsive desktop and mobile layout.
- Runs entirely in the browser; no account or backend required.

## Important scope and accuracy note

This app performs **format and structural validation only**. A matching pattern does not prove that a company/LLP exists, is active, or that its current legal details match the decoded fields. Official registration verification requires authoritative MCA master data. The app deliberately does not label a format match as an MCA-verified entity.

CIN layout used by the decoder (21 characters):

1. Character 1: listing indicator (`L` or `U`)
2. Characters 2–6: five-digit industry code
3. Characters 7–8: state/jurisdiction code
4. Characters 9–12: incorporation year
5. Characters 13–15: company type code
6. Characters 16–21: six-digit ROC registration number

LLPIN validation accepts three letters followed by four digits, with an optional display hyphen (e.g. `AAA-1234`). LLPIN does not encode the CIN fields above.

The state / ROC lookup includes the requested aliases `CT`, `TG`, `UR`, `UT`, `PN`, `TZ`, `LH`, `DC`, `UW`, `MR`, `ME` and `WR`. `PN`, `TZ`, `DC`, `UW`, `MR`, `ME` and `WR` are treated as ROC-office identifiers and displayed with the associated state where secondary public references describe that mapping. `LH` is accepted to avoid rejecting a supplied code, but its state / ROC mapping could not be confirmed from an authoritative MCA code list; the app labels it as unconfirmed. MCA's public ROC directory confirms office names and jurisdictions, but the MCA sources reviewed did not publish a definitive two-letter CIN-code mapping for all of these aliases. This is a best-effort decoder, not an official MCA code registry.

Supported company-type labels include `PLC` (Public Limited Company), `PTC` (Private Limited Company), `OPC` (One Person Company), `FTC` (Private subsidiary of a foreign company) and `FLC` (Public subsidiary of a foreign company), along with the legacy and other codes listed in the decoder. MCA confirms the One Person Company category, but this research did not locate an MCA-published definitive table assigning every three-letter CIN type code. In particular, the exact code-to-class assignments should be checked against MCA master data before legal reliance. An OPC is legally a type of private company under the Companies Act framework; the app preserves the `OPC` CIN type label when that code appears.

## Run locally

Prerequisites: Node.js 20.19+ or 22.12+ recommended, and npm.

```bash
npm install  # Generates/updates package-lock.json
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Tests, audit and production build

```bash
npm run test:run
npm run build
npm audit
```

Run `npm install --package-lock-only` if you need to regenerate only the npm lockfile after changing dependencies. Review audit findings before applying fixes; avoid `npm audit fix --force` without checking for breaking upgrades.

To preview the production bundle locally:

```bash
npm run preview
```

The production site is generated in `dist/`. Commit the generated `package-lock.json` alongside `package.json` so CI and preview deployments install the same dependency tree.

## Deploy to Vercel

1. Push this repository to a **public GitHub repository**.
2. Sign in to Vercel and choose **Add New → Project**.
3. Import the repository.
4. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
5. Deploy and test the public URL in a private/incognito window and on a phone.

Alternatively, deploy the `dist/` folder to Netlify or another static host.

## Input limits and CSV safety

- The entire textarea input is limited by validation to 60,000 characters; the textarea intentionally has no HTML `maxLength`, so pasted content is not silently cut off.
- A batch may contain at most 500 non-empty lines.
- A non-empty line longer than 100 characters is returned as invalid, and only its first 100 characters are displayed/exported.
- CSV cells beginning with `=`, `+`, `-`, `@`, tab, carriage return, or the full-width forms `＝`, `＋`, `－`, `＠` are prefixed with an apostrophe before CSV quoting to reduce spreadsheet formula-injection risk.

## Suggested test cases

- `L17110MH1973PLC019786` — structurally valid CIN example.
- `U74999DL2020PTC123456` — structurally valid CIN example.
- `AAA-1234`, `LAA-1234` and `UAB1234` — LLPIN shape examples only; not a claim that these LLPs exist.
- `U62011DL2024OPC123456` — OPC CIN type example; not a claim that this entity exists.
- `INVALID123` — should be rejected as an unknown identifier.
- `L17110ZZ1973PLC019786` — invalid/unrecognised state code.
- `U74999DL2099PTC123456` — future year should be rejected.
- Empty input, blank lines, duplicate values, lowercase values, a 101-character line, input over 60,000 characters and 500+ non-empty lines.
- CSV formula-leading values using ASCII and full-width symbols, tabs and carriage returns.

## Project structure

```text
cin-checker-main/
├── ai-chats/                 # Add your original, unedited AI chat exports here
├── public/
├── src/
│   ├── utils/decoder.ts      # Validation and decoding logic
│   ├── utils/csv.ts          # Spreadsheet-safe CSV serialization
│   ├── App.tsx               # Main interactive application
│   ├── index.css             # Responsive design system
│   └── main.tsx              # React entry point
├── index.html
├── package.json
├── vite.config.ts
└── README.md
```

## Preview deployment header checks

Hosting response headers are configured in `vercel.json` and `netlify.toml`. `npm run preview` serves the built files with Vite's local preview server; it does not execute Vercel or Netlify hosting-header rules. To verify the actual headers, push a branch and open its Vercel Preview Deployment URL, then run `curl -I https://YOUR-PREVIEW-URL.vercel.app` (or use browser DevTools → Network → select the document request → Headers → Response Headers). Check for `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and `Content-Security-Policy`. For Netlify, use the Deploy Preview URL and the same checks.

## Research references

- MCA Corporate Data Management metadata: https://www.mcacdm.nic.in/docs/metadata.pdf
- MCA Registrar of Companies directory (office names / jurisdictions): https://www.mca.gov.in/content/mca/global/en/contact-us/roc.html
- MCA One Person Company FAQ: https://www.mca.gov.in/content/mca/global/en/help-faq/faqs/company-services/incorporation/one-person-company.html
- MCA SPICe+ instruction kit (OPC naming and incorporation references): https://www.mca.gov.in/Ministry/pdf/SPICe%2B_help.pdf
- Secondary, non-MCA reference for recently introduced ROC-office aliases (verify against MCA master data): https://salarybox.in/company-details-finder-search-by-cin-gst-name-salarybox/
- Secondary CIN code explainer (not an MCA publication): https://legaljini.com/tools/cin-search/
- MCA Company / LLP Master Details: https://www.mcacdm.nic.in/company-master-details.php
- MCA LLP filing FAQ (includes an LLPIN example, `AAA-1111`): https://www.mca.gov.in/content/mca/global/en/help-faq/faqs/e-filing2/revised-filing-steps-faqs-of-form-3-llp.html
- Open Government Data — Company Master Data (Ministry of Corporate Affairs): https://data.gov.in/catalog/company-master-data
- Government of India Annual Survey of Industries manual (CIN structure and legacy type-code examples): https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf

## AI-use disclosure

AI assistance was used during development. Review, test and understand the implementation before submitting it. The `ai-chats/` folder is intentionally a placeholder: add your own complete original chat exports. Do not submit reconstructed or AI-written chat transcripts as original conversation history.


## Automated regression examples

The examples below are parsed by the Vitest README regression test. They are format examples only, not claims of live MCA registrations.

<!-- regression-examples:start -->
```json
[
  { "identifier": "L17110MH1973PLC019786", "valid": true, "kind": "Company" },
  { "identifier": "U74999DL2020PTC123456", "valid": true, "kind": "Company" },
  { "identifier": "U62011DL2024OPC123456", "valid": true, "kind": "Company" },
  { "identifier": "AAA-1234", "valid": true, "kind": "LLP" },
  { "identifier": "LAA-1234", "valid": true, "kind": "LLP" },
  { "identifier": "UAB1234", "valid": true, "kind": "LLP" },
  { "identifier": "INVALID123", "valid": false, "kind": "LLP" }
]
```
<!-- regression-examples:end -->
