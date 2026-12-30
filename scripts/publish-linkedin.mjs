import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { loadEnv, getChromePath } from './env.mjs';

const ROOT = process.cwd();
loadEnv(ROOT);
const PROFILE_DIR = path.join(ROOT, '.playwright-linkedin-profile');
const CHROME_PATH = getChromePath();
const DEFAULT_PAGE_URL = process.env.LINKEDIN_PAGE_URL || '';

function parseArgs(argv) {
  const args = { login: false, dryRun: false, headless: true, dir: null, pageUrl: null };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--login') args.login = true;
    else if (argv[i] === '--dry-run') args.dryRun = true;
    else if (argv[i] === '--headless') args.headless = true;
    else if (argv[i] === '--headed') args.headless = false;
    else if (argv[i] === '--dir' && argv[i + 1]) args.dir = argv[++i];
    else if (argv[i] === '--page-url' && argv[i + 1]) args.pageUrl = argv[++i];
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

async function hasLinkedInSession(context) {
  const cookies = await context.cookies('https://www.linkedin.com');
  return cookies.some((c) => c.name === 'li_at' && c.value && c.value.length > 10);
}

async function runLoginMode() {
  const context = await launchBrowser(false);
  const page = context.pages()[0] || (await context.newPage());
  await page.goto('https://www.linkedin.com/login', { waitUntil: 'domcontentloaded' });
  console.log('LOGIN_REQUIRED: Please sign into LinkedIn in the Chrome window.');
  const deadline = Date.now() + 5 * 60 * 1000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(2000);
    if (await hasLinkedInSession(context)) {
      console.log('LOGIN_SUCCESS: LinkedIn session saved to .playwright-linkedin-profile/');
      await page.waitForTimeout(1500);
      await context.close();
      return;
    }
  }
  console.error('LOGIN_TIMEOUT');
  await context.close();
  process.exit(1);
}

