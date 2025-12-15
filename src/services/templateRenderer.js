import puppeteer from "puppeteer";
import Handlebars from "handlebars";
import fs from "fs/promises";
import path from "path";

/**
 * Template Renderer Service
 * Generates high-quality PNG thumbnails from HTML/CSS templates with dynamic data
 */

// Browser instance for reuse (better performance)
let browserInstance = null;

/**
 * Get or create a browser instance
 */
async function getBrowser() {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      headless: "new",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--font-render-hinting=none",
      ],
    });
  }
  return browserInstance;
}

/**
 * Close the browser instance
 */
export async function closeBrowser() {
  if (browserInstance) {
    await browserInstance.close();
    browserInstance = null;
  }
}

/**
 * Register custom Handlebars helpers
 */
function registerHelpers() {
  // Format date helper
  Handlebars.registerHelper("formatDate", (date, format) => {
    const d = new Date(date);
    const options = { year: "numeric", month: "long", day: "numeric" };
    return d.toLocaleDateString("en-US", options);
  });

  // Uppercase helper
  Handlebars.registerHelper("uppercase", (str) => {
    return str ? str.toUpperCase() : "";
  });

  // Lowercase helper
  Handlebars.registerHelper("lowercase", (str) => {
    return str ? str.toLowerCase() : "";
  });

  // Conditional helper
  Handlebars.registerHelper("ifEquals", function (a, b, options) {
    return a === b ? options.fn(this) : options.inverse(this);
  });
}

// Initialize helpers
registerHelpers();

/**
 * Default rendering options
 */
const DEFAULT_OPTIONS = {
  width: 200, // Output thumbnail width
  height: 200, // Output thumbnail height
  templateWidth: 780, // Original template design width
  templateHeight: 900, // Original template design height
  mode: "preview", // "preview" (crop like Google Drive) or "fit" (scale to fit all)
  scale: 2, // Device scale factor for quality
  format: "png",
  quality: 100,
  omitBackground: false,
  waitForNetworkIdle: true,
  timeout: 30000,
};

/**
 * Preset dimensions for common use cases
 */
export const PRESETS = {
  // Social Media
  INSTAGRAM_POST: { width: 1080, height: 1080 },
  INSTAGRAM_STORY: { width: 1080, height: 1920 },
  FACEBOOK_POST: { width: 1200, height: 630 },
  TWITTER_POST: { width: 1200, height: 675 },
  LINKEDIN_POST: { width: 1200, height: 627 },

  // Marketing
  EMAIL_HEADER: { width: 600, height: 200 },
  BANNER_WIDE: { width: 1920, height: 480 },
  BANNER_SQUARE: { width: 800, height: 800 },

  // Documents
  A4_PORTRAIT: { width: 794, height: 1123 },
  A4_LANDSCAPE: { width: 1123, height: 794 },
  LETTER_PORTRAIT: { width: 816, height: 1056 },

  // Thumbnails
  THUMBNAIL_SMALL: { width: 400, height: 300 },
  THUMBNAIL_MEDIUM: { width: 800, height: 600 },
  THUMBNAIL_LARGE: { width: 1200, height: 900 },
};

/**
 * Main function to render HTML template to PNG thumbnail
 *
 * @param {Object} params - Rendering parameters
 * @param {string} params.template - HTML template string (with Handlebars syntax)
 * @param {string} params.templatePath - Path to HTML template file (alternative to template)
 * @param {Object} params.data - Dynamic data to inject into template
 * @param {Object} params.options - Rendering options (width, height, scale, etc.)
 * @param {string} params.preset - Use a preset dimension (e.g., 'INSTAGRAM_POST')
 * @returns {Promise<Buffer>} - PNG image buffer
 */
export async function renderTemplate({
  template,
  templatePath,
  data = {},
  options = {},
  preset,
}) {
  // Get template content
  let htmlTemplate = template;

  if (!htmlTemplate && templatePath) {
    htmlTemplate = await fs.readFile(templatePath, "utf-8");
  }

  if (!htmlTemplate) {
    throw new Error("Either template or templatePath must be provided");
  }

  // Apply preset if specified
  let renderOptions = { ...DEFAULT_OPTIONS, ...options };

  if (preset && PRESETS[preset]) {
    renderOptions = { ...renderOptions, ...PRESETS[preset] };
  }

  // Compile template with Handlebars
  const compiledTemplate = Handlebars.compile(htmlTemplate);
  const renderedHtml = compiledTemplate(data);

  let finalHtml;

  if (renderOptions.mode === "fit") {
    // FIT MODE: Scale entire template to fit in output dimensions
    const scaleX = renderOptions.width / renderOptions.templateWidth;
    const scaleY = renderOptions.height / renderOptions.templateHeight;
    const scaleFactor = Math.min(scaleX, scaleY);
    finalHtml = wrapHtmlWithScaling(renderedHtml, renderOptions, scaleFactor);
  } else {
    // PREVIEW MODE (default): Show top portion at readable size, crop the rest
    // Scale based on width to maintain readability
    const scaleFactor = renderOptions.width / renderOptions.templateWidth;
    finalHtml = wrapHtmlForPreview(renderedHtml, renderOptions, scaleFactor);
  }

  // Get browser and create page
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    // Set viewport with device scale factor for high quality
    await page.setViewport({
      width: renderOptions.width,
      height: renderOptions.height,
      deviceScaleFactor: renderOptions.scale,
    });

    // Set content
    await page.setContent(finalHtml, {
      waitUntil: renderOptions.waitForNetworkIdle
        ? "networkidle0"
        : "domcontentloaded",
      timeout: renderOptions.timeout,
    });

    // Wait for fonts to load
    await page.evaluateHandle("document.fonts.ready");

    // Small delay for any CSS animations to settle
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Take screenshot
    const screenshot = await page.screenshot({
      type: renderOptions.format,
      quality:
        renderOptions.format === "jpeg" ? renderOptions.quality : undefined,
      omitBackground: renderOptions.omitBackground,
      fullPage: false,
    });

    return screenshot;
  } finally {
    await page.close();
  }
}

