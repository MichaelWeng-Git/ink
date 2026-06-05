import BackButton from "@/components/ui/BackButton";
import ChatBox from "@/components/ChatBox";

export const metadata = {
  title: "Chat · Ink",
  description:
    "Practice Mandarin with an AI tutor. Bring your own Anthropic API key.",
};

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/momo" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
        AI TUTOR
      </div>
      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
        Practice with a patient partner.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-8">
        Pick your level. The tutor replies in Chinese with pinyin and a short
        English gloss, never above your level. Bring your own Anthropic API
        key — it stays in your browser.
      </p>
      <ChatBox />
    </div>
  );
}
