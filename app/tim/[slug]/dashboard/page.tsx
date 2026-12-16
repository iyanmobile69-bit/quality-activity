import { Suspense } from "react";
import MemberDashboard from "../../../components/MemberDashboard";
import { ALL_MEMBERS } from "../../../data/team";

export function generateStaticParams() {
  return ALL_MEMBERS.map((member) => ({ slug: member.slug }));
}

async function MemberDashboardContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MemberDashboard slug={slug} />;
}

export default function MemberDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-zinc-400">
          Memuat dashboard...
        </div>
      }
    >
      <MemberDashboardContent params={params} />
    </Suspense>
  );
}
