import { TASK_ORDER, TASKS } from "../../engine/catalog";
import { cn } from "../../lib/cn";
import { themeVars } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";
import { TASK_ICONS } from "../ui/icons";

export function MobileNav() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const openTask = useStudioStore((s) => s.openTask);
  return (
    <nav
      className="relative z-20 flex shrink-0 items-stretch border-t border-line bg-panel/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Create"
    >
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
            className={cn(
              "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors",
              active ? "text-fg" : "text-fg-4 hover:text-fg-2",
            )}
          >
            {active && <span className="absolute inset-x-0 top-0 mx-auto h-px w-8 bg-[var(--accent)]" />}
            <Icon className="size-[18px]" strokeWidth={active ? 2.1 : 1.8} style={active ? { color: `rgb(${meta.theme.rgb})` } : undefined} />
            {meta.label}
          </button>
        );
      })}
    </nav>
  );
}
