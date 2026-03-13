'use client'

import {
  Code,
  FileCode,
  Terminal,
  Brackets,
  Code2,
  FileJson,
  Cpu,
  Database,
  GitBranch,
  Layers,
  FolderCode,
  FileText,
  CodeXml,
  Workflow,
  Boxes,
  Network,
  type LucideIcon,
} from 'lucide-react'

const languageIcons: Array<{ Icon: LucideIcon; size: number }> = [
  { Icon: Code, size: 32 },
  { Icon: FileCode, size: 28 },
  { Icon: Terminal, size: 24 },
  { Icon: Brackets, size: 30 },
  { Icon: Code2, size: 26 },
  { Icon: FileJson, size: 28 },
  { Icon: Cpu, size: 24 },
  { Icon: Database, size: 30 },
  { Icon: GitBranch, size: 32 },
  { Icon: Layers, size: 26 },
  { Icon: FolderCode, size: 28 },
  { Icon: FileText, size: 24 },
  { Icon: CodeXml, size: 30 },
  { Icon: Workflow, size: 26 },
  { Icon: Boxes, size: 28 },
  { Icon: Network, size: 32 },
]

// Generate 50 icons by repeating the array
const allIcons = Array.from({ length: 50 }, (_, i) => languageIcons[i % languageIcons.length])

// Animation ranges for each icon (from the CSS provided)
const animationRanges = [
  { start: '40%', end: '50%' },
  { start: '20%', end: '30%' },
  { start: '52%', end: '62%' },
  { start: '50%', end: '60%' },
  { start: '45%', end: '55%' },
  { start: '10%', end: '20%' },
  { start: '90%', end: '100%' },
  { start: '30%', end: '40%' },
  { start: '80%', end: '90%' },
  { start: '70%', end: '80%' },
  { start: '-10%', end: '50%' },
  { start: '52%', end: '62%' },
  { start: '15%', end: '25%' },
  { start: '7%', end: '17%' },
  { start: '75%', end: '85%' },
  { start: '3%', end: '13%' },
  { start: '87%', end: '97%' },
  { start: '42%', end: '52%' },
  { start: '57%', end: '67%' },
  { start: '37%', end: '47%' },
  { start: '12%', end: '22%' },
  { start: '8%', end: '18%' },
  { start: '84%', end: '94%' },
  { start: '33%', end: '43%' },
  { start: '48%', end: '58%' },
  { start: '13%', end: '23%' },
  { start: '78%', end: '88%' },
  { start: '62%', end: '72%' },
  { start: '31%', end: '41%' },
  { start: '8%', end: '18%' },
  { start: '4%', end: '14%' },
  { start: '74%', end: '84%' },
  { start: '61%', end: '71%' },
  { start: '26%', end: '36%' },
  { start: '63%', end: '73%' },
  { start: '11%', end: '21%' },
  { start: '89%', end: '99%' },
  { start: '33%', end: '43%' },
  { start: '88%', end: '98%' },
  { start: '22%', end: '32%' },
  { start: '16%', end: '26%' },
  { start: '26%', end: '36%' },
  { start: '66%', end: '76%' },
  { start: '3%', end: '13%' },
  { start: '44%', end: '54%' },
  { start: '11%', end: '21%' },
  { start: '23%', end: '33%' },
  { start: '39%', end: '49%' },
  { start: '59%', end: '69%' },
  { start: '6%', end: '16%' },
]

// Grid positions (4x4 grid, repeating)
const gridPositions = [
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 2, col: 1 },
  { row: 2, col: 2 },
  { row: 2, col: 3 },
  { row: 2, col: 4 },
  { row: 3, col: 1 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 3, col: 4 },
  { row: 4, col: 1 },
  { row: 4, col: 2 },
  { row: 4, col: 3 },
  { row: 4, col: 4 },
  { row: 2, col: 1 },
  { row: 2, col: 2 },
  { row: 2, col: 3 },
  { row: 2, col: 4 },
  { row: 3, col: 1 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 3, col: 4 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 4, col: 1 },
  { row: 4, col: 2 },
  { row: 4, col: 3 },
  { row: 4, col: 4 },
  { row: 2, col: 1 },
  { row: 2, col: 2 },
  { row: 2, col: 3 },
  { row: 2, col: 4 },
  { row: 3, col: 1 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 3, col: 4 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 4, col: 1 },
  { row: 4, col: 2 },
  { row: 4, col: 3 },
  { row: 4, col: 4 },
  { row: 3, col: 1 },
  { row: 3, col: 2 },
  { row: 3, col: 3 },
  { row: 3, col: 4 },
]

export function AnimatedIconGrid() {
  return (
    <>
      <style>{`
        @keyframes zoom-in {
          0% {
            transform: translateZ(-1000px);
            opacity: 0;
            filter: blur(5px);
          }
          50% {
            transform: translateZ(0px);
            opacity: 1;
            filter: blur(0px);
          }
          100% {
            transform: translateZ(1000px);
            opacity: 0;
            filter: blur(5px);
          }
        }

        .animated-icon-grid {
          block-size: 100svh;
          perspective: 1000px;
          transform-style: preserve-3d;
          display: grid;
          grid: repeat(4, 25dvh) / repeat(4, 25dvw);
          place-items: center;
          position: absolute;
          inset: 0;
          overflow: clip;
          pointer-events: none;
          z-index: 0;
        }

        .animated-icon-grid-item {
          transform-style: preserve-3d;
          font-size: 5vmin;
          font-weight: lighter;
          text-wrap: nowrap;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        @supports (animation-timeline: scroll()) {
          @media (prefers-reduced-motion: no-preference) {
            .animated-icon-grid-item {
              animation: zoom-in linear both;
              animation-timeline: scroll(root block);
              will-change: transform, opacity, filter;
            }
          }
        }

        ${animationRanges.map(
          (range, index) => `
            .animated-icon-grid-item:nth-of-type(${index + 1}) {
              animation-range: ${range.start} ${range.end};
              grid-area: ${gridPositions[index].row} / ${gridPositions[index].col};
            }
          `
        ).join('\n')}
      `}</style>
      <div className="animated-icon-grid">
        {allIcons.map((iconData, index) => {
          const Icon = iconData.Icon
          return (
            <div key={index} className="animated-icon-grid-item">
              <div
                className="rounded-lg bg-card/20 backdrop-blur-sm border border-primary/20 p-2 flex items-center justify-center"
                style={{
                  width: `${iconData.size}px`,
                  height: `${iconData.size}px`,
                }}
              >
                <Icon
                  className="text-primary/80"
                  size={iconData.size - 8}
                />
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
