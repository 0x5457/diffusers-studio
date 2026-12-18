import type { SVGProps } from "react";
import { Clapperboard, Expand, Image as ImageIcon, Music2, WandSparkles } from "lucide-react";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";

export const TASK_ICONS: Record<TaskId, typeof ImageIcon> = {
  image: ImageIcon,
  edit: WandSparkles,
  upscale: Expand,
  video: Clapperboard,
  music: Music2,
};

export function GitHubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.96.13 2.87.39 2.18-1.49 3.14-1.18 3.14-1.18.63 1.59.24 2.76.12 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

/** Monochrome studio mark: a diffusion spark on a light tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-fg text-[#090a0b] shadow-[0_1px_0_rgba(255,255,255,0.5)_inset,0_1px_2px_rgba(0,0,0,0.4)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-[62%]" fill="currentColor">
        <path d="M12 1.8c.95 5.2 4.15 8.4 9.35 9.35v1.7c-5.2.95-8.4 4.15-9.35 9.35h-1.7c-.95-5.2-4.15-8.4-9.35-9.35v-1.7c5.2-.95 8.4-4.15 9.35-9.35h1.7Z" />
      </svg>
    </span>
  );
}
