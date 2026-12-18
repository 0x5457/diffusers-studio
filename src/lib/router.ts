import { isTaskId } from "../engine/types";

/** Route paths for the app (relative to the Vite base path). */
export const paths = {
  studio: (task: string) => `/studio/${task}`,
  gallery: "/gallery",
  models: "/models",
  storage: "/storage",
  benchmarks: "/benchmarks",
};

type NavigateImpl = (to: string, options?: { replace?: boolean }) => void;
let navigateImpl: NavigateImpl | null = null;

/** Called by the in-router bridge so non-React store actions can navigate. */
export function registerNavigator(fn: NavigateImpl | null): void {
  navigateImpl = fn;
}

export function navigateTo(to: string, options?: { replace?: boolean }): void {
  if (navigateImpl) {
    navigateImpl(to, options);
    return;
  }
  if (typeof window !== "undefined") {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const url = `${base}${to}`;
    if (options?.replace) window.history.replaceState({}, "", url);
    else window.history.pushState({}, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
}

export type ParsedRoute =
  | { kind: "studio"; task: ReturnType<typeof parseTask> }
  | { kind: "view"; view: "gallery" | "models" | "storage" | "benchmarks" }
  | { kind: "redirect"; to: string }
  | { kind: "notfound" };

function parseTask(value: string | undefined) {
  return isTaskId(value) ? value : "image";
}

/** Maps a location pathname (without the router basename) to a route. */
export function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const segments = clean.split("/").filter(Boolean).map(decodeURIComponent);
  if (segments.length === 0) return { kind: "redirect", to: paths.studio("image") };
  if (segments[0] === "studio") {
    if (segments.length === 1) return { kind: "redirect", to: paths.studio(parseTask(undefined)) };
    if (segments.length === 2 && isTaskId(segments[1])) return { kind: "studio", task: segments[1] };
    return { kind: "notfound" };
  }
  if (segments.length === 1 && (segments[0] === "gallery" || segments[0] === "models" || segments[0] === "storage" || segments[0] === "benchmarks")) {
    return { kind: "view", view: segments[0] };
  }
  return { kind: "notfound" };
}
