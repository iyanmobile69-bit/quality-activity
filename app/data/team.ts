export interface TeamMember {
  slug: string;
  name: string;
  role: "Manager" | "Supervisor" | "Foreman" | "Staf" | "PKL";
}

export interface TeamGroup {
  role: TeamMember["role"];
  members: TeamMember[];
}

export const TEAM_GROUPS: TeamGroup[] = [
  {
    role: "Manager",
    members: [
      { slug: "akrimni", name: "Akrimni", role: "Manager" },
      { slug: "dendi", name: "Dendi", role: "Manager" },
    ],
  },
  {
    role: "Supervisor",
    members: [
      { slug: "talahudin", name: "Talahudin", role: "Supervisor" },
      { slug: "budi-s", name: "Budi S", role: "Supervisor" },
    ],
  },
  {
    role: "Foreman",
    members: [
      { slug: "taolif", name: "Taolif", role: "Foreman" },
      { slug: "edi-s", name: "Edi S", role: "Foreman" },
    ],
  },
  {
    role: "Staf",
    members: [
      { slug: "angga", name: "Angga", role: "Staf" },
      { slug: "raka", name: "Raka", role: "Staf" },
      { slug: "rendi", name: "Rendi", role: "Staf" },
      { slug: "arif", name: "Arif", role: "Staf" },
      { slug: "yosi-f", name: "Yosi f", role: "Staf" },
      { slug: "salam", name: "Salam", role: "Staf" },
      { slug: "kinkin", name: "Kinkin", role: "Staf" },
      { slug: "heri", name: "Heri", role: "Staf" },
    ],
  },
  {
    role: "PKL",
    members: [
      { slug: "hafid", name: "Hafid", role: "PKL" },
      { slug: "sasa", name: "Sasa", role: "PKL" },
    ],
  },
];

export const ALL_MEMBERS: TeamMember[] = TEAM_GROUPS.flatMap((g) => g.members);

export function findMemberBySlug(slug: string): TeamMember | undefined {
  return ALL_MEMBERS.find((m) => m.slug === slug);
}
