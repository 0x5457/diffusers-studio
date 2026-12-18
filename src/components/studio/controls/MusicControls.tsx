import { useRef } from "react";
import { AudioLines, Eraser, Music2, PenLine, Wand2 } from "lucide-react";
import { getModel, placementLabel } from "../../../engine/catalog";
import { KEY_SCALES, SECTION_TAGS, SONG_PRESETS, TIME_SIGNATURES, VOCAL_LANGUAGES, type SongPreset } from "../../../lib/prompts";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Segmented } from "../../ui/toggle-group";
import { AdvancedSection, Callout, ControlSection, FieldRow, ModelSwapHint, PlacementControl, PromptField, SeedControl, SelectField, SliderField, StepsControl, SwitchRow } from "./shared";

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
          hint="Describe genre, instruments, vocal type and mood — the producer's brief."
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-5">Starters</span>
          {SONG_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="inline-flex h-[26px] items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-[11.5px] text-fg-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg"
            >
              <Music2 className="size-3 text-fg-4" /> {preset.label}
            </button>
          ))}
        </div>
      </ControlSection>

      <ControlSection title="Lyrics" aside={<span className="font-mono text-[11px] tabular-nums text-fg-4">{form.lyrics.length} chars</span>}>
        <textarea
          ref={lyricsRef}
          value={form.lyrics}
          onChange={(event) => patch({ lyrics: event.target.value })}
          rows={10}
          spellCheck={false}
          placeholder={"[Verse]\nPaper lanterns on the wire\nSwinging low above the street\n\n[Chorus]\nLight them up and let them glow"}
          className="field min-h-[232px] resize-y text-[12.5px] leading-relaxed"
          aria-label="Lyrics"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-5">
            <PenLine className="size-3" /> Insert
          </span>
          {SECTION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => insertTag(tag)}
              className="h-[26px] rounded-md border border-line bg-surface px-2 font-mono text-[10.5px] text-fg-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg"
            >
              {tag}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => applyPreset(SONG_PRESETS[0]!)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium text-fg-3 transition-colors hover:bg-white/[0.05] hover:text-fg"
          >
            <Wand2 className="size-3.5" /> Fill in “Paper lanterns”
          </button>
          {form.lyrics && (
            <button type="button" onClick={() => patch({ lyrics: "" })} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] text-fg-4 transition-colors hover:bg-white/[0.05] hover:text-fg-2">
              <Eraser className="size-3.5" /> Clear
            </button>
          )}
        </div>
        <p className="text-[11.5px] leading-relaxed text-fg-4">
          {instrumental ? "No lyrics — ACE-Step will generate an instrumental ([Instrumental])." : "Tags such as [Verse] and [Chorus] structure the song. Each line is sung roughly in order."}
        </p>
      </ControlSection>

      <ControlSection title="Arrangement">
        <SliderField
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

        <div className="space-y-3 rounded-lg border border-line bg-surface/60 p-3">
          <SwitchRow
            checked={form.autoBpm}
            onChange={(autoBpm) => patch({ autoBpm })}
            label="Auto tempo"
            description={form.autoBpm ? "Let the model pick a tempo that suits the style." : "Steer the groove with an explicit BPM."}
          />
          {!form.autoBpm && <SliderField label="Tempo" min={50} max={180} step={1} value={form.bpm} onChange={(bpm) => patch({ bpm })} format={(v) => `${v} BPM`} />}
        </div>

        <SelectField
          label="Key"
          value={form.keyscale || "auto"}
          onChange={(value) => patch({ keyscale: value === "auto" ? "" : value })}
          options={[{ value: "auto", label: "Auto — let the model decide" }, ...KEY_SCALES.map((key) => ({ value: key, label: key }))]}
        />

        <FieldRow label="Meter">
          <Segmented
            fill
            size="sm"
            ariaLabel="Time signature"
            value={form.timesignature}
            onChange={(timesignature) => patch({ timesignature })}
            options={TIME_SIGNATURES.map((t) => ({ value: t.value, label: t.label.split(" · ")[0]!, title: t.label }))}
          />
        </FieldRow>

        <SelectField
          label="Vocals"
          value={form.language}
          onChange={(language) => patch({ language })}
          options={VOCAL_LANGUAGES.map((lang) => ({ value: lang.code, label: lang.label }))}
        />
      </ControlSection>

      <ControlSection title="Sampling">
        <StepsControl model={model} useLora={false} value={form.steps} onChange={(steps) => patch({ steps })} />
        <SeedControl task="music" />
      </ControlSection>

      <AdvancedSection description={`48 kHz stereo · shift ${form.shift.toFixed(1)} · ${placementLabel(form.placement).split(" · ")[0]}`}>
        <SliderField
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
        <Callout>
          New here? Pick a <strong className="font-medium text-fg-2">song starter</strong> above — it fills the style, lyrics and tempo for you.
        </Callout>
      )}
    </>
  );
}
