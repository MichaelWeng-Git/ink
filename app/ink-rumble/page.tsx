import type { Metadata } from "next";
import InkRumble from "@/components/InkRumble";

export const metadata: Metadata = {
  title: "Ink Rumble · Ink",
  description:
    "Five foes. One brush. Build sentences to do damage — better grammar, richer vocab, longer chains.",
};

export default function InkRumblePage() {
  return <InkRumble />;
}
