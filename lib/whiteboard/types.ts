/**
 * Whiteboard timeline schema.
 *
 * A timeline is a list of timed drawing events in a fixed 1000 x 600 board
 * space. The player renders the board by replaying events up to the current
 * time, so seeking is deterministic: the same time always produces the same
 * board. Coordinates are logical (not pixels); the canvas scales them.
 */

export const BOARD_WIDTH = 1000;
export const BOARD_HEIGHT = 600;
export const BOARD_ASPECT = BOARD_WIDTH / BOARD_HEIGHT;

export type BoardPoint = { x: number; y: number };

export type BoardStyle = "paper" | "grid" | "chalk" | "dark";

export type TextAlign = "start" | "center" | "end";

export type WhiteboardEventType =
  | "write_text"
  | "draw_shape"
  | "draw_arrow"
  | "highlight"
  | "erase"
  | "zoom"
  | "show_image"
  | "show_experiment_step"
  | "show_question"
  | "pause_for_thinking"
  | "show_result"
  | "compare"
  | "label"
  | "draw_table"
  | "reveal_answer";

export const WHITEBOARD_EVENT_TYPES: WhiteboardEventType[] = [
  "write_text",
  "draw_shape",
  "draw_arrow",
  "highlight",
  "erase",
  "zoom",
  "show_image",
  "show_experiment_step",
  "show_question",
  "pause_for_thinking",
  "show_result",
  "compare",
  "label",
  "draw_table",
  "reveal_answer",
];

export interface BaseTimelineEvent {
  id: string;
  type: WhiteboardEventType;
  /** Seconds from the start of the timeline. */
  at: number;
  /** Seconds the event takes to draw in. 0 means instant. */
  duration: number;
  /** Short text for the timeline track, kept out of the board itself. */
  label?: string;
}

export interface WriteTextEvent extends BaseTimelineEvent {
  type: "write_text";
  text: string;
  x: number;
  y: number;
  /** Font size in board units (board is 1000 wide). */
  size?: number;
  color?: string;
  align?: TextAlign;
  weight?: 400 | 600 | 700 | 800;
  /** Max width before wrapping, in board units. */
  maxWidth?: number;
}

export type ShapeKind = "rect" | "circle" | "triangle" | "line";

export interface DrawShapeEvent extends BaseTimelineEvent {
  type: "draw_shape";
  shape: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  dashed?: boolean;
}

export interface DrawArrowEvent extends BaseTimelineEvent {
  type: "draw_arrow";
  from: BoardPoint;
  to: BoardPoint;
  color?: string;
  width?: number;
  dashed?: boolean;
}

export interface HighlightEvent extends BaseTimelineEvent {
  type: "highlight";
  /** When set, the highlight follows the element with this id. */
  targetId?: string;
  /** When set, the highlight follows the element whose text matches. */
  targetText?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
}

export interface EraseEvent extends BaseTimelineEvent {
  type: "erase";
  /** Id of the event whose element should disappear. Omit to clear the board. */
  targetId?: string;
}

export interface ZoomEvent extends BaseTimelineEvent {
  type: "zoom";
  /** 1 = fit board, >1 zooms in. Clamped to 0.5..3. */
  scale: number;
  focus?: BoardPoint;
}

export interface ShowImageEvent extends BaseTimelineEvent {
  type: "show_image";
  src: string;
  alt: string;
  x: number;
  y: number;
  width: number;
  height: number;
  caption?: string;
}

export interface ShowExperimentStepEvent extends BaseTimelineEvent {
  type: "show_experiment_step";
  stepNumber: number;
  title: string;
  tools?: string[];
  note?: string;
}

export interface ShowQuestionEvent extends BaseTimelineEvent {
  type: "show_question";
  questionId: string;
  prompt: string;
  choices: string[];
  correctIndex?: number;
  /** When true the player pauses audio until the student answers. */
  pauseForAnswer?: boolean;
}

export interface PauseForThinkingEvent extends BaseTimelineEvent {
  type: "pause_for_thinking";
  prompt: string;
  /** Seconds to offer the student before the resume button enables. */
  seconds: number;
}

export interface ShowResultEvent extends BaseTimelineEvent {
  type: "show_result";
  text: string;
  correct?: boolean;
  x?: number;
  y?: number;
}

export interface CompareColumn {
  title: string;
  items: string[];
}

export interface CompareEvent extends BaseTimelineEvent {
  type: "compare";
  left: CompareColumn;
  right: CompareColumn;
}

export interface LabelEvent extends BaseTimelineEvent {
  type: "label";
  targetId?: string;
  text: string;
  x: number;
  y: number;
}

export interface DrawTableEvent extends BaseTimelineEvent {
  type: "draw_table";
  columns: string[];
  rows: string[][];
  x: number;
  y: number;
  width?: number;
  highlightRow?: number;
}

export interface RevealAnswerEvent extends BaseTimelineEvent {
  type: "reveal_answer";
  questionId: string;
  answer: string;
  explanation?: string;
}

