# ReviewPage Code Viewer — Performance Optimization

## Overview

The `ReviewPage` component (`apps/web/components/reviews/ReviewPage.tsx`) is a code review interface featuring syntax-highlighted code with inline commenting. It experienced significant UI lag when hovering over lines in files with 200+ lines. This document details the root causes, the optimization techniques applied, and the resulting performance characteristics.

---

## Problem Statement

When a user hovered over any line in the code viewer, the browser would visibly stutter. The "+" comment button appeared with noticeable delay, and scrolling felt janky on files with ~238 lines. Profiling revealed that a single hover event triggered a full React re-render of the entire component tree, which in turn re-executed expensive DOM parsing logic for every line.

**Symptoms:**
- Visible lag when hovering over code lines
- Delayed appearance of the "+" comment button
- Janky scrolling on large files
- High CPU usage during hover interactions

---

## Root Cause Analysis

### 1. Full DOM Parse Per Line Per Render

```typescript
// BEFORE — runs for EVERY line, EVERY render
const getLineHtml = (lineIndex: number): string => {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = highlightedHtml          // full Shiki output
  const codeElement = tempDiv.querySelector('code')
  const children = Array.from(codeElement.childNodes)
  // ... walks entire DOM tree to extract ONE line
}
```

**Impact:** For a 238-line file, this function was called 238 times per render. Each call:
1. Created a new `<div>` element
2. Set `innerHTML` to the entire Shiki HTML output (parsing the full document)
3. Walked the complete DOM tree to extract a single line

**Cost per render cycle:** 238 full DOM parses = ~238 × O(n) where n is total HTML size.

### 2. Hover State Triggered Full Component Re-render

```typescript
// BEFORE
const [hoveredLine, setHoveredLine] = useState<number | null>(null)

<tr
  onMouseEnter={() => setHoveredLine(lineNumber)}  // setState on every hover
  onMouseLeave={() => setHoveredLine(null)}
>
```

**Impact:** Every `onMouseEnter` called `setHoveredLine()`, which triggered a full re-render of the `ReviewPage` component — including all 238+ `<tr>` rows. Combined with Root Cause #1, this meant every hover triggered 238 DOM parses.

### 3. O(n) Comment Lookup Per Line

```typescript
// BEFORE — inside the render loop for each line
const hasComment = comments.some((c) => c.lineNumber === lineNumber)
```

**Impact:** Linear scan of the comments array for every line, every render. Total cost: O(lines × comments) per render cycle.

### 4. Per-Row Conditional Component Mounting

```typescript
// BEFORE — evaluated inside every <tr>
{isCommenting && (
  <CommentForm ... />  // conditionally mounted in EVERY row
)}
{isHovered && !isCommenting && (
  <button>+</button>   // conditionally mounted in EVERY row
)}
```

**Impact:** React had to evaluate these conditions for all 238 rows during reconciliation, and the `CommentForm` component (with its own state) was conceptually "present" in every row's render path.

---

## Optimizations Applied

### Optimization 1: Pre-split Highlighted Lines (Eliminates DOM Parsing at Render Time)

**Technique:** Batch preprocessing — do expensive work once, store results for O(1) access.

```typescript
// AFTER — runs ONCE after Shiki finishes highlighting
function splitHighlightedLines(html: string, lineCount: number): string[] {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = html
  const codeElement = tempDiv.querySelector('code')
  // ... walk DOM tree ONCE, split into per-line strings
  return lineElements  // string[]
}

// In the Shiki useEffect:
codeToHtml(code, { lang, theme }).then((html) => {
  const splitLines = splitHighlightedLines(html, lines.length)
  setHighlightedLines(splitLines)  // string[] stored in state
})

// At render time — direct array index, zero DOM work:
lineHtml={highlightedLines[index]}
```

**Result:**
| Metric | Before | After |
|---|---|---|
| DOM parses per render | 238 (one per line) | 0 |
| DOM parses per file change | 238 per render × N renders | 1 (in useEffect) |
| Render-time cost per line | O(total HTML size) | O(1) array lookup |

---

### Optimization 2: CSS-Only Hover (Zero React Re-renders)

**Technique:** Replace React state with CSS pseudo-classes for visual-only changes.

```typescript
// BEFORE
const [hoveredLine, setHoveredLine] = useState<number | null>(null)

<tr onMouseEnter={() => setHoveredLine(lineNumber)}
    onMouseLeave={() => setHoveredLine(null)}
    className={isHovered ? 'bg-accent/30' : ''}>

{isHovered && <button>+</button>}
```

```typescript
// AFTER — no state, no event handlers, no re-renders
<tr className="group hover:bg-accent/30">

<button className="opacity-0 group-hover/line:opacity-100 transition-opacity">
  <Plus />
</button>
```

**Key insight:** The hover highlight and "+" button visibility are purely visual. They don't affect application state or other components. CSS handles this natively without entering JavaScript.

**Result:**
| Metric | Before | After |
|---|---|---|
| React re-renders on hover | Full component (238 rows) | 0 |
| JS event handlers per row | 2 (mouseenter + mouseleave) | 0 |
| Hover response time | ~16-50ms (JS → reconciliation → paint) | <1ms (CSS repaint only) |

---

### Optimization 3: Memoized CodeLine Component

**Technique:** `React.memo` with component extraction to create a re-render boundary.

