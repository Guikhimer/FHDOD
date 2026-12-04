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
  ChevronDown,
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
  const groups = [
    { label: "Visão geral", icon: LayoutDashboard, hrefs: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
    ...(profile.role === "sector_manager" ? [] : [
      { label: "Avaliações", icon: ClipboardList, hrefs: [
        { href: "/dashboard/manage#surveys", label: "Formulários", icon: ClipboardCheck },
        { href: "/dashboard/manage#questions", label: "Perguntas", icon: ClipboardList },
        { href: "/dashboard/manage#tags", label: "Tags", icon: Tags },
      ] },
      { label: "Ouvidoria", icon: MessageSquareWarning, hrefs: [
        { href: "/dashboard/manage#ouvidoria", label: "Manifestações e pendências", icon: MessageSquareWarning },
      ] },
      { label: "Relatórios", icon: FileSpreadsheet, hrefs: [
        { href: "/dashboard", label: "Indicadores por setor", icon: LayoutDashboard },
        { href: "/dashboard", label: "Exportações", icon: FileSpreadsheet },
      ] },
      { label: "Configurações", icon: Settings, hrefs: [
        { href: "/dashboard/manage#settings", label: "Configurações gerais", icon: Settings },
        { href: "/dashboard/manage#sectors", label: "Setores", icon: Building2 },
        { href: "/dashboard/manage#users", label: "Usuários", icon: Users, adminOnly: true as const },
      ] },
      ...(profile.role === "admin" ? [{ label: "Auditoria", icon: ScrollText, hrefs: [
        { href: "/dashboard/audit", label: "Histórico de alterações", icon: ScrollText },
      ] }] : []),
    ]),
    { label: "Painel público", icon: Monitor, hrefs: [{ href: "/tv-wall", label: "TV Wall", icon: Monitor }] },
  ];
  if (path === "/dashboard/tv-wall") return <>{children}</>;
  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Brand dark />
        <div className="sidebar-caption">ESCUTAR PARA CUIDAR MELHOR</div>
        <nav aria-label="Área da equipe">
          {groups.map(({ label, icon: Icon, hrefs }) => {
            const visibleLinks = hrefs.filter((item) => !("adminOnly" in item && item.adminOnly && profile.role !== "admin"));
            const active = visibleLinks.some((item) => item.href.split("#")[0] === path);
            return <details key={label} open={active}>
              <summary><span className="flex items-center gap-3"><Icon size={19} aria-hidden="true" />{label}</span><ChevronDown size={16} aria-hidden="true" /></summary>
              <div>{visibleLinks.map(({ href, label: itemLabel, icon: ItemIcon }) => <Link key={href + itemLabel} href={href} className={path === href.split("#")[0] ? "active" : ""} aria-current={path === href.split("#")[0] && !href.includes("#") ? "page" : undefined}><ItemIcon size={18} aria-hidden="true" />{itemLabel}</Link>)}</div>
            </details>;
          })}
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
              <small>{profile.role === "admin" ? "Admin" : profile.role === "ombudsman" ? "Ouvidoria" : "Gestor de setor"}</small>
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
