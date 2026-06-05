import type { Metadata } from "next";
import MemeFeed from "@/components/MemeFeed";

export const metadata: Metadata = {
  title: "Chinese Memes · 中文梗 · Ink",
};

export default function ChineseMemesPage() {
  // TikTok-style vertical-scroll feed. User's call: "我们可以导入一些
  // 视频，让用户刷". Brain-melt 0-cost meme learning by binge-scrolling
  // instead of multiple-choice questions.
  return <MemeFeed />;
}
