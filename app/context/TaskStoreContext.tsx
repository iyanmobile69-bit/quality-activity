"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { TaskRow } from "../components/TaskTablePage";
import { useUser } from "./UserContext";

type PersonTasks = {
  request: TaskRow[];
  rutin: TaskRow[];
};

type TaskStoreMap = Record<string, PersonTasks>;

export interface DeployLog {
  id: number;
  taskId?: number | null;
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
  const { currentUser } = useUser();
  const [store, setStore] = useState<TaskStoreMap>({});
  const [deployLogs, setDeployLogs] = useState<DeployLog[]>([]);

  useEffect(() => {
    let active = true;
    let lastStoreJson = "";
    let lastLogsJson = "";

    const syncTasks = () => {
      fetch("/api/tasks", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (data.store) {
            const nextStoreJson = JSON.stringify(data.store);
            if (nextStoreJson !== lastStoreJson) {
              lastStoreJson = nextStoreJson;
              setStore(data.store);
            }
          }
          if (data.deployLogs) {
            const nextLogsJson = JSON.stringify(data.deployLogs);
            if (nextLogsJson !== lastLogsJson) {
              lastLogsJson = nextLogsJson;
              setDeployLogs(data.deployLogs);
            }
          }
        })
        .catch(() => {});
    };

    syncTasks();
    const timer = setInterval(syncTasks, 3000);
    window.addEventListener("focus", syncTasks);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", syncTasks);
    };
  }, []);

  const getTasks = (slug: string, type: "request" | "rutin"): TaskRow[] => {
    return store[slug]?.[type] ?? [];
  };

  const setTasks = (
    slug: string,
    type: "request" | "rutin",
    updater: (prev: TaskRow[]) => TaskRow[]
  ) => {
    const prevList = store[slug]?.[type] ?? [];
    const nextList = updater(prevList);

    // Update UI optimistically
    setStore((prev) => {
      const current = prev[slug] ?? { request: [], rutin: [] };
      return {
        ...prev,
        [slug]: {
          ...current,
          [type]: nextList,
        },
      };
    });

    // Sync diff to MySQL
    const prevIds = new Set(prevList.map((t) => t.id));
    const nextIds = new Set(nextList.map((t) => t.id));

    // Added tasks
    for (const row of nextList) {
      if (!prevIds.has(row.id)) {
        const tempId = row.id;
        fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memberSlug: slug,
            type,
            actorSlug: currentUser?.slug ?? "",
            actorName: currentUser?.name ?? "",
            actorRole: currentUser?.role ?? "",
            ...row,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.id) {
              setStore((prev) => {
                const cur = prev[slug] ?? { request: [], rutin: [] };
                return {
                  ...prev,
                  [slug]: {
                    ...cur,
                    [type]: cur[type].map((item) =>
                      item.id === tempId ? { ...item, id: data.id } : item
                    ),
                  },
                };
              });
            }
          })
          .catch(() => {});
      } else {
        const oldRow = prevList.find((t) => t.id === row.id);
        if (oldRow && JSON.stringify(oldRow) !== JSON.stringify(row)) {
          fetch("/api/tasks", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(row),
          }).catch(() => {});
        }
      }
    }

    // Deleted tasks
    for (const oldRow of prevList) {
      if (!nextIds.has(oldRow.id)) {
        fetch(`/api/tasks?id=${oldRow.id}`, { method: "DELETE" }).catch(
          () => {}
        );
      }
    }

    // Optimistically remove deploy logs if a task is Closed or deleted
    const closedOrDeletedIds = new Set<number>([
      ...nextList.filter((t) => t.status === "Closed").map((t) => t.id),
      ...prevList.filter((t) => !nextIds.has(t.id)).map((t) => t.id),
    ]);
    if (closedOrDeletedIds.size > 0) {
      setDeployLogs((prev) =>
        prev.filter((log) => !log.taskId || !closedOrDeletedIds.has(log.taskId))
      );
    }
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

    setStore((prev) => {
      const fromData = prev[fromSlug] ?? { request: [], rutin: [] };
      const toData = prev[toSlug] ?? { request: [], rutin: [] };
      return {
        ...prev,
        [fromSlug]: {
          ...fromData,
          [type]: fromData[type].filter((t) => t.id !== taskId),
        },
        [toSlug]: {
          ...toData,
          [type]: [taskToMove, ...toData[type]],
        },
      };
    });

    fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "deploy",
        taskId,
        taskTitle: taskToMove.namaTugas,
        type,
        fromSlug,
        fromName,
        fromRole,
        toSlug,
        toName,
        toRole,
        deployedByName,
        deployedByRole,
        actorSlug: currentUser?.slug ?? "",
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.log) {
          setDeployLogs((prev) => [data.log, ...prev]);
        }
      })
      .catch(() => {});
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
