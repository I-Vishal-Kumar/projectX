# Font System

## Available Fonts

### 1. **Inter** (Primary Body Font)
- **Variable:** `--font-sans`
- **Usage:** Default body text, UI elements
- **Class:** `font-sans` (default)
- **Best for:** Body text, paragraphs, buttons, forms

### 2. **Poppins** (Heading Font)
- **Variable:** `--font-heading`
- **Usage:** Headings, titles, important text
- **Class:** `font-heading`
- **Best for:** h1-h6, card titles, section headers

### 3. **Gloria Hallelujah** (Handwritten Font)
- **Variable:** `--font-handwritten`
- **Usage:** Fun elements, badges, highlights
- **Class:** `font-handwritten`
- **Best for:** Badges, achievement labels, fun callouts, gamification elements

### 4. **JetBrains Mono** (Code Font)
- **Variable:** `--font-mono`
- **Usage:** Code blocks, inline code
- **Class:** `font-mono`
- **Best for:** Code snippets, terminal output, technical text

## Usage Examples

### In Components

```tsx
// Default body text (Inter)
<p>This is body text using Inter font</p>

// Heading (Poppins)
<h1 className="font-heading">Main Title</h1>

// Handwritten for badges
<span className="font-handwritten text-primary">
  🏆 Top Reviewer
</span>

// Code blocks
<code className="font-mono">const example = "code";</code>
```

### Automatic Application

- **Body text:** Automatically uses Inter
- **Headings (h1-h6):** Automatically use Poppins with 600 weight
- **Code/pre:** Automatically use JetBrains Mono

### Custom Usage

```tsx
// Mix fonts for emphasis
<div className="font-heading">
  <h2>Review Score</h2>
  <span className="font-handwritten text-2xl text-primary">
    95/100
  </span>
</div>

// Code review comment
<div>
  <p className="font-sans">Comment text...</p>
  <pre className="font-mono text-sm">
    {codeSnippet}
  </pre>
</div>
```

## Font Weights

- **Inter:** 400 (regular), 500 (medium), 600 (semibold), 700 (bold)
- **Poppins:** 400, 500, 600, 700
- **Gloria Hallelujah:** 400 only
- **JetBrains Mono:** 400, 500, 600, 700

## Design Recommendations

1. **Use Inter** for all body text and UI elements
2. **Use Poppins** for headings to create visual hierarchy
3. **Use Gloria Hallelujah** sparingly for gamification elements (badges, achievements, fun labels)
4. **Use JetBrains Mono** for all code-related content

## CSS Variables

All fonts are available as CSS variables:
- `var(--font-sans)` - Inter
- `var(--font-heading)` - Poppins
- `var(--font-handwritten)` - Gloria Hallelujah
- `var(--font-mono)` - JetBrains Mono

