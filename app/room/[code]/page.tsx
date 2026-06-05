import RoomFlow from "@/components/RoomFlow";

export const metadata = {
  title: "Multiplayer · Ink",
  description: "Race a friend or a class through a 60-second speed round.",
};

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14 fade-up">
      <RoomFlow code={code} />
    </div>
  );
}
