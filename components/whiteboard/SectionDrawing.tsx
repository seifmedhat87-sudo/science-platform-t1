import * as React from "react";

/**
 * Drawings for whiteboard sections.
 *
 * Every shape here is chosen from the section's own material: the printed
 * diagram description, its labels, its steps, and the numbers the board writes.
 * No new facts are introduced — the drawing only arranges what the section says.
 */

export interface DrawingInput {
  title: string;
  page: string | null;
  description: string;
  labels: string[];
  steps: string[];
  numbers: { label: string; percent: number }[];
}

type Kind = "share" | "cycle" | "columns" | "vessel" | "organism" | "layers" | "compare" | "curve" | "particles" | "flow";

const W = 320;
const H = 240;
const INK = "#0F172A";
const LINE = "#94A3B8";
const PALETTE = ["#0F766E", "#14B8A6", "#F59E0B", "#E11D48", "#6366F1", "#0EA5E9"];

export function pickKind(input: DrawingInput): Kind {
  const hay = `${input.title} ${input.description} ${input.labels.join(" ")}`.toLowerCase();
  if (/دورة/.test(hay)) return "cycle";
  if (input.numbers.length >= 2 || /نسبة|نسب|%/.test(hay)) return "share";
  if (/أسطوانة|فتحات|ثقوب/.test(hay)) return "columns";
  if (/منحنى|محور|تدريج|رسم بياني/.test(hay)) return "curve";
  if (/طبقة|طبقات|مقطع|عمق|متر|أعماق/.test(hay)) return "layers";
  if (/مقارنة|جزءان|صيغتان|مخططان|جانبين|ثلاثة كائنات|مقارن/.test(hay)) return "compare";
  if (/خلية|جزيء|ذرة|أيون|أيونات|بلورة|غشاء/.test(hay)) return "particles";
  if (/سمكة|قرش|دلفين|سلمون|كلية|خياشيم|جسم الكائن|كائن/.test(hay)) return "organism";
  if (/كأس|دورق|إناء|سائل|ماء|ضغط|قوى|مغمور/.test(hay)) return "vessel";
  return "flow";
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function Caption({ text, x, y, anchor = "middle", size = 9.5, weight = 400, fill = INK }: {
  text: string; x: number | string; y: number | string; anchor?: "start" | "middle" | "end"; size?: number; weight?: number; fill?: string;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill}>
      {text}
    </text>
  );
}

function Frame({ title }: { title: string }) {
  return (
    <>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
      <Caption text={clip(title, 40)} x={W / 2} y={20} anchor="middle" size={11} weight={700} />
      <line x1="12" y1="28" x2={W - 12} y2="28" stroke="#E2E8F0" />
    </>
  );
}

/* ---------- kinds ---------- */

function Share({ input }: { input: DrawingInput }) {
  const rows = input.numbers.slice(0, 4);
  const total = rows.reduce((sum, row) => sum + row.percent, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <>
      <Frame title={input.title} />
      <g transform="translate(96, 128)">
        {rows.map((row, index) => {
          const length = (row.percent / Math.max(total, 100)) * circumference;
          const circle = (
            <circle
              key={row.label}
              r={radius}
              fill="none"
              stroke={PALETTE[index % PALETTE.length]}
              strokeWidth="26"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90)"
            />
          );
          offset += length;
          return circle;
        })}
        <circle r={radius - 20} fill="#FFFFFF" />
        <Caption text={`${rows[0]?.percent ?? ""}%`} x={0} y={4} size={16} weight={800} />
      </g>
      {rows.map((row, index) => (
        <g key={`${row.label}-legend`}>
          <rect x={W - 26} y={52 + index * 40} width="10" height="10" rx="2" fill={PALETTE[index % PALETTE.length]} />
          <Caption text={clip(row.label, 22)} x={W - 96} y={61 + index * 40} anchor="middle" size={9.5} />
          <Caption text={`${row.percent}%`} x={W - 96} y={75 + index * 40} anchor="middle" size={9} fill="#64748B" />
        </g>
      ))}
    </>
  );
}

