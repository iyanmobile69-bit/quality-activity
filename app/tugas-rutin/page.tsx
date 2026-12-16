import TaskTablePage, { type TaskRow } from "../components/TaskTablePage";

const initialRoutineRows: TaskRow[] = [
  {
    id: 1,
    status: "Open",
    namaTugas: "Rapikan dokumentasi dan struktur komponen",
    sifatPekerjaan: "Penting + Tidak Mendesak",
    requester: "Other",
    requestedDate: "Setiap Hari • 08:00",
    deadlineDate: "",
    workTimeMinutes: 0,
    actualAchievedDate: "",
  },
  {
    id: 2,
    status: "Closed",
    namaTugas: "Cek & backup laporan harian",
    sifatPekerjaan: "Tidak Penting + Tidak Mendesak",
    requester: "Other",
    requestedDate: "Setiap Jumat • 17:00",
    deadlineDate: "",
    workTimeMinutes: 0,
    actualAchievedDate: "",
  },
];

export default function TugasRutinPage() {
  return (
    <TaskTablePage
      badgeLabel="Tugas Rutin"
      title="Tabel Tugas Rutin"
      subtitle="Catat tugas rutin beserta status, sifat pekerjaan, requester, dan waktu pekerjaannya."
      defaultRequester="Other"
      mode="rutin"
      initialRows={initialRoutineRows}
    />
  );
}
