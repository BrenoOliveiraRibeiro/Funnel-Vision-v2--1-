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
            {entry.dataKey === "cpa" ? formatCurrency(entry.value) : formatNumber(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

interface SalesCpaChartProps {
  filters?: MetaFilters;
}

const SalesCpaChart = ({ filters = {} }: SalesCpaChartProps) => {
  const { data: liveData } = useCombinedDaily(filters);
  const chartData = liveData || [];
  const goal = useFunnelGoalByName(filters.campaignName, filters.stageKey);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">Vendas & CPA Diário</h3>
        <p className="text-sm text-muted-foreground">
          {goal?.cpa_goal ? `Meta CPA: ${formatCurrency(goal.cpa_goal)}` : "Sem meta de CPA configurada"}
        </p>
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(160, 60%, 45%)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="hsl(160, 60%, 45%)" stopOpacity={0.3} />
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
              yAxisId="sales"
              tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              domain={[0, "auto"]}
            />
            <YAxis
              yAxisId="cpa"
              orientation="right"
              tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `R$${v.toFixed(0)}`}
              domain={[0, "auto"]}
            />
            <Tooltip content={<CustomTooltip />} />
            {goal?.cpa_goal != null && (
              <ReferenceLine
                yAxisId="cpa"
                y={goal.cpa_goal}
                stroke="hsl(0, 65%, 55%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{
                  value: `Meta CPA: ${formatCurrency(goal.cpa_goal)}`,
                  fill: "hsl(0, 65%, 55%)",
                  fontSize: 11,
                  position: "insideTopRight",
                }}
              />
            )}
            {goal?.sales_goal != null && (
              <ReferenceLine
                yAxisId="sales"
                y={goal.sales_goal}
                stroke="hsl(160, 60%, 55%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{
                  value: `Meta: ${formatNumber(goal.sales_goal)}`,
                  fill: "hsl(160, 60%, 55%)",
                  fontSize: 11,
                  position: "insideTopLeft",
                }}
              />
            )}
            <Bar
              yAxisId="sales"
              dataKey="purchases"
              name="Vendas"
              fill="url(#salesGrad)"
              radius={[4, 4, 0, 0]}
            />
            <Line
              yAxisId="cpa"
              type="monotone"
              dataKey="cpa"
              name="CPA"
              stroke="hsl(280, 60%, 60%)"
              strokeWidth={2}
              dot={{ fill: "hsl(280, 60%, 60%)", r: 3 }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SalesCpaChart;