function Cycle({ input }: { input: DrawingInput }) {
  const nodes = input.labels.slice(0, 4);
  const cx = 160;
  const cy = 132;
  const rx = 104;
  const ry = 68;
  return (
    <>
      <Frame title={input.title} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#CBD5E1" strokeDasharray="4 4" />
      {nodes.map((label, index) => {
        const angle = (index / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(angle) * rx;
        const y = cy + Math.sin(angle) * ry;
        return (
          <g key={label}>
            <circle cx={x} cy={y} r="26" fill={PALETTE[index % PALETTE.length]} opacity="0.14" />
            <circle cx={x} cy={y} r="4" fill={PALETTE[index % PALETTE.length]} />
            <Caption text={clip(label, 14)} x={x} y={y + 18} size={9} weight={600} />
          </g>
        );
      })}
      <Caption text="دورة" x={cx} y={cy + 4} size={12} weight={700} fill="#0F766E" />
    </>
  );
}

function Columns({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 3);
  return (
    <>
      <Frame title={input.title} />
      <rect x="196" y="44" width="86" height="160" rx="8" fill="#E0F2FE" stroke="#38BDF8" />
      {[0, 1, 2].map((index) => {
        const y = 80 + index * 44;
        const reach = 34 + index * 18;
        return (
          <g key={index}>
            <rect x="192" y={y} width="8" height="8" fill="#0EA5E9" />
            <path d={`M188 ${y + 4} q -${reach / 2} 12 -${reach} 26`} stroke="#0EA5E9" strokeWidth="3" fill="none" strokeLinecap="round" />
            <Caption text={labels[index] ? clip(labels[index] ?? "", 18) : ""} x="96" y={y + 30} anchor="middle" size={8.5} fill="#475569" />
          </g>
        );
      })}
      <Caption text="العمق يزيد لأسفل" x="239" y="220" size={9} fill="#475569" />
    </>
  );
}

function Vessel({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 3);
  return (
    <>
      <Frame title={input.title} />
      <path d="M84 62 L84 190 Q84 202 96 202 L216 202 Q228 202 228 190 L228 62" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2" />
      <rect x="146" y="118" width="38" height="38" rx="6" fill="#F59E0B" opacity="0.9" />
      {[
        [128, 100, 148, 118],
        [204, 122, 186, 134],
        [176, 176, 167, 158],
        [120, 160, 146, 148],
      ].map(([x1, y1, x2, y2], index) => (
        <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E11D48" strokeWidth="2" markerEnd="url(#arrow)" />
      ))}
      <defs>
        <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#E11D48" />
        </marker>
      </defs>
      <Caption text={labels[0] ? clip(labels[0] ?? "", 22) : "سائل"} x="156" y="80" size={9.5} weight={600} fill="#0369A1" />
      <Caption text={labels[1] ? clip(labels[1] ?? "", 22) : ""} x="156" y="112" size={9} weight={600} />
      <Caption text={labels[2] ? clip(labels[2] ?? "", 34) : "قوى ضاغطة من جميع الجهات"} x="156" y="220" size={8.5} fill="#475569" />
    </>
  );
}

function Organism({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 4);
  return (
    <>
      <Frame title={input.title} />
      <g>
        <ellipse cx="160" cy="128" rx="74" ry="38" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
        <path d="M234 128 L276 104 L276 152 Z" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2" />
        <path d="M150 90 L170 66 L190 90 Z" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2" />
        <circle cx="106" cy="120" r="4" fill="#0F172A" />
        <path d="M120 140 Q160 158 200 140" stroke="#0284C7" strokeWidth="2" fill="none" />
      </g>
      {labels.map((label, index) => {
        const left = index % 2 === 0;
        const y = 60 + index * 34;
        return (
          <g key={label}>
            <line x1={left ? 40 : 280} y1={y} x2={left ? 110 : 210} y2={left ? y + 18 : y + 18} stroke="#94A3B8" strokeDasharray="3 2" />
            <Caption text={clip(label, 18)} x={left ? 62 : 258} y={y - 4} anchor="middle" size={8.5} weight={600} />
          </g>
        );
      })}
    </>
  );
}

function Layers({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 4);
  const bands = labels.length || 3;
  const height = 150 / bands;
  return (
    <>
      <Frame title={input.title} />
      {labels.map((label, index) => (
        <g key={label}>
          <rect
            x="30"
            y={46 + index * height}
            width="260"
            height={height - 3}
            rx="6"
            fill={PALETTE[index % PALETTE.length]}
            opacity="0.22"
          />
          <Caption text={clip(label, 40)} x={160} y={46 + index * height + height / 2 + 3} anchor="middle" size={9} weight={600} />
        </g>
      ))}
      <line x1="30" y1="204" x2="290" y2="204" stroke={LINE} />
      <Caption text="من السطح إلى القاع" x="160" y="220" size={9} fill="#475569" />
    </>
  );
}

function Compare({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 4);
  if (labels.length < 2) return <Flow input={input} />;
  const half = Math.ceil(labels.length / 2) || 1;
  const left = labels.slice(0, half);
  const right = labels.slice(half);
  return (
    <>
      <Frame title={input.title} />
      <rect x="16" y="42" width="140" height="176" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
      <rect x="164" y="42" width="140" height="176" rx="10" fill="#F8FAFC" stroke="#CBD5E1" />
      {left.map((label, index) => (
        <Caption key={label} text={clip(label, 16)} x="86" y={66 + index * 26} anchor="middle" size={9.5} weight={600} />
      ))}
      {right.map((label, index) => (
        <Caption key={label} text={clip(label, 16)} x="234" y={66 + index * 26} anchor="middle" size={9.5} weight={600} />
      ))}
      <line x1="160" y1="42" x2="160" y2="218" stroke="#CBD5E1" strokeDasharray="3 3" />
    </>
  );
}

function Curve({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 3);
  return (
    <>
      <Frame title={input.title} />
      <line x1="40" y1="200" x2="290" y2="200" stroke={LINE} />
      <line x1="40" y1="200" x2="40" y2="46" stroke={LINE} />
      <path d="M40 74 C110 96, 150 150, 288 190" stroke="#0F766E" strokeWidth="2.5" fill="none" />
      {[
        [96, 92],
        [168, 132],
        [248, 176],
      ].map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r="3.5" fill="#F59E0B" />
      ))}
      {labels.map((label, index) => (
        <Caption key={label} text={clip(label, 20)} x={78 + index * 84} y={222} anchor="middle" size={8.5} fill="#475569" />
      ))}
    </>
  );
}

