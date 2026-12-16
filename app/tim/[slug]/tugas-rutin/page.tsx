import { notFound } from "next/navigation";
import { Suspense } from "react";
import TaskTablePage from "../../../components/TaskTablePage";
import { ALL_MEMBERS, findMemberBySlug } from "../../../data/team";

export function generateStaticParams() {
  return ALL_MEMBERS.map((member) => ({ slug: member.slug }));
}

async function MemberTugasRutinContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const member = findMemberBySlug(slug);
  if (!member) notFound();

  return (
    <TaskTablePage
      badgeLabel={`${member.role} • ${member.name}`}
      title={`Tugas Rutin — ${member.name}`}
      subtitle={`Daftar tugas rutin untuk ${member.name} (${member.role}).`}
      defaultRequester="Other"
      mode="rutin"
      memberSlug={member.slug}
      initialRows={[]}
    />
  );
}

export default function MemberTugasRutinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-12 text-sm text-zinc-400">
          Memuat tugas rutin...
        </div>
      }
    >
      <MemberTugasRutinContent params={params} />
    </Suspense>
  );
}
