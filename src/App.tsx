import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import Login from "./pages/Login";
import ProjectSelector from "./pages/ProjectSelector";
import DashboardExecutive from "./pages/DashboardExecutive";
import DashboardOperational from "./pages/DashboardOperational";
import Admin from "./pages/Admin";
import Configuracoes from "./pages/Configuracoes";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function LayoutWrapper({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Login — sem layout */}
          <Route path="/login" element={<Login />} />

          {/* Rotas com layout */}
          <Route path="/projects" element={<LayoutWrapper><ProjectSelector /></LayoutWrapper>} />
          <Route path="/dashboard/executive" element={<LayoutWrapper><DashboardExecutive /></LayoutWrapper>} />
          <Route path="/dashboard/operational" element={<LayoutWrapper><DashboardOperational /></LayoutWrapper>} />
          <Route path="/admin" element={<LayoutWrapper><Admin /></LayoutWrapper>} />
          <Route path="/configuracoes" element={<LayoutWrapper><Configuracoes /></LayoutWrapper>} />

          {/* Redirect raiz para login */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