async function runPublishMode(dirArg, pageUrl, dryRun, headless) {
  if (!dirArg) {
    console.error('ERROR: --dir <output-folder> is required.');
    process.exit(1);
  }
  const postDir = path.isAbsolute(dirArg) ? dirArg : path.join(ROOT, dirArg);
  const pdfPath = path.join(postDir, 'carousel.pdf');
  if (!fs.existsSync(pdfPath)) {
    console.error(`ERROR: carousel.pdf not found in ${postDir}. Run scripts/render-carousel.mjs first.`);
    process.exit(1);
  }

  const liCaptionPath = path.join(postDir, 'caption-linkedin.txt');
  const igCaptionPath = path.join(postDir, 'caption.txt');
  const captionPath = fs.existsSync(liCaptionPath) ? liCaptionPath : igCaptionPath;
  if (!fs.existsSync(captionPath)) {
    console.error(`ERROR: Neither caption-linkedin.txt nor caption.txt found in ${postDir}`);
    process.exit(1);
  }
  const caption = fs.readFileSync(captionPath, 'utf8').trim();

  let docTitle = 'Freemann Web Services Global — Local SEO Guide';
  const specPath = path.join(postDir, 'post.json');
  if (fs.existsSync(specPath)) {
    try {
      const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
      if (spec.document_title) docTitle = spec.document_title;
    } catch {
      // keep default
    }
  }
  if (docTitle.length > 58) {
    docTitle = docTitle.slice(0, 55).trim() + '...';
  }

  const debugDir = path.join(ROOT, 'scripts', '.tmp-debug');
  fs.mkdirSync(debugDir, { recursive: true });

  const targetUrl = pageUrl || DEFAULT_PAGE_URL;
  if (!targetUrl) {
    console.error('ERROR: LINKEDIN_PAGE_URL not set in .env and no --page-url provided.');
    process.exit(1);
  }
  console.log(`Preparing LinkedIn PDF carousel publish -> ${targetUrl}`);
  console.log(`  PDF: ${pdfPath}`);
  console.log(`  Document title: ${docTitle}`);

  const context = await launchBrowser(headless);
  const page = context.pages()[0] || (await context.newPage());

  try {
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4500);

    if (!(await hasLinkedInSession(context))) {
      console.error('AUTH_REQUIRED: Not signed into LinkedIn. Run `node scripts/publish-linkedin.mjs --login` first.');
      await context.close();
      process.exit(2);
    }

    const urlNow = page.url();
    if (/checkpoint|challenge|login|authwall/i.test(urlNow)) {
      console.error(`SECURITY_CHECK_REQUIRED: LinkedIn presented a verification page at ${urlNow}. Pausing safely.`);
      await context.close();
      process.exit(3);
    }

    // Open "+ Criar" / "Create" / "Start a post" / "Começar publicação"
    const startPostSelectors = [
      'button:has-text("Começar publicação")',
      '[role="button"]:has-text("Começar publicação")',
      'a:has-text("Começar publicação")',
      'span:text-is("Começar publicação")',
      'p:text-is("Começar publicação")',
      'button:has-text("Start a post")',
      '[role="button"]:has-text("Start a post")',
      'a:has-text("Start a post")',
      'button:has-text("Criar")',
      'button:has-text("Create")',
      'button:has-text("Criar publicação")',
      'button.share-box-feed-entry__trigger',
    ];
    let openedComposer = false;
    for (const sel of startPostSelectors) {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 1000 }).catch(() => false)) {
        await loc.click();
        openedComposer = true;
        console.log(`Clicked create trigger via: ${sel}`);
        break;
      }
    }
    if (!openedComposer) {
      throw new Error('Could not find "+ Criar" / "Start a post" button on LinkedIn.');
    }
    await page.waitForTimeout(1500);

    // Company Page "+ Criar" opens a dropdown menu ("Começar publicação" / "Start a post") before opening the dialog
    const dialogVisible = await page.locator('div[role="dialog"] div[role="textbox"], div[role="dialog"] div.ql-editor').first().isVisible({ timeout: 1200 }).catch(() => false);
    if (!dialogVisible) {
      const menuItemSelectors = [
        'div[role="menuitem"]:has-text("Começar publicação")',
        'button:has-text("Começar publicação")',
        'li:has-text("Começar publicação")',
        'span:text-is("Começar publicação")',
        'div[role="menuitem"]:has-text("Start a post")',
        'button:has-text("Start a post")',
        'span:text-is("Start a post")',
        'span:text-is("Criar publicação")',
      ];
      for (const sel of menuItemSelectors) {
        const loc = page.locator(sel).first();
        if (await loc.isVisible({ timeout: 800 }).catch(() => false)) {
          await loc.click();
          console.log(`Clicked dropdown item via: ${sel}`);
          await page.waitForTimeout(2000);
          break;
        }
      }
    }

    // Click "Add a document" / "Adicione um documento" / "Documento" (may be inside "Mais" / "More" / "Expandir tipos de conteúdo")
    const docBtnSelectors = [
      'div[role="dialog"] button[aria-label="Adicione um documento"]',
      'div[role="dialog"] button[aria-label="Add a document"]',
      'a[aria-label="Documento"]',
      'a[aria-label="Document"]',
      'button[aria-label="Adicione um documento"]',
      'button[aria-label="Add a document"]',
      'button[aria-label="Documento"]',
      'button[aria-label="Document"]',
      'a[aria-label*="documento" i]',
      'a[aria-label*="document" i]',
      'button[aria-label*="documento" i]',
      'button[aria-label*="document" i]',
      '[role="button"]:has-text("Documento")',
      '[role="button"]:has-text("Document")',
    ];

    const findDocBtn = async () => {
      for (const sel of docBtnSelectors) {
        const loc = page.locator(sel).first();
        if (await loc.isVisible({ timeout: 500 }).catch(() => false)) return loc;
      }
      return null;
    };

    let docBtn = await findDocBtn();
    if (!docBtn) {
      const moreBtn = page
        .locator(
          'button[aria-label="Expandir tipos de conteúdo"], button[aria-label*="Expand" i], div[role="dialog"] button[aria-label="Mais"], div[role="dialog"] button[aria-label="More"]'
        )
        .first();
      if (await moreBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
        await moreBtn.click();
        await page.waitForTimeout(1200);
        docBtn = await findDocBtn();
      }
    }
    if (!docBtn) {
      throw new Error('Could not find "Add a document" button in LinkedIn post composer.');
    }
    await docBtn.click();
    await page.waitForTimeout(1500);

    // Choose carousel.pdf via filechooser
    const chooseFileBtn = page
      .locator(
        'button:has-text("Selecionar arquivo"), label:has-text("Selecionar arquivo"), button:has-text("Choose file"), label:has-text("Choose file"), button:has-text("Escolher arquivo"), label:has-text("Escolher arquivo")'
      )
      .first();
    await chooseFileBtn.waitFor({ state: 'visible', timeout: 10000 });
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      chooseFileBtn.click(),
    ]);
    await fileChooser.setFiles(pdfPath);
    console.log('Attached carousel.pdf to LinkedIn Document uploader.');
    await page.waitForTimeout(3000);

    // Fill Document Title
    const titleInput = page
      .locator(
        'input[placeholder*="descriptive title" i], input[placeholder*="título" i], div[role="dialog"] input[type="text"]'
      )
      .first();
    if (await titleInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await titleInput.fill(docTitle);
      console.log(`Filled document title: ${docTitle}`);
    }

    // Click Done / Concluído
    const doneBtn = page
      .locator('button:text-is("Concluído"), button:text-is("Done"), button:has-text("Concluído"), button:has-text("Done"), div[role="dialog"] button:has-text("Avançar")')
      .first();
    await doneBtn.click();
    await page.waitForTimeout(2000);

    // Enter LinkedIn caption
    const editor = page.locator('div.ql-editor, div[role="textbox"][contenteditable="true"], [contenteditable="true"]').first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });
    await editor.click();
    await page.keyboard.insertText(caption);
    await page.waitForTimeout(1200);
    console.log('Entered LinkedIn caption.');

    await page.screenshot({ path: path.join(debugDir, 'linkedin_ready.png') });

    if (dryRun) {
      console.log('DRY_RUN_COMPLETE: LinkedIn PDF carousel ready! Screenshot saved in scripts/.tmp-debug/linkedin_ready.png');
      await context.close();
      return;
    }

    // Click Post / Publicar (exact accessible name avoids matching "Publicar para qualquer pessoa" or hidden buttons)
    const postBtn = page.getByRole('button', { name: /^(Publicar|Post)$/ }).last();
    await postBtn.click();
    console.log('Clicked Post / Publicar on LinkedIn — waiting for confirmation...');
    await page.waitForTimeout(6000);

    // Try to grab live post URL from "View post" toast or Company Page published posts list
    const viewPostLink = page.locator('a:has-text("View post"), a:has-text("Ver publicação")').first();
    if (await viewPostLink.isVisible({ timeout: 5000 }).catch(() => false)) {
      const href = await viewPostLink.getAttribute('href');
      const fullUrl = href?.startsWith('http') ? href : `https://www.linkedin.com${href}`;
      console.log(`PUBLISHED_URL: ${fullUrl}`);
    } else if (/\/company\/\d+\/admin/.test(targetUrl)) {
      const companyBase = targetUrl.replace(/\/admin\/.*$/, '/admin/page-posts/published/');
      await page.goto(companyBase, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(4500);
      const topUrn = await page.locator('[data-urn*="urn:li:activity:"]').first().getAttribute('data-urn').catch(() => null);
      if (topUrn) {
        console.log(`PUBLISHED_URL: https://www.linkedin.com/feed/update/${topUrn}/`);
      } else {
        console.log('PUBLISH_CONFIRMED: LinkedIn post submitted.');
      }
    } else {
      console.log('PUBLISH_CONFIRMED: LinkedIn post submitted.');
    }

    await context.close();
  } catch (err) {
    await page.screenshot({ path: path.join(debugDir, 'linkedin_error.png') }).catch(() => {});
    console.error('LINKEDIN_PUBLISH_ERROR:', err.message);
    await context.close();
    process.exit(1);
  }
}

const args = parseArgs(process.argv);
if (args.login) {
  runLoginMode();
} else {
  runPublishMode(args.dir, args.pageUrl, args.dryRun, args.headless);
}
