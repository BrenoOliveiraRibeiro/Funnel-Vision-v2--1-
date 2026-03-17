import {
  Bar,
  Line,
  ComposedChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/mock-data";
import { useCombinedDaily } from "@/hooks/useCombinedMetrics";
import type { MetaFilters } from "@/hooks/useMetaAds";
import { useFunnelGoalByName } from "@/hooks/useFunnelGoals";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-xl text-sm">
      <p className="font-medium text-foreground mb-2">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium text-foreground">
            {entry.dataKey === "cpl" ? formatCurrency(entry.value) : formatNumber(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

interface LeadsCplChartProps {
  filters?: MetaFilters;
}

const LeadsCplChart = ({ filters = {} }: LeadsCplChartProps) => {
  const { data: liveData } = useCombinedDaily(filters);
  const chartData = liveData || [];
  const goal = useFunnelGoalByName(filters.campaignName, filters.stageKey);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">Leads & CPL Diário</h3>
        <p className="text-sm text-muted-foreground">
          {goal?.cpl_goal ? `Meta CPL: ${formatCurrency(goal.cpl_goal)}` : "Sem meta de CPL configurada"}
        </p>
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="leadsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(200, 70%, 50%)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="hsl(200, 70%, 50%)" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 15%)" />
            <XAxis
              dataKey="date"
              tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }}
              axisLine={{ stroke: "hsl(220, 14%, 18%)" }}
              tickLine={false}
            />
            <YAxis
              yAxisId="leads"
              tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              domain={[0, "auto"]}
            />
            <YAxis
              yAxisId="cpl"
              orientation="right"
              tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `R$${v.toFixed(0)}`}
              domain={[0, "auto"]}
            />
            <Tooltip content={<CustomTooltip />} />
            {goal?.cpl_goal != null && (
              <ReferenceLine
                yAxisId="cpl"
                y={goal.cpl_goal}
                stroke="hsl(0, 65%, 55%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{
                  value: `Meta CPL: ${formatCurrency(goal.cpl_goal)}`,
                  fill: "hsl(0, 65%, 55%)",
                  fontSize: 11,
                  position: "insideTopRight",
                }}
              />
            )}
            {goal?.leads_goal != null && (
              <ReferenceLine
                yAxisId="leads"
                y={goal.leads_goal}
                stroke="hsl(200, 70%, 60%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{
                  value: `Meta: ${formatNumber(goal.leads_goal)}`,
                  fill: "hsl(200, 70%, 60%)",
                  fontSize: 11,
                  position: "insideTopLeft",
                }}
              />
            )}
            <Bar
              yAxisId="leads"
              dataKey="leads"
              name="Leads"
              fill="url(#leadsGrad)"
              radius={[4, 4, 0, 0]}
            />
            <Line
              yAxisId="cpl"
              type="monotone"
              dataKey="cpl"
              name="CPL"
              stroke="hsl(38, 72%, 56%)"
              strokeWidth={2}
              dot={{ fill: "hsl(38, 72%, 56%)", r: 3 }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default LeadsCplChart;
