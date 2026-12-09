import { createFileRoute } from "@tanstack/react-router";
import { Download, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { DEPARTMENT_META, formatMW, formatTime } from "@/components/dashboard/meta";
import { INITIAL_DEPARTMENTS } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports & History · ResQGrid" },
      { name: "description", content: "History of AI negotiation runs and allocation changes in the prototype." },
      { property: "og:title", content: "Reports & History · ResQGrid" },
      { property: "og:description", content: "Simulation history and allocation activity log." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reports,
});

function downloadCsv(rows: string[][], filename: string) {
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Reports() {
  const { simulations, activity } = useGrid();

  const exportSims = () =>
    downloadCsv(
      [
        ["Run at", "Supply MW", "Demand MW", "Allocated MW", "Unmet MW", "Utilisation %", ...INITIAL_DEPARTMENTS.map((d) => `${d.name} MW`)],
        ...simulations.map((s) => [
          s.runAt,
          String(s.capacity),
          String(s.totalDemand),
          String(s.totalAllocated),
          String(s.unmetDemand),
          String(s.utilization),
          ...INITIAL_DEPARTMENTS.map((d) => String(s.allocations[d.id] ?? 0)),
        ]),
      ],
      "resqgrid-simulations.csv",
    );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Records"
        title="Reports & History"
        description="Every AI negotiation run and allocation change made in this prototype session."
        actions={
          <Button variant="outline" onClick={exportSims} disabled={simulations.length === 0}>
            <Download /> Export simulations (CSV)
          </Button>
        }
      />

      <div className="panel p-5">
        <SectionTitle title="Simulation runs" hint={`${simulations.length} saved`} />
        {simulations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No simulations yet. Run one from AI Negotiation.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Run</th>
                  <th className="py-2 pr-3 font-medium">Supply</th>
                  <th className="py-2 pr-3 font-medium">Allocated</th>
                  <th className="py-2 pr-3 font-medium">Unmet</th>
                  {INITIAL_DEPARTMENTS.map((d) => (
                    <th key={d.id} className="py-2 pr-3 font-medium">
                      {DEPARTMENT_META[d.id].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {simulations.map((s) => (
                  <tr key={s.id} className="tabular border-b last:border-0">
                    <td className="py-2.5 pr-3 font-sans">{formatTime(s.runAt)}</td>
                    <td className="py-2.5 pr-3">{formatMW(s.capacity)}</td>
                    <td className="py-2.5 pr-3 text-primary">{formatMW(s.totalAllocated)}</td>
                    <td className="py-2.5 pr-3 text-warning">{formatMW(s.unmetDemand)}</td>
                    {INITIAL_DEPARTMENTS.map((d) => (
                      <td key={d.id} className="py-2.5 pr-3">
                        {s.allocations[d.id] ?? 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel p-5">
        <SectionTitle title="Activity log" hint="Most recent first" />
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {activity.map((a) => (
              <li key={a.id} className="flex items-start gap-3 text-sm">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="flex-1">{a.text}</span>
                <span className="tabular shrink-0 text-xs text-muted-foreground">{formatTime(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
