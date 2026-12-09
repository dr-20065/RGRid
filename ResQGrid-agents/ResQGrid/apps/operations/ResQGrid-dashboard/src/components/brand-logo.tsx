import logo from "@/assets/resqgrid-logo.png";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <img src={logo} alt="ResQGrid logo" className="h-7 w-7 shrink-0 object-contain" />
      {showName && (
        <span className="font-display text-sm font-semibold tracking-tight text-sidebar-foreground">
          ResQ<span className="text-primary">Grid</span>
        </span>
      )}
    </div>
  );
}
