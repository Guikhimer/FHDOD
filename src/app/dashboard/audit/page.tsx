import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import { managedUserSchema } from "@/lib/api-schemas";

const auditEventSchema = z.object({
  id: z.uuid(), actor_id: z.uuid().nullable(), actor_name: z.string().nullable(),
  occurred_at: z.string(), action: z.string(), module: z.string(), record_id: z.uuid().nullable(),
  outcome: z.enum(["success", "failure"]), before_values: z.record(z.string(), z.unknown()), after_values: z.record(z.string(), z.unknown()),
});

function dateStartUtc(day?: string) {
  return day ? new Date(`${day}T00:00:00-03:00`).toISOString() : undefined;
}
function dateAfterUtc(day?: string) {
  if (!day) return undefined;
  return new Date(Date.parse(`${day}T00:00:00-03:00`) + 86_400_000).toISOString();
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ actorId?: string; from?: string; to?: string; module?: string; action?: string }> }) {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/dashboard");
  const filters = await searchParams;
  const parsedFrom = z.iso.date().safeParse(filters.from);
  const parsedTo = z.iso.date().safeParse(filters.to);
  const validInterval = !parsedFrom.success || !parsedTo.success || parsedFrom.data <= parsedTo.data;
  const params = new URLSearchParams();
  if (filters.actorId) params.set("actorId", filters.actorId);
  const from = validInterval ? dateStartUtc(parsedFrom.success ? parsedFrom.data : undefined) : undefined;
  const to = validInterval ? dateAfterUtc(parsedTo.success ? parsedTo.data : undefined) : undefined;
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (filters.module) params.set("module", filters.module);
  if (filters.action) params.set("action", filters.action);
  const [events, users] = await Promise.all([
    validInterval ? apiRequest(`/audit${params.size ? `?${params}` : ""}`, {}, auditEventSchema.array()) : Promise.resolve([]),
    apiRequest("/users", {}, managedUserSchema.array()),
  ]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">AUDITORIA</p><h1>Histórico de alterações</h1><p>Eventos administrativos registrados pelo backend. Dados de contato, respostas clínicas e credenciais não entram no histórico.</p></div></div>
    <form className="filter-panel" action="/dashboard/audit">
      <div><label htmlFor="audit-actor">Usuário</label><select id="audit-actor" name="actorId" defaultValue={filters.actorId ?? ""}><option value="">Todos</option>{users.map((user) => <option key={user.id} value={user.id}>{user.full_name}</option>)}</select></div>
      <div><label htmlFor="audit-from">De</label><input id="audit-from" type="date" name="from" defaultValue={filters.from} /></div>
      <div><label htmlFor="audit-to">Até</label><input id="audit-to" type="date" name="to" defaultValue={filters.to} /></div>
      <div><label htmlFor="audit-module">Módulo</label><select id="audit-module" name="module" defaultValue={filters.module ?? ""}><option value="">Todos</option>{["questions", "tags", "complaints", "users", "sectors", "surveys", "settings"].map((value) => <option key={value}>{value}</option>)}</select></div>
      <div><label htmlFor="audit-action">Ação</label><select id="audit-action" name="action" defaultValue={filters.action ?? ""}><option value="">Todas</option>{["create", "update", "deactivate", "status_change"].map((value) => <option key={value}>{value}</option>)}</select></div>
      <button className="button" type="submit">Aplicar filtros</button>
    </form>
    {!validInterval && <p className="form-error" role="alert">Confira o período informado.</p>}
    <section className="table-card"><div className="section-heading"><h2>{events.length} eventos recentes</h2></div>
      {events.length ? <div className="audit-list">{events.map((event) => <article key={event.id}>
        <time dateTime={event.occurred_at}>{new Date(event.occurred_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</time>
        <strong>{event.module} · {event.action}</strong>
        <span>{event.actor_name ?? "Conta removida"} · {event.outcome === "success" ? "Concluída" : "Falhou"}</span>
        {Object.keys(event.before_values).length > 0 && <small>Antes: {JSON.stringify(event.before_values)}</small>}
        {Object.keys(event.after_values).length > 0 && <small>Depois: {JSON.stringify(event.after_values)}</small>}
        {event.record_id && <small>Registro: {event.record_id}</small>}
      </article>)}</div> : <p className="empty-state">Nenhum evento encontrado para estes filtros.</p>}
    </section>
  </>;
}
