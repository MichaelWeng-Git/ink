import LegalLayout, { LegalSection } from "@/components/legal/LegalLayout";

export const metadata = {
  title: "About · Ink",
  description: "What Ink is, and why it exists.",
};

export default function AboutPage() {
  return (
    <LegalLayout eyebrow="About" title="What Ink is, and why.">
      <LegalSection title="What it is">
        <p>
          Ink is a small, quiet place to learn Mandarin. A nine-grade
          curriculum, real audio, real spaced repetition, an AI tutor,
          and a few playful games — arranged so you can learn six words
          today, close the app, and come back tomorrow without guilt.
        </p>
      </LegalSection>

      <LegalSection title="Why it exists">
        <p>
          Most language apps borrow their playbook from games:
          compulsion loops, daily-streak shame, gem economies, owls that
          scream at you. Some of that is fun. Most of it is friction
          dressed up as fun.
        </p>
        <p>
          We wanted an app that respects how learning actually works —
          intervals, attention, calm — and treats you like an adult who
          wants to learn, not a customer whose attention must be
          captured.
        </p>
      </LegalSection>

      <LegalSection title="What it does">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>HSK 1-9 lesson tree with vocab, pinyin, and writing.</li>
          <li>Mò Mò — your voice-chat tutor (Whisper + Claude + OpenAI TTS).</li>
          <li>Lens — point your camera at anything to learn the word.</li>
          <li>Mistake bank with brush-style trace practice.</li>
          <li>Multiplayer rooms — duel a friend or your whole class.</li>
          <li>Spaced-repetition review queue.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Made by">
        <p>
          Built by a small team that loves both ink and Chinese. The
          mascot Mò Mò (墨墨, &quot;ink ink&quot;) is the brand. The
          whole thing is designed to read like a calligrapher&apos;s
          notebook — paper, fountain ink, a single mascot.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Bugs, ideas, kind words, complaints — write to
          <span className="font-mono"> hello @ inklearn.app </span>
          (replace the spaces). Real humans answer.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
