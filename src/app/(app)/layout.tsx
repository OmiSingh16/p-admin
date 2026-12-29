import { Sidebar } from "@/components/shell/sidebar";
import { TopBar } from "@/components/shell/topbar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { PublishBanner } from "@/components/shell/publish-banner";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen bg-canvas p-3 pb-24 md:pb-3 overflow-hidden">
      <div className="flex gap-3 h-full">
        <div className="hidden md:flex h-full">
          <Sidebar />
        </div>

        <div className="flex-1 flex flex-col min-w-0 h-full">
          <TopBar />

          <div className="mt-3">
            <PublishBanner />
          </div>

          {/* Scrollable content area — pb-24 for mobile bottom nav */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden mt-3 no-scrollbar pb-24 md:pb-6">
            {children}
          </main>
        </div>
      </div>

      <MobileNav />
    </div>
  );
}