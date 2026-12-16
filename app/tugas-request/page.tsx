import TaskTablePage, { type TaskRow } from "../components/TaskTablePage";

const initialRequestRows: TaskRow[] = [
  {
    id: 1,
    status: "Open",
    namaTugas: "Update tampilan dashboard laporan",
    sifatPekerjaan: "Penting + Mendesak",
    requester: "Akrimni",
    requestedDate: "2026-12-16",
    deadlineDate: "2026-12-17",
    workTimeMinutes: 90,
    actualAchievedDate: "",
  },
  {
    id: 2,
    status: "Closed",
    namaTugas: "Perbaiki bug export PDF",
    sifatPekerjaan: "Penting + Tidak Mendesak",
    requester: "Angga",
    requestedDate: "2026-12-14",
    deadlineDate: "2026-12-16",
    workTimeMinutes: 45,
    actualAchievedDate: "2026-12-15",
  },
  {
    id: 3,
    status: "Open",
    namaTugas: "Tambahkan filter tanggal pada tabel",
    sifatPekerjaan: "Tidak Penting + Mendesak",
    requester: "Talahudin",
    requestedDate: "2026-12-16",
    deadlineDate: "2026-12-19",
    workTimeMinutes: 60,
    actualAchievedDate: "",
  },
];

export default function TugasRequestPage() {
  return (
    <TaskTablePage
      badgeLabel="Tugas Request"
      title="Tabel Tugas Request"
      subtitle="Kelola seluruh permintaan pekerjaan yang masuk beserta prioritas, deadline, dan waktu pengerjaannya."
      defaultRequester="Akrimni"
      initialRows={initialRequestRows}
    />
  );
}
