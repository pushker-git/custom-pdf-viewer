# Template Thumbnail Service 🎨

Generate high-quality PNG thumbnails from HTML/CSS templates with dynamic data injection. Perfect for:
- Marketing banners & promotions
- Social media graphics
- Product announcements
- Quote cards
- Email headers

## Features

- 🖼️ **High-quality PNG output** with configurable resolution (up to 4x scale)
- 📐 **Preset dimensions** for Instagram, Facebook, Twitter, LinkedIn, and more
- 🎨 **Handlebars templating** for dynamic data injection
- 🚀 **REST API** for easy integration
- 📦 **Direct function usage** for programmatic access
- 🔄 **Browser instance reuse** for optimal performance

## Quick Start

### Installation

```bash
npm install
```

### Start the Server

```bash
npm start
# or for development with auto-reload
npm run dev
```

Server runs at `http://localhost:3000`

## API Endpoints

### `POST /api/render`
Generate PNG image from template.

**Request Body:**
```json
{
  "template": "<html>...</html>",
  "data": { "title": "Hello World" },
  "options": { "width": 1200, "height": 630, "scale": 2 },
  "preset": "INSTAGRAM_POST"
}
```

**Response:** PNG image buffer

### `POST /api/render/base64`
Same as above but returns base64 encoded image.

**Response:**
```json
{
  "success": true,
  "base64": "iVBORw0KGgo...",
  "dataUri": "data:image/png;base64,iVBORw0KGgo..."
}
```

### `GET /api/presets`
List all available dimension presets.

### `GET /api/templates`
List built-in templates.

### `GET /api/templates/:name`
Get template content.

## Usage Examples

### Using REST API

```javascript
// Generate promotion banner
const response = await fetch('http://localhost:3000/api/render', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    templateName: 'promotion-banner',
    data: {
      badge: 'Limited Offer',
      title: 'Summer Sale',
      subtitle: 'Up to 70% Off',
      description: 'Shop the best deals of the season!',
      ctaText: 'Shop Now',
      discount: '70%',
      discountLabel: 'OFF',
      brandName: 'MyStore'
    },
    preset: 'FACEBOOK_POST'
  })
});

const imageBlob = await response.blob();
```

### Direct Function Usage

```javascript
import { renderTemplate, PRESETS } from './src/services/templateRenderer.js';

const imageBuffer = await renderTemplate({
  template: `
    <div style="background: #667eea; padding: 40px;">
      <h1>Hello, {{name}}!</h1>
    </div>
  `,
  data: { name: 'World' },
  options: { width: 800, height: 400, scale: 2 }
});
```

## Built-in Templates

### 1. `promotion-banner`
Perfect for sales and promotional content.

**Variables:**
- `badge` - Badge text (e.g., "Limited Time")
- `title` - Main headline
- `subtitle` - Secondary headline
- `description` - Description text
- `ctaText` - Call-to-action button text
- `discount` - Discount value (e.g., "50%")
- `discountLabel` - Label below discount (e.g., "OFF")
- `brandName` - Your brand name

### 2. `social-announcement`
Great for event announcements and updates.

**Variables:**
- `brandName` - Your brand name
- `date` - Event date
- `tag` - Category tag
- `title` - Main title
- `highlight` - Highlighted text (gradient)
- `location` - Event location
- `time` - Event time
- `website` - Website URL
- `social` - Social handle

### 3. `product-launch`
Ideal for new product announcements.

**Variables:**
- `brandInitial` - First letter of brand
- `brandName` - Brand name
- `launchTag` - Launch tag text
- `productName` - Product name
- `version` - Version number
- `tagline` - Product tagline
- `feature1`, `feature2`, `feature3` - Key features
- `ctaText` - CTA button text
- `productIcon` - Emoji icon
- `cardTitle` - Product card title
- `cardDescription` - Card description
- `stat1Value`, `stat1Label` - First statistic
- `stat2Value`, `stat2Label` - Second statistic
- `badge` - Floating badge text

### 4. `quote-card`
Beautiful quote cards for social media.

**Variables:**
- `quote` - The quote text
- `authorInitial` - Author's first initial
- `authorName` - Author's full name
- `authorTitle` - Author's title/position
- `brandInitial` - Brand's first initial
- `brandName` - Brand name
- `backgroundColor` - Background color (hex)
- `accentColor` - Accent color (hex)
- `accentColorLight` - Light accent color (hex)
- `textColor` - Main text color (hex)
- `textColorMuted` - Muted text color (hex)

## Available Presets

| Preset | Dimensions |
|--------|------------|
| `INSTAGRAM_POST` | 1080 × 1080 |
| `INSTAGRAM_STORY` | 1080 × 1920 |
| `FACEBOOK_POST` | 1200 × 630 |
| `TWITTER_POST` | 1200 × 675 |
| `LINKEDIN_POST` | 1200 × 627 |
| `EMAIL_HEADER` | 600 × 200 |
| `BANNER_WIDE` | 1920 × 480 |
| `BANNER_SQUARE` | 800 × 800 |
| `A4_PORTRAIT` | 794 × 1123 |
| `A4_LANDSCAPE` | 1123 × 794 |
| `THUMBNAIL_SMALL` | 400 × 300 |
| `THUMBNAIL_MEDIUM` | 800 × 600 |
| `THUMBNAIL_LARGE` | 1200 × 900 |

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `width` | number | 1200 | Output width in pixels |
| `height` | number | 630 | Output height in pixels |
| `scale` | number | 2 | Device scale factor (2 = retina) |
| `format` | string | 'png' | Output format (png, jpeg, webp) |
| `quality` | number | 100 | JPEG quality (0-100) |
| `omitBackground` | boolean | false | Transparent background |

## Creating Custom Templates

Templates use [Handlebars](https://handlebarsjs.com/) syntax for dynamic data:

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      width: 1200px;
      height: 630px;
      /* Your styles */
    }
  </style>
</head>
<body>
  <h1>{{title}}</h1>
  <p>{{description}}</p>
  
  {{#if showButton}}
    <button>{{buttonText}}</button>
  {{/if}}
  
  {{#each items}}
    <div>{{this.name}}</div>
  {{/each}}
</body>
</html>
```

### Built-in Helpers

- `{{formatDate date}}` - Format date
- `{{uppercase text}}` - Convert to uppercase
- `{{lowercase text}}` - Convert to lowercase
- `{{#ifEquals a b}}...{{/ifEquals}}` - Conditional equality

## Performance Tips

1. **Browser Reuse**: The service reuses a single browser instance for better performance
2. **Precompiled Templates**: For frequent renders, consider caching compiled templates
3. **Appropriate Scale**: Use scale 2 for most cases; higher values increase processing time

## License

MIT



