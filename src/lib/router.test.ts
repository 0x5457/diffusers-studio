import { describe, expect, it } from "vitest";
import { parseRoute, paths } from "./router";

describe("parseRoute", () => {
  it("redirects the root and the bare studio path to a task", () => {
    expect(parseRoute("/")).toEqual({ kind: "redirect", to: "/studio/image" });
    expect(parseRoute("/studio")).toEqual({ kind: "redirect", to: "/studio/image" });
  });

  it("parses every task route, tolerating a trailing slash", () => {
    for (const task of ["image", "edit", "upscale", "video", "music"] as const) {
      expect(parseRoute(paths.studio(task))).toEqual({ kind: "studio", task });
      expect(parseRoute(`/studio/${task}/`)).toEqual({ kind: "studio", task });
    }
  });

  it("parses library routes", () => {
    expect(parseRoute("/gallery")).toEqual({ kind: "view", view: "gallery" });
    expect(parseRoute("/gallery/")).toEqual({ kind: "view", view: "gallery" });
    expect(parseRoute("/models")).toEqual({ kind: "view", view: "models" });
    expect(parseRoute("/storage")).toEqual({ kind: "view", view: "storage" });
    expect(parseRoute("/benchmarks")).toEqual({ kind: "view", view: "benchmarks" });
  });

  it("returns notfound for unknown tasks, extra segments and unknown sections", () => {
    expect(parseRoute("/studio/unknown")).toEqual({ kind: "notfound" });
    expect(parseRoute("/studio/video/extra")).toEqual({ kind: "notfound" });
    expect(parseRoute("/pricing")).toEqual({ kind: "notfound" });
    expect(parseRoute("/gallery/extra")).toEqual({ kind: "notfound" });
  });
});
