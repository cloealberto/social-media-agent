import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { loadEnv, getChromePath } from './env.mjs';

const ROOT = process.cwd();
loadEnv(ROOT);
const PROFILE_DIR = path.join(ROOT, '.playwright-profile');
const CHROME_PATH = getChromePath();
const EXPECTED_HANDLE = process.env.INSTAGRAM_HANDLE || 'freemannwebservicesglobal';

function parseArgs(argv) {
  const args = { login: false, dryRun: false, headless: true, dir: null };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--login') args.login = true;
    else if (argv[i] === '--dry-run') args.dryRun = true;
    else if (argv[i] === '--headless') args.headless = true;
    else if (argv[i] === '--headed') args.headless = false;
    else if (argv[i] === '--dir' && argv[i + 1]) args.dir = argv[++i];
  }
  return args;
}

async function launchBrowser(headless = false) {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  return chromium.launchPersistentContext(PROFILE_DIR, {
    executablePath: CHROME_PATH,
    headless,
    viewport: { width: 1360, height: 900 },
    args: ['--disable-blink-features=AutomationControlled'],
  });
}

async function hasSessionCookie(context) {
  const cookies = await context.cookies('https://www.instagram.com');
  return cookies.some((c) => c.name === 'sessionid' && c.value && c.value.length > 5);
}

async function dismissPopups(page) {
  const labels = ['Not Now', 'Agora não', 'Decline optional cookies', 'Allow all cookies', 'Permitir todos os cookies'];
  for (const label of labels) {
    const btn = page.getByRole('button', { name: label, exact: true }).first();
    if (await btn.isVisible({ timeout: 400 }).catch(() => false)) {
      await btn.click().catch(() => {});
      await page.waitForTimeout(400);
    }
  }
}

async function fillAltTexts(page, altTexts) {
  if (!altTexts || altTexts.length === 0) return;

  const accBtn = page
    .locator(
      'div[role="dialog"] div[role="button"]:has-text("Accessibility"), div[role="dialog"] button:has-text("Accessibility"), div[role="dialog"] div[role="button"]:has-text("Acessibilidade"), div[role="dialog"] button:has-text("Acessibilidade")'
    )
    .first();

  if (!(await accBtn.isVisible({ timeout: 2000 }).catch(() => false))) {
    console.log('Accessibility accordion not found — skipping alt text.');
    return;
  }

  await accBtn.click();
  await page.waitForTimeout(800);

  const inputs = page.locator(
    'div[role="dialog"] input[placeholder*="alt text" i], div[role="dialog"] input[placeholder*="texto alternativo" i]'
  );
  const count = await inputs.count();
  const limit = Math.min(count, altTexts.length);
  let filled = 0;
  for (let i = 0; i < limit; i++) {
    if (!altTexts[i]) continue;
    try {
      const inp = inputs.nth(i);
      await inp.scrollIntoViewIfNeeded({ timeout: 2500 });
      await inp.fill(altTexts[i], { timeout: 2500 });
      filled++;
    } catch {
      // Optional alt text — never block publishing if Instagram virtualizes/hides an input
    }
  }
  console.log(`Filled alt text for ${filled}/${limit} slide(s).`);
}

async function runLoginMode() {
  const context = await launchBrowser(false);
  const page = context.pages()[0] || (await context.newPage());
  await page.goto('https://www.instagram.com/accounts/login/', { waitUntil: 'domcontentloaded' });
  console.log('LOGIN_REQUIRED: Please sign into @freemannwebservicesglobal in the Chrome window.');
  const deadline = Date.now() + 5 * 60 * 1000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(2000);
    await dismissPopups(page);
    if (await hasSessionCookie(context)) {
      console.log('LOGIN_SUCCESS: Session cookie saved to .playwright-profile/');
      await page.waitForTimeout(1500);
      await context.close();
      return;
    }
  }
  console.error('LOGIN_TIMEOUT');
  await context.close();
  process.exit(1);
}

