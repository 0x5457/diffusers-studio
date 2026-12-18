import { useEffect, useRef, useState, type RefObject } from "react";
import { copyText } from "./download";

/** Object URL for a Blob, revoked automatically when the blob changes or the component unmounts. */
export function useObjectUrl(blob?: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

/** Calls `handler` on pointer-down outside `ref` while `active`. */
export function useClickOutside(ref: RefObject<HTMLElement | null>, handler: () => void, active = true): void {
  const saved = useRef(handler);
  saved.current = handler;
  useEffect(() => {
    if (!active) return;
    const onDown = (event: PointerEvent | MouseEvent) => {
      const el = ref.current;
      if (el && event.target instanceof Node && !el.contains(event.target)) saved.current();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [active, ref]);
}

/** Re-renders periodically while `active`, for timers and elapsed counters. */
export function useTicker(intervalMs: number, active = true): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => window.clearInterval(timer);
  }, [active, intervalMs]);
  return tick;
}

/** Copies text and flips a boolean for ~1.6 s. */
export function useCopyFlag(): [boolean, (text: string, onResult?: (ok: boolean) => void) => void] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  const copy = (text: string, onResult?: (ok: boolean) => void) => {
    void (async () => {
      const ok = await copyText(text);
      onResult?.(ok);
      if (ok) {
        setCopied(true);
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1600);
      }
    })();
  };
  return [copied, copy];
}

/** Object URLs for a list of blobs (e.g. a video filmstrip), revoked on change/unmount. */
export function useObjectUrls(blobs?: Blob[] | null): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!blobs || blobs.length === 0) {
      setUrls([]);
      return;
    }
    const next = blobs.map((blob) => URL.createObjectURL(blob));
    setUrls(next);
    return () => {
      for (const url of next) URL.revokeObjectURL(url);
    };
  }, [blobs]);
  return urls;
}
