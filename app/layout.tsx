import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AuthShell from "./components/AuthShell";
import { ChatProvider } from "./context/ChatContext";
import { FeedProvider } from "./context/FeedContext";
import { NotificationProvider } from "./context/NotificationContext";
import { TaskStoreProvider } from "./context/TaskStoreContext";
import { UserProvider } from "./context/UserContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Quality Activity",
  description: "Quality Activity Management & Task Portal",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30">
        {/* Continuous Moving Animated Background */}
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-zinc-950">
          {/* Moving Subtle Grid */}
          <div
            className="animate-grid-scroll absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(99, 102, 241, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(99, 102, 241, 0.18) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
          {/* Drifting Aurora Orbs */}
          <div className="animate-drift-one absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-indigo-600/30 blur-[110px]" />
          <div className="animate-drift-two absolute -right-24 top-1/3 h-[30rem] w-[30rem] rounded-full bg-cyan-500/20 blur-[120px]" />
          <div className="animate-drift-three absolute bottom-0 left-1/3 h-[26rem] w-[26rem] rounded-full bg-purple-600/25 blur-[110px]" />
        </div>
        <UserProvider>
          <TaskStoreProvider>
            <FeedProvider>
              <ChatProvider>
                <NotificationProvider>
                  <AuthShell>{children}</AuthShell>
                </NotificationProvider>
              </ChatProvider>
            </FeedProvider>
          </TaskStoreProvider>
        </UserProvider>
      </body>
    </html>
  );
}