async function runPublishMode(dirArg, dryRun, headless) {
  if (!dirArg) {
    console.error('ERROR: --dir <output-folder> is required.');
    process.exit(1);
  }
  const postDir = path.isAbsolute(dirArg) ? dirArg : path.join(ROOT, dirArg);
  const slideFiles = fs
    .readdirSync(postDir)
    .filter((f) => f.toLowerCase().endsWith('.png') && f.toLowerCase() !== 'gbp_cover.png')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => path.join(postDir, f));

  if (slideFiles.length === 0) {
    console.error(`ERROR: No PNG slides found in ${postDir}`);
    process.exit(1);
  }

  const captionPath = path.join(postDir, 'caption.txt');
  const caption = fs.readFileSync(captionPath, 'utf8').trim();

  // Optional alt_text per slide from post.json
  let altTexts = [];
  const specPath = path.join(postDir, 'post.json');
  if (fs.existsSync(specPath)) {
    try {
      const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
      altTexts = (spec.slides || []).map((s) => s.alt_text || '').filter((_, idx) => idx < slideFiles.length);
    } catch {
      altTexts = [];
    }
  }

  const debugDir = path.join(ROOT, 'scripts', '.tmp-debug');
  fs.mkdirSync(debugDir, { recursive: true });

  console.log(`Preparing to publish ${slideFiles.length} slides from ${postDir}`);
  slideFiles.forEach((f, idx) => console.log(`  ${idx + 1}. ${path.basename(f)}`));

  const context = await launchBrowser(headless);
  const page = context.pages()[0] || (await context.newPage());

  try {
    await page.goto(`https://www.instagram.com/${EXPECTED_HANDLE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);
    await dismissPopups(page);

    if (!(await hasSessionCookie(context))) {
      console.error('AUTH_REQUIRED: No active Instagram session cookie found. Run --login first.');
      await context.close();
      process.exit(2);
    }

    const urlNow = page.url();
    if (/challenge|two_factor|checkpoint|accounts\/login/i.test(urlNow)) {
      console.error(`SECURITY_CHECK_REQUIRED: Instagram presented a challenge at ${urlNow}. Pausing safely.`);
      await context.close();
      process.exit(3);
    }

    // Snapshot existing post hrefs before publishing so we can identify the exact new URL reliably
    const existingHrefs = new Set(
      await page.locator('a[href*="/p/"]').evaluateAll((els) => els.map((a) => a.getAttribute('href')))
    );
    console.log(`Authenticated session active. Snapshot of ${existingHrefs.size} existing grid posts captured.`);

    // Click Create / Criar / Postar / Novo post / Nova publicação / New post
    const createSelectors = [
      'a:has(svg[aria-label="New post"])',
      'a:has(svg[aria-label="Create"])',
      'a:has(svg[aria-label="Postar"])',
      'a:has(svg[aria-label="Novo post"])',
      'a:has(svg[aria-label="Nova publicação"])',
      'a:has(svg[aria-label="Criar"])',
      'div[role="button"]:has(svg[aria-label="New post"])',
      'div[role="button"]:has(svg[aria-label="Create"])',
      'div[role="button"]:has(svg[aria-label="Postar"])',
      'div[role="button"]:has(svg[aria-label="Novo post"])',
      'div[role="button"]:has(svg[aria-label="Nova publicação"])',
      'div[role="button"]:has(svg[aria-label="Criar"])',
      'svg[aria-label="Postar"]',
      'svg[aria-label="Novo post"]',
      'svg[aria-label="New post"]',
      'svg[aria-label="Criar"]',
      'svg[aria-label="Create"]',
      'a:has-text("Criar")',
      'a:has-text("Create")',
      'a:has-text("Postar")',
    ];

    let clickedCreate = false;
    for (const sel of createSelectors) {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 500 }).catch(() => false)) {
        await loc.click();
        clickedCreate = true;
        console.log(`Clicked create trigger via: ${sel}`);
        break;
      }
    }
    if (!clickedCreate) {
      throw new Error('Could not find Create / Criar / Postar button in Instagram navigation.');
    }
    await page.waitForTimeout(1500);

    // Handle optional submenu ("Postar" / "Publicação" / "Post")
    const selectBtnSelector =
      'div[role="dialog"] button:has-text("Selecionar do computador"), div[role="dialog"] button:has-text("Select from computer")';
    if (!(await page.locator(selectBtnSelector).first().isVisible({ timeout: 1000 }).catch(() => false))) {
      const subSelectors = [
        'a:has-text("Postar")',
        'span:text-is("Postar")',
        'a:has-text("Publicação")',
        'span:text-is("Publicação")',
        'a:has-text("Post")',
        'span:text-is("Post")',
      ];
      for (const sel of subSelectors) {
        const loc = page.locator(sel).first();
        if (await loc.isVisible({ timeout: 700 }).catch(() => false)) {
          await loc.click();
          await page.waitForTimeout(1500);
          break;
        }
      }
    }

    // Attach all slides in strict ascending order via Create Post filechooser
    const selectFromComputerBtn = page.locator(selectBtnSelector).first();
    await selectFromComputerBtn.waitFor({ state: 'visible', timeout: 15000 });
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      selectFromComputerBtn.click(),
    ]);
    await fileChooser.setFiles(slideFiles);
    console.log(`Attached all ${slideFiles.length} slides in strict ascending order.`);
    await page.waitForTimeout(3500);

    // CRITICAL: Select 4:5 / Original portrait aspect ratio (never 1:1 square)
    const cropSelectors = [
      'div[role="dialog"] button:has(svg[aria-label="Select crop"])',
      'div[role="dialog"] button:has(svg[aria-label="Selecionar corte"])',
      'div[role="dialog"] button:has(svg[aria-label="Selecionar recorte"])',
      'div[role="dialog"] button:has(svg[aria-label="Cortar"])',
      'div[role="dialog"] button:has(svg[aria-label="Recortar"])',
    ];
    let clickedCrop = false;
    for (const sel of cropSelectors) {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 800 }).catch(() => false)) {
        await loc.click();
        clickedCrop = true;
        console.log(`Clicked crop button via: ${sel}`);
        break;
      }
    }
    if (!clickedCrop) {
      throw new Error('Could not find aspect ratio (Select crop) button — refusing to risk 1:1 crop.');
    }
    await page.waitForTimeout(900);

    const ratioSelectors = [
      'div[role="dialog"] span:text-is("4:5")',
      'div[role="dialog"] button:has-text("4:5")',
      'div[role="dialog"] div[role="button"]:has-text("4:5")',
      'div[role="dialog"] span:text-is("Original")',
      'div[role="dialog"] button:has-text("Original")',
      'div[role="dialog"] div[role="button"]:has-text("Original")',
    ];
    let selectedRatio = false;
    for (const sel of ratioSelectors) {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 800 }).catch(() => false)) {
        await loc.click();
        selectedRatio = true;
        console.log(`Selected portrait ratio via: ${sel}`);
        break;
      }
    }
    if (!selectedRatio) {
      throw new Error('Could not find 4:5 or Original aspect ratio option — refusing to risk 1:1 crop.');
    }

    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(debugDir, '01_crop_4x5_check.png') });

    // Step 1 -> Filters -> Caption
    const nextSel =
      'div[role="dialog"] div[role="button"]:text-is("Next"), div[role="dialog"] button:text-is("Next"), div[role="dialog"] div[role="button"]:text-is("Avançar"), div[role="dialog"] button:text-is("Avançar")';
    await page.locator(nextSel).first().click();
    await page.waitForTimeout(1500);
    await page.locator(nextSel).first().click();
    await page.waitForTimeout(1500);

    // Enter full English caption
    const captionBox = page
      .locator(
        'div[role="dialog"] div[aria-label*="Write a caption"], div[role="dialog"] div[aria-label*="Escreva uma legenda"], div[role="dialog"] div[role="textbox"][contenteditable="true"]'
      )
      .first();
    await captionBox.waitFor({ state: 'visible', timeout: 10000 });
    await captionBox.click();
    await page.keyboard.insertText(caption);
    await page.waitForTimeout(1000);
    console.log('Entered full English caption.');

    // Populate slide alt texts if present in post.json
    if (altTexts.some(Boolean)) {
      await fillAltTexts(page, altTexts);
      await page.waitForTimeout(600);
    }

    await page.screenshot({ path: path.join(debugDir, '02_caption_ready.png') });

    if (dryRun) {
      console.log('DRY_RUN_COMPLETE: Ready to publish! Screenshots saved in scripts/.tmp-debug/');
      await context.close();
      return;
    }

    // Click Share / Compartilhar
    const shareSel =
      'div[role="dialog"] div[role="button"]:text-is("Share"), div[role="dialog"] button:text-is("Share"), div[role="dialog"] div[role="button"]:text-is("Compartilhar"), div[role="dialog"] button:text-is("Compartilhar")';
    await page.locator(shareSel).first().click();
    console.log('Clicked Share / Compartilhar — waiting for Instagram confirmation...');

    const confirmLocator = page
      .locator(
        'text=/Your post has been shared|Sua publicação foi compartilhada|Post compartilhado|Publicação compartilhada|Seu post foi compartilhado/i'
      )
      .first();
    await confirmLocator.waitFor({ state: 'visible', timeout: 90000 });
    console.log('PUBLISH_CONFIRMED: Carousel published!');
    await page.screenshot({ path: path.join(debugDir, '03_published_confirm.png') });
    await page.waitForTimeout(2500);

    // Reload profile and identify the newly created post URL by diffing against pre-publish grid
    await page.goto(`https://www.instagram.com/${EXPECTED_HANDLE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4500);
    const updatedHrefs = await page
      .locator('a[href*="/p/"]')
      .evaluateAll((els) => els.slice(0, 12).map((a) => a.getAttribute('href')));
    const newHref = updatedHrefs.find((h) => h && !existingHrefs.has(h)) || updatedHrefs[0];
    const postUrl = newHref.startsWith('http') ? newHref : `https://www.instagram.com${newHref}`;
    console.log(`PUBLISHED_URL: ${postUrl}`);

    await context.close();
  } catch (err) {
    await page.screenshot({ path: path.join(debugDir, 'error_state.png') }).catch(() => {});
    console.error('PUBLISH_ERROR:', err.message);
    await context.close();
    process.exit(1);
  }
}

const args = parseArgs(process.argv);
if (args.login) {
  runLoginMode();
} else {
  runPublishMode(args.dir, args.dryRun, args.headless);
}