```typescript
const CodeLine = memo(forwardRef<HTMLTableRowElement, CodeLineProps>(
  function CodeLine({ lineNumber, lineHtml, rawLine, hasComment, isCommenting, onCommentClick }, ref) {
    return (
      <tr ref={ref} className={`group ${isCommenting ? 'bg-primary/5' : ''} ...`}>
        {/* ... line content ... */}
      </tr>
    )
  }
))
```

**How `React.memo` works:** It performs a shallow comparison of props before re-rendering. If no props changed, the component returns its previous render output without executing.

**Props designed for stability:**
- `lineNumber` — constant per line
- `lineHtml` — changes only when Shiki re-highlights (file/theme change)
- `rawLine` — changes only when file changes
- `hasComment` — changes only when comments on this specific line change
- `isCommenting` — only `true` for one line at a time
- `onCommentClick` — stabilized with `useCallback`

**Result:** When `commentingLine` changes from line 50 to line 60, only lines 50 and 60 re-render. The other 236 lines are skipped entirely.

---

### Optimization 4: Pre-computed Comment Lookup Set

**Technique:** `useMemo` with `Set` for O(1) membership testing.

```typescript
// BEFORE — O(comments.length) per line, per render
const hasComment = comments.some((c) => c.lineNumber === lineNumber)

// AFTER — O(1) per line, recomputed only when comments change
const commentedLines = useMemo(
  () => new Set(comments.filter((c) => c.lineNumber != null).map((c) => c.lineNumber!)),
  [comments]
)

// Usage:
hasComment={commentedLines.has(lineNumber)}
```

**Result:**
| Metric | Before | After |
|---|---|---|
| Lookup cost per line | O(comments) | O(1) |
| Total cost per render | O(lines × comments) | O(comments) once + O(1) per line |
| Recomputation trigger | Every render | Only when `comments` array changes |

---

### Optimization 5: Single Floating CommentForm Instance

**Technique:** Lift shared UI out of the render loop; position with `getBoundingClientRect()`.

```typescript
// BEFORE — conceptually present in every row's render path
{lines.map((line, index) => (
  <tr>
    {/* ... */}
    {isCommenting && <CommentForm ... />}  // evaluated 238 times
  </tr>
))}

// AFTER — one instance, positioned absolutely outside the table
{commentingLine !== null && (() => {
  const rowEl = lineRefsMap.current.get(commentingLine)
  const containerEl = codeContainerRef.current
  const rowRect = rowEl.getBoundingClientRect()
  const containerRect = containerEl.getBoundingClientRect()
  const top = rowRect.bottom - containerRect.top + containerEl.scrollTop
  return (
    <div className="absolute z-30" style={{ top }}>
      <CommentForm
        lineNumber={commentingLine}
        codeSnippet={lines[commentingLine - 1]}
        onSubmit={handleCommentSubmit}
        onCancel={() => setCommentingLine(null)}
      />
    </div>
  )
})()}
```

**Result:**
- Only **one** `CommentForm` exists in the React tree at any time
- 237 rows no longer evaluate conditional rendering for the form
- Positioning uses native DOM measurement — no layout thrashing since it reads once

---

## Combined Performance Impact

### Before Optimization (per hover event)

```
User hovers line 115
  → setHoveredLine(115) [setState]
  → React re-renders ReviewPage
    → 238 × getLineHtml()
      → 238 × document.createElement('div')
      → 238 × innerHTML = fullShikiOutput (DOM parse)
      → 238 × DOM tree walk
    → 238 × comments.some() [O(n) each]
    → 238 × conditional evaluation for CommentForm/Plus button
  → React reconciliation (diff 238 rows)
  → Browser paint
```

**Estimated total:** ~50-100ms per hover (well above 16ms frame budget)

### After Optimization (per hover event)

```
User hovers line 115
  → Browser applies CSS :hover pseudo-class
  → Browser repaints one row background + button opacity
```

**Estimated total:** <1ms (CSS repaint only, zero JavaScript)

### After Optimization (clicking "+" to open CommentForm)

```
User clicks "+" on line 115
  → setCommentingLine(115) [setState]
  → React re-renders ReviewPage
    → 238 × CodeLine memo check (shallow prop compare)
      → Only line 115 re-renders (isCommenting changed)
      → 237 lines skip render (props unchanged)
    → 1 × CommentForm mount (positioned via getBoundingClientRect)
  → React reconciliation (diff 1 changed row + 1 new CommentForm)
  → Browser paint
```

**Estimated total:** ~2-5ms

---

## Techniques Summary

| Technique | What It Solves | React Concept |
|---|---|---|
| Batch preprocessing | Expensive computation repeated in render | Move work to `useEffect`, store results |
| CSS-only interactions | State changes for visual-only effects | Replace `useState` with CSS pseudo-classes |
| Component memoization | Unnecessary re-renders of unchanged children | `React.memo` with stable props |
| Lookup structure optimization | O(n) scans in render loops | `useMemo` + `Set` for O(1) access |
| Singleton UI pattern | Conditional components repeated N times | Lift shared UI out of loops, position absolutely |
| Stable callbacks | Callback identity changes breaking memo | `useCallback` for event handlers passed as props |

---

## Verification Checklist

- [ ] Hover over lines — "+" button appears instantly with no lag
- [ ] Click "+" — CommentForm appears positioned below the line
- [ ] Submit a comment — blue dot appears on the line
- [ ] Switch between files — code and highlighting update correctly
- [ ] Open React DevTools Profiler — hovering triggers zero component re-renders
- [ ] Scrolling remains smooth on 200+ line files
- [ ] Theme switching (dark/light) re-highlights correctly
