"use client";

import * as React from "react";
import { CheckCircle2, FlaskConical, ImageIcon, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  type BoardElement,
  type BoardState,
  type BoardStyle,
  type RenderedArrow,
  type RenderedCompare,
  type RenderedExperimentStep,
  type RenderedHighlight,
  type RenderedImage,
  type RenderedLabel,
  type RenderedQuestion,
  type RenderedResult,
  type RenderedShape,
  type RenderedTable,
  type RenderedText,
} from "@/lib/whiteboard/types";

const pctX = (x: number) => `${(x / BOARD_WIDTH) * 100}%`;
const pctY = (y: number) => `${(y / BOARD_HEIGHT) * 100}%`;
/** 1000 board units map to 100cqw, so 1 unit = 0.1cqw. */
const cqw = (units: number) => `${units / 10}cqw`;

const styleClass: Record<BoardStyle, string> = {
  paper: "board-surface",
  grid: "board-surface",
  chalk: "board-surface bg-[hsl(200_18%_18%)] text-[hsl(40_30%_94%)]",
  dark: "board-surface bg-[hsl(205_28%_12%)] text-[hsl(40_25%_94%)]",
};

interface BoardCanvasProps {
  state: BoardState;
  boardStyle?: BoardStyle;
  className?: string;
  /** Duration of the zoom transition, in seconds. */
  zoomDuration?: number;
  label?: string;
}

