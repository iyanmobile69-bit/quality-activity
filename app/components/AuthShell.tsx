"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useUser } from "../context/UserContext";
import LoginPage from "../login/page";
import BackNavigationGuard from "./BackNavigationGuard";
import Sidebar from "./Sidebar";

export default function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { currentUser } = useUser();

  if (!currentUser) {
    if (pathname === "/login") {
      return <main className="min-h-screen">{children}</main>;
    }

    return (
      <>
        <main className="min-h-screen">
          <LoginPage />
        </main>
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <BackNavigationGuard />
      <Sidebar />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
