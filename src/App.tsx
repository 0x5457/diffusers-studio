import { useEffect } from "react";
import { GalleryView } from "./components/gallery/GalleryView";
import { Sidebar } from "./components/layout/Sidebar";
import { MobileNav } from "./components/layout/MobileNav";
import { Topbar } from "./components/layout/Topbar";
import { LightboxHost } from "./components/Lightbox";
import { ModelsView } from "./components/models/ModelsView";
import { Onboarding } from "./components/Onboarding";
import { StudioView } from "./components/studio/StudioView";
import { Toasts } from "./components/Toasts";
import { TASKS } from "./engine/catalog";
import { prefetchDiffusers } from "./lib/diffusers";
import { themeVars, VIEW_THEMES } from "./lib/theme";
import { useStudioStore } from "./store/studio";

function AppBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute -left-[14%] -top-[30%] h-[70vh] w-[70vh] rounded-full opacity-[0.2] blur-[130px] animate-drift"
        style={{ background: "radial-gradient(circle, var(--accent-from), transparent 65%)" }}
      />
      <div
        className="absolute -bottom-[32%] -right-[12%] h-[78vh] w-[78vh] rounded-full opacity-[0.15] blur-[140px] animate-drift [animation-delay:-9s]"
        style={{ background: "radial-gradient(circle, var(--accent-to), transparent 65%)" }}
      />
      <div className="absolute inset-0 bg-noise opacity-[0.045] mix-blend-overlay" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink-975/20 via-transparent to-ink-975/75" />
    </div>
  );
}

export default function App() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const init = useStudioStore((s) => s.init);

  useEffect(() => {
    void init();
    prefetchDiffusers();
  }, [init]);

  const theme = view === "studio" ? TASKS[activeTask].theme : VIEW_THEMES[view];

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-ink-950 text-mist-100" style={themeVars(theme)}>
      <AppBackground />
      <Sidebar />
      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="relative min-h-0 flex-1 overflow-hidden">
          {view === "studio" && <StudioView />}
          {view === "gallery" && <GalleryView />}
          {view === "models" && <ModelsView />}
        </main>
        <MobileNav />
      </div>
      <Onboarding />
      <LightboxHost />
      <Toasts />
    </div>
  );
}
