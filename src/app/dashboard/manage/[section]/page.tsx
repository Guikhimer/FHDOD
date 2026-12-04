import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { getSectors } from "@/lib/dashboard";
import { apiRequest } from "@/lib/api";
import { notFound, redirect } from "next/navigation";
import { managementSections } from "@/lib/management";
import { demoSectors, demoSurvey } from "@/lib/demo";
import { ActionForm } from "@/components/ActionForm";
import { DeleteSurveyForm } from "@/components/DeleteSurveyForm";
import {
  createSector,
  createSurvey,
  deleteSurvey,
  createQuestion,
  archiveQuestion,
  inviteUser,
  saveSettings,
  updateComplaint,
  createTag,
  updateTag,
  updateQuestionTags,
} from "../actions";
import type { Question } from "@/types";
import {
  complaintSchema,
  managedSurveySchema,
  managedUserSchema,
  notificationSettingsSchema,
  questionSchema,
  tagSchema,
} from "@/lib/api-schemas";
import { z } from "zod";
type Complaint = {
  id: string;
  comment: string | null;
  contact: string | null;
  status: string;
  created_at: string;
  tags: { questionId: string; label: string; description: string | null }[];
};
type ManagedUser = {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "ombudsman" | "sector_manager";
  active: boolean;
  mustChangePassword: boolean;
  created_at: string;
};
export default async function Manage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ tagId?: string }>;
}) {
  const { section } = await params;
  const currentSection = managementSections.find((item) => item.id === section);
  if (!currentSection) notFound();
  const { tagId } = await searchParams;
  const profile = await requireProfile();
  if (profile.role === "sector_manager") redirect("/dashboard");
  if (currentSection.adminOnly && profile.role !== "admin") redirect("/dashboard/manage/surveys");
  const sectors = ["surveys", "questions", "sectors", "users"].includes(section)
    ? await getSectors()
    : [];
  const demo = !process.env.NEXT_PUBLIC_API_URL;
  let questions: Question[] = demoSurvey("pronto-atendimento")!.questions;
  let surveys: z.infer<typeof managedSurveySchema>[] = demoSectors.map((sector) => ({
    id: sector.id,
    title: demoSurvey(sector.slug)!.title,
    status: "published",
    sector_id: sector.id,
    sector_name: sector.name,
    sector_slug: sector.slug,
  }));
  let surveysUnavailable = false;
  let complaints: Complaint[] = [];
  let users: ManagedUser[] = [];
  let emails = "";
  let enabled = false;
  let tags: z.infer<typeof tagSchema>[] = [];
  if (!demo) {
    if (section === "surveys") {
      try {
        surveys = await apiRequest("/surveys", {}, managedSurveySchema.array());
      } catch {
        surveys = [];
        surveysUnavailable = true;
      }
    }
    if (section === "questions")
      questions = await apiRequest<Question[]>("/questions", {}, questionSchema.array());
    if (section === "settings") {
      const settings = await apiRequest<{
        notification_emails: string[];
        notifications_enabled: boolean;
      }>("/settings/notifications", {}, notificationSettingsSchema);
      emails = settings.notification_emails.join(", ");
      enabled = settings.notifications_enabled;
    }
    if (["questions", "tags", "ouvidoria"].includes(section))
      tags = await apiRequest("/tags", {}, tagSchema.array());
    if (section === "ouvidoria") {
      const selectedTag =
        tagId && tags.some((tag) => tag.id === tagId && tag.active)
          ? `&tagId=${encodeURIComponent(tagId)}`
          : "";
      const feedback = await apiRequest<{ items: Complaint[] }>(
        `/complaints?limit=50&offset=0${selectedTag}`,
        {},
        z.object({ items: complaintSchema.array(), limit: z.number(), offset: z.number() }),
      );
      complaints = feedback.items;
    }
    if (section === "users")
      users = await apiRequest<ManagedUser[]>("/users", {}, managedUserSchema.array());
  }
  const sectorOptions = sectors.map((s) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  ));
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PESQUISAS E GESTÃO</p>
          <h1>{currentSection.label}</h1>
          <p>{currentSection.description}</p>
        </div>
      </div>
      {section === "surveys" && (
        <section className="table-card" id="surveys">
          <div className="section-heading">
            <div>
              <h2>Pesquisas criadas</h2>
              <p>
                Abra uma pesquisa ou exclua sua publicação. As avaliações recebidas permanecem no
                histórico.
              </p>
            </div>
          </div>
          <div className="sector-links">
            {surveys.map((survey) => (
              <div key={survey.id}>
                <strong>
                  {survey.sector_name}
                  <br />
                  <span className="field-help">{survey.title}</span>
                </strong>
                {survey.status === "published" ? (
                  <>
                    <Link href={`/p/${encodeURIComponent(survey.sector_slug)}`}>
                      Abrir pesquisa <ExternalLink size={18} aria-hidden="true" />
                    </Link>
                    <Link href={`/p/${encodeURIComponent(survey.sector_slug)}?tablet=1`}>
                      Modo tablet <ExternalLink size={18} aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <span className="small-tag">Rascunho</span>
                )}
                <DeleteSurveyForm
                  id={survey.id}
                  title={survey.title}
                  sectorName={survey.sector_name}
                  action={deleteSurvey}
                  disabled={demo}
                />
              </div>
            ))}
          </div>
          {surveysUnavailable ? (
            <p className="form-error" role="alert">
              Não foi possível carregar as pesquisas criadas. Confira se o backend foi atualizado e
              tente novamente.
            </p>
          ) : (
            surveys.length === 0 && (
              <p className="empty-state">Nenhuma pesquisa criada para exibir.</p>
            )
          )}
        </section>
      )}
      {["surveys", "sectors", "questions"].includes(section) && (
        <div className="manage-grid">
          {section === "sectors" && (
            <section className="management-card">
              <h2>Criar setor</h2>
              <ActionForm action={createSector} label="Criar setor" disabled={demo}>
                <label htmlFor="sector-name">Nome do setor</label>
                <input id="sector-name" name="name" maxLength={100} required />
                <label htmlFor="sector-slug">Endereço do setor</label>
                <input
                  id="sector-slug"
                  name="slug"
                  placeholder="pronto-atendimento"
                  maxLength={100}
                  required
                />
                <p className="field-help">
                  Letras minúsculas e hífens. Exemplo: /p/pronto-atendimento.
                </p>
              </ActionForm>
            </section>
          )}
          {section === "surveys" && (
            <section className="management-card">
              <h2>Publicar pesquisa</h2>
              <ActionForm action={createSurvey} label="Publicar pesquisa" disabled={demo}>
                <label htmlFor="survey-sector">Setor</label>
                <select id="survey-sector" name="sector_id" required>
                  {sectorOptions}
                </select>
                <label htmlFor="survey-title">Título</label>
                <input
                  id="survey-title"
                  name="title"
                  defaultValue="Como foi o seu atendimento?"
                  maxLength={150}
                  required
                />
                <label htmlFor="reset-seconds">Reiniciar tablet após (segundos)</label>
                <input
                  id="reset-seconds"
                  name="tablet_reset_seconds"
                  type="number"
                  min={10}
                  max={120}
                  defaultValue={20}
                  required
                />
              </ActionForm>
            </section>
          )}
          {section === "questions" && (
            <section className="management-card" id="questions">
              <h2>Adicionar pergunta</h2>
              <ActionForm action={createQuestion} label="Adicionar pergunta" disabled={demo}>
                <label htmlFor="question-sector">Onde exibir?</label>
                <select id="question-sector" name="sector_id">
                  <option value="">Geral · todos os setores</option>
                  {sectorOptions}
                </select>
                <label htmlFor="question-text">Texto da pergunta</label>
                <textarea id="question-text" name="text" rows={3} maxLength={300} required />
                <label htmlFor="question-position">Ordem da pergunta</label>
                <input
                  id="question-position"
                  name="position"
                  type="number"
                  min={0}
                  max={1000}
                  defaultValue={0}
                  required
                />
                <p className="field-help">
                  Perguntas setoriais vêm primeiro, depois as gerais e o NPS obrigatório.
                </p>
                {tags.some((tag) => tag.active) && (
                  <div className="checkbox-group">
                    <p>Tags sugeridas para notas negativas</p>
                    {tags
                      .filter((tag) => tag.active)
                      .map((tag) => (
                        <label key={tag.id}>
                          <input type="checkbox" name="tag_ids" value={tag.id} />
                          {tag.label}
                        </label>
                      ))}
                    <label htmlFor="question-trigger">Exibir até nota</label>
                    <select id="question-trigger" name="trigger_max_score" defaultValue="2">
                      <option value="1">1 de 5</option>
                      <option value="2">2 de 5</option>
                      <option value="3">3 de 5</option>
                      <option value="4">4 de 5</option>
                    </select>
                  </div>
                )}
              </ActionForm>
            </section>
          )}
        </div>
      )}
      {section === "questions" && (
        <section className="table-card">
          <div className="section-heading">
            <h2>Perguntas ativas</h2>
          </div>
          <div className="question-list">
            {questions.map((q) => (
              <article key={q.id}>
                <div>
                  <span className="small-tag">
                    {q.kind === "nps"
                      ? "NPS · obrigatória"
                      : q.sector_id
                        ? sectors.find((s) => s.id === q.sector_id)?.name
                        : "Geral · opcional"}
                  </span>
                  <p>{q.text}</p>
                </div>
                {q.kind === "rating" && (
                  <div className="space-y-3">
                    <ActionForm action={updateQuestionTags} label="Salvar tags" disabled={demo}>
                      <input type="hidden" name="id" value={q.id} />
                      <div className="checkbox-group">
                        {tags
                          .filter((tag) => tag.active)
                          .map((tag) => (
                            <label key={tag.id}>
                              <input
                                type="checkbox"
                                name="tag_ids"
                                value={tag.id}
                                defaultChecked={q.tags?.some((assigned) => assigned.id === tag.id)}
                              />
                              {tag.label}
                            </label>
                          ))}
                      </div>
                      <label htmlFor={`trigger-${q.id}`}>Exibir até nota</label>
                      <select
                        id={`trigger-${q.id}`}
                        name="trigger_max_score"
                        defaultValue={String(
                          Math.max(1, ...(q.tags ?? []).map((tag) => tag.triggerMaxScore)),
                        )}
                      >
                        <option value="1">1 de 5</option>
                        <option value="2">2 de 5</option>
                        <option value="3">3 de 5</option>
                        <option value="4">4 de 5</option>
                      </select>
                    </ActionForm>
                    <ActionForm action={archiveQuestion} label="Desativar pergunta" disabled={demo}>
                      <input type="hidden" name="id" value={q.id} />
                    </ActionForm>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {section === "tags" && (
        <section className="table-card" id="tags">
          <div className="section-heading">
            <div>
              <h2>Tags predefinidas</h2>
              <p>
                Cadastre, edite ou desative classificações. Tags históricas permanecem nos
                registros.
              </p>
            </div>
          </div>
          <div className="manage-grid">
            <section className="management-card">
              <h3>Nova tag</h3>
              <ActionForm action={createTag} label="Cadastrar tag" disabled={demo}>
                <label htmlFor="new-tag-label">Nome da tag</label>
                <input id="new-tag-label" name="label" minLength={2} maxLength={100} required />
              </ActionForm>
            </section>
            {tags.map((tag) => (
              <section className="management-card" key={tag.id}>
                <ActionForm action={updateTag} label="Salvar alteração" disabled={demo}>
                  <input type="hidden" name="id" value={tag.id} />
                  <label htmlFor={`tag-${tag.id}`}>Nome</label>
                  <input
                    id={`tag-${tag.id}`}
                    name="label"
                    defaultValue={tag.label}
                    maxLength={100}
                    required
                  />
                  <label htmlFor={`tag-active-${tag.id}`}>Status</label>
                  <select
                    id={`tag-active-${tag.id}`}
                    name="active"
                    defaultValue={String(tag.active)}
                  >
                    <option value="true">Ativa</option>
                    <option value="false">Inativa</option>
                  </select>
                </ActionForm>
              </section>
            ))}
          </div>
        </section>
      )}
      <>
        {["users", "settings"].includes(section) && (
          <div className="manage-grid">
            {section === "users" && (
              <section className="management-card">
                <h2>Criar acesso</h2>
                <ActionForm action={inviteUser} label="Criar conta" disabled={demo}>
                  <label htmlFor="invite-name">Nome</label>
                  <input id="invite-name" name="full_name" maxLength={150} required />
                  <label htmlFor="invite-email">E-mail</label>
                  <input id="invite-email" name="email" type="email" required />
                  <label htmlFor="invite-role">Perfil de acesso</label>
                  <select id="invite-role" name="role" defaultValue="sector_manager">
                    <option value="sector_manager">Gestor de setor</option>
                    <option value="ombudsman">Ouvidoria</option>
                    <option value="admin">Admin</option>
                  </select>
                  <label htmlFor="invite-password">Senha temporária</label>
                  <input
                    id="invite-password"
                    name="temporary_password"
                    type="password"
                    minLength={12}
                    maxLength={200}
                    autoComplete="new-password"
                    required
                  />
                  <div className="checkbox-group">
                    <p>Setores do gestor</p>
                    {sectors.map((s) => (
                      <label key={s.id}>
                        <input type="checkbox" name="sectors" value={s.id} />
                        {s.name}
                      </label>
                    ))}
                  </div>
                  <p className="field-help">
                    A conta exigirá a troca da senha no primeiro acesso. Compartilhe a senha
                    temporária por canal seguro.
                  </p>
                </ActionForm>
              </section>
            )}
            {section === "settings" && (
              <section className="management-card" id="settings">
                <h2>Avisos para a administração</h2>
                <ActionForm action={saveSettings} label="Salvar preferências" disabled={demo}>
                  <label htmlFor="notification-emails">E-mails para avisos de notas 1 ou 2</label>
                  <textarea
                    id="notification-emails"
                    name="emails"
                    rows={3}
                    defaultValue={emails}
                    placeholder="equipe@hospital.org.br"
                  />
                  <label className="consent-label">
                    <input type="checkbox" name="enabled" defaultChecked={enabled} />
                    <span>Receber avisos por e-mail</span>
                  </label>
                  <p className="field-help">
                    As preferências são armazenadas pela API. A entrega só estará ativa quando o
                    worker de e-mail do backend for configurado.
                  </p>
                </ActionForm>
              </section>
            )}
          </div>
        )}
        {section === "users" && (
          <section className="table-card" id="users">
            <div className="section-heading">
              <h2>Pessoas da equipe</h2>
            </div>
            {users.length ? (
              <div className="question-list">
                {users.map((user) => (
                  <article key={user.id}>
                    <div>
                      <strong>{user.full_name}</strong>
                      <p>{user.email}</p>
                    </div>
                    <span className="small-tag">
                      {user.role === "sector_manager"
                        ? "Gestor"
                        : user.role === "ombudsman"
                          ? "Ouvidoria"
                          : "Admin"}
                      {user.mustChangePassword ? " · troca de senha pendente" : ""}
                      {!user.active ? " · inativo" : ""}
                    </span>
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-state">Nenhuma conta cadastrada.</p>
            )}
          </section>
        )}
        {section === "ouvidoria" && (
          <section className="table-card">
            <div id="ouvidoria" />
            <div className="section-heading">
              <div>
                <h2>Ouvidoria</h2>
                <p>50 registros mais recentes de avaliações com notas 1 ou 2.</p>
              </div>
            </div>
            <form
              action="/dashboard/manage/ouvidoria"
              className="mb-4 flex flex-wrap items-end gap-3"
            >
              <label htmlFor="complaint-tag-filter">Filtrar por tag</label>
              <select id="complaint-tag-filter" name="tagId" defaultValue={tagId ?? ""}>
                <option value="">Todas as tags</option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.label}
                    {tag.active ? "" : " · inativa"}
                  </option>
                ))}
              </select>
              <button className="rounded-lg border px-4 py-2" type="submit">
                Filtrar
              </button>
            </form>
            {complaints.length ? (
              <div className="complaint-list">
                {complaints.map((c) => (
                  <article key={c.id}>
                    <time dateTime={c.created_at}>
                      {new Date(c.created_at).toLocaleString("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                      })}
                    </time>
                    <p>{c.comment || "Sem comentário informado."}</p>
                    {c.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2" aria-label="Tags informadas">
                        {c.tags.map((tag, index) => (
                          <span className="small-tag" key={`${tag.questionId}-${index}`}>
                            {tag.label}
                            {tag.description ? `: ${tag.description}` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                    <p>Contato: {c.contact || "Não informado"}</p>
                    <ActionForm action={updateComplaint} label="Atualizar situação">
                      <input name="id" type="hidden" value={c.id} />
                      <label htmlFor={`status-${c.id}`}>Situação</label>
                      <select id={`status-${c.id}`} name="status" defaultValue={c.status}>
                        <option value="open">Aberta</option>
                        <option value="in_progress">Em atendimento</option>
                        <option value="closed">Concluída</option>
                      </select>
                    </ActionForm>
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-state">Nenhum registro de ouvidoria para exibir.</p>
            )}
          </section>
        )}
      </>
    </>
  );
}
