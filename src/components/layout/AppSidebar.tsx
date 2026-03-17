import {
  LayoutDashboard,
  BarChart3,
  FolderKanban,
  Shield,
  Settings,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import g4Logo from "@/assets/g4-logo.png";

const NAV_ITEMS = [
  { title: "Executivo", url: "/dashboard/executive", icon: LayoutDashboard },
  { title: "Operacional", url: "/dashboard/operational", icon: BarChart3 },
  { title: "Projetos", url: "/projects", icon: FolderKanban },
  { title: "Admin", url: "/admin", icon: Shield },
  { title: "Configurações", url: "/configuracoes", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarContent>
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-5">
          <img src={g4Logo} alt="G4 Business" className="h-8 w-8 object-contain" />
          {!collapsed && (
            <span className="text-sm font-semibold text-sidebar-foreground tracking-tight">
              GTM Platform
            </span>
          )}
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className="hover:bg-sidebar-accent/50"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {!collapsed && (
          <p className="px-4 pb-4 text-xs text-sidebar-foreground/50">
            © 2026 G4 Business
          </p>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
