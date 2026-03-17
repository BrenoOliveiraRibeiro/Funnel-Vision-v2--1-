import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { NavLink } from "@/components/NavLink";
import {
  LayoutDashboard,
  BarChart3,
  FolderKanban,
  Shield,
  Settings,
} from "lucide-react";

const MOCK_CONTEXT = {
  project: "Lançamento Expert Q2 2026",
  launch: "Pré-inscrição Abril",
  launchType: "PRE_INSCRICAO",
  user: { name: "Ana Lima", role: "DIRETORIA", initials: "AL" },
};

const BOTTOM_NAV_ITEMS = [
  { url: "/dashboard/executive", icon: LayoutDashboard, label: "Executivo" },
  { url: "/dashboard/operational", icon: BarChart3, label: "Operacional" },
  { url: "/projects", icon: FolderKanban, label: "Projetos" },
  { url: "/admin", icon: Shield, label: "Admin" },
  { url: "/configuracoes", icon: Settings, label: "Config" },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        {/* Sidebar — hidden on mobile */}
        <div className="hidden md:block">
          <AppSidebar />
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="h-14 flex items-center border-b border-border bg-card px-4 gap-3 shrink-0">
            <SidebarTrigger className="hidden md:flex" />

            {/* Contexto do projeto */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {MOCK_CONTEXT.project}
              </span>
              <Badge variant="secondary" className="shrink-0 text-[10px]">
                {MOCK_CONTEXT.launch}
              </Badge>
              <Badge className="shrink-0 text-[10px] bg-primary text-primary-foreground">
                {MOCK_CONTEXT.launchType === "PRE_INSCRICAO" ? "Pré-inscrição" : "Evento"}
              </Badge>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* User */}
            <Badge variant="outline" className="shrink-0 text-[10px]">
              {MOCK_CONTEXT.user.role}
            </Badge>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                {MOCK_CONTEXT.user.initials}
              </AvatarFallback>
            </Avatar>
          </header>

          {/* Main content */}
          <main className="flex-1 p-4 md:p-6 bg-background overflow-auto pb-20 md:pb-6">
            {children}
          </main>
        </div>

        {/* Bottom nav — mobile only */}
        <nav className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around md:hidden z-50">
          {BOTTOM_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.url}
              to={item.url}
              className="flex flex-col items-center gap-0.5 text-muted-foreground px-2 py-1"
              activeClassName="text-primary"
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px]">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </SidebarProvider>
  );
}
