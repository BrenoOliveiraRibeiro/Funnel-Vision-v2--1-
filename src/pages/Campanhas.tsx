import { useState } from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardFilters from "@/components/dashboard/DashboardFilters";
import CampaignTable from "@/components/dashboard/CampaignTable";
import TemperatureComparison from "@/components/dashboard/TemperatureComparison";
import { type MetaFilters } from "@/hooks/useMetaAds";

const Campanhas = () => {
  const [filters, setFilters] = useState<MetaFilters>({ datePreset: "last_14d" });

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold font-display text-foreground">Campanhas</h1>
          <p className="text-muted-foreground mt-1">
            Análise detalhada por campanha, conjunto e anúncio
          </p>
        </div>

        <DashboardFilters filters={filters} onFiltersChange={setFilters} />

        <CampaignTable filters={filters} />

        <div className="mt-6">
          <TemperatureComparison filters={filters} />
        </div>
      </main>
    </div>
  );
};

export default Campanhas;
