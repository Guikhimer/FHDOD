"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Monitor,
  Settings2,
  ClipboardList,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
  ClipboardCheck,
  MessageSquareWarning,
  Tags,
  ScrollText,
  FileSpreadsheet,
  Users,
  Building2,
  Settings,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { signOut } from "@/app/auth/actions";
import type { Profile } from "@/types";
export function DashboardShell({
  profile,
  demo,
  children,
}: {
  profile: Profile;
  demo: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ...(profile.role === "sector_manager"
      ? []
      : [
          { href: "/dashboard/manage/surveys", label: "Formulários", icon: ClipboardCheck },
          { href: "/dashboard/manage/questions", label: "Perguntas", icon: ClipboardList },
          { href: "/dashboard/manage/tags", label: "Tags", icon: Tags },
          { href: "/dashboard/manage/ouvidoria", label: "Ouvidoria", icon: MessageSquareWarning },
          { href: "/dashboard", label: "Indicadores por setor", icon: LayoutDashboard },
          { href: "/dashboard", label: "Exportações", icon: FileSpreadsheet },
          { href: "/dashboard/manage/settings", label: "Configurações gerais", icon: Settings },
          { href: "/dashboard/manage/sectors", label: "Setores", icon: Building2 },
          ...(profile.role === "admin"
            ? [
                { href: "/dashboard/manage/users", label: "Usuários", icon: Users },
                { href: "/dashboard/audit", label: "Auditoria", icon: ScrollText },
              ]
            : []),
        ]),
    { href: "/tv-wall", label: "TV Wall", icon: Monitor },
  ];
  const currentLink = links.find((item) => item.href === path);
  if (path === "/dashboard/tv-wall") return <>{children}</>;
  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Brand dark />
        <div className="sidebar-caption">ESCUTAR PARA CUIDAR MELHOR</div>
        <nav aria-label="Área da equipe">
          {links.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={item === currentLink ? "active" : ""}
              aria-current={item === currentLink ? "page" : undefined}
            >
              <item.icon size={19} aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link href="/">
            <ArrowUpRight size={20} aria-hidden="true" /> Abrir página de avaliação
          </Link>
          <div className="staff-card">
            <span className="staff-avatar">
              <ShieldCheck size={24} aria-hidden="true" />
            </span>
            <div>
              <strong>{profile.full_name || "Equipe FHDOD"}</strong>
              <small>
                {profile.role === "admin"
                  ? "Admin"
                  : profile.role === "ombudsman"
                    ? "Ouvidoria"
                    : "Gestor de setor"}
              </small>
            </div>
          </div>
          {!demo && (
            <form action={signOut}>
              <button className="sidebar-signout">
                <LogOut size={20} aria-hidden="true" /> Sair da conta
              </button>
            </form>
          )}
        </div>
      </aside>
      <div className="dashboard-content">
        <header className="dashboard-topbar">
          <span>
            <span className="status-dot" /> Gestão da experiência do paciente
          </span>
          <span className="topbar-label">
            <Settings2 size={18} aria-hidden="true" />{" "}
            {demo ? "Demonstração" : "Ambiente conectado"}
          </span>
        </header>
        {demo && (
          <div className="dashboard-demo">
            Dados fictícios para demonstração. Configure a API para receber avaliações reais.
          </div>
        )}
        <main id="main" className="dashboard-main">
          {children}
        </main>
        <footer className="dashboard-footer">
          Fundação Hospitalar Dr. Oswaldo Diesel · Sua opinião transforma o cuidado.
        </footer>
      </div>
    </div>
  );
}
