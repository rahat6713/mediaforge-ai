import { profileFixture } from "../../../config/navigation";
import { MediaShowcase } from "./MediaShowcase";
import { PromptComposer } from "./PromptComposer";

export function DashboardHero() {
  return (
    <section aria-labelledby="welcome-heading">
      <h1
        id="welcome-heading"
        className="text-[clamp(1.75rem,2.4vw,2rem)] font-bold leading-tight tracking-tight"
      >
        Welcome back, <span className="text-violet-400">{profileFixture.firstName}</span>
      </h1>
      <p className="mt-1 text-sm leading-5 text-[#C4C8DA]">
        Create, edit, and orchestrate stunning multimedia with AI.
      </p>

      <div className="relative mt-1">
        <div
          className="pointer-events-none absolute inset-x-[18%] top-8 h-28 bg-violet-500/10 blur-3xl"
          aria-hidden="true"
        />
        <MediaShowcase />
      </div>
      <PromptComposer />
    </section>
  );
}
