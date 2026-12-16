"use client";

import { useUser } from "../context/UserContext";
import { findMemberBySlug } from "../data/team";
import TaskTablePage from "./TaskTablePage";

export default function MemberTaskView({
  slug,
  mode,
}: {
  slug: string;
  mode: "request" | "rutin";
}) {
  const { users } = useUser();
  const member =
    users.find((u) => u.slug === slug) ?? findMemberBySlug(slug);

  const name = member?.name ?? slug;
  const role = member?.role ?? "Staf";

  if (mode === "rutin") {
    return (
      <TaskTablePage
        badgeLabel={`${role} • ${name}`}
        title={`Tugas Rutin — ${name}`}
        subtitle={`Daftar tugas rutin untuk ${name} (${role}).`}
        defaultRequester="Other"
        mode="rutin"
        memberSlug={slug}
        initialRows={[]}
      />
    );
  }

  return (
    <TaskTablePage
      badgeLabel={`${role} • ${name}`}
      title={`Tugas Request — ${name}`}
      subtitle={`Daftar permintaan tugas khusus untuk ${name} (${role}).`}
      defaultRequester="Akrimni"
      mode="request"
      memberSlug={slug}
      initialRows={[]}
    />
  );
}
