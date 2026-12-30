import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadEnv, getChromePath } from './env.mjs';

const ROOT = process.cwd();
loadEnv(ROOT);
const LOGO_PATH = path.join(ROOT, 'assets', 'freemann-logo.png');
const CHROME_PATH = getChromePath();

function parseArgs(argv) {
  const args = { spec: null, skipPdf: false, skipPng: false };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--spec' && argv[i + 1]) args.spec = argv[++i];
    else if (argv[i] === '--skip-pdf') args.skipPdf = true;
    else if (argv[i] === '--skip-png') args.skipPng = true;
  }
  return args;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Allows simple safe inline formatting in JSON strings:
 *   *italic gold*   -> <em>...</em>
 *   **bold ink**    -> <strong>...</strong>
 *   ==gold bold==   -> <span class="gold-val">...</span>
 *   \n              -> <br/>
 */
function formatRich(str = '') {
  const escaped = escapeHtml(str);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/==([^=]+)==/g, '<span class="gold-val">$1</span>')
    .replace(/\n/g, '<br/>');
}

const searchSvg = `
  <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="7.5"></circle>
    <line x1="16.65" y1="16.65" x2="21" y2="21"></line>
  </svg>
`;

const sharedStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;0,700;1,400;1,500;1,600&family=Poppins:wght@400;500;600;700&display=swap');

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  @page {
    size: 1080px 1350px;
    margin: 0;
  }

  html, body {
    background: #ECE6DA;
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #0D1B3D;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .slide {
    width: 1080px;
    height: 1350px;
    background: radial-gradient(circle at 50% 45%, #FBF9F4 0%, #F5F1E9 58%, #ECE6DA 100%);
    padding: 80px 92px 68px 92px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }

  .slide::before {
    content: '';
    position: absolute;
    inset: 28px;
    border: 1.5px solid rgba(176, 141, 60, 0.52);
    pointer-events: none;
    z-index: 10;
  }

  .slide:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 42px;
    flex-shrink: 0;
  }

  .eyebrow {
    font-size: 19px;
    font-weight: 600;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: #B08D3C;
  }

  .counter {
    font-size: 19px;
    font-weight: 500;
    letter-spacing: 0.16em;
    color: #767E8E;
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }

  h1 {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-weight: 500;
    font-size: 74px;
    line-height: 1.15;
    letter-spacing: -0.015em;
    color: #0D1B3D;
    margin-bottom: 38px;
  }

  h1 em {
    font-style: italic;
    font-weight: 500;
    color: #B08D3C;
  }

  .lead-copy {
    font-size: 28px;
    line-height: 1.48;
    color: #2B3447;
    margin-top: -12px;
    margin-bottom: 34px;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    background: #0D1B3D;
    color: #FFFFFF;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    padding: 12px 26px;
    border-radius: 999px;
    margin-bottom: 32px;
  }

  .card {
    background: #FFFFFF;
    border: 1px solid rgba(176, 141, 60, 0.22);
    border-radius: 26px;
    box-shadow: 0 16px 38px rgba(13, 27, 61, 0.065), 0 3px 10px rgba(13, 27, 61, 0.03);
  }

  .gold-val {
    color: #B08D3C;
    font-weight: 700;
  }

  .bullets {
    display: flex;
    flex-direction: column;
    gap: 22px;
    margin-top: 38px;
  }

  .bullets.compact {
    margin-top: 4px;
    gap: 24px;
  }

  .bullet {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    font-size: 27px;
    line-height: 1.46;
    color: #2B3447;
  }

  .bullet strong {
    color: #0D1B3D;
    font-weight: 600;
  }

  .diamond {
    color: #B08D3C;
    font-size: 18px;
    line-height: 1;
    margin-top: 10px;
    flex-shrink: 0;
  }

  .closing-italic {
    font-family: 'Lora', Georgia, serif;
    font-style: italic;
    font-size: 31px;
    line-height: 1.45;
    color: #0D1B3D;
    margin-top: 40px;
  }

  .closing-italic strong {
    font-style: italic;
    font-weight: 700;
    color: #0D1B3D;
  }

  .footnote {
    font-size: 18px;
    color: #767E8E;
    letter-spacing: 0.01em;
    margin-top: auto;
    padding-top: 16px;
    margin-bottom: 14px;
  }

  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 22px;
    flex-shrink: 0;
  }

  .footer-logo {
    height: 68px;
    width: auto;
    display: block;
  }

  .brand-mark-cover {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    border: 1.5px solid rgba(176, 141, 60, 0.55);
    background: #FFFFFF;
    padding: 14px 32px;
    border-radius: 999px;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #0D1B3D;
    box-shadow: 0 8px 22px rgba(13, 27, 61, 0.05);
  }

  .brand-mark-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #B08D3C;
    flex-shrink: 0;
  }

  .brand-mark-footer {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #0D1B3D;
  }

  .swipe {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #0D1B3D;
  }

  .swipe .arrow {
    color: #B08D3C;
    font-size: 24px;
    letter-spacing: 0;
    transform: translateY(-1px);
  }

  /* COVER */
  .slide-cover {
    align-items: center;
    text-align: center;
    padding: 120px 96px 104px 96px;
  }
  .cover-logo {
    height: 156px;
    width: auto;
    display: block;
  }
  .cover-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0;
    padding-bottom: 24px;
  }
  .cover-center .eyebrow {
    margin-bottom: 36px;
    font-size: 20px;
    letter-spacing: 0.26em;
  }
  .cover-center h1 {
    font-size: 76px;
    line-height: 1.15;
    margin-bottom: 36px;
    max-width: 860px;
  }
  .cover-subtitle {
    font-size: 29px;
    line-height: 1.54;
    color: #2B3447;
    max-width: 780px;
  }

  /* SEARCH PILLS */
  .search-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 8px;
  }
  .search-pill {
    background: #FFFFFF;
    border: 1px solid rgba(176, 141, 60, 0.22);
    border-radius: 999px;
    padding: 26px 34px;
    display: flex;
    align-items: center;
    gap: 22px;
    box-shadow: 0 14px 32px rgba(13, 27, 61, 0.055), 0 2px 8px rgba(13, 27, 61, 0.025);
  }
  .search-icon {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    color: #B08D3C;
  }
  .search-text {
    font-size: 27px;
    font-weight: 500;
    color: #0D1B3D;
    letter-spacing: -0.005em;
  }
  .insight-copy {
    margin-top: 44px;
    font-family: 'Lora', Georgia, serif;
    font-style: italic;
    font-size: 31px;
    line-height: 1.48;
    color: #0D1B3D;
  }
  .insight-copy strong {
    color: #0D1B3D;
    font-weight: 700;
    font-style: normal;
  }

  /* STATS */
  .stats-list {
    display: flex;
    flex-direction: column;
    margin-top: 6px;
  }
  .stat-row {
    display: flex;
    align-items: center;
    gap: 40px;
    padding: 40px 0;
    border-top: 1px solid rgba(176, 141, 60, 0.34);
  }
  .stat-row:last-child {
    border-bottom: 1px solid rgba(176, 141, 60, 0.34);
  }
  .stat-val {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 88px;
    font-weight: 600;
    line-height: 1;
    color: #0D1B3D;
    width: 280px;
    flex-shrink: 0;
  }
  .stat-label {
    font-size: 27px;
    line-height: 1.44;
    color: #2B3447;
  }

  /* PROCESS */
  .process-list {
    display: flex;
    flex-direction: column;
    margin-top: 10px;
  }
  .process-row {
    display: flex;
    align-items: flex-start;
    gap: 36px;
    padding: 36px 0;
    border-top: 1px solid rgba(176, 141, 60, 0.34);
  }
  .process-row:last-child {
    border-bottom: 1px solid rgba(176, 141, 60, 0.34);
  }
  .process-num {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 56px;
    font-weight: 600;
    line-height: 1;
    color: #B08D3C;
    width: 78px;
    flex-shrink: 0;
    padding-top: 2px;
  }
  .process-body h2 {
    font-size: 29px;
    font-weight: 600;
    color: #0D1B3D;
    margin-bottom: 8px;
    letter-spacing: -0.01em;
  }
  .process-body p {
    font-size: 25px;
    line-height: 1.44;
    color: #2B3447;
  }

  /* URL LIST */
  .url-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .url-pill {
    background: #FFFFFF;
    border: 1px solid rgba(176, 141, 60, 0.22);
    border-radius: 999px;
    padding: 26px 34px;
    display: flex;
    align-items: center;
    gap: 20px;
    box-shadow: 0 14px 32px rgba(13, 27, 61, 0.055), 0 2px 8px rgba(13, 27, 61, 0.025);
  }
  .url-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #B08D3C;
    flex-shrink: 0;
  }
  .url-text {
    font-size: 26px;
    color: #2B3447;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .url-text strong {
    color: #0D1B3D;
    font-weight: 600;
  }

  /* CITY GRID */
  .city-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 22px;
    margin-bottom: 12px;
  }
  .city-pill {
    background: #FFFFFF;
    border: 1px solid rgba(176, 141, 60, 0.22);
    border-radius: 999px;
    padding: 26px 32px;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 14px 32px rgba(13, 27, 61, 0.055), 0 2px 8px rgba(13, 27, 61, 0.025);
  }
  .city-pill .diamond {
    margin-top: 0;
    font-size: 16px;
  }
  .city-name {
    font-size: 27px;
    font-weight: 600;
    color: #0D1B3D;
  }

  /* SERP CARD */
  .serp-card {
    padding: 40px 44px;
    margin-top: 8px;
    margin-bottom: 12px;
  }
  .serp-url {
    font-size: 20px;
    color: #767E8E;
    margin-bottom: 14px;
  }
  .serp-title {
    font-family: 'Lora', Georgia, serif;
    font-size: 36px;
    font-weight: 600;
    line-height: 1.25;
    color: #0D1B3D;
    margin-bottom: 16px;
  }
  .serp-desc {
    font-size: 24px;
    line-height: 1.52;
    color: #2B3447;
  }

  /* FAQ CARD */
  .faq-card {
    padding: 38px 44px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .faq-item {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .faq-divider {
    height: 1px;
    background: rgba(176, 141, 60, 0.25);
  }
  .faq-q {
    font-family: 'Lora', Georgia, serif;
    font-size: 32px;
    font-weight: 600;
    line-height: 1.28;
    color: #0D1B3D;
  }
  .faq-a {
    border-left: 3.5px solid #B08D3C;
    padding-left: 22px;
    font-size: 24px;
    line-height: 1.5;
    color: #2B3447;
  }

  /* COMPARISON (LLMO / GBP CONSISTENCY) */
  .compare-stack {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .compare-card {
    padding: 28px 38px;
  }
  .compare-label {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    margin-bottom: 14px;
  }
  .compare-label.bad { color: #A33A3A; }
  .compare-label.good { color: #2F7A4A; }
  .compare-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 18px 0;
    border-top: 1px solid rgba(176, 141, 60, 0.22);
    font-size: 25px;
  }
  .compare-row:first-of-type { border-top: none; }
  .compare-key {
    font-size: 19px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #767E8E;
  }
  .compare-val {
    font-weight: 600;
    color: #0D1B3D;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .mark-bad { color: #A33A3A; font-weight: 700; }
  .mark-good { color: #2F7A4A; font-weight: 700; }

  /* 2x2 GRID (BENEFITS OR ACRONYMS) */
  .grid-2x2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 28px;
    margin-top: 8px;
  }
  .grid-card {
    padding: 40px 38px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    min-height: 284px;
  }
  .grid-title {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 62px;
    font-weight: 700;
    line-height: 1.08;
    color: #B08D3C;
    margin-bottom: 14px;
  }
  .grid-subtitle {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #0D1B3D;
    margin-bottom: 16px;
  }
  .grid-desc {
    font-size: 25px;
    line-height: 1.44;
    color: #2B3447;
  }

  /* CALLOUT STAT CARD (UNDER CHECKLIST) */
  .callout-card {
    padding: 36px 40px;
    margin-top: 34px;
    font-size: 26px;
    line-height: 1.5;
    color: #2B3447;
  }
  .callout-num {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 56px;
    font-weight: 700;
    color: #B08D3C;
    margin-right: 12px;
  }

  /* TAG PILLS (BOTTOM OF CHECKLIST) */
  .tag-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 14px;
    margin-top: auto;
    padding-top: 24px;
    margin-bottom: 16px;
  }
  .tag-pill {
    background: #FFFFFF;
    border: 1.5px solid rgba(176, 141, 60, 0.65);
    border-radius: 999px;
    padding: 12px 24px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #0D1B3D;
  }

  /* MYTH VS REALITY */
  .myth-stack {
    display: flex;
    flex-direction: column;
    gap: 24px;
    margin-top: 4px;
  }
  .myth-card {
    padding: 30px 36px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .myth-row, .reality-row {
    display: flex;
    align-items: flex-start;
    gap: 18px;
  }
  .myth-pill, .reality-pill {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    padding: 6px 14px;
    border-radius: 999px;
    flex-shrink: 0;
    margin-top: 4px;
    min-width: 112px;
    text-align: center;
  }
  .myth-pill {
    background: rgba(163, 58, 58, 0.1);
    color: #A33A3A;
  }
  .reality-pill {
    background: rgba(47, 122, 74, 0.12);
    color: #2F7A4A;
  }
  .myth-text {
    font-size: 24px;
    line-height: 1.42;
    color: #6B7280;
    text-decoration: line-through;
    text-decoration-color: rgba(163, 58, 58, 0.45);
  }
  .reality-text {
    font-size: 24px;
    line-height: 1.44;
    color: #0D1B3D;
    font-weight: 500;
  }
  .reality-text strong {
    color: #0D1B3D;
    font-weight: 700;
  }
  .myth-divider {
    height: 1px;
    background: rgba(176, 141, 60, 0.2);
  }

  /* BEFORE VS AFTER SPLIT */
  .split-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 6px;
  }
  .split-col {
    padding: 34px 30px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .split-col.after {
    border: 1.5px solid rgba(176, 141, 60, 0.55);
  }
  .split-head {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    padding-bottom: 16px;
    border-bottom: 1px solid rgba(176, 141, 60, 0.24);
  }
  .split-head.bad { color: #A33A3A; }
  .split-head.good { color: #2F7A4A; }
  .split-list {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .split-item {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    font-size: 23px;
    line-height: 1.42;
    color: #2B3447;
  }
  .split-item strong {
    color: #0D1B3D;
    font-weight: 600;
  }
  .split-mark {
    font-size: 20px;
    font-weight: 700;
    line-height: 1.3;
    flex-shrink: 0;
  }

  /* MATH / ROI BREAKDOWN */
  .math-card {
    padding: 14px 40px 20px 40px;
    margin-top: 4px;
  }
  .math-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    padding: 26px 0;
    border-top: 1px solid rgba(176, 141, 60, 0.24);
  }
  .math-row:first-child {
    border-top: none;
  }
  .math-label {
    font-size: 25px;
    line-height: 1.36;
    color: #2B3447;
  }
  .math-label strong {
    color: #0D1B3D;
    font-weight: 600;
  }
  .math-val {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 38px;
    font-weight: 700;
    color: #0D1B3D;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .math-val.gold {
    color: #B08D3C;
  }
  .math-val.bad {
    color: #A33A3A;
  }
  .math-total {
    margin-top: 22px;
    background: #0D1B3D;
    border-radius: 24px;
    padding: 30px 40px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    box-shadow: 0 18px 38px rgba(13, 27, 61, 0.18);
  }
  .math-total-label {
    font-size: 23px;
    line-height: 1.38;
    color: #FFFFFF;
    opacity: 0.94;
  }
  .math-total-label strong {
    color: #FFFFFF;
    font-weight: 600;
  }
  .math-total-val {
    font-family: 'Lora', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 46px;
    font-weight: 700;
    color: #D9B45A;
    white-space: nowrap;
    flex-shrink: 0;
  }

  /* CLOSING CTA */
  .slide-cta {
    align-items: center;
    text-align: center;
    padding: 120px 96px 86px 96px;
  }
  .cta-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0;
  }
  .cta-center .eyebrow {
    margin-bottom: 30px;
    font-size: 20px;
    letter-spacing: 0.26em;
  }
  .cta-center h1 {
    font-size: 76px;
    line-height: 1.15;
    margin-bottom: 30px;
    max-width: 840px;
  }
  .cta-sub {
    font-size: 30px;
    line-height: 1.52;
    color: #2B3447;
    margin-bottom: 48px;
  }
  .cta-pill {
    background: #0D1B3D;
    border-radius: 999px;
    padding: 36px 82px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    box-shadow: 0 22px 46px rgba(13, 27, 61, 0.22), 0 6px 14px rgba(13, 27, 61, 0.1);
    margin-bottom: 34px;
  }
  .cta-domain {
    font-size: 38px;
    font-weight: 600;
    color: #D9B45A;
    letter-spacing: 0.01em;
  }
  .cta-email {
    font-size: 25px;
    font-weight: 400;
    color: #FFFFFF;
    opacity: 0.94;
  }
  .cta-dm {
    font-size: 27px;
    color: #2B3447;
  }
  .cta-dm strong {
    color: #0D1B3D;
    font-weight: 600;
  }
  .cta-footnote {
    font-size: 18px;
    color: #767E8E;
  }

  /* GBP LANDSCAPE COVER (1200x900, 4:3) */
  .gbp-cover {
    width: 1200px;
    height: 900px;
    background: radial-gradient(circle at 50% 45%, #FBF9F4 0%, #F5F1E9 58%, #ECE6DA 100%);
    padding: 72px 88px 66px 88px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    text-align: center;
    position: relative;
    overflow: hidden;
  }
  .gbp-cover::before {
    content: '';
    position: absolute;
    inset: 24px;
    border: 1.5px solid rgba(176, 141, 60, 0.52);
    pointer-events: none;
    z-index: 10;
  }
  .gbp-logo {
    height: 112px;
    width: auto;
    display: block;
  }
  .gbp-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0;
  }
  .gbp-center .eyebrow {
    font-size: 18px;
    letter-spacing: 0.24em;
    margin-bottom: 24px;
  }
  .gbp-center h1 {
    font-size: 64px;
    line-height: 1.14;
    margin-bottom: 24px;
    max-width: 980px;
  }
  .gbp-sub {
    font-size: 26px;
    line-height: 1.46;
    color: #2B3447;
    max-width: 860px;
  }
  .gbp-footer-pill {
    background: #0D1B3D;
    color: #D9B45A;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.08em;
    padding: 13px 34px;
    border-radius: 999px;
  }
`;

function renderBullets(items = [], compact = false) {
  if (!items || items.length === 0) return '';
  return `<div class="bullets${compact ? ' compact' : ''}">${items
    .map((b) => `<div class="bullet"><span class="diamond">◆</span><span>${formatRich(b)}</span></div>`)
    .join('')}</div>`;
}

function renderSlideHtml(slide, index, total, logoDataUri, brandText = null) {
  const counter = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const coverBrand = brandText
    ? `<div class="brand-mark-cover"><span class="brand-mark-dot"></span><span>${escapeHtml(brandText)}</span></div>`
    : `<img class="cover-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />`;
  const footerBrand = brandText
    ? `<div class="brand-mark-footer"><span class="brand-mark-dot"></span><span>${escapeHtml(brandText)}</span></div>`
    : `<img class="footer-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />`;
  const footer = `
    <div class="footer">
      ${footerBrand}
      <div class="swipe"><span>SWIPE</span><span class="arrow">→</span></div>
    </div>
  `;

  if (slide.type === 'cover') {
    return `
      <div class="slide slide-cover">
        ${coverBrand}
        <div class="cover-center">
          <div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>
          <h1>${formatRich(slide.headline)}</h1>
          <p class="cover-subtitle">${formatRich(slide.subtitle)}</p>
        </div>
        <div class="swipe"><span>SWIPE</span><span class="arrow">→</span></div>
      </div>
    `;
  }

  if (slide.type === 'cta') {
    return `
      <div class="slide slide-cta">
        ${coverBrand}
        <div class="cta-center">
          <div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>
          <h1>${formatRich(slide.headline)}</h1>
          <p class="cta-sub">${formatRich(slide.subtitle)}</p>
          <div class="cta-pill">
            <div class="cta-domain">${escapeHtml(slide.domain || 'freemannsites.com')}</div>
            <div class="cta-email">${escapeHtml(slide.email || 'hello@freemannsites.com')}</div>
          </div>
          <div class="cta-dm">${formatRich(slide.dm_line || 'Or DM us **“PREVIEW”**')}</div>
        </div>
        <div class="cta-footnote">${escapeHtml(slide.footnote || '')}</div>
      </div>
    `;
  }

  let body = `<h1>${formatRich(slide.headline)}</h1>`;
  if (slide.lead) body += `<p class="lead-copy">${formatRich(slide.lead)}</p>`;
  if (slide.badge) body += `<div class="badge">${escapeHtml(slide.badge)}</div>`;

  switch (slide.type) {
    case 'search-pills':
      body += `<div class="search-stack">${(slide.queries || [])
        .map((q) => `<div class="search-pill">${searchSvg}<span class="search-text">${escapeHtml(q)}</span></div>`)
        .join('')}</div>`;
      if (slide.insight) body += `<p class="insight-copy">${formatRich(slide.insight)}</p>`;
      break;

    case 'stats':
      body += `<div class="stats-list">${(slide.stats || [])
        .map(
          (s) =>
            `<div class="stat-row"><div class="stat-val">${escapeHtml(s.value)}</div><div class="stat-label">${formatRich(s.label)}</div></div>`
        )
        .join('')}</div>`;
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    case 'process':
      body += `<div class="process-list">${(slide.steps || [])
        .map(
          (s, i) => `
          <div class="process-row">
            <div class="process-num">${escapeHtml(s.num || String(i + 1).padStart(2, '0'))}</div>
            <div class="process-body">
              <h2>${escapeHtml(s.title)}</h2>
              <p>${formatRich(s.desc)}</p>
            </div>
          </div>`
        )
        .join('')}</div>`;
      break;

    case 'url-list':
      body += `<div class="url-stack">${(slide.urls || [])
        .map((u) => `<div class="url-pill"><span class="url-dot"></span><span class="url-text">${formatRich(u)}</span></div>`)
        .join('')}</div>`;
      body += renderBullets(slide.bullets);
      break;

    case 'city-grid':
      body += `<div class="city-grid">${(slide.cities || [])
        .map((c) => `<div class="city-pill"><span class="diamond">◆</span><span class="city-name">${escapeHtml(c)}</span></div>`)
        .join('')}</div>`;
      body += renderBullets(slide.bullets);
      break;

    case 'serp-card':
      body += `
        <div class="card serp-card">
          <div class="serp-url">${escapeHtml(slide.serp.url)}</div>
          <div class="serp-title">${escapeHtml(slide.serp.title)}</div>
          <div class="serp-desc">${escapeHtml(slide.serp.desc)}</div>
        </div>
      `;
      body += renderBullets(slide.bullets);
      break;

    case 'faq-card':
      body += `<div class="card faq-card">${(slide.faqs || [])
        .map(
          (f, idx) => `
          ${idx > 0 ? '<div class="faq-divider"></div>' : ''}
          <div class="faq-item">
            <div class="faq-q">${escapeHtml(f.q)}</div>
            <div class="faq-a">${formatRich(f.a)}</div>
          </div>`
        )
        .join('')}</div>`;
      body += renderBullets(slide.bullets);
      break;

    case 'comparison':
      body += `<div class="compare-stack">${(slide.groups || [])
        .map(
          (g) => `
          <div class="card compare-card">
            <div class="compare-label ${g.status === 'good' ? 'good' : 'bad'}">${escapeHtml(g.label)}</div>
            ${(g.rows || [])
              .map(
                (r) => `
                <div class="compare-row">
                  <span class="compare-key">${escapeHtml(r.key)}</span>
                  <span class="compare-val">${escapeHtml(r.value)} <span class="${g.status === 'good' ? 'mark-good' : 'mark-bad'}">${g.status === 'good' ? '✓' : '✕'}</span></span>
                </div>`
              )
              .join('')}
          </div>`
        )
        .join('')}</div>`;
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    case 'grid-2x2':
      body += `<div class="grid-2x2">${(slide.cards || [])
        .map(
          (c) => `
          <div class="card grid-card">
            <div class="grid-title">${formatRich(c.title)}</div>
            ${c.subtitle ? `<div class="grid-subtitle">${escapeHtml(c.subtitle)}</div>` : ''}
            <p class="grid-desc">${formatRich(c.desc)}</p>
          </div>`
        )
        .join('')}</div>`;
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    case 'checklist':
      body += renderBullets(slide.bullets, true);
      if (slide.callout) {
        body += `<div class="card callout-card"><span class="callout-num">${escapeHtml(slide.callout.value)}</span>${formatRich(slide.callout.text)}</div>`;
      }
      if (slide.tags && slide.tags.length > 0) {
        body += `<div class="tag-row">${slide.tags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}</div>`;
      }
      break;

    case 'myth-reality':
      body += `<div class="myth-stack">${(slide.pairs || [])
        .map(
          (p) => `
          <div class="card myth-card">
            <div class="myth-row">
              <span class="myth-pill">${escapeHtml(p.myth_label || 'MYTH')}</span>
              <div class="myth-text">${formatRich(p.myth)}</div>
            </div>
            <div class="myth-divider"></div>
            <div class="reality-row">
              <span class="reality-pill">${escapeHtml(p.reality_label || 'REALITY')}</span>
              <div class="reality-text">${formatRich(p.reality)}</div>
            </div>
          </div>`
        )
        .join('')}</div>`;
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    case 'before-after':
      body += `
        <div class="split-grid">
          <div class="card split-col before">
            <div class="split-head bad">${escapeHtml(slide.before?.label || 'BEFORE')}</div>
            <div class="split-list">${(slide.before?.items || [])
              .map((it) => `<div class="split-item"><span class="split-mark mark-bad">✕</span><span>${formatRich(it)}</span></div>`)
              .join('')}</div>
          </div>
          <div class="card split-col after">
            <div class="split-head good">${escapeHtml(slide.after?.label || 'AFTER')}</div>
            <div class="split-list">${(slide.after?.items || [])
              .map((it) => `<div class="split-item"><span class="split-mark mark-good">✓</span><span>${formatRich(it)}</span></div>`)
              .join('')}</div>
          </div>
        </div>
      `;
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    case 'math-breakdown':
      body += `<div class="card math-card">${(slide.rows || [])
        .map(
          (r) => `
          <div class="math-row">
            <div class="math-label">${formatRich(r.label)}</div>
            <div class="math-val${r.accent ? ' ' + escapeHtml(r.accent) : ''}">${escapeHtml(r.value)}</div>
          </div>`
        )
        .join('')}</div>`;
      if (slide.total) {
        body += `
          <div class="math-total">
            <div class="math-total-label">${formatRich(slide.total.label)}</div>
            <div class="math-total-val">${escapeHtml(slide.total.value)}</div>
          </div>
        `;
      }
      if (slide.closing) body += `<div class="closing-italic">${formatRich(slide.closing)}</div>`;
      break;

    default:
      throw new Error(`Unsupported slide type: ${slide.type}`);
  }

  if (slide.footnote) {
    body += `<div class="footnote">${escapeHtml(slide.footnote)}</div>`;
  }

  return `
    <div class="slide">
      <div class="header">
        <div class="eyebrow">${escapeHtml(slide.eyebrow || '')}</div>
        <div class="counter">${counter}</div>
      </div>
      <div class="main">${body}</div>
      ${footer}
    </div>
  `;
}

function renderGbpCoverHtml(gbpCover, logoDataUri) {
  return `
    <div class="gbp-cover">
      <img class="gbp-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />
      <div class="gbp-center">
        <div class="eyebrow">${escapeHtml(gbpCover.eyebrow || 'FOR FLORIDA SERVICE BUSINESSES')}</div>
        <h1>${formatRich(gbpCover.headline || '')}</h1>
        <p class="gbp-sub">${formatRich(gbpCover.subtitle || '')}</p>
      </div>
      <div class="gbp-footer-pill">${escapeHtml(gbpCover.footer || 'freemannsites.com · Free Live Preview')}</div>
    </div>
  `;
}

function wrapDoc(innerHtml, title = 'Freemann Carousel') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<style>${sharedStyles}</style>
</head>
<body>${innerHtml}</body>
</html>`;
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.spec) {
    console.error('Usage: node scripts/render-carousel.mjs --spec <path/to/post.json> [--skip-pdf] [--skip-png]');
    process.exit(1);
  }

  const specPath = path.isAbsolute(args.spec) ? args.spec : path.join(ROOT, args.spec);
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const outDir = path.dirname(specPath);
  const tmpDir = path.join(ROOT, 'scripts', '.tmp-html');

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const logoDataUri = `data:image/png;base64,${fs.readFileSync(LOGO_PATH).toString('base64')}`;
  const slides = spec.slides || [];
  const total = slides.length;

  const renderedParts = slides.map((slide, idx) => ({
    file: slide.file || `${String(idx + 1).padStart(2, '0')}_${slide.type}.png`,
    htmlPart: renderSlideHtml(slide, idx, total, logoDataUri, spec.brand_text || null),
  }));

  if (!args.skipPng) {
    for (const item of renderedParts) {
      const htmlPath = path.join(tmpDir, item.file.replace(/\.png$/i, '.html'));
      const pngPath = path.join(outDir, item.file);
      fs.writeFileSync(htmlPath, wrapDoc(item.htmlPart, spec.document_title || item.file), 'utf8');

      const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`;
      execFileSync(
        CHROME_PATH,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          '--force-device-scale-factor=1',
          '--window-size=1080,1350',
          '--virtual-time-budget=6000',
          `--screenshot=${pngPath}`,
          fileUrl,
        ],
        { stdio: 'pipe' }
      );
      console.log(`Rendered PNG: ${item.file}`);
    }

    if (spec.gbp_cover) {
      const gbpHtmlPath = path.join(tmpDir, 'gbp_cover.html');
      const gbpPngPath = path.join(outDir, 'gbp_cover.png');
      fs.writeFileSync(gbpHtmlPath, wrapDoc(renderGbpCoverHtml(spec.gbp_cover, logoDataUri), 'Freemann GBP Cover'), 'utf8');
      const gbpUrl = `file:///${gbpHtmlPath.replace(/\\/g, '/')}`;
      execFileSync(
        CHROME_PATH,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          '--force-device-scale-factor=1',
          '--window-size=1200,900',
          '--virtual-time-budget=6000',
          `--screenshot=${gbpPngPath}`,
          gbpUrl,
        ],
        { stdio: 'pipe' }
      );
      console.log('Rendered GBP 4:3 PNG: gbp_cover.png (1200x900)');
    }
  }

  if (!args.skipPdf) {
    const pdfHtmlPath = path.join(tmpDir, 'carousel_all.html');
    const pdfOutPath = path.join(outDir, 'carousel.pdf');
    const allSlidesHtml = renderedParts.map((p) => p.htmlPart).join('\n');
    fs.writeFileSync(pdfHtmlPath, wrapDoc(allSlidesHtml, spec.document_title || 'Freemann Carousel'), 'utf8');

    const pdfUrl = `file:///${pdfHtmlPath.replace(/\\/g, '/')}`;
    execFileSync(
      CHROME_PATH,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-pdf-header-footer',
        '--virtual-time-budget=6000',
        `--print-to-pdf=${pdfOutPath}`,
        pdfUrl,
      ],
      { stdio: 'pipe' }
    );
    console.log(`Rendered LinkedIn PDF: ${path.basename(pdfOutPath)} (${total} pages)`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`Done! Assets saved in ${outDir}`);
}

main();
