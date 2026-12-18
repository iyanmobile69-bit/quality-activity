import { NextResponse } from "next/server";

export type SyncResource =
  | "users"
  | "tasks"
  | "feed"
  | "chat"
  | "notifications"
  | "calendar";

interface SyncVersionState {
  bootId: string;
  counters: Record<SyncResource, number>;
}

declare global {
  var __qaSyncVersionState: SyncVersionState | undefined;
}

function getState(): SyncVersionState {
  if (!globalThis.__qaSyncVersionState) {
    globalThis.__qaSyncVersionState = {
      bootId: Date.now().toString(36),
      counters: {
        users: 1,
        tasks: 1,
        feed: 1,
        chat: 1,
        notifications: 1,
        calendar: 1,
      },
    };
  }
  return globalThis.__qaSyncVersionState;
}

export function getResourceEtag(
  resource: SyncResource,
  scope?: string
): string {
  const state = getState();
  const suffix = scope ? `-${scope}` : "";
  return `"qa-${state.bootId}-${resource}${suffix}-v${state.counters[resource]}"`;
}

export function bumpSyncVersion(resource: SyncResource): void {
  const state = getState();
  state.counters[resource] += 1;
}

export function notModifiedIfMatches(
  req: Request,
  etag: string
): NextResponse | null {
  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "no-cache",
      },
    });
  }
  return null;
}

export function jsonWithEtag(data: unknown, etag: string): NextResponse {
  return NextResponse.json(data, {
    headers: {
      ETag: etag,
      "Cache-Control": "no-cache",
    },
  });
}
