"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { TaskRow } from "../components/TaskTablePage";
import { ALL_MEMBERS, type TeamMember } from "../data/team";
import {
  getLocalSnapshot,
  getServerSnapshotNull,
  parseLocalJson,
  subscribeLocalStore,
  writeLocalStore,
} from "../lib/localStore";

type PersonTasks = {
  request: TaskRow[];
  rutin: TaskRow[];
};

type TaskStoreMap = Record<string, PersonTasks>;

export interface DeployLog {
  id: number;
  taskTitle: string;
  taskType: "request" | "rutin";
  fromName: string;
  fromRole: string;
  toName: string;
  toRole: string;
  deployedByName: string;
  deployedByRole: string;
  deployedAt: string;
}

function buildInitialTasksForMember(member: TeamMember, idx: number): PersonTasks {
  const baseId = (idx + 1) * 100;
  return {
    request: [
      {
        id: baseId + 1,
        status: "Open",
        namaTugas: `Review & tindak lanjut request untuk ${member.name}`,
        sifatPekerjaan: "Penting + Mendesak",
        requester: "Akrimni",
        requestedDate: "2026-12-16",
        deadlineDate: "2026-12-18",
        workTimeMinutes: 45,
        actualAchievedDate: "",
      },
    ],
    rutin: [
      {
        id: baseId + 50,
        status: "Open",
        namaTugas: `Tugas rutin harian ${member.name} (${member.role})`,
        sifatPekerjaan: "Penting + Tidak Mendesak",
        requester: "Other",
        requestedDate: "Setiap Hari • 08:00",
        deadlineDate: "",
        workTimeMinutes: 0,
        actualAchievedDate: "",
      },
    ],
  };
}

function createInitialStore(): TaskStoreMap {
  const store: TaskStoreMap = {};
  ALL_MEMBERS.forEach((member, idx) => {
    store[member.slug] = buildInitialTasksForMember(member, idx);
  });
  return store;
}

const initialStore: TaskStoreMap = createInitialStore();

const initialDeployLogs: DeployLog[] = [
  {
    id: 1,
    taskTitle: "Pengecekan stok barang gudang",
    taskType: "request",
    fromName: "Talahudin",
    fromRole: "Supervisor",
    toName: "Angga",
    toRole: "Staf",
    deployedByName: "Talahudin",
    deployedByRole: "Supervisor",
    deployedAt: "16 Des 2026 • 10:30",
  },
];

const TASKS_KEY = "qa_tasks_v1";
const DEPLOY_LOGS_KEY = "qa_deploy_logs_v1";

function getTasksSnapshot() {
  return getLocalSnapshot(TASKS_KEY);
}

function getDeployLogsSnapshot() {
  return getLocalSnapshot(DEPLOY_LOGS_KEY);
}

interface TaskStoreContextValue {
  getTasks: (slug: string, type: "request" | "rutin") => TaskRow[];
  setTasks: (
    slug: string,
    type: "request" | "rutin",
    updater: (prev: TaskRow[]) => TaskRow[]
  ) => void;
  deployLogs: DeployLog[];
  deployTask: (params: {
    taskId: number;
    type: "request" | "rutin";
    fromSlug: string;
    fromName: string;
    fromRole: string;
    toSlug: string;
    toName: string;
    toRole: string;
    deployedByName: string;
    deployedByRole: string;
  }) => void;
}

const TaskStoreContext = createContext<TaskStoreContextValue | null>(null);

export function TaskStoreProvider({ children }: { children: ReactNode }) {
  const storeRaw = useSyncExternalStore(
    subscribeLocalStore,
    getTasksSnapshot,
    getServerSnapshotNull
  );
  const logsRaw = useSyncExternalStore(
    subscribeLocalStore,
    getDeployLogsSnapshot,
    getServerSnapshotNull
  );

  const store = parseLocalJson<TaskStoreMap>(storeRaw, initialStore);
  const deployLogs = parseLocalJson<DeployLog[]>(logsRaw, initialDeployLogs);

  const getTasks = (slug: string, type: "request" | "rutin"): TaskRow[] => {
    return store[slug]?.[type] ?? [];
  };

  const setTasks = (
    slug: string,
    type: "request" | "rutin",
    updater: (prev: TaskRow[]) => TaskRow[]
  ) => {
    const current = store[slug] ?? { request: [], rutin: [] };
    const nextStore: TaskStoreMap = {
      ...store,
      [slug]: {
        ...current,
        [type]: updater(current[type]),
      },
    };
    writeLocalStore(TASKS_KEY, nextStore);
  };

  const deployTask: TaskStoreContextValue["deployTask"] = ({
    taskId,
    type,
    fromSlug,
    fromName,
    fromRole,
    toSlug,
    toName,
    toRole,
    deployedByName,
    deployedByRole,
  }) => {
    const sourceList = store[fromSlug]?.[type] ?? [];
    const taskToMove = sourceList.find((t) => t.id === taskId);
    if (!taskToMove || fromSlug === toSlug) return;

    const fromData = store[fromSlug] ?? { request: [], rutin: [] };
    const toData = store[toSlug] ?? { request: [], rutin: [] };

    const nextStore: TaskStoreMap = {
      ...store,
      [fromSlug]: {
        ...fromData,
        [type]: fromData[type].filter((t) => t.id !== taskId),
      },
      [toSlug]: {
        ...toData,
        [type]: [{ ...taskToMove, id: Date.now() }, ...toData[type]],
      },
    };
    writeLocalStore(TASKS_KEY, nextStore);

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const nextLogs: DeployLog[] = [
      {
        id: Date.now(),
        taskTitle: taskToMove.namaTugas,
        taskType: type,
        fromName,
        fromRole,
        toName,
        toRole,
        deployedByName,
        deployedByRole,
        deployedAt: `Hari ini • ${timeStr}`,
      },
      ...deployLogs,
    ];
    writeLocalStore(DEPLOY_LOGS_KEY, nextLogs);
  };

  return (
    <TaskStoreContext.Provider
      value={{ getTasks, setTasks, deployLogs, deployTask }}
    >
      {children}
    </TaskStoreContext.Provider>
  );
}

export function useTaskStore() {
  const ctx = useContext(TaskStoreContext);
  if (!ctx) {
    throw new Error("useTaskStore must be used inside TaskStoreProvider");
  }
  return ctx;
}
