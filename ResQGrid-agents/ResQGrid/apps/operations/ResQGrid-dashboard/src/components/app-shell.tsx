import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { BrandLogo } from "@/components/brand-logo";
import { AlertCounter } from "@/components/dashboard/agent-monitor";
import { useGrid } from "@/store/grid-store";

export function AppShell({ children }: { children: ReactNode }) {
  const { disaster } = useGrid();
  const active = disaster.severity !== "None";
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="grid-backdrop bg-background">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur">
            <SidebarTrigger />
            <BrandLogo className="md:hidden" />
            <div className="hidden h-5 w-px bg-border sm:block" />
            <span className="hidden text-xs uppercase tracking-[0.18em] text-muted-foreground sm:inline">
              Disaster Electricity Management
            </span>
            <div className="ml-auto flex items-center gap-2">
              <AlertCounter />
              <span
                className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs md:inline-flex ${active ? "border-destructive/40 text-destructive" : "border-success/40 text-success"}`}
              >
                <span className="status-dot" />
                {active ? `${disaster.scenario} · ${disaster.severity}` : "No active disaster"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
                <FlaskConical className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Prototype · simulated data</span>
                <span className="sm:hidden">Prototype</span>
              </span>
            </div>
          </header>
          <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
