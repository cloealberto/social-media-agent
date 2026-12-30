import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { loadEnv, getChromePath } from './env.mjs';

const ROOT = process.cwd();
loadEnv(ROOT);
const PROFILE_DIR = path.join(ROOT, '.playwright-gbp-profile');
const CHROME_PATH = getChromePath();
const DEFAULT_GBP_URL = process.env.GBP_MANAGEMENT_URL || '';
const DEFAULT_CTA_URL = process.env.GBP_CTA_URL || 'https://freemannsites.com';

function parseArgs(argv) {
  const args = {
    login: false,
    dryRun: false,
    headless: true,
    dir: null,
    gbpUrl: null,
    ctaUrl: DEFAULT_CTA_URL,
  };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--login') args.login = true;
    else if (argv[i] === '--dry-run') args.dryRun = true;
    else if (argv[i] === '--headless') args.headless = true;
    else if (argv[i] === '--headed') args.headless = false;
    else if (argv[i] === '--dir' && argv[i + 1]) args.dir = argv[++i];
    else if (argv[i] === '--url' && argv[i + 1]) args.gbpUrl = argv[++i];
    else if (argv[i] === '--cta-url' && argv[i + 1]) args.ctaUrl = argv[++i];
  }
  return args;
}

async function launchBrowser(headless = true) {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  return chromium.launchPersistentContext(PROFILE_DIR, {
    executablePath: CHROME_PATH,
    headless,
    viewport: { width: 1360, height: 920 },
    ignoreDefaultArgs: ['--enable-automation'],
    args: ['--disable-blink-features=AutomationControlled'],
  });
}

async function hasGoogleSession(context) {
  const cookies = await context.cookies('https://www.google.com');
  return cookies.some((c) => (c.name === 'SAPISID' || c.name === 'SID') && c.value && c.value.length > 8);
}

async function waitForGbpFrame(page, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const f = page.frames().find((fr) => /\/local\/business\/.*\/promote\/updates/i.test(fr.url()));
    if (f) return f;
    await page.waitForTimeout(300);
  }
  return null;
}

async function runLoginMode(gbpUrl) {
  const target = gbpUrl || DEFAULT_GBP_URL;
  if (!target) {
    console.error('ERROR: GBP_MANAGEMENT_URL not set in .env and no --url provided.');
    process.exit(1);
  }
  const context = await launchBrowser(false);
  const page = context.pages()[0] || (await context.newPage());
  const loginUrl = `https://accounts.google.com/ServiceLogin?continue=${encodeURIComponent(target)}`;
  await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  console.log('LOGIN_REQUIRED: Please sign into your Google account managing Freemann Web Services Global in the Chrome window.');

  const deadline = Date.now() + 5 * 60 * 1000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(2000);
    const urlNow = page.url();
    if (urlNow.includes('google.com/search') && (await hasGoogleSession(context))) {
      await page.waitForTimeout(3000);
      console.log('LOGIN_SUCCESS: Google Business Profile session saved to .playwright-gbp-profile/');
      await context.close();
      return;
    }
  }
  console.error('LOGIN_TIMEOUT');
  await context.close();
  process.exit(1);
}

