import { Clapperboard, Expand, Image as ImageIcon, Music2, WandSparkles } from "lucide-react";
import { TASK_ORDER, TASKS } from "../../engine/catalog";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { themeVars } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";

const TASK_ICONS: Record<TaskId, typeof ImageIcon> = {
  image: ImageIcon,
  edit: WandSparkles,
  upscale: Expand,
  video: Clapperboard,
  music: Music2,
};

export function MobileNav() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const openTask = useStudioStore((s) => s.openTask);
  return (
    <nav className="relative z-20 flex shrink-0 items-stretch justify-around border-t border-white/[0.07] bg-ink-925/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden" aria-label="Create">
      {TASK_ORDER.map((task) => {
        const meta = TASKS[task];
        const Icon = TASK_ICONS[task];
        const active = view === "studio" && activeTask === task;
        return (
          <button
            key={task}
            type="button"
            onClick={() => openTask(task)}
            style={themeVars(meta.theme)}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex flex-1 flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[10.5px] font-medium transition-colors", active ? "text-white" : "text-mist-500 hover:text-mist-200")}
          >
            {active && <span className="absolute top-0 h-[2.5px] w-7 rounded-b-full accent-bg" />}
            <span className={cn("flex size-8 items-center justify-center rounded-xl transition-all", active ? "accent-bg shadow-[0_8px_20px_-8px_var(--accent-from)]" : "")} style={active ? { color: meta.theme.fg } : undefined}>
              <Icon className="size-4" />
            </span>
            {meta.label}
          </button>
        );
      })}
    </nav>
  );
}
