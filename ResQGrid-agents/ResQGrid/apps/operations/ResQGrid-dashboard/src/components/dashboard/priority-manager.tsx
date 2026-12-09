import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRIORITIES, allocationPercent, maxAllocationFor, type Priority } from "@/lib/grid";
import { FLAG_ROW, FlagBadge, useAgents } from "./agent-monitor";
import { useGrid } from "@/store/grid-store";
import { SectionTitle } from "@/components/page-header";
import { DEPARTMENT_META, PRIORITY_BADGE, formatMW } from "./meta";

export function PriorityManager() {
  const { capacity, departments, setPriority, setDemand, setAllocation, log } = useGrid();
  const { worst, deptFlags } = useAgents();

  return (
    <div className="panel p-5">
      <SectionTitle
        title="Department priority management"
        hint="Change priority, monitor demand and set exact allocations — totals update instantly."
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Department</th>
              <th className="py-2 pr-3 font-medium">Priority</th>
              <th className="py-2 pr-3 font-medium">Demand (MW)</th>
              <th className="py-2 pr-3 font-medium">Allocation (MW)</th>
              <th className="py-2 font-medium text-right">Coverage</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => {
              const Icon = DEPARTMENT_META[d.id].icon;
              const max = maxAllocationFor(d.id, capacity, departments);
              const flag = worst(d.id);
              const openCount = deptFlags(d.id).length;
              const pct = allocationPercent(d);
              const pctTone = pct < 70 ? "text-destructive font-semibold" : pct < 95 ? "text-warning font-medium" : "text-success";
              return (
                <tr key={d.id} className={`border-b last:border-0 transition-colors ${flag ? FLAG_ROW[flag.severity] : ""}`}>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                      <Icon className="h-4 w-4" style={{ color: DEPARTMENT_META[d.id].color }} />
                      <span>{d.name}</span>
                      <FlagBadge id={d.id} />
                      {openCount > 1 && (
                        <span className="text-[11px] text-muted-foreground">+{openCount - 1} more</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <Select value={d.priority} onValueChange={(v) => setPriority(d.id, v as Priority)}>
                      <SelectTrigger className="h-8 w-[130px]" aria-label={`${d.name} priority`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>
                            <Badge variant={PRIORITY_BADGE[p]}>{p}</Badge>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="py-3 pr-3">
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      aria-label={`${d.name} demand`}
                      className="tabular h-8 w-24"
                      value={d.demand}
                      onChange={(e) => setDemand(d.id, Number(e.target.value))}
                    />
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={max}
                        step={0.5}
                        aria-label={`${d.name} allocation`}
                        className="tabular h-8 w-24"
                        value={d.allocated}
                        onChange={(e) => setAllocation(d.id, Number(e.target.value))}
                        onBlur={() => log(`${d.name} allocation set to ${formatMW(d.allocated)}`)}
                      />
                      <span className="tabular text-xs text-muted-foreground">≤ {max}</span>
                    </div>
                  </td>
                  <td className={`tabular py-3 text-right ${pctTone}`}>{pct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
