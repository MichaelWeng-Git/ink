// Per-grade theme — calmed down. Every grade uses cinnabar.
// Visual differentiation comes from the grade numeral and title, not color.

export type GradeTheme = {
  accent: "cinnabar" | "jade" | "apricot" | "sky" | "plum";
  tintClass: string;
  textClass: string;
  btnVariant: "cinnabar" | "jade" | "apricot" | "ink";
};

const CINNABAR: GradeTheme = {
  accent: "cinnabar",
  tintClass: "bg-cinnabar-soft",
  textClass: "text-cinnabar-deep",
  btnVariant: "cinnabar",
};

export function gradeTheme(_n: number): GradeTheme {
  return CINNABAR;
}
