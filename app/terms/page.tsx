import Link from "next/link";
import LegalLayout, { LegalSection } from "@/components/legal/LegalLayout";

export const metadata = {
  title: "Terms & Conditions · Ink",
  description: "The ground rules for using Ink.",
};

const LAST_UPDATED = "2026-06-03";

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Terms & Conditions"
      title="The rules of the room."
      lastUpdated={LAST_UPDATED}
    >
      <LegalSection title="What Ink is">
        <p>
          Ink is a Chinese-learning app. We provide vocabulary lessons, an
          AI conversation pet called Mò Mò, voice transcription, photo
          identification (Lens), spaced-repetition review, multiplayer
          rooms, and writing practice. Nothing here is a substitute for a
          classroom — it&apos;s a habit, not a degree.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <p>
          You can use Ink without an account; your progress will live on
          this device only. Sign in with Google or email + password to
          sync across devices. You agree to provide accurate info and
          keep your credentials secure.
        </p>
        <p>You must be at least 13 years old to create an account.</p>
      </LegalSection>

      <LegalSection title="What you may do">
        <p>
          Use Ink for personal language learning. Copy short passages of
          generated content (Mò Mò replies, lesson sentences) for
          personal study notes. Take screenshots and share your progress
          with friends.
        </p>
      </LegalSection>

      <LegalSection title="What you may not do">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Abuse, harass, or impersonate anyone via Mò Mò chat or rooms.</li>
          <li>Scrape, mirror, or republish our curriculum content for commercial use.</li>
          <li>Submit photos that contain other people&apos;s faces, IDs, or anything you don&apos;t have the right to share.</li>
          <li>Reverse-engineer, decompile, or attempt to bypass any rate limits.</li>
          <li>Use Ink to generate content that is harmful, illegal, or violates third-party rights.</li>
        </ul>
      </LegalSection>

      <LegalSection title="AI features">
        <p>
          Mò Mò uses Anthropic Claude for chat, OpenAI Whisper for
          speech-to-text, and OpenAI gpt-4o-mini for image identification
          and text-to-speech. Replies are generated and can be wrong;
          treat Mò Mò as a friendly tutor that occasionally hallucinates.
        </p>
        <p>
          Conversations with Mò Mò are stored on your device. If you sign
          in, a few short &quot;memories&quot; (things you told Mò Mò
          about yourself) are stored on our servers so the assistant
          remembers you across sessions. You can clear them anytime from
          the History tab.
        </p>
      </LegalSection>

      <LegalSection title="Content and ownership">
        <p>
          You keep ownership of everything you write or photograph. By
          submitting it, you grant us a limited license to process it for
          the purpose of providing Ink&apos;s features (e.g., sending an
          audio recording to Whisper for transcription).
        </p>
        <p>
          Ink&apos;s lessons, code, brand, and curated content are owned
          by us or our licensors.
        </p>
      </LegalSection>

      <LegalSection title="Termination">
        <p>
          You can delete your account anytime from Settings → Danger
          zone. We can suspend accounts that violate these terms or that
          we reasonably suspect of abuse, fraud, or harm.
        </p>
      </LegalSection>

      <LegalSection title="Disclaimers">
        <p>
          Ink is provided &quot;as is.&quot; We try hard to make it
          accurate, fun, and stable, but we don&apos;t guarantee that it
          will be uninterrupted, error-free, or that the AI will always
          be correct.
        </p>
      </LegalSection>

      <LegalSection title="Limitation of liability">
        <p>
          To the maximum extent allowed by law, Ink and its makers are
          not liable for indirect, incidental, or consequential damages
          arising from your use of the app.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          We may update these terms as Ink grows. We&apos;ll bump the
          &quot;last updated&quot; date at the top. Major changes will
          get an in-app notice before they take effect.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions, complaints, kind words: see the{" "}
          <Link href="/about" className="underline underline-offset-2 font-semibold">
            About page
          </Link>{" "}
          for how to reach us. We answer real email from real humans.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
