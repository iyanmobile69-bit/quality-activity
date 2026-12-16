import { Suspense } from "react";
import MemberTaskView from "../../../components/MemberTaskView";
import { ALL_MEMBERS } from "../../../data/team";

export function generateStaticParams() {
  return ALL_MEMBERS.map((member) => ({ slug: member.slug }));
}

async function MemberTugasRequestContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MemberTaskView slug={slug} mode="request" />;
}

export default function MemberTugasRequestPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-12 text-sm text-zinc-400">
          Memuat tugas request...
        </div>
      }
    >
      <MemberTugasRequestContent params={params} />
    </Suspense>
  );
}
