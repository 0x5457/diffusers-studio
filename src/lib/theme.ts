import type { CSSProperties } from "react";
import type { TaskTheme } from "../engine/catalog";

/** Sets the task accent CSS custom properties consumed by sliders, switches, dots and focus rings. */
export function themeVars(theme: TaskTheme): CSSProperties {
  return {
    "--accent": theme.accent,
    "--accent-rgb": theme.rgb,
  } as CSSProperties;
}

export const VIEW_THEMES: Record<"gallery" | "models" | "benchmarks" | "storage" | "notfound", TaskTheme> = {
  gallery: { accent: "#e4e4e7", rgb: "228, 228, 231" },
  models: { accent: "#e4e4e7", rgb: "228, 228, 231" },
  benchmarks: { accent: "#e4e4e7", rgb: "228, 228, 231" },
  storage: { accent: "#e4e4e7", rgb: "228, 228, 231" },
  notfound: { accent: "#e4e4e7", rgb: "228, 228, 231" },
};

export const REPO_URL = "https://github.com/0x5457/diffusers-studio";
export const DIFFUSERS_URL = "https://github.com/huggingface/diffusers.js";