export function BoardCanvas({ state, boardStyle = "paper", className, zoomDuration = 0.6, label }: BoardCanvasProps) {
  const visible = state.elements.filter((element) => element.progress > 0);
  const [zoomed, setZoomed] = React.useState<RenderedImage | null>(null);
  const [compact, setCompact] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <div
      className={cn("board-stage rounded-xl border shadow-inner", styleClass[boardStyle], className)}
      role="img"
      aria-label={label ?? "لوحة الشرح"}
      data-testid="board-canvas"
    >
      <div
        className="absolute inset-0 origin-center transition-transform ease-out"
        style={{
          transform: `scale(${state.zoom})`,
          transformOrigin: `${(state.focus.x / BOARD_WIDTH) * 100}% ${(state.focus.y / BOARD_HEIGHT) * 100}%`,
          transitionDuration: `${zoomDuration}s`,
        }}
      >
        <svg
          viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          {visible
            .filter(
              (element): element is RenderedShape | RenderedArrow | RenderedHighlight =>
                element.kind === "shape" || element.kind === "arrow" || element.kind === "highlight",
            )
            .map((element) => {
              if (element.kind === "shape") return <ShapeNode key={element.id} element={element} />;
              if (element.kind === "arrow") return <ArrowNode key={element.id} element={element} />;
              return <HighlightNode key={element.id} element={element} />;
            })}
        </svg>

        <div className="absolute inset-0">
          {visible
            .filter(
              (element) =>
                element.kind !== "shape" &&
                element.kind !== "arrow" &&
                element.kind !== "highlight" &&
                !(element.kind === "text" && !element.id.startsWith("flow-")),
            )
            .map((element) => (
              <ElementNode key={element.id} element={element} onZoom={setZoomed} />
            ))}
          <div className="board-text-band">
            {visible
              .filter((element) => element.kind === "text" && !element.id.startsWith("flow-"))
              .map((element) => (
                <ElementNode key={element.id} element={element} onZoom={setZoomed} compact={compact} />
              ))}
          </div>
        </div>
      </div>

      {zoomed ? (
        <div
          role="dialog"
          aria-label={zoomed.caption ?? zoomed.alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
          onClick={() => setZoomed(null)}
        >
          <div className="max-h-full w-full max-w-3xl overflow-auto rounded-xl bg-background p-2 shadow-xl">
            {zoomed.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={zoomed.src} alt={zoomed.alt} className="mx-auto max-h-[80vh] w-full object-contain" />
            ) : null}
            <div className="flex items-center justify-between gap-2 px-1 pt-2 text-xs text-muted-foreground">
              <span>{zoomed.caption ?? zoomed.alt}</span>
              <span className="rounded-full border px-2 py-0.5">إغلاق</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ShapeNode({ element }: { element: RenderedShape }) {
  const common = {
    stroke: element.stroke,
    strokeWidth: element.strokeWidth,
    strokeLinecap: "round" as const,
    strokeDasharray: element.dashed ? "10 8" : undefined,
    fill: element.fill,
    pathLength: 1,
    style: { strokeDashoffset: element.dashed ? 0 : 1 - element.progress, strokeDasharray: element.dashed ? "10 8" : 1 },
  };

  if (element.shape === "circle") {
    return (
      <ellipse
        cx={element.x + element.width / 2}
        cy={element.y + element.height / 2}
        rx={element.width / 2}
        ry={element.height / 2}
        {...common}
      />
    );
  }
  if (element.shape === "triangle") {
    const points = `${element.x + element.width / 2},${element.y} ${element.x + element.width},${element.y + element.height} ${element.x},${element.y + element.height}`;
    return <polygon points={points} {...common} />;
  }
  if (element.shape === "line") {
    return (
      <line
        x1={element.x}
        y1={element.y}
        x2={element.x + element.width}
        y2={element.y + element.height}
        {...common}
      />
    );
  }
  return (
    <rect x={element.x} y={element.y} width={element.width} height={element.height} rx={14} {...common} />
  );
}

function ArrowNode({ element }: { element: RenderedArrow }) {
  const dx = element.to.x - element.from.x;
  const dy = element.to.y - element.from.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const head = 16;
  const length = Math.hypot(dx, dy) || 1;
  const tipX = element.from.x + (dx / length) * length * element.progress;
  const tipY = element.from.y + (dy / length) * length * element.progress;
  return (
    <g opacity={0.25 + element.progress * 0.75}>
      <line
        x1={element.from.x}
        y1={element.from.y}
        x2={tipX}
        y2={tipY}
        stroke={element.color}
        strokeWidth={element.width}
        strokeLinecap="round"
        strokeDasharray={element.dashed ? "9 7" : undefined}
      />
      <polygon
        points={`0,0 ${-head},${head * 0.45} ${-head},${-head * 0.45}`}
        transform={`translate(${tipX} ${tipY}) rotate(${angle})`}
        fill={element.color}
      />
    </g>
  );
}

function HighlightNode({ element }: { element: RenderedHighlight }) {
  return (
    <rect
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      rx={10}
      fill={element.color}
      opacity={0.18 * element.progress}
    />
  );
}

function ElementNode({
  element,
  onZoom,
  compact,
}: {
  element: BoardElement;
  onZoom?: (element: RenderedImage) => void;
  compact?: boolean;
}) {
  switch (element.kind) {
    case "text":
      return <TextNode element={element} compact={compact} />;
    case "image":
      return <ImageNode element={element} onZoom={onZoom} />;
    case "table":
      return <TableNode element={element} />;
    case "compare":
      return <CompareNode element={element} />;
    case "experiment_step":
      return <ExperimentStepNode element={element} />;
    case "question":
      return <QuestionNode element={element} />;
    case "result":
      return <ResultNode element={element} />;
    case "label":
      return <LabelNode element={element} />;
    default:
      return null;
  }
}

/** Phone band: RTL line-clamp cuts mid-word without an ellipsis, so shorten in
 * the string instead. Nothing here adds or rewrites content, it only trims. */
const PHONE_MAX_CHARS = 86;
function shortenForPhone(text: string) {
  if (text.length <= PHONE_MAX_CHARS) return text;
  const cut = text.slice(0, PHONE_MAX_CHARS);
  const space = cut.lastIndexOf(" ");
  return `${(space > 40 ? cut.slice(0, space) : cut).trimEnd()} …`;
}

function TextNode({ element, compact }: { element: RenderedText; compact?: boolean }) {
  const fullText = compact && !element.id.startsWith("flow-") ? shortenForPhone(element.text) : element.text;
  const visibleText = fullText.slice(0, Math.max(0, Math.ceil(fullText.length * element.progress)));
  return (
    <div
      className={`board-text absolute whitespace-pre-wrap leading-snug${element.id.startsWith("flow-") ? " board-flow-label" : ""}`}
      style={{
        left: pctX(element.x),
        top: pctY(element.y),
        transform: `translate(${element.align === "center" ? "-50%" : element.align === "end" ? "-100%" : "0"}, -50%)`,
        maxWidth: element.maxWidth ? pctX(element.maxWidth) : "86%",
        ["--board-fs" as string]: cqw(element.size),
        color: element.color,
        fontWeight: element.weight,
        textAlign: element.align,
        lineHeight: 1.35,
      }}
    >
      {visibleText}
      {element.progress < 1 ? <span className="ms-0.5 inline-block h-[0.9em] w-[2px] animate-pulse bg-current align-middle" /> : null}
    </div>
  );
}

function ImageNode({ element, onZoom }: { element: RenderedImage; onZoom?: (element: RenderedImage) => void }) {
  return (
    <figure
      className="board-figure absolute cursor-zoom-in overflow-hidden rounded-lg border bg-background/60 shadow-sm"
      onClick={() => onZoom?.(element)}
      style={
        {
          left: pctX(element.x),
          top: pctY(element.y),
          opacity: element.progress,
          transform: `scale(${0.94 + element.progress * 0.06})`,
          "--board-fw": pctX(element.width),
          "--board-fh": pctY(element.height),
        } as React.CSSProperties
      }
    >
      {element.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={element.src} alt={element.alt} className="size-full object-contain" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
          <ImageIcon className="size-5" />
          <span style={{ fontSize: cqw(12) }}>{element.alt}</span>
        </div>
      )}
      {element.caption ? (
        <figcaption
          className="absolute inset-x-0 bottom-0 bg-background/80 px-2 py-1 text-center text-muted-foreground"
          style={{ fontSize: cqw(11) }}
        >
          {element.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

function TableNode({ element }: { element: RenderedTable }) {
  return (
    <div
      className="absolute overflow-hidden rounded-lg border bg-background/80 shadow-sm"
      style={{
        left: pctX(element.x),
        top: pctY(element.y),
        width: pctX(element.width),
        opacity: element.progress,
        transform: `translateY(${(1 - element.progress) * 8}px)`,
      }}
    >
      <table className="w-full border-collapse" style={{ fontSize: cqw(14) }}>
        <thead>
          <tr className="bg-primary/10">
            {element.columns.map((column, index) => (
              <th key={index} className="border-b px-2 py-1.5 text-start font-bold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {element.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className={rowIndex === element.highlightRow ? "bg-accent/15" : undefined}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-b px-2 py-1.5 last:border-b-0">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CompareNode({ element }: { element: RenderedCompare }) {
  return (
    <div
      className="absolute inset-x-[8%] top-[23%] grid grid-cols-2 gap-3"
      style={{ opacity: element.progress, transform: `translateY(${(1 - element.progress) * 10}px)` }}
    >
      {[element.left, element.right].map((column, index) => (
        <div
          key={index}
          className={cn(
            "rounded-xl border-2 bg-background/85 p-3 shadow-sm",
            index === 0 ? "border-primary/40" : "border-accent/50",
          )}
          style={{ fontSize: cqw(14) }}
        >
          <p className="mb-2 border-b pb-1.5 font-bold" style={{ fontSize: cqw(16) }}>
            {column.title}
          </p>
          <ul className="space-y-1 text-muted-foreground">
            {column.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex items-start gap-1.5">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-current" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ExperimentStepNode({ element }: { element: RenderedExperimentStep }) {
  return (
    <div
      className="absolute inset-x-[10%] top-[24%] rounded-xl border bg-background/90 p-3 shadow-sm"
      style={{ opacity: element.progress, transform: `scale(${0.97 + element.progress * 0.03})` }}
    >
      <div className="flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground" style={{ fontSize: cqw(12) }}>
          {element.stepNumber}
        </span>
        <FlaskConical className="size-3.5 text-primary" />
        <p className="font-bold" style={{ fontSize: cqw(16) }}>
          {element.title}
        </p>
      </div>
      {element.tools.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {element.tools.map((tool) => (
            <span key={tool} className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground" style={{ fontSize: cqw(11) }}>
              {tool}
            </span>
          ))}
        </div>
      ) : null}
      {element.note ? (
        <p className="mt-2 text-muted-foreground" style={{ fontSize: cqw(12) }}>
          {element.note}
        </p>
      ) : null}
    </div>
  );
}

function QuestionNode({ element }: { element: RenderedQuestion }) {
  return (
    <div
      className="absolute inset-x-[10%] top-[24%] rounded-xl border-2 border-primary/30 bg-background/92 p-3 shadow-md"
      style={{ opacity: element.progress, transform: `translateY(${(1 - element.progress) * 8}px)` }}
    >
      <p className="font-bold" style={{ fontSize: cqw(16) }}>
        {element.prompt}
      </p>
      <ol className="mt-2 grid gap-1.5">
        {element.choices.map((choice, index) => (
          <li
            key={index}
            className="flex items-center gap-2 rounded-md bg-muted/60 px-2 py-1"
            style={{ fontSize: cqw(13) }}
          >
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-background font-bold">
              {index + 1}
            </span>
            {choice}
          </li>
        ))}
      </ol>
      {element.revealedAnswer ? (
        <p className="mt-2 rounded-md bg-success/10 px-2 py-1 text-success" style={{ fontSize: cqw(12) }}>
          {element.revealedAnswer}
        </p>
      ) : null}
    </div>
  );
}

function ResultNode({ element }: { element: RenderedResult }) {
  return (
    <div
      className={cn(
        "absolute inset-x-[15%] top-[36%] flex items-center gap-2 rounded-xl border-2 bg-background/92 p-3 shadow-sm",
        element.correct ? "border-success/40" : "border-destructive/40",
      )}
      style={{ opacity: element.progress, transform: `scale(${0.96 + element.progress * 0.04})` }}
    >
      {element.correct ? (
        <CheckCircle2 className="size-5 shrink-0 text-success" />
      ) : (
        <XCircle className="size-5 shrink-0 text-destructive" />
      )}
      <p style={{ fontSize: cqw(15) }}>{element.text}</p>
    </div>
  );
}

function LabelNode({ element }: { element: RenderedLabel }) {
  return (
    <div
      className="board-label absolute flex items-center gap-1 rounded-full border bg-background/95 px-2 py-0.5 shadow-sm"
      style={{
        left: pctX(element.x),
        top: pctY(element.y),
        transform: `translateY(-50%) scale(${0.9 + element.progress * 0.1})`,
        opacity: element.progress,
        "--board-label-fs": cqw(12),
      } as React.CSSProperties}
    >
      <span className="size-1.5 rounded-full bg-accent" />
      {element.text}
    </div>
  );
}

export default BoardCanvas;