/**
 * Render template and save to file
 *
 * @param {Object} params - Same as renderTemplate
 * @param {string} outputPath - Path to save the output image
 * @returns {Promise<string>} - Output file path
 */
export async function renderTemplateToFile(params, outputPath) {
  const buffer = await renderTemplate(params);
  await fs.writeFile(outputPath, buffer);
  return outputPath;
}

/**
 * Render multiple templates in batch
 *
 * @param {Array<Object>} items - Array of render parameters
 * @returns {Promise<Array<Buffer>>} - Array of image buffers
 */
export async function renderBatch(items) {
  const results = [];

  for (const item of items) {
    const buffer = await renderTemplate(item);
    results.push(buffer);
  }

  return results;
}

/**
 * Wrap HTML for preview mode (like Google Drive) - shows top portion, crops the rest
 */
function wrapHtmlForPreview(html, options, scaleFactor) {
  const hasStructure = html.includes("<!DOCTYPE") || html.includes("<html");

  if (hasStructure) {
    // Inject preview styling into existing HTML
    const previewStyle = `
      <style id="thumbnail-preview-style">
        html {
          width: ${options.width}px !important;
          height: ${options.height}px !important;
          overflow: hidden !important;
        }
        body {
          transform: scale(${scaleFactor}) !important;
          transform-origin: top left !important;
          width: ${options.templateWidth}px !important;
          min-height: ${options.templateHeight}px !important;
          overflow: hidden !important;
        }
      </style>
    `;

    if (html.includes("</head>")) {
      return html.replace("</head>", `${previewStyle}</head>`);
    } else if (html.includes("<head>")) {
      return html.replace("<head>", `<head>${previewStyle}`);
    } else {
      return previewStyle + html;
    }
  }

  // Wrap with full structure for preview
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    html {
      width: ${options.width}px;
      height: ${options.height}px;
      overflow: hidden;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transform: scale(${scaleFactor});
      transform-origin: top left;
      width: ${options.templateWidth}px;
      min-height: ${options.templateHeight}px;
      overflow: hidden;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>
  `.trim();
}

/**
 * Wrap HTML content with scaling to fit ALL content in output dimensions
 */
function wrapHtmlWithScaling(html, options, scaleFactor) {
  // Check if HTML already has proper structure
  const hasStructure = html.includes("<!DOCTYPE") || html.includes("<html");

  if (hasStructure) {
    // Inject scaling wrapper into existing HTML
    const scaleStyle = `
      <style id="thumbnail-scale-style">
        html {
          width: ${options.width}px !important;
          height: ${options.height}px !important;
          overflow: hidden !important;
        }
        body {
          transform: scale(${scaleFactor}) !important;
          transform-origin: top left !important;
          width: ${options.templateWidth}px !important;
          height: ${options.templateHeight}px !important;
          overflow: hidden !important;
        }
      </style>
    `;

    // Insert before </head> or at the start
    if (html.includes("</head>")) {
      return html.replace("</head>", `${scaleStyle}</head>`);
    } else if (html.includes("<head>")) {
      return html.replace("<head>", `<head>${scaleStyle}`);
    } else {
      return scaleStyle + html;
    }
  }

  // Wrap with full structure and scaling
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    html {
      width: ${options.width}px;
      height: ${options.height}px;
      overflow: hidden;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transform: scale(${scaleFactor});
      transform-origin: top left;
      width: ${options.templateWidth}px;
      height: ${options.templateHeight}px;
      overflow: hidden;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>
  `.trim();
}

/**
 * Get available presets
 */
export function getPresets() {
  return Object.keys(PRESETS).map((key) => ({
    name: key,
    ...PRESETS[key],
  }));
}

// Cleanup on process exit
process.on("exit", closeBrowser);
process.on("SIGINT", async () => {
  await closeBrowser();
  process.exit();
});
