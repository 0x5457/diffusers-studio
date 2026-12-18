import { useMemo } from "react";
import type { FormsState } from "../engine/forms";
import { useStudioStore } from "./studio";

/** Selects the form slice of the studio store without subscribing to engine/progress state. */
export function useFormsState(): FormsState {
  const modelByTask = useStudioStore((s) => s.modelByTask);
  const image = useStudioStore((s) => s.image);
  const edit = useStudioStore((s) => s.edit);
  const upscale = useStudioStore((s) => s.upscale);
  const video = useStudioStore((s) => s.video);
  const music = useStudioStore((s) => s.music);
  const editImages = useStudioStore((s) => s.editImages);
  const upscaleImage = useStudioStore((s) => s.upscaleImage);
  const tokens = useStudioStore((s) => s.tokens);
  return useMemo(
    () => ({ modelByTask, image, edit, upscale, video, music, editImages, upscaleImage, tokens }),
    [modelByTask, image, edit, upscale, video, music, editImages, upscaleImage, tokens],
  );
}
