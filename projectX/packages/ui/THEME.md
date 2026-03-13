# Theme Configuration

## Color Palette

Based on the design palette, the theme has been configured with:

### Light Mode
- **Primary**: Bright Orange (button highlights)
- **Secondary**: Bright Yellow (accent details)
- **Background**: Creamy Off-White
- **Surface**: Light Warm Peach/Beige (cards, modals)
- **Text Primary**: Dark Gray/Charcoal
- **Text Secondary**: Medium Gray
- **Border**: Dark Orange/Brownish-Orange

### Dark Mode
- **Primary**: Bright Orange (same as light)
- **Secondary**: Light Orange/Peach (accent details)
- **Background**: Black
- **Surface**: Dark Gray (cards, modals)
- **Text Primary**: White
- **Text Secondary**: Light Gray
- **Border**: Dark Blue-Gray

## Custom Font Sizes

Available font size utilities:

- `text-4xs` - 8px (0.5rem)
- `text-3xs` - 10px (0.625rem)
- `text-2xs` - 12px (0.75rem)
- `text-xs` - 14px (0.875rem) - Standard Tailwind
- `text-sm` - 16px (1rem) - Standard Tailwind
- `text-2sm` - 18px (1.125rem)
- `text-3sm` - 20px (1.25rem)
- `text-base` - 16px (1rem) - Standard Tailwind
- `text-lg` - 18px (1.125rem) - Standard Tailwind
- `text-xl` - 20px (1.25rem) - Standard Tailwind
- `text-2xl` through `text-9xl` - Standard Tailwind sizes

## Custom Breakpoints

Custom breakpoint values (use with standard Tailwind responsive prefixes):

- `xs`: 320px (use `xs:` prefix)
- `sm`: 640px (standard)
- `md`: 768px (standard)
- `lg`: 1024px (standard)
- `xl`: 1280px (standard)
- `2xl`: 1536px (standard)
- `3xl`: 1920px (use `3xl:` prefix)

### Usage Examples

```tsx
// Custom font sizes
<div className="text-4xs">Very small text</div>
<div className="text-3xs">Extra small text</div>
<div className="text-2xs">Small text</div>
<div className="text-2sm">Slightly larger</div>
<div className="text-3sm">Medium small</div>

// Custom breakpoints (using arbitrary values)
<div className="xs:block hidden">Visible on xs screens</div>
<div className="3xl:grid grid-cols-4">4 columns on 3xl screens</div>

// Standard Tailwind breakpoints still work
<div className="sm:text-lg md:text-xl lg:text-2xl">Responsive text</div>
```

## Color Usage

```tsx
// Primary colors (bright orange)
<button className="bg-primary text-primary-foreground">Primary Button</button>

// Secondary colors (yellow/peach)
<div className="bg-secondary text-secondary-foreground">Accent</div>

// Surface colors (cards, modals)
<div className="bg-card text-card-foreground">Card</div>

// Text colors
<p className="text-foreground">Primary text</p>
<p className="text-muted-foreground">Secondary text</p>

// Borders
<div className="border border-border">Bordered element</div>
```

## Notes

- All colors use OKLCH color space for better color consistency
- Dark mode is automatically handled via the `.dark` class
- Custom breakpoints can be used with arbitrary values: `xs:[property]` or `3xl:[property]`
- The theme is fully compatible with shadcn/ui components

