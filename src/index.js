import express from "express";
import cors from "cors";
import {
  renderTemplate,
  renderTemplateToFile,
  getPresets,
  closeBrowser,
  PRESETS,
} from "./services/templateRenderer.js";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve static files (templates, assets)
app.use("/static", express.static(path.join(__dirname, "assets")));

/**
 * Health check endpoint
 */
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * Get available presets
 */
app.get("/api/presets", (req, res) => {
  res.json({
    success: true,
    presets: getPresets(),
  });
});

/**
 * Main endpoint: Generate thumbnail from template
 *
 * POST /api/render
 * Body: {
 *   template: "<html>...</html>" OR templateName: "promotion-banner",
 *   data: { title: "Sale!", discount: "50%" },
 *   options: { width: 1200, height: 630, scale: 2 },
 *   preset: "INSTAGRAM_POST" (optional)
 * }
 */
app.post("/api/render", async (req, res) => {
  try {
    const { template, templateName, data, options, preset } = req.body;

    // Validate input
    if (!template && !templateName) {
      return res.status(400).json({
        success: false,
        error:
          'Either "template" (HTML string) or "templateName" (built-in template) is required',
      });
    }

    let htmlTemplate = template;

    // Load built-in template if templateName is provided
    if (templateName && !template) {
      const templatePath = path.join(
        __dirname,
        "templates",
        `${templateName}.html`
      );
      try {
        htmlTemplate = await fs.readFile(templatePath, "utf-8");
      } catch (err) {
        return res.status(404).json({
          success: false,
          error: `Template "${templateName}" not found`,
        });
      }
    }

    // Render the template
    const imageBuffer = await renderTemplate({
      template: htmlTemplate,
      data: data || {},
      options: options || {},
      preset,
    });

    // Return image with proper headers
    const format = options?.format || "png";
    res.set({
      "Content-Type": `image/${format}`,
      "Content-Length": imageBuffer.length,
      "Cache-Control": "no-cache",
    });

    res.send(imageBuffer);
  } catch (error) {
    console.error("Render error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * Render and return as base64
 *
 * POST /api/render/base64
 */
app.post("/api/render/base64", async (req, res) => {
  try {
    const { template, templateName, data, options, preset } = req.body;

    if (!template && !templateName) {
      return res.status(400).json({
        success: false,
        error: 'Either "template" or "templateName" is required',
      });
    }

    let htmlTemplate = template;

    if (templateName && !template) {
      const templatePath = path.join(
        __dirname,
        "templates",
        `${templateName}.html`
      );
      try {
        htmlTemplate = await fs.readFile(templatePath, "utf-8");
      } catch (err) {
        return res.status(404).json({
          success: false,
          error: `Template "${templateName}" not found`,
        });
      }
    }

    const imageBuffer = await renderTemplate({
      template: htmlTemplate,
      data: data || {},
      options: options || {},
      preset,
    });

    const format = options?.format || "png";
    const base64 = imageBuffer.toString("base64");
    const dataUri = `data:image/${format};base64,${base64}`;

    res.json({
      success: true,
      format,
      width: options?.width || 1200,
      height: options?.height || 630,
      base64,
      dataUri,
    });
  } catch (error) {
    console.error("Render error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * List available built-in templates
 */
app.get("/api/templates", async (req, res) => {
  try {
    const templatesDir = path.join(__dirname, "templates");
    const files = await fs.readdir(templatesDir);
    const templates = files
      .filter((f) => f.endsWith(".html"))
      .map((f) => ({
        name: f.replace(".html", ""),
        path: `/api/templates/${f.replace(".html", "")}`,
      }));

    res.json({
      success: true,
      templates,
    });
  } catch (error) {
    res.json({
      success: true,
      templates: [],
    });
  }
});

/**
 * Get template content
 */
app.get("/api/templates/:name", async (req, res) => {
  try {
    const templatePath = path.join(
      __dirname,
      "templates",
      `${req.params.name}.html`
    );
    const content = await fs.readFile(templatePath, "utf-8");

    res.json({
      success: true,
      name: req.params.name,
      content,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: `Template "${req.params.name}" not found`,
    });
  }
});

/**
 * Preview template in browser (useful for development)
 */
app.get("/api/preview/:templateName", async (req, res) => {
  try {
    const templatePath = path.join(
      __dirname,
      "templates",
      `${req.params.templateName}.html`
    );
    const template = await fs.readFile(templatePath, "utf-8");

    // Use query params as data
    const data = req.query;

    // Simple replacement for preview (not using Handlebars for browser preview)
    let html = template;
    Object.entries(data).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g");
      html = html.replace(regex, value);
    });

    res.set("Content-Type", "text/html");
    res.send(html);
  } catch (error) {
    res.status(404).send(`Template not found: ${req.params.templateName}`);
  }
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("Shutting down...");
  await closeBrowser();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║     🎨 Template Thumbnail Service                         ║
╠═══════════════════════════════════════════════════════════╣
║  Server running at: http://localhost:${PORT}                 ║
║                                                           ║
║  Endpoints:                                               ║
║  • POST /api/render       → Generate PNG thumbnail        ║
║  • POST /api/render/base64→ Get as base64 string          ║
║  • GET  /api/presets      → List dimension presets        ║
║  • GET  /api/templates    → List built-in templates       ║
║  • GET  /api/health       → Health check                  ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
