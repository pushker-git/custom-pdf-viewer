/**
 * Usage Examples for Template Thumbnail Service
 * 
 * This file demonstrates how to use the template renderer both as a library
 * and via the REST API.
 */

import { renderTemplate, renderTemplateToFile, PRESETS, closeBrowser } from '../src/services/templateRenderer.js';

// ============================================================
// EXAMPLE 1: Direct function usage - Custom HTML template
// ============================================================
async function example1_CustomTemplate() {
  console.log('📸 Example 1: Rendering custom HTML template...\n');

  const customTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          width: 800px;
          height: 400px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #667eea, #764ba2);
          font-family: system-ui, sans-serif;
        }
        .card {
          background: white;
          padding: 40px 60px;
          border-radius: 20px;
          text-align: center;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        h1 { color: #333; margin-bottom: 10px; }
        p { color: #666; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>Hello, {{name}}!</h1>
        <p>Welcome to {{company}}</p>
      </div>
    </body>
    </html>
  `;

  const imageBuffer = await renderTemplate({
    template: customTemplate,
    data: {
      name: 'John Doe',
      company: 'Acme Corp',
    },
    options: {
      width: 800,
      height: 400,
      scale: 2,
    },
  });

  console.log(`✅ Generated image: ${imageBuffer.length} bytes\n`);
  return imageBuffer;
}

// ============================================================
// EXAMPLE 2: Using preset dimensions
// ============================================================
async function example2_WithPresets() {
  console.log('📸 Example 2: Using Instagram preset...\n');

  const template = `
    <div style="
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #ff6b6b, #feca57);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui;
    ">
      <h1 style="color: white; font-size: 80px; text-shadow: 0 4px 20px rgba(0,0,0,0.2);">
        {{message}}
      </h1>
    </div>
  `;

  const imageBuffer = await renderTemplate({
    template,
    data: { message: '🔥 Hot Sale!' },
    preset: 'INSTAGRAM_POST', // 1080x1080
  });

  console.log(`✅ Instagram post (${PRESETS.INSTAGRAM_POST.width}x${PRESETS.INSTAGRAM_POST.height}): ${imageBuffer.length} bytes\n`);
  return imageBuffer;
}

// ============================================================
// EXAMPLE 3: Save to file
// ============================================================
async function example3_SaveToFile() {
  console.log('📸 Example 3: Saving to file...\n');

  const template = `
    <div style="
      width: 100%;
      height: 100%;
      background: #1a1a2e;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: system-ui;
      color: white;
    ">
      <div style="font-size: 120px; margin-bottom: 20px;">{{emoji}}</div>
      <h1 style="font-size: 48px; margin-bottom: 10px;">{{title}}</h1>
      <p style="font-size: 24px; opacity: 0.7;">{{subtitle}}</p>
    </div>
  `;

  const outputPath = await renderTemplateToFile(
    {
      template,
      data: {
        emoji: '🚀',
        title: 'Launch Day!',
        subtitle: 'Something amazing is coming',
      },
      preset: 'TWITTER_POST',
    },
    './output/twitter-post.png'
  );

  console.log(`✅ Saved to: ${outputPath}\n`);
  return outputPath;
}

// ============================================================
// EXAMPLE 4: REST API usage (using fetch)
// ============================================================
async function example4_RestAPI() {
  console.log('📸 Example 4: Using REST API...\n');
  console.log('Start the server first: npm start\n');

  const apiExample = `
// POST to get image buffer
const response = await fetch('http://localhost:3000/api/render', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    templateName: 'promotion-banner',
    data: {
      badge: 'Limited Time',
      title: 'Summer Sale',
      subtitle: 'Up to 70% Off',
      description: 'Don\\'t miss our biggest sale of the year!',
      ctaText: 'Shop Now',
      discount: '70%',
      discountLabel: 'OFF',
      brandName: 'MyBrand',
    },
    preset: 'FACEBOOK_POST',
  }),
});

const imageBlob = await response.blob();


// POST to get base64
const base64Response = await fetch('http://localhost:3000/api/render/base64', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    templateName: 'quote-card',
    data: {
      quote: 'The only way to do great work is to love what you do.',
      authorInitial: 'S',
      authorName: 'Steve Jobs',
      authorTitle: 'Co-founder, Apple Inc.',
      brandInitial: 'Q',
      brandName: 'QuoteDaily',
      backgroundColor: '#fef3c7',
      accentColor: '#f59e0b',
      accentColorLight: '#fbbf24',
      textColor: '#1f2937',
      textColorMuted: '#6b7280',
    },
    preset: 'INSTAGRAM_POST',
  }),
});

const { base64, dataUri } = await base64Response.json();
`;

  console.log(apiExample);
}

// ============================================================
// RUN EXAMPLES
// ============================================================
async function runExamples() {
  try {
    await example1_CustomTemplate();
    await example2_WithPresets();
    // await example3_SaveToFile(); // Uncomment to save file
    await example4_RestAPI();

    console.log('\n🎉 All examples completed!\n');
    console.log('Available presets:', Object.keys(PRESETS).join(', '));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await closeBrowser();
  }
}

// Run if called directly
runExamples();