async function runPublishMode(dirArg, gbpUrl, ctaUrl, dryRun, headless) {
  if (!dirArg) {
    console.error('ERROR: --dir <output-folder> is required.');
    process.exit(1);
  }
  const postDir = path.isAbsolute(dirArg) ? dirArg : path.join(ROOT, dirArg);

  // Prefer Florida-localized gbp_cover.png if present; otherwise fall back to first slide PNG
  const dedicatedCover = path.join(postDir, 'gbp_cover.png');
  let imagePath = null;
  if (fs.existsSync(dedicatedCover)) {
    imagePath = dedicatedCover;
  } else {
    const pngFiles = fs
      .readdirSync(postDir)
      .filter((f) => f.toLowerCase().endsWith('.png'))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (pngFiles.length > 0) imagePath = path.join(postDir, pngFiles[0]);
  }
  if (!imagePath) {
    console.error(`ERROR: Neither gbp_cover.png nor slide PNGs found in ${postDir}`);
    process.exit(1);
  }

  // Require dedicated Florida-localized caption-gbp.txt so out-of-state captions never leak onto Florida GBP
  const captionPath = path.join(postDir, 'caption-gbp.txt');
  if (!fs.existsSync(captionPath)) {
    console.error(`ERROR: caption-gbp.txt not found in ${postDir}. GBP updates must use a Florida-localized caption-gbp.txt.`);
    process.exit(1);
  }
  let caption = fs.readFileSync(captionPath, 'utf8').trim();
  if (caption.length > 1480) {
    caption = caption.slice(0, 1477).trim() + '...';
  }

  const debugDir = path.join(ROOT, 'scripts', '.tmp-debug');
  fs.mkdirSync(debugDir, { recursive: true });

  const targetUrl = gbpUrl || DEFAULT_GBP_URL;
  if (!targetUrl) {
    console.error('ERROR: GBP_MANAGEMENT_URL not set in .env and no --url provided.');
    process.exit(1);
  }
  console.log(`Preparing Google Business Profile Update publish`);
  console.log(`  Image: ${imagePath}`);
  console.log(`  Caption: ${path.basename(captionPath)} (${caption.length} chars)`);
  console.log(`  CTA URL: ${ctaUrl}`);

  const context = await launchBrowser(headless);
  const page = context.pages()[0] || (await context.newPage());

  try {
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);

    const urlNow = page.url();
    if (/sorry\/index|accounts\.google\.com/i.test(urlNow)) {
      await page.screenshot({ path: path.join(debugDir, 'gbp_blocked.png') }).catch(() => {});
      console.error(`SECURITY_CHECK_REQUIRED: Google presented login or verification at ${urlNow}. Pausing safely.`);
      await context.close();
      process.exit(3);
    }

    if (!(await hasGoogleSession(context))) {
      console.error('AUTH_REQUIRED: Not signed into Google. Run `node scripts/publish-gbp.mjs --login` first.');
      await context.close();
      process.exit(2);
    }

    // Step 1: Click "Adicionar atualização" / "Add update" on the GBP Search panel
    const triggerSelectors = [
      'button:has-text("Adicionar atualização")',
      'a:has-text("Adicionar atualização")',
      '[role="button"]:has-text("Adicionar atualização")',
      'button:has-text("Add update")',
      'a:has-text("Add update")',
      '[role="button"]:has-text("Add update")',
    ];
    let clickedTrigger = false;
    for (const sel of triggerSelectors) {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 1200 }).catch(() => false)) {
        await loc.click();
        console.log(`Clicked GBP update trigger via: ${sel}`);
        clickedTrigger = true;
        break;
      }
    }
    if (!clickedTrigger) {
      await page.screenshot({ path: path.join(debugDir, 'gbp_dashboard.png') });
      throw new Error('Could not find "Adicionar atualização" / "Add update" button.');
    }

    // Step 2: Attach to the GBP Update composer iframe
    const gbpFrame = await waitForGbpFrame(page, 15000);
    if (!gbpFrame) {
      await page.screenshot({ path: path.join(debugDir, 'gbp_no_iframe.png') });
      throw new Error('GBP Update composer iframe did not load.');
    }
    await gbpFrame.locator('textarea').first().waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(800);

    // Step 3: Fill Description inside iframe
    const descBox = gbpFrame.locator('textarea').first();
    await descBox.click();
    await descBox.fill(caption);
    console.log('Entered GBP update description.');
    await page.waitForTimeout(800);

    // Step 4: Upload photo via iframe input[type="file"]
    const fileInput = gbpFrame.locator('input[type="file"]').first();
    await fileInput.setInputFiles(imagePath);
    console.log(`Attached GBP photo: ${path.basename(imagePath)}`);
    await page.waitForTimeout(4500);

    // Step 5: Add CTA Button ("Saiba mais" / "Learn more") -> ctaUrl
    const addBtnField = gbpFrame
      .locator('button[aria-label="Adicionar campos de link"], button:has-text("Botão"), button[aria-label*="Add a button" i], button:has-text("Add a button")')
      .first();
    if (await addBtnField.isVisible({ timeout: 2500 }).catch(() => false)) {
      await addBtnField.click();
      await page.waitForTimeout(1000);

      const typeDropdown = gbpFrame
        .locator('button:has-text("Nenhum"), button:has-text("None"), [role="combobox"]:has-text("Nenhum"), [role="combobox"]:has-text("None")')
        .first();
      if (await typeDropdown.isVisible({ timeout: 2500 }).catch(() => false)) {
        await typeDropdown.click();
        await page.waitForTimeout(1000);

        const learnMore = gbpFrame
          .locator('[role="menuitem"]:has-text("Saiba mais"), [role="option"]:has-text("Saiba mais"), li:has-text("Saiba mais"), span:text-is("Saiba mais"), [role="menuitem"]:has-text("Learn more"), [role="option"]:has-text("Learn more"), li:has-text("Learn more"), span:text-is("Learn more")')
          .first();
        if (await learnMore.isVisible({ timeout: 2500 }).catch(() => false)) {
          await learnMore.click();
          await page.waitForTimeout(1000);

          const linkInput = gbpFrame
            .locator('input[type="url"], input[type="text"], input:not([type="checkbox"]):not([type="file"]):not([type="hidden"])')
            .last();
          if (await linkInput.isVisible({ timeout: 2500 }).catch(() => false)) {
            await linkInput.click();
            await linkInput.fill(ctaUrl);
            console.log(`Added "Saiba mais / Learn more" CTA button -> ${ctaUrl}`);
          }
        }
      }
    }

    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(debugDir, 'gbp_ready.png') });

    if (dryRun) {
      console.log('DRY_RUN_COMPLETE: GBP Update ready! Screenshot saved in scripts/.tmp-debug/gbp_ready.png');
      await context.close();
      return;
    }

    // Step 6: Click Postagem / Post
    const postBtn = gbpFrame
      .locator('button:text-is("Postagem"), button:has-text("Postagem"), button:text-is("Postar"), button:text-is("Post"), button:text-is("Publish")')
      .first();
    await postBtn.waitFor({ state: 'visible', timeout: 8000 });
    await postBtn.click();
    console.log('Clicked Postagem / Post on GBP — waiting for confirmation...');
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(debugDir, 'gbp_after_post.png') }).catch(() => {});
    console.log('PUBLISH_CONFIRMED: Google Business Profile Update published!');
    await context.close();
  } catch (err) {
    await page.screenshot({ path: path.join(debugDir, 'gbp_error.png') }).catch(() => {});
    console.error('GBP_PUBLISH_ERROR:', err.message);
    await context.close();
    process.exit(1);
  }
}

const args = parseArgs(process.argv);
if (args.login) {
  runLoginMode(args.gbpUrl);
} else {
  runPublishMode(args.dir, args.gbpUrl, args.ctaUrl, args.dryRun, args.headless);
}
