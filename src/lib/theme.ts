import type { CSSProperties } from "react";
import type { TaskTheme } from "../engine/catalog";

export function themeVars(theme: TaskTheme): CSSProperties {
  return {
    "--accent-from": theme.from,
    "--accent-to": theme.to,
    "--accent-rgb": theme.rgb,
    "--accent-fg": theme.fg,
  } as CSSProperties;
}

export const VIEW_THEMES: Record<"gallery" | "models", TaskTheme> = {
  gallery: { from: "#a78bfa", to: "#f472b6", rgb: "167, 139, 250", fg: "#ffffff" },
  models: { from: "#38bdf8", to: "#818cf8", rgb: "56, 189, 248", fg: "#ffffff" },
};

export const REPO_URL = "https://github.com/0x5457/diffusers-studio";
export const DIFFUSERS_URL = "https://github.com/huggingface/diffusers.js";