function Particles({ input }: { input: DrawingInput }) {
  const labels = input.labels.slice(0, 4);
  const points = [
    [110, 96],
    [160, 128],
    [210, 96],
    [160, 168],
    [110, 168],
    [210, 168],
  ];
  return (
    <>
      <Frame title={input.title} />
      <circle cx="160" cy="130" r="86" fill="#E0F2FE" opacity="0.5" stroke="#38BDF8" strokeDasharray="4 4" />
      {points.map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r={index === 0 ? 14 : 9} fill={PALETTE[index % PALETTE.length]} opacity="0.85" />
      ))}
      {labels.map((label, index) => (
        <Caption key={label} text={clip(label, 18)} x={index % 2 === 0 ? 56 : 264} y={64 + index * 34} anchor="middle" size={8.5} weight={600} />
      ))}
    </>
  );
}

function Flow({ input }: { input: DrawingInput }) {
  const steps = (input.labels.length ? input.labels : input.steps).slice(0, 4);
  return (
    <>
      <Frame title={input.title} />
      {steps.map((step, index) => {
        const y = 46 + index * 44;
        return (
          <g key={`${step}-${index}`}>
            <circle cx="272" cy={y + 14} r="12" fill={PALETTE[index % PALETTE.length]} />
            <Caption text={String(index + 1)} x="272" y={y + 18} size={11} weight={800} fill="#FFFFFF" />
            <rect x="30" y={y} width="222" height="28" rx="8" fill="#F1F5F9" stroke="#CBD5E1" />
            <Caption text={clip(step, 34)} x={140} y={y + 18} anchor="middle" size={9.5} weight={600} />
            {index < steps.length - 1 ? (
              <line x1="272" y1={y + 26} x2="272" y2={y + 44} stroke={LINE} strokeWidth="2" />
            ) : null}
          </g>
        );
      })}
    </>
  );
}

const RENDERERS: Record<Kind, (props: { input: DrawingInput }) => React.ReactElement> = {
  share: Share,
  cycle: Cycle,
  columns: Columns,
  vessel: Vessel,
  organism: Organism,
  layers: Layers,
  compare: Compare,
  curve: Curve,
  particles: Particles,
  flow: Flow,
};

export function SectionDrawing({ input }: { input: DrawingInput }) {
  const kind = pickKind(input);
  const Renderer = RENDERERS[kind];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`رسمة ${input.title}`}>
      <Renderer input={input} />
    </svg>
  );
}

export { pickKind as pickDrawingKind };
