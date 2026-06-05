import Link from "next/link";
import LegalLayout, { LegalSection } from "@/components/legal/LegalLayout";

export const metadata = {
  title: "Privacy · Ink",
  description: "What Ink keeps about you. Plain language.",
};

const LAST_UPDATED = "2026-06-03";

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Privacy"
      title="What Ink keeps about you."
      lastUpdated={LAST_UPDATED}
    >
      <LegalSection title="What we collect">
        <p>
          <strong>If you don&apos;t sign in:</strong> your progress lives
          only in <code>localStorage</code> on this device. We literally
          can&apos;t see it. Mistake bank, lesson progress, Lens
          captures, and Mò Mò chat history all stay local.
        </p>
        <p>
          <strong>If you sign in</strong> (Google or email + password),
          we store:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Your email address (to identify your account).</li>
          <li>Your lesson + placement progress (so it syncs across devices).</li>
          <li>A small list of &quot;memories&quot; Mò Mò extracts when you share something memorable (your name, pets, etc.). You can clear these anytime.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What we don't collect">
        <p>
          No ad identifiers. No third-party analytics. No microphone or
          camera access without an explicit tap. We don&apos;t sell
          anything to anyone.
        </p>
      </LegalSection>

      <LegalSection title="Where it lives">
        <p>
          Your synced data sits in Supabase (Postgres in Singapore). API
          calls to OpenAI (Whisper, TTS, Vision) and Anthropic (Mò Mò
          chat) are routed through our server. We don&apos;t share your
          email with those providers — only the content needed for the
          feature (a sentence to translate, a photo to identify, etc.).
        </p>
      </LegalSection>

      <LegalSection title="AI data handling">
        <p>
          OpenAI and Anthropic have committed not to train models on
          API-tier data. Voice recordings, photos, and chat content sent
          for processing are deleted on their end per their retention
          policy (30 days at most). We don&apos;t archive them either.
        </p>
      </LegalSection>

      <LegalSection title="Cookies & local storage">
        <p>
          We use a single auth cookie (so Supabase knows you&apos;re
          signed in) and <code>localStorage</code> for preferences,
          streak, progress cache, and Lens history. No tracking cookies.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          You can export every byte we have via Settings → Data → Export
          JSON. You can delete your account from Settings → Danger zone
          — this purges everything we store about you. If you live
          somewhere with stricter rules (EEA, UK, California),
          you&apos;ve got the rights those laws give you and we honor
          them.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          Ink is not directed at children under 13. If you believe a
          child has signed up, write to us and we&apos;ll remove the
          account.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If anything material changes, we update the date at the top
          and surface a notice inside the app. We won&apos;t quietly
          shift the rules.
        </p>
      </LegalSection>

      <LegalSection title="Reach us">
        <p>
          For anything privacy-related, contact info is on the{" "}
          <Link
            href="/about"
            className="underline underline-offset-2 font-semibold"
          >
            About page
          </Link>
          . Real humans respond.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
