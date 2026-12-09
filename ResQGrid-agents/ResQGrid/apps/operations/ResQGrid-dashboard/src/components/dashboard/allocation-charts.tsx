import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { remainingCapacity, totalAllocated, utilizationPercent } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";
import { SectionTitle } from "@/components/page-header";
import { DEPARTMENT_META, formatMW } from "./meta";

const barConfig = {
  required: { label: "Required", color: "var(--chart-5)" },
  allocated: { label: "Allocated", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function AllocationCharts() {
  const { capacity, departments } = useGrid();
  const remaining = Math.max(0, remainingCapacity(capacity, departments));
  const utilization = utilizationPercent(capacity, departments);

  const barData = departments.map((d) => ({
    name: DEPARTMENT_META[d.id].short,
    required: d.demand,
    allocated: d.allocated,
    fill: DEPARTMENT_META[d.id].color,
  }));

  const pieData = [
    ...departments.map((d) => ({ key: d.id, name: d.name, value: d.allocated, fill: DEPARTMENT_META[d.id].color })),
    { key: "remaining", name: "Remaining", value: remaining, fill: "var(--chart-5)" },
  ];
  const pieConfig = Object.fromEntries(
    pieData.map((p) => [p.key, { label: p.name, color: p.fill }]),
  ) satisfies ChartConfig;

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="panel p-5 lg:col-span-3">
        <SectionTitle title="Required vs allocated" hint="Megawatts per department" />
        <ChartContainer config={barConfig} className="h-[280px] w-full">
          <BarChart data={barData} barGap={6}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} width={32} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="required" fill="var(--color-required)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="allocated" radius={[6, 6, 0, 0]}>
              {barData.map((d) => (
                <Cell key={d.name} fill={d.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>

      <div className="panel p-5 lg:col-span-2">
        <SectionTitle title="Capacity distribution" hint={`${formatMW(capacity)} total supply`} />
        <div className="relative">
          <ChartContainer config={pieConfig} className="mx-auto h-[220px] w-full">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
              <Pie data={pieData} dataKey="value" nameKey="key" innerRadius={66} outerRadius={96} paddingAngle={2} strokeWidth={0}>
                {pieData.map((d) => (
                  <Cell key={d.key} fill={d.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular text-3xl font-semibold text-signal">{utilization}%</span>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">utilised</span>
          </div>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {pieData.map((d) => (
            <li key={d.key} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: d.fill }} />
                {d.name}
              </span>
              <span className="tabular">{formatMW(d.value)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          {formatMW(totalAllocated(departments))} allocated of {formatMW(capacity)}
        </p>
      </div>
    </div>
  );
}
