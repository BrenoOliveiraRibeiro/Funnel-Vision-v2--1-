import { BarChart3, LayoutDashboard, Megaphone, Settings, TrendingUp, Target, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";
import g4Logo from "@/assets/g4-logo.png";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Sparkles, label: "Assistente IA", path: "/assistente" },
  { icon: Target, label: "Metas", path: "/metas" },
  { icon: Megaphone, label: "Campanhas", path: "/campanhas" },
  { icon: TrendingUp, label: "Funil", path: "/funil" },
  { icon: BarChart3, label: "Relatórios", path: "/relatorios" },
  { icon: Settings, label: "Configurações", path: "/configuracoes" },
];

const Sidebar = () => {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <img src={g4Logo} alt="G4 Educação" className="h-8" />
        <div>
          <p className="text-xs text-muted-foreground font-medium tracking-widest uppercase">
            Go To Market
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.label}
              to={item.path}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border px-4 py-4">
        <div className="rounded-lg bg-secondary/50 px-3 py-3">
          <p className="text-xs text-muted-foreground">Ad Account</p>
          <p className="text-xs font-mono text-foreground mt-1">1368034456891155</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
