import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { formatCurrency } from "@/lib/mock-data";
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
          <span className="font-medium text-foreground">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

interface SpendRevenueChartProps {
  filters?: MetaFilters;
}

const SpendRevenueChart = ({ filters = {} }: SpendRevenueChartProps) => {
  const { data: liveData } = useCombinedDaily(filters);
  const chartData = liveData || [];
  const goal = useFunnelGoalByName(filters.campaignName);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">Investimento vs Receita</h3>
        <p className="text-sm text-muted-foreground">Período selecionado</p>
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(220, 14%, 50%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(220, 14%, 50%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(38, 72%, 56%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(38, 72%, 56%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 15%)" />
            <XAxis dataKey="date" tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }} axisLine={{ stroke: "hsl(220, 14%, 18%)" }} tickLine={false} />
            <YAxis tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            {goal?.spend_goal != null && (
              <ReferenceLine
                y={goal.spend_goal}
                stroke="hsl(220, 14%, 55%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{ value: `Meta Inv: ${formatCurrency(goal.spend_goal)}`, fill: "hsl(220, 10%, 50%)", fontSize: 11, position: "insideTopRight" }}
              />
            )}
            {goal?.revenue_goal != null && (
              <ReferenceLine
                y={goal.revenue_goal}
                stroke="hsl(38, 72%, 56%)"
                strokeDasharray="6 3"
                strokeOpacity={0.7}
                label={{ value: `Meta Rec: ${formatCurrency(goal.revenue_goal)}`, fill: "hsl(38, 72%, 56%)", fontSize: 11, position: "insideTopRight" }}
              />
            )}
            <Area type="monotone" dataKey="spend" name="Investimento" stroke="hsl(220, 14%, 55%)" fill="url(#spendGrad)" strokeWidth={2} />
            <Area type="monotone" dataKey="revenue" name="Receita" stroke="hsl(38, 72%, 56%)" fill="url(#revenueGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SpendRevenueChart;
