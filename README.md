# Freemann Autonomous Social Media Engine (`agent-social-media`)

An end-to-end autonomous social media creation, rendering, visual QA, and multi-platform publishing pipeline built for **Freemann Web Services Global** (`freemannsites.com`).

From a single structured `post.json` specification, the system designs editorial-grade `4:5` carousels, exports native swipeable LinkedIn PDFs and `4:3` Florida-localized Google Business Profile graphics, and publishes autonomously across **4 platforms**:

1. **Instagram** — `4:5` portrait carousel (`1080 × 1350 px`) with per-slide alt text
2. **Facebook Page** — automatic cross-posting via Meta Accounts Center
3. **LinkedIn Company Page** — native swipeable PDF Document Carousel (`carousel.pdf`, enforcing LinkedIn's 58-character title limit) with B2B copy
4. **Google Business Profile (GBP)** — landscape `4:3` (`1200 × 900 px`) Update strictly localized to Freemann's 20 Florida service cities with a **"Learn more" / "Saiba mais"** CTA button

---

## Key Benefits

- **Consistent Brand Craft:** Every slide is rendered programmatically from HTML/CSS in headless Chrome using exact pixel-sampled colors, fonts, and framing from `card-models/` — eliminating manual Canva/Figma formatting drift.
- **Zero-Touch Multi-Platform Distribution:** One Mon/Wed/Fri schedule publishes natively to Instagram, Facebook (auto), LinkedIn (PDF Document Carousel), and Google Business Profile (localized Florida Update) in under 2 minutes, headless.
- **Built-In Content Diversity:** A 6-pillar Anti-Repetition Protocol + `posts-log.json` tracking prevents repeating the same topic pillar, hook formula, or slide-layout sequence back-to-back.
- **Human-in-the-Loop Override Anytime:** Drop any subject into `topic-queue.md` (or suggest it in chat) and the next manual or scheduled run prioritizes it automatically.
- **Local-First Security:** Uses your system Chrome with git-ignored persistent local profiles and `.env` configuration — no passwords, API keys, or session cookies are ever stored in source code or pushed to Git.

---

## Tech Stack & Tools

| Layer | Tool / Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | Node.js (ESM `.mjs`) | Zero-framework CLI scripts & zero-dependency `.env` loader |
| **Browser Engine** | Local Google Chrome (`chrome.exe`) | Pixel-accurate PNG/PDF rendering (`--headless=new`) & real browser publishing |
| **Automation** | `playwright-core` | Headless/headed publishing with persistent local session profiles (PT & EN UI support) |
| **Typography** | Google Fonts (`Lora` + `Poppins`) | Serif display headlines/numerals (`lining-nums`) + geometric sans body/UI copy |
| **Agent Orchestration** | `freemann-social-media-skill.md` | Autonomous planning, copywriting, visual QA gate, publishing & post-publish logging |
| **Scheduling** | Antigravity Scheduled Sidecar | Recurring `Mon / Wed / Fri` at `16:00 America/Sao_Paulo` with same-day duplicate protection |

---

## Repository Structure

```text
agent-social-media/
├── assets/
│   └── freemann-logo.png            # Clean, unaltered transparent Freemann brand logo
├── card-models/
│   └── Freemann Carrossel Slide *.png  # Authoritative visual design reference slides
├── output/
│   └── <YYYY-MM-DD>_<niche-slug>/   # Per-post generated assets
│       ├── post.json                # Slide specs, alt text, LinkedIn title, GBP cover
│       ├── 01_*.png .. 0N_*.png     # 1080×1350 (4:5) carousel slides
│       ├── gbp_cover.png            # 1200×900 (4:3) Florida-localized GBP graphic
│       ├── carousel.pdf             # Full-bleed LinkedIn PDF Document Carousel
│       ├── caption.txt              # Instagram (+ auto-Facebook) caption
│       ├── caption-linkedin.txt     # LinkedIn B2B caption
│       └── caption-gbp.txt          # Florida-only GBP Update description (≤ 1,480 chars)
├── scripts/
│   ├── env.mjs                      # Lightweight local .env loader
│   ├── render-carousel.mjs          # Data-driven renderer (15 slide layouts + 4:3 GBP + PDF)
│   ├── publish-instagram.mjs        # Headless Instagram 4:5 carousel publisher
│   ├── publish-linkedin.mjs         # Headless LinkedIn PDF Document Carousel publisher
│   └── publish-gbp.mjs              # Headless Google Business Profile Update publisher
├── freemann-social-media-skill.md   # Complete AI agent playbook, design system & guardrails
├── topic-queue.md                   # Optional operator queue for custom upcoming topics
├── posts-log.json                   # Historical log (URLs, pillars, layouts, featured FL cities)
├── .env.example                     # Safe configuration template (committed)
├── .env                             # Local private config (GIT-IGNORED)
├── .playwright-profile/             # Local Instagram Chrome session (GIT-IGNORED)
├── .playwright-linkedin-profile/    # Local LinkedIn Chrome session (GIT-IGNORED)
├── .playwright-gbp-profile/         # Local Google/GBP Chrome session (GIT-IGNORED)
├── .gitignore                       # Strict secret/session/temp exclusions
├── package.json
└── README.md
```

---

## Visual Design System

All slides and GBP covers strictly follow the `card-models/` editorial design system:

- **Signature Frame:** `1.5px` antique gold hairline frame (`rgba(176, 141, 60, 0.52)`) inset `28px` on `4:5` slides (`24px` on `4:3` GBP covers).
- **Color Palette:**
  - Warm radial cream canvas: `#FBF9F4` → `#F5F1E9` → `#ECE6DA`
  - Primary Ink / Badges / CTA Pill: **Midnight Navy `#0D1B3D`**
  - Secondary Body Ink: `#2B3447` | Muted Meta: `#767E8E`
  - Accent Gold: **Antique Gold `#B08D3C`** | CTA Pill Domain Gold: `#D9B45A`
  - Comparison Accents: Crimson `#A33A3A` (bad) & Forest Green `#2F7A4A` (good)
- **Typography:** **Lora** (headlines, italics, display numerals with `lining-nums`, closing quotes) + **Poppins** (eyebrows, counters, pills, badges, body text).
- **15 Built-In Slide Layouts (`scripts/render-carousel.mjs`):**
  `cover`, `search-pills`, `stats`, `process`, `url-list`, `city-grid`, `serp-card`, `faq-card`, `comparison`, `checklist`, `grid-2x2`, `myth-reality`, `before-after`, `math-breakdown`, `cta` — plus native `gbp_cover` (`1200 × 900 px`).

---

## Content Diversity & Geo-Targeting Rules

1. **6-Pillar Anti-Repetition Matrix:** Rotates across `conversion-ux`, `owned-leads-roi`, `gbp-maps`, `buyer-psychology`, `website-teardown`, and `seo-ai-search` — never repeating a pillar within 4 posts or reusing the same slide-layout sequence back-to-back.
2. **Optional Topic Queue (`topic-queue.md`):** Add `- [ ] Your topic idea` under `## Up Next` to steer the next post. Used items are automatically marked `- [x]`.
3. **Strict Florida-Only GBP Targeting:** Instagram and LinkedIn can target any US market/trade, while Google Business Profile updates (`gbp_cover.png` + `caption-gbp.txt`) are **always** localized to Freemann's 20 Florida service cities (Southwest FL, Space Coast, and Broward), rotating 3–5 cities per post.

---

## Quick Start & Usage

### 1. Install & Configure
```powershell
npm install
Copy-Item .env.example .env
```
Edit `.env` with your local Chrome path and account URLs (`.env` is git-ignored).

### 2. One-Time Platform Sign-In (Visible Chrome)
Run each `--login` command once to save persistent sessions locally in `.playwright-*/`:
```powershell
node scripts/publish-instagram.mjs --login
node scripts/publish-linkedin.mjs --login
node scripts/publish-gbp.mjs --login
```

### 3. Render a Carousel + LinkedIn PDF + GBP Cover
```powershell
node scripts/render-carousel.mjs --spec "output/<YYYY-MM-DD>_<slug>/post.json"
```

### 4. Dry-Run Preview (Recommended After Template Changes)
All publishers run **headless by default** (pass `--headed` to watch visually):
```powershell
node scripts/publish-instagram.mjs --dir "output/<YYYY-MM-DD>_<slug>" --dry-run
node scripts/publish-linkedin.mjs --dir "output/<YYYY-MM-DD>_<slug>" --dry-run
node scripts/publish-gbp.mjs --dir "output/<YYYY-MM-DD>_<slug>" --dry-run
```

### 5. Publish Live
```powershell
node scripts/publish-instagram.mjs --dir "output/<YYYY-MM-DD>_<slug>"
node scripts/publish-linkedin.mjs --dir "output/<YYYY-MM-DD>_<slug>"
node scripts/publish-gbp.mjs --dir "output/<YYYY-MM-DD>_<slug>"
```

---

## Security & Best Practices

### Preventing Credential Leaks to Remote Git Repositories
- **Never commit `.env` or `.playwright-*/` directories.** Persistent Chrome profiles contain active login cookies (`sessionid`, `li_at`, Google `SID`/`SAPISID`) — all are blocked in `.gitignore`.
- **Never commit `scripts/.tmp-debug/` screenshots.** Debug screenshots can expose logged-in browser views and are git-ignored and cleaned up after publishing.
- **Keep account-specific URLs and tokens in `.env` only.** Only `.env.example` (with placeholder values) belongs in Git.
- **Before every `git push`, verify what is staged:**
  ```powershell
  git status --ignored
  git diff --cached
  ```

### Operational Best Practices
- **Always run the Visual QA Gate before publishing:** Inspect every rendered PNG, `gbp_cover.png`, and `carousel.pdf` for safe margins, gold frame integrity, zero typos, and accurate slide counters (`02 / NN`).
- **Protect account health:** If Instagram, LinkedIn, or Google ever shows a login prompt, 2FA challenge, or CAPTCHA, the scripts exit safely (`AUTH_REQUIRED` / `SECURITY_CHECK_REQUIRED`) without retrying blindly — re-authenticate interactively with `--login`.
- **Enforce platform limits:** Keep Instagram slides strictly `4:5` (never `1:1` crop), LinkedIn PDF document titles ≤ 58 characters, and GBP descriptions ≤ 1,480 characters without hashtag spam.
- **Retire seasonal hooks automatically:** Never leave expired offers (e.g., year-end pricing) in evergreen templates.
