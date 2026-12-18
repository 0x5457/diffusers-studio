import { useRef } from "react";
import { AudioLines, Eraser, Music2, PenLine, Sparkles, Wand2 } from "lucide-react";
import { getModel, placementLabel } from "../../../engine/catalog";
import { cn } from "../../../lib/cn";
import { KEY_SCALES, SECTION_TAGS, SONG_PRESETS, TIME_SIGNATURES, VOCAL_LANGUAGES, type SongPreset } from "../../../lib/prompts";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Segmented, Slider, Switch, inputClass, selectClass } from "../../ui/primitives";
import { AdvancedSection, Callout, ControlSection, ModelSwapHint, PlacementControl, PromptField, SeedControl, StepsControl } from "./shared";

export function MusicControls() {
  const forms = useFormsState();
  const form = forms.music;
  const model = getModel(forms.modelByTask.music);
  const patch = useStudioStore((s) => s.patchMusic);
  const lyricsRef = useRef<HTMLTextAreaElement>(null);
  const instrumental = form.lyrics.trim().length === 0;

  const applyPreset = (preset: SongPreset) => {
    patch({
      prompt: preset.style,
      lyrics: preset.lyrics,
      duration: preset.duration,
      autoBpm: false,
      bpm: preset.bpm,
      keyscale: preset.keyscale,
      timesignature: preset.timesignature,
      language: "en",
    });
  };

  const insertTag = (tag: string) => {
    const el = lyricsRef.current;
    const value = form.lyrics;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const lead = before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const trail = after.startsWith("\n") ? "" : "\n";
    const next = `${before}${lead}${tag}${trail}${after}`;
    patch({ lyrics: next });
    const caret = before.length + lead.length + tag.length + trail.length;
    requestAnimationFrame(() => {
      const node = lyricsRef.current;
      if (!node) return;
      node.focus();
      node.setSelectionRange(caret, caret);
    });
  };

  const surpriseStyle = () => {
    const preset = SONG_PRESETS[Math.floor(Math.random() * SONG_PRESETS.length)]!;
    patch({ prompt: preset.style });
  };

  return (
    <>
      <ControlSection title="Style prompt">
        <PromptField
          value={form.prompt}
          onChange={(prompt) => patch({ prompt })}
          onDice={surpriseStyle}
          rows={3}
          placeholder="Dreamy synthwave, analog arpeggios, gated drums, airy female vocals, neon night-drive energy…"
          hint="Describe genre, instruments, vocal type and mood. This is the producer's brief — it does not need to be a sentence."
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-medium text-mist-500">Song starters</span>
          {SONG_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-mist-300 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent-from)_45%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent-from)_12%,transparent)] hover:text-white"
            >
              <Music2 className="size-3" /> {preset.label}
            </button>
          ))}
        </div>
      </ControlSection>

      <ControlSection title="Lyrics" aside={<span className="font-mono text-[11px] tabular-nums text-mist-500">{form.lyrics.length} chars</span>}>
        <textarea
          ref={lyricsRef}
          value={form.lyrics}
          onChange={(event) => patch({ lyrics: event.target.value })}
          rows={10}
          spellCheck={false}
          placeholder={"[Verse]\nPaper lanterns on the wire\nSwinging low above the street\n\n[Chorus]\nLight them up and let them glow"}
          className={cn(inputClass, "min-h-[236px] resize-y font-sans text-[13px] leading-relaxed")}
          aria-label="Lyrics"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 flex items-center gap-1 text-[11px] font-medium text-mist-500">
            <PenLine className="size-3" /> Insert
          </span>
          {SECTION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => insertTag(tag)}
              className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-mist-300 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
            >
              {tag}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset(SONG_PRESETS[0]!)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-mist-300 transition hover:bg-white/[0.06] hover:text-white"
          >
            <Wand2 className="size-3.5" /> Fill in “Paper lanterns”
          </button>
          {form.lyrics && (
            <button type="button" onClick={() => patch({ lyrics: "" })} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] text-mist-500 transition hover:bg-white/[0.06] hover:text-mist-100">
              <Eraser className="size-3.5" /> Clear
            </button>
          )}
        </div>
        <p className="text-xs leading-relaxed text-mist-400">
          {instrumental
            ? "No lyrics — ACE-Step will generate an instrumental ([Instrumental])."
            : "Tags such as [Verse] and [Chorus] structure the song. Each line is sung roughly in order."}
        </p>
      </ControlSection>

      <ControlSection title="Arrangement">
        <Slider
          label="Length"
          min={15}
          max={180}
          step={5}
          value={form.duration}
          onChange={(duration) => patch({ duration })}
          format={(v) => `${v} s`}
          ticks={[
            { value: 15, label: "15 s" },
            { value: 60, label: "60 s" },
            { value: 120, label: "120 s" },
            { value: 180, label: "180 s" },
          ]}
          hint="Longer songs take proportionally longer to sample and decode."
        />

        <div className="space-y-3 rounded-xl border border-white/[0.07] bg-black/20 p-3">
          <Switch checked={form.autoBpm} onChange={(autoBpm) => patch({ autoBpm })} label="Auto tempo" description={form.autoBpm ? "Let the model pick a tempo that suits the style." : "Steer the groove with an explicit BPM."} />
          {!form.autoBpm && (
            <Slider label="Tempo" min={50} max={180} step={1} value={form.bpm} onChange={(bpm) => patch({ bpm })} format={(v) => `${v} BPM`} />
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2 space-y-1.5">
            <label htmlFor="music-key" className="text-[13px] font-medium text-mist-200">
              Key
            </label>
            <select id="music-key" className={selectClass} value={form.keyscale} onChange={(event) => patch({ keyscale: event.target.value })}>
              <option value="" className="bg-ink-900">
                Auto — let the model decide
              </option>
              {KEY_SCALES.map((key) => (
                <option key={key} value={key} className="bg-ink-900">
                  {key}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-mist-200">Meter</span>
            <Segmented
              fill
              size="sm"
              ariaLabel="Time signature"
              value={form.timesignature}
              onChange={(timesignature) => patch({ timesignature })}
              options={TIME_SIGNATURES.map((t) => ({ value: t.value, label: t.label.split(" · ")[0]!, title: t.label }))}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="music-language" className="text-[13px] font-medium text-mist-200">
              Vocals
            </label>
            <select id="music-language" className={selectClass} value={form.language} onChange={(event) => patch({ language: event.target.value })}>
              {VOCAL_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-ink-900">
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </ControlSection>

      <ControlSection title="Sampling">
        <StepsControl model={model} useLora={false} value={form.steps} onChange={(steps) => patch({ steps })} />
        <SeedControl task="music" />
      </ControlSection>

      <AdvancedSection description={`48 kHz stereo · shift ${form.shift.toFixed(1)} · Memory: ${placementLabel(form.placement).split(" · ")[0]}`}>
        <Slider
          label="Schedule shift"
          min={1}
          max={6}
          step={0.5}
          value={form.shift}
          onChange={(shift) => patch({ shift })}
          format={(v) => v.toFixed(1)}
          hint="Flow-matching shift: higher values spend more steps on coarse structure, lower values on fine detail. 3.0 is the checkpoint default."
        />
        <PlacementControl value={form.placement} onChange={(placement) => patch({ placement })} />
        <Callout icon={<AudioLines className="size-3.5" />}>
          ACE-Step 1.5 XL Turbo (10.8 GB): audio transformer, lyric/condition encoder, text encoder and Oobleck VAE. Output is 48 kHz stereo WAV.
        </Callout>
        <ModelSwapHint task="music" />
      </AdvancedSection>

      {form.prompt.length === 0 && (
        <Callout tone="info" icon={<Sparkles className="size-3.5" />}>
          New here? Pick a <strong className="font-semibold text-mist-100">song starter</strong> above — it fills the style, lyrics and tempo for you.
        </Callout>
      )}
    </>
  );
}
