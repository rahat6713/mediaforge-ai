import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ChevronDown,
  ImagePlus,
  Mic,
  Settings,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../../components/ui/Button";

export function PromptComposer() {
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("MediaForge Local");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [settings, setSettings] = useState({
    mediaType: "Video",
    aspectRatio: "16:9",
    duration: "10 seconds",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  function chooseFile(file: File | undefined) {
    if (!file) return;
    setAttachment(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMessage("File selected locally. It has not been uploaded or sent anywhere.");
  }

  function updatePrompt(value: string) {
    setPrompt(value.slice(0, 500));
    const textarea = promptRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 176)}px`;
      textarea.style.overflowY = textarea.scrollHeight > 176 ? "auto" : "hidden";
    }
    setMessage("");
  }

  function updateSetting(name: keyof typeof settings, value: string) {
    setSettings((current) => ({ ...current, [name]: value }));
  }

  return (
    <section className="prompt-composer mt-2 p-2.5 sm:p-3">
      <label htmlFor="prompt" className="sr-only">
        Creation prompt
      </label>
      <div className="relative">
        <Sparkles
          className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-violet-300/70"
          aria-hidden="true"
        />
        <textarea
          ref={promptRef}
          id="prompt"
          value={prompt}
          onChange={(event) => updatePrompt(event.target.value)}
          rows={1}
          maxLength={500}
          aria-describedby="prompt-help"
          className="prompt-composer__textarea min-h-[56px] max-h-44 w-full px-3 py-3 pr-9 text-sm text-foreground placeholder:text-[#99A0B8] sm:min-h-[60px] sm:px-4 sm:text-base"
          placeholder="Describe what you want to create..."
        />
      </div>
      <p id="prompt-help" className="sr-only">
        Up to 500 characters. Generation is not connected.
      </p>

      {attachment && (
        <div className="mx-1 mb-2 flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-background/70 px-3 py-2 text-xs text-muted sm:mx-2">
          <span className="min-w-0 truncate">
            <ImagePlus className="mr-2 inline h-3.5 w-3.5" aria-hidden="true" />
            {attachment.name} · {Math.max(1, Math.round(attachment.size / 1024))} KB
          </span>
          <button
            type="button"
            onClick={() => {
              setAttachment(null);
              setMessage("Selected file removed.");
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
            aria-label="Remove selected file"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          className="sr-only"
          accept="image/*,audio/*,video/*"
          onChange={(event) => chooseFile(event.target.files?.[0])}
          tabIndex={-1}
          aria-hidden="true"
        />
        <Button
          variant="secondary"
          size="md"
          className="h-11 px-3 text-xs sm:text-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-4 w-4" aria-hidden="true" /> Upload
        </Button>

        <label className="relative">
          <span className="sr-only">AI model preset</span>
          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            aria-describedby="model-help"
            className="h-11 appearance-none rounded-xl border border-border bg-interactive pl-3 pr-9 text-xs text-foreground sm:text-sm"
          >
            <option>MediaForge Local</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </label>
        <span id="model-help" className="sr-only">
          This is a local interface preset. No AI model is connected.
        </span>

        <Dialog.Root>
          <Dialog.Trigger asChild>
            <Button variant="secondary" size="md" className="h-11 px-3 text-xs sm:text-sm">
              <Settings className="h-4 w-4" aria-hidden="true" /> Settings
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-2xl border border-violet-400/25 bg-[#111429] p-5 shadow-2xl">
              <Dialog.Title className="text-lg font-bold">Generation settings</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted">
                These display preferences are saved only in this page. No generation service is
                connected.
              </Dialog.Description>
              <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm">
                  Media type
                  <select
                    value={settings.mediaType}
                    onChange={(event) => updateSetting("mediaType", event.target.value)}
                    className="h-11 rounded-xl border border-border bg-background px-3"
                  >
                    <option>Video</option>
                    <option>Image</option>
                    <option>Audio</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  Aspect ratio
                  <select
                    value={settings.aspectRatio}
                    onChange={(event) => updateSetting("aspectRatio", event.target.value)}
                    className="h-11 rounded-xl border border-border bg-background px-3"
                  >
                    <option>16:9</option>
                    <option>1:1</option>
                    <option>9:16</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  Duration
                  <select
                    value={settings.duration}
                    onChange={(event) => updateSetting("duration", event.target.value)}
                    className="h-11 rounded-xl border border-border bg-background px-3"
                  >
                    <option>10 seconds</option>
                    <option>30 seconds</option>
                  </select>
                </label>
              </div>
              <Dialog.Close asChild>
                <Button
                  variant="primary"
                  className="mt-5 w-full"
                  onClick={() => setMessage("Display settings saved for this page session.")}
                >
                  Save settings
                </Button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="grid h-11 w-11 place-items-center rounded-xl border border-border text-muted transition hover:border-cyan-300/40 hover:text-cyan-300"
          aria-label="Attach a local media file"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-xl border border-border text-muted opacity-50"
          aria-label="Voice input unavailable"
          aria-describedby="voice-help"
          title="Voice input is not available yet"
          disabled
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
        </button>
        <span id="voice-help" className="sr-only">
          Voice input is not available yet.
        </span>

        <Button
          variant="primary"
          size="md"
          className="ml-auto h-11 px-4 text-sm shadow-[0_0_16px_rgba(168,85,247,.16)] transition hover:-translate-y-px hover:shadow-[0_0_22px_rgba(168,85,247,.3)] disabled:cursor-not-allowed disabled:border-violet-300/20 disabled:from-violet-800/70 disabled:to-fuchsia-800/70 disabled:text-white/75 disabled:opacity-100 disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:shadow-none"
          disabled={prompt.trim().length === 0}
          onClick={() => setMessage("Generation services are not connected yet.")}
        >
          Generate <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 rounded-lg border border-warning/20 bg-warning/5 px-3 py-2 text-sm text-[#FDE68A]"
        >
          {message}
        </p>
      )}
    </section>
  );
}
