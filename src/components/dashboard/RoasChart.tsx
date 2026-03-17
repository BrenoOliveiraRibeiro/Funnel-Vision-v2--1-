import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { useCombinedDaily } from "@/hooks/useCombinedMetrics";
import type { MetaFilters } from "@/hooks/useMetaAds";
import { useFunnelGoalByName } from "@/hooks/useFunnelGoals";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-xl text-sm">
      <p className="font-medium text-foreground mb-1">{label}</p>
      <p className="text-primary font-semibold">{payload[0].value.toFixed(2)}x ROAS</p>
    </div>
  );
};

interface RoasChartProps {
  filters?: MetaFilters;
}

const RoasChart = ({ filters = {} }: RoasChartProps) => {
  const { data: liveData } = useCombinedDaily(filters);
  const chartData = liveData || [];
  const goal = useFunnelGoalByName(filters.campaignName);

  const roasGoal = goal?.revenue_goal && goal?.spend_goal
    ? goal.revenue_goal / goal.spend_goal
    : null;

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold font-display text-foreground">ROAS Diário</h3>
        <p className="text-sm text-muted-foreground">
          {roasGoal ? `Meta: ${roasGoal.toFixed(1)}x` : "Sem meta configurada"}
        </p>
      </div>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 15%)" />
            <XAxis dataKey="date" tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }} axisLine={{ stroke: "hsl(220, 14%, 18%)" }} tickLine={false} />
            <YAxis tick={{ fill: "hsl(220, 10%, 50%)", fontSize: 12 }} axisLine={false} tickLine={false} domain={[0, "auto"]} />
            <Tooltip content={<CustomTooltip />} />
            {roasGoal != null && (
              <ReferenceLine
                y={roasGoal}
                stroke="hsl(152, 60%, 45%)"
                strokeDasharray="6 3"
                strokeOpacity={0.8}
                label={{ value: `Meta ${roasGoal.toFixed(1)}x`, fill: "hsl(152, 60%, 45%)", fontSize: 11, position: "insideTopRight" }}
              />
            )}
            <Bar dataKey="roas" fill="hsl(38, 72%, 56%)" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default RoasChart;