export type TimelineEvent =
  | WriteTextEvent
  | DrawShapeEvent
  | DrawArrowEvent
  | HighlightEvent
  | EraseEvent
  | ZoomEvent
  | ShowImageEvent
  | ShowExperimentStepEvent
  | ShowQuestionEvent
  | PauseForThinkingEvent
  | ShowResultEvent
  | CompareEvent
  | LabelEvent
  | DrawTableEvent
  | RevealAnswerEvent;

/** The book figure that illustrates this section, when the package has one. */
export interface SectionFigureRef {
  figureId: string;
  bookLabel: string;
  page: string | null;
  caption: string;
  description: string;
  svg: string | null;
  needsTeacherReview: boolean;
  /** Set when the SVG is really a numbered list: the board draws it as a flow instead. */
  listLabels?: string[];
}

/** The book's own drawing brief for the section, when the package has one. */
export interface SectionDrawingRef {
  pageRef: string | null;
  objective: string;
  steps: string[];
  diagramTitle: string;
  diagramDescription: string;
  diagramLabels: string[];
}

export interface WhiteboardTimeline {
  videoId: string;
  lessonId: string;
  sectionId: string;
  title: string;
  /** Seconds. The player uses the longer of this and the last event end. */
  estimatedDuration: number;
  /** Public path to the narration, e.g. `/audio/lesson-01.mp3`. Null until TTS runs. */
  audioFile: string | null;
  learningGoal: string;
  boardStyle: BoardStyle;
  /** Colours and font the content asked for, when it states them. */
  boardColors?: { background: string; penColor: string; accentColor: string; font: string };
  /** Board text direction. RTL by default for Arabic. */
  direction?: "rtl" | "ltr";
  /** Filled by `attachSectionFigures` from `public/figures/figures.json`. */
  figure?: SectionFigureRef | null;
  /** Filled by `attachSectionDetails` from the lesson package. */
  section?: SectionDrawingRef | null;
  timeline: TimelineEvent[];
}

/* ---------- Rendered board state ---------- */

export interface RenderedBase {
  id: string;
  /** 0..1 draw-in progress at the requested time. */
  progress: number;
  z: number;
}

export interface RenderedText extends RenderedBase {
  kind: "text";
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  align: TextAlign;
  weight: number;
  maxWidth?: number;
}

export interface RenderedShape extends RenderedBase {
  kind: "shape";
  shape: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke: string;
  fill: string;
  strokeWidth: number;
  dashed: boolean;
}

export interface RenderedArrow extends RenderedBase {
  kind: "arrow";
  from: BoardPoint;
  to: BoardPoint;
  color: string;
  width: number;
  dashed: boolean;
}

export interface RenderedHighlight extends RenderedBase {
  kind: "highlight";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface RenderedImage extends RenderedBase {
  kind: "image";
  src: string;
  alt: string;
  x: number;
  y: number;
  width: number;
  height: number;
  caption?: string;
}

export interface RenderedTable extends RenderedBase {
  kind: "table";
  columns: string[];
  rows: string[][];
  x: number;
  y: number;
  width: number;
  highlightRow?: number;
}

export interface RenderedCompare extends RenderedBase {
  kind: "compare";
  left: CompareColumn;
  right: CompareColumn;
}

export interface RenderedLabel extends RenderedBase {
  kind: "label";
  text: string;
  x: number;
  y: number;
  targetId?: string;
}

export interface RenderedExperimentStep extends RenderedBase {
  kind: "experiment_step";
  stepNumber: number;
  title: string;
  tools: string[];
  note?: string;
}

export interface RenderedQuestion extends RenderedBase {
  kind: "question";
  questionId: string;
  prompt: string;
  choices: string[];
  correctIndex?: number;
  answered: boolean;
  revealedAnswer?: string;
  revealedExplanation?: string;
}

export interface RenderedResult extends RenderedBase {
  kind: "result";
  text: string;
  correct: boolean;
}

export type BoardElement =
  | RenderedText
  | RenderedShape
  | RenderedArrow
  | RenderedHighlight
  | RenderedImage
  | RenderedTable
  | RenderedCompare
  | RenderedLabel
  | RenderedExperimentStep
  | RenderedQuestion
  | RenderedResult;

export interface BoardState {
  elements: BoardElement[];
  zoom: number;
  focus: BoardPoint;
  /** Id of the last question on the board, for the pause overlay. */
  activeQuestionId: string | null;
}

export interface TimelineTrackSegment {
  id: string;
  type: WhiteboardEventType;
  label: string;
  start: number;
  end: number;
  leftPercent: number;
  widthPercent: number;
}

export interface PausePoint {
  eventId: string;
  at: number;
  kind: "question" | "thinking";
  prompt: string;
  questionId?: string;
  choices?: string[];
  correctIndex?: number;
  autoResumeSeconds?: number;
}

export interface TimelineIssue {
  severity: "error" | "warning";
  path: string;
  message: string;
}
