import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'output', '2026-12-28_california-landscapers');
const TMP_DIR = path.join(ROOT, 'scripts', '.tmp-html');
const LOGO_PATH = path.join(ROOT, 'assets', 'freemann-logo.png');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const logoDataUri = `data:image/png;base64,${fs.readFileSync(LOGO_PATH).toString('base64')}`;

const sharedStyles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap');

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  html, body {
    width: 1080px;
    height: 1350px;
    overflow: hidden;
    background: radial-gradient(circle at 50% 35%, #F7F5F0 0%, #F5F3EE 60%, #F2EFE8 100%);
    font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #1E242B;
  }

  .slide {
    width: 1080px;
    height: 1350px;
    /* Strict 12.6% horizontal (136px) and 11.5%-12% vertical (156px top / 150px bottom) safe margins */
    padding: 156px 136px 150px 136px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }

  /* Header Bar for Content Slides */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 44px;
    flex-shrink: 0;
  }

  .eyebrow {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #9E8A58;
  }

  .counter {
    font-size: 20px;
    font-weight: 500;
    letter-spacing: 0.16em;
    color: #7D838A;
  }

  /* Main Body Area */
  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }

  /* Editorial Serif Headlines */
  h1 {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 600;
    font-size: 64px;
    line-height: 1.14;
    letter-spacing: -0.015em;
    color: #1E242B;
    margin-bottom: 40px;
  }

  h1 em {
    font-style: italic;
    font-weight: 500;
    color: #9E8A58;
  }

  /* Dark Badge */
  .badge {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    background: #1E242B;
    color: #FFFFFF;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    padding: 12px 24px;
    border-radius: 999px;
    margin-bottom: 34px;
  }

  /* White Elevated Cards & Pills */
  .card {
    background: #FFFFFF;
    border: 1px solid #E8E4DC;
    border-radius: 22px;
    box-shadow: 0 12px 32px rgba(30, 36, 43, 0.045), 0 2px 6px rgba(30, 36, 43, 0.025);
  }

  /* Bullet List with Warm Gold Diamonds */
  .bullets {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 34px;
  }

  .bullet {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    font-size: 25px;
    line-height: 1.45;
    color: #3A4149;
  }

  .bullet strong {
    color: #1E242B;
    font-weight: 700;
  }

  .diamond {
    color: #9E8A58;
    font-size: 16px;
    line-height: 1;
    margin-top: 10px;
    flex-shrink: 0;
  }

  /* Footnote */
  .footnote {
    font-size: 17px;
    color: #8A8F95;
    letter-spacing: 0.01em;
    margin-top: auto;
    padding-top: 16px;
    margin-bottom: 18px;
  }

  /* Footer Bar for Content Slides */
  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 24px;
    flex-shrink: 0;
  }

  .footer-logo {
    height: 60px;
    width: auto;
    display: block;
  }

  .swipe {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 19px;
    font-weight: 600;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #1E242B;
  }

  .swipe .arrow {
    color: #9E8A58;
    font-size: 22px;
    letter-spacing: 0;
    transform: translateY(-1px);
  }

  /* ================= SLIDE 1: COVER ================= */
  .slide-cover {
    align-items: center;
    text-align: center;
    padding: 164px 136px 156px 136px;
  }

  .cover-logo {
    height: 118px;
    width: auto;
    display: block;
  }

  .cover-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0;
    padding-bottom: 16px;
  }

  .cover-center .eyebrow {
    margin-bottom: 34px;
    font-size: 20px;
    letter-spacing: 0.24em;
  }

  .cover-center h1 {
    font-size: 70px;
    line-height: 1.13;
    margin-bottom: 36px;
    max-width: 780px;
  }

  .cover-subtitle {
    font-size: 27px;
    line-height: 1.5;
    color: #3A4149;
    max-width: 660px;
    font-weight: 400;
  }

  /* ================= SLIDE 2: SEARCH PILLS ================= */
  .search-stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
    margin-top: 4px;
  }

  .search-pill {
    background: #FFFFFF;
    border: 1px solid #E8E4DC;
    border-radius: 20px;
    padding: 25px 30px;
    display: flex;
    align-items: center;
    gap: 20px;
    box-shadow: 0 10px 26px rgba(30, 36, 43, 0.04), 0 2px 5px rgba(30, 36, 43, 0.02);
  }

  .search-icon {
    width: 24px;
    height: 24px;
    flex-shrink: 0;
    color: #9E8A58;
  }

  .search-text {
    font-size: 26px;
    font-weight: 500;
    color: #1E242B;
    letter-spacing: -0.005em;
  }

  .insight-copy {
    margin-top: 44px;
    font-size: 26px;
    line-height: 1.5;
    color: #3A4149;
  }

  .insight-copy strong {
    color: #1E242B;
    font-weight: 700;
  }

  /* ================= SLIDE 3: PROCESS ================= */
  .process-list {
    display: flex;
    flex-direction: column;
    margin-top: 12px;
  }

  .process-row {
    display: flex;
    align-items: flex-start;
    gap: 36px;
    padding: 34px 0;
    border-top: 1px solid #E2DCD0;
  }

  .process-row:last-child {
    border-bottom: 1px solid #E2DCD0;
  }

  .process-num {
    font-family: 'Playfair Display', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 52px;
    font-weight: 600;
    line-height: 1;
    color: #9E8A58;
    width: 72px;
    flex-shrink: 0;
    padding-top: 2px;
  }

  .process-body h2 {
    font-size: 28px;
    font-weight: 700;
    color: #1E242B;
    margin-bottom: 8px;
    letter-spacing: -0.01em;
  }

  .process-body p {
    font-size: 23px;
    line-height: 1.42;
    color: #4A5159;
  }

  /* ================= SLIDE 4: URL CARDS ================= */
  .url-stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .url-pill {
    background: #FFFFFF;
    border: 1px solid #E8E4DC;
    border-radius: 20px;
    padding: 25px 28px;
    display: flex;
    align-items: center;
    gap: 18px;
    box-shadow: 0 10px 26px rgba(30, 36, 43, 0.04), 0 2px 5px rgba(30, 36, 43, 0.02);
  }

  .url-dot {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #9E8A58;
    flex-shrink: 0;
  }

  .url-text {
    font-size: 23px;
    color: #5A626B;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  .url-text strong {
    color: #1E242B;
    font-weight: 700;
  }

  /* ================= SLIDE 5: CITY PILLS ================= */
  .city-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-bottom: 12px;
  }

  .city-pill {
    background: #FFFFFF;
    border: 1px solid #E8E4DC;
    border-radius: 20px;
    padding: 26px 28px;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 10px 26px rgba(30, 36, 43, 0.04), 0 2px 5px rgba(30, 36, 43, 0.02);
  }

  .city-pill .diamond {
    margin-top: 0;
    font-size: 16px;
  }

  .city-name {
    font-size: 26px;
    font-weight: 600;
    color: #1E242B;
  }

  /* ================= SLIDE 6: SERP CARD ================= */
  .serp-card {
    padding: 38px 40px;
    margin-top: 8px;
    margin-bottom: 12px;
  }

  .serp-url {
    font-size: 19px;
    color: #7A828A;
    margin-bottom: 14px;
    letter-spacing: 0.005em;
  }

  .serp-title {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: 34px;
    font-weight: 600;
    line-height: 1.25;
    color: #1E242B;
    margin-bottom: 16px;
  }

  .serp-desc {
    font-size: 23px;
    line-height: 1.52;
    color: #4A5159;
  }

  /* ================= SLIDE 7: FAQ CARD ================= */
  .faq-card {
    padding: 36px 40px;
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
    background: #ECE7DE;
  }

  .faq-q {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: 28px;
    font-weight: 700;
    line-height: 1.28;
    color: #1E242B;
  }

  .faq-a {
    border-left: 3.5px solid #9E8A58;
    padding-left: 20px;
    font-size: 22px;
    line-height: 1.48;
    color: #3A4149;
  }

  .faq-a .gold-val {
    color: #9E8A58;
    font-weight: 700;
  }

  /* ================= SLIDE 8: 2x2 BENEFITS ================= */
  .benefits-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 12px;
  }

  .benefit-card {
    padding: 40px 34px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    min-height: 256px;
  }

  .benefit-title {
    font-family: 'Playfair Display', Georgia, serif;
    font-variant-numeric: lining-nums;
    font-size: 40px;
    font-weight: 600;
    line-height: 1.15;
    color: #9E8A58;
    margin-bottom: 18px;
  }

  .benefit-desc {
    font-size: 24px;
    line-height: 1.44;
    color: #3A4149;
  }

  /* ================= SLIDE 9: CLOSING CTA ================= */
  .slide-cta {
    align-items: center;
    text-align: center;
    padding: 164px 136px 144px 136px;
  }

  .cta-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0;
  }

  .cta-center .eyebrow {
    margin-bottom: 30px;
    font-size: 19px;
    letter-spacing: 0.23em;
  }

  .cta-center h1 {
    font-size: 68px;
    line-height: 1.13;
    margin-bottom: 30px;
    max-width: 780px;
  }

  .cta-sub {
    font-size: 27px;
    line-height: 1.52;
    color: #3A4149;
    margin-bottom: 46px;
  }

  .cta-pill {
    background: #1E242B;
    border-radius: 999px;
    padding: 30px 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    box-shadow: 0 18px 42px rgba(30, 36, 43, 0.16), 0 4px 10px rgba(30, 36, 43, 0.08);
    margin-bottom: 30px;
  }

  .cta-domain {
    font-size: 34px;
    font-weight: 700;
    color: #D2B97C;
    letter-spacing: 0.01em;
  }

  .cta-email {
    font-size: 23px;
    font-weight: 400;
    color: #FFFFFF;
    opacity: 0.94;
  }

  .cta-dm {
    font-size: 24px;
    color: #3A4149;
  }

  .cta-dm strong {
    color: #1E242B;
    font-weight: 700;
  }

  .cta-footnote {
    font-size: 17px;
    color: #8A8F95;
  }
