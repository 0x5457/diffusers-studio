import { useEffect, useLayoutEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import { Toaster } from "sonner";
import { BenchmarksView } from "./components/benchmarks/BenchmarksView";
import { CommandMenu } from "./components/CommandMenu";
import { GalleryView } from "./components/gallery/GalleryView";
import { Sidebar } from "./components/layout/Sidebar";
import { MobileNav } from "./components/layout/MobileNav";
import { Topbar } from "./components/layout/Topbar";
import { LightboxHost } from "./components/Lightbox";
import { ModelsView } from "./components/models/ModelsView";
import { Onboarding } from "./components/Onboarding";
import { StorageView } from "./components/storage/StorageView";
import { StudioView } from "./components/studio/StudioView";
import { Button } from "./components/ui/button";
import { TooltipProvider } from "./components/ui/tooltip";
import { TASKS } from "./engine/catalog";
import { prefetchDiffusers } from "./lib/diffusers";
import { navigateTo, parseRoute, paths, registerNavigator } from "./lib/router";
import { themeVars, VIEW_THEMES } from "./lib/theme";
import { useCommandStore } from "./store/command";
import { useStudioStore } from "./store/studio";

/** Keeps the Zustand view/task state in sync with the URL and lets store actions navigate. */
function RouterSync() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    registerNavigator((to, options) => navigate(to, options));
    return () => registerNavigator(null);
  }, [navigate]);

  useLayoutEffect(() => {
    const route = parseRoute(location.pathname);
    if (route.kind === "redirect") {
      navigate(route.to, { replace: true });
      return;
    }
    const state = useStudioStore.getState();
    if (route.kind === "studio") {
      if (state.view !== "studio" || state.activeTask !== route.task) {
        useStudioStore.setState({ view: "studio", activeTask: route.task });
      }
    } else if (route.kind === "view") {
      if (state.view !== route.view) useStudioStore.setState({ view: route.view });
    } else if (state.view !== "notfound") {
      useStudioStore.setState({ view: "notfound" });
    }
  }, [location.pathname, navigate]);

  return null;
}

function StudioRedirect() {
  const activeTask = useStudioStore.getState().activeTask;
  return <Navigate to={paths.studio(activeTask)} replace />;
}

function NotFoundView() {
  const openTask = useStudioStore((s) => s.openTask);
  return (
    <div className="dot-grid flex h-full items-center justify-center p-6">
      <div className="max-w-md rounded-xl border border-line bg-panel/90 p-7 text-center">
        <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-fg-4">Error 404</div>
        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.03em] text-fg">This page doesn't exist</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-fg-3">The link may be outdated, or the route was mistyped. Pick up from the studio, the gallery or the model vault.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="primary" size="md" onClick={() => openTask("image")}>
            Open the studio
          </Button>
          <Button variant="secondary" size="md" onClick={() => navigateTo(paths.gallery)}>
            Gallery
          </Button>
        </div>
      </div>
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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        useCommandStore.getState().toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const theme = view === "studio" ? TASKS[activeTask].theme : VIEW_THEMES[view];

  return (
    <TooltipProvider delayDuration={350} skipDelayDuration={150}>
      <div className="relative flex h-dvh w-full overflow-hidden bg-bg text-fg" style={themeVars(theme)}>
        <Sidebar />
        <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="relative min-h-0 flex-1 overflow-hidden">
            <RouterSync />
            <Routes>
              <Route path="/" element={<Navigate to={paths.studio("image")} replace />} />
              <Route path="/studio" element={<StudioRedirect />} />
              <Route path="/studio/:task" element={<StudioView />} />
              <Route path="/gallery" element={<GalleryView />} />
              <Route path="/models" element={<ModelsView />} />
              <Route path="/storage" element={<StorageView />} />
              <Route path="/benchmarks" element={<BenchmarksView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </main>
          <MobileNav />
        </div>
        <Onboarding />
        <LightboxHost />
        <CommandMenu />
        <Toaster
          position="bottom-right"
          theme="dark"
          offset={16}
          toastOptions={{
            className: "font-sans text-[13px]",
            style: {
              background: "#121417",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#f7f8f8",
              borderRadius: "10px",
              boxShadow: "0 24px 60px -16px rgba(0,0,0,0.9)",
            },
          }}
        />
      </div>
    </TooltipProvider>
  );
}