`;

const searchSvg = `
  <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="7.5"></circle>
    <line x1="16.65" y1="16.65" x2="21" y2="21"></line>
  </svg>
`;

const contentFooter = `
  <div class="footer">
    <img class="footer-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />
    <div class="swipe"><span>SWIPE</span><span class="arrow">→</span></div>
  </div>
`;

const wrapHtml = (bodyContent) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>${sharedStyles}</style>
</head>
<body>${bodyContent}</body>
</html>`;

const slides = [
  {
    file: '01_cover.png',
    html: wrapHtml(`
      <div class="slide slide-cover">
        <img class="cover-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />
        <div class="cover-center">
          <div class="eyebrow">FOR CALIFORNIA LANDSCAPERS</div>
          <h1>Start the new year with<br/>a website that brings<br/><em>more customers.</em></h1>
          <p class="cover-subtitle">How Freemann websites are built, and what they do for your landscaping business.</p>
        </div>
        <div class="swipe"><span>SWIPE</span><span class="arrow">→</span></div>
      </div>
    `),
  },
  {
    file: '02_why_it_matters.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">WHY IT MATTERS</div>
          <div class="counter">02 / 09</div>
        </div>
        <div class="main">
          <h1>Your next customer is<br/><em>searching right now.</em></h1>
          <div class="search-stack">
            <div class="search-pill">${searchSvg}<span class="search-text">landscaper near me</span></div>
            <div class="search-pill">${searchSvg}<span class="search-text">drought-tolerant landscaping Sacramento</span></div>
            <div class="search-pill">${searchSvg}<span class="search-text">sprinkler repair San Diego</span></div>
            <div class="search-pill">${searchSvg}<span class="search-text">best landscaper in Orange County</span></div>
          </div>
          <p class="insight-copy">More and more of them ask AI, too. <strong>Google AI Overviews now has 2.5B+ monthly users.</strong></p>
          <div class="footnote">Source: Google (via NP Digital, Nov 2026).</div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '03_our_process.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">OUR PROCESS</div>
          <div class="counter">03 / 09</div>
        </div>
        <div class="main">
          <h1>How your site is <em>built.</em></h1>
          <div class="process-list">
            <div class="process-row">
              <div class="process-num">01</div>
              <div class="process-body">
                <h2>Plan around you</h2>
                <p>Your services, your cities, your customers.</p>
              </div>
            </div>
            <div class="process-row">
              <div class="process-num">02</div>
              <div class="process-body">
                <h2>Design to impress</h2>
                <p>Premium, mobile-ready, built to convert.</p>
              </div>
            </div>
            <div class="process-row">
              <div class="process-num">03</div>
              <div class="process-body">
                <h2>Build SEO in</h2>
                <p>Search structure on every page, from day one.</p>
              </div>
            </div>
            <div class="process-row">
              <div class="process-num">04</div>
              <div class="process-body">
                <h2>Preview it free</h2>
                <p>See your live site online before you pay.</p>
              </div>
            </div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '04_service_pages.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">THE STRUCTURE · 1</div>
          <div class="counter">04 / 09</div>
        </div>
        <div class="main">
          <h1>One page for every<br/><em>service.</em></h1>
          <div class="badge">EXAMPLE · LANDSCAPING</div>
          <div class="url-stack">
            <div class="url-pill"><span class="url-dot"></span><span class="url-text">yourlandscaping.com/<strong>lawn-care</strong></span></div>
            <div class="url-pill"><span class="url-dot"></span><span class="url-text">yourlandscaping.com/<strong>irrigation-repair</strong></span></div>
            <div class="url-pill"><span class="url-dot"></span><span class="url-text">yourlandscaping.com/<strong>drought-tolerant-landscaping</strong></span></div>
            <div class="url-pill"><span class="url-dot"></span><span class="url-text">yourlandscaping.com/<strong>tree-trimming</strong></span></div>
          </div>
          <div class="bullets">
            <div class="bullet"><span class="diamond">◆</span><span><strong>Service pages</strong> that match what customers actually search.</span></div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '05_city_pages.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">THE STRUCTURE · 2</div>
          <div class="counter">05 / 09</div>
        </div>
        <div class="main">
          <h1>One page for every <em>city</em><br/>you serve.</h1>
          <div class="badge">EXAMPLE · CALIFORNIA</div>
          <div class="city-grid">
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">Sacramento</span></div>
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">San Diego</span></div>
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">Los Angeles</span></div>
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">Orange County</span></div>
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">San Jose</span></div>
            <div class="city-pill"><span class="diamond">◆</span><span class="city-name">Fresno</span></div>
          </div>
          <div class="bullets">
            <div class="bullet"><span class="diamond">◆</span><span><strong>Location pages</strong> written for each service area.</span></div>
            <div class="bullet"><span class="diamond">◆</span><span>Show up for <strong>“landscaper near me”</strong> and city searches.</span></div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '06_on_page_seo.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">THE STRUCTURE · 3</div>
          <div class="counter">06 / 09</div>
        </div>
        <div class="main">
          <h1>On-page SEO, <em>built in.</em></h1>
          <div class="card serp-card">
            <div class="serp-url">yourlandscaping.com › landscaping › sacramento</div>
            <div class="serp-title">Landscaping in Sacramento, CA | Your Landscaping Co.</div>
            <div class="serp-desc">Lawn care, irrigation repair and drought-tolerant landscaping. Request a free quote today.</div>
          </div>
          <div class="bullets">
            <div class="bullet"><span class="diamond">◆</span><span><strong>Title tags &amp; meta descriptions</strong> that win the click.</span></div>
            <div class="bullet"><span class="diamond">◆</span><span><strong>Clear H1–H3 headings</strong> and clean URLs.</span></div>
            <div class="bullet"><span class="diamond">◆</span><span><strong>Fast and mobile-ready</strong> on every device.</span></div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '07_ai_answers_faq.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">THE STRUCTURE · 4</div>
          <div class="counter">07 / 09</div>
        </div>
        <div class="main">
          <h1>Answers <em>AI can use.</em></h1>
          <div class="badge">EXAMPLE · FAQ SECTION</div>
          <div class="card faq-card">
            <div class="faq-item">
              <div class="faq-q">How much does lawn care cost in Sacramento?</div>
              <div class="faq-a">Most monthly lawn care plans cost <span class="gold-val">$X–$Y</span>, depending on lawn size and service frequency.</div>
            </div>
            <div class="faq-divider"></div>
            <div class="faq-item">
              <div class="faq-q">Do you install drought-tolerant landscaping?</div>
              <div class="faq-a">Yes. We design and install water-wise landscapes with low-water plants.</div>
            </div>
          </div>
          <div class="bullets">
            <div class="bullet"><span class="diamond">◆</span><span><strong>FAQ sections</strong> written as short, direct answers.</span></div>
            <div class="bullet"><span class="diamond">◆</span><span>Built for <strong>Google and AI answers</strong> like ChatGPT.</span></div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '08_business_benefits.png',
    html: wrapHtml(`
      <div class="slide">
        <div class="header">
          <div class="eyebrow">THE BENEFITS</div>
          <div class="counter">08 / 09</div>
        </div>
        <div class="main">
          <h1>What it means for <em>your<br/>business.</em></h1>
          <div class="benefits-grid">
            <div class="card benefit-card">
              <div class="benefit-title">Get found</div>
              <p class="benefit-desc">On Google and in AI answers.</p>
            </div>
            <div class="card benefit-card">
              <div class="benefit-title">Look<br/>premium</div>
              <p class="benefit-desc">A first impression that earns trust.</p>
            </div>
            <div class="card benefit-card">
              <div class="benefit-title">Get more<br/>quotes</div>
              <p class="benefit-desc">Quote forms and click-to-call on every page.</p>
            </div>
            <div class="card benefit-card">
              <div class="benefit-title">Work 24/7</div>
              <p class="benefit-desc">Your site sells while you’re on the job.</p>
            </div>
          </div>
        </div>
        ${contentFooter}
      </div>
    `),
  },
  {
    file: '09_cta.png',
    html: wrapHtml(`
      <div class="slide slide-cta">
        <img class="cover-logo" src="${logoDataUri}" alt="Freemann Web Services Global" />
        <div class="cta-center">
          <div class="eyebrow">YEAR-END PRICING · LIMITED TIME</div>
          <h1>Start the year with a site that <em>works for you.</em></h1>
          <p class="cta-sub">Lock in year-end pricing.<br/>Free online preview. No upfront payment.</p>
          <div class="cta-pill">
            <div class="cta-domain">freemannsites.com</div>
            <div class="cta-email">hello@freemannsites.com</div>
          </div>
          <div class="cta-dm">Or DM us <strong>“PREVIEW”</strong></div>
        </div>
        <div class="cta-footnote">Source: Google (via NP Digital, Nov 2026).</div>
      </div>
    `),
  },
];

for (const slide of slides) {
  const htmlPath = path.join(TMP_DIR, slide.file.replace('.png', '.html'));
  const pngPath = path.join(OUT_DIR, slide.file);
  fs.writeFileSync(htmlPath, slide.html, 'utf8');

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
  console.log(`Rendered ${slide.file}`);
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
console.log('Done rendering all 9 slides!');
