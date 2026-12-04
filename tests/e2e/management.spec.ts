import { test, expect } from "@playwright/test";

const sections = [
  { id: "surveys", label: "Formulários", heading: "Pesquisas criadas" },
  { id: "questions", label: "Perguntas", heading: "Perguntas ativas" },
  { id: "tags", label: "Tags", heading: "Tags predefinidas" },
  { id: "ouvidoria", label: "Ouvidoria", heading: "Ouvidoria" },
  { id: "settings", label: "Configurações gerais", heading: "Avisos para a administração" },
  { id: "sectors", label: "Setores", heading: "Criar setor" },
  { id: "users", label: "Usuários", heading: "Pessoas da equipe" },
];

test("management categories navigate independently and highlight only the current sidebar item", async ({
  page,
}) => {
  await page.goto("/dashboard/manage");
  await expect(page).toHaveURL(/\/dashboard\/manage\/surveys$/);

  const sidebar = page.getByRole("navigation", { name: "Área da equipe" });
  await expect(sidebar.locator("details, summary")).toHaveCount(0);
  for (const section of sections) {
    await expect(sidebar.getByRole("link", { name: section.label, exact: true })).toBeVisible();
  }
  for (const section of sections) {
    await sidebar.getByRole("link", { name: section.label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/manage/${section.id}$`));
    await expect(page.getByRole("heading", { name: section.label, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: section.heading, level: 2 })).toBeVisible();
    await expect(sidebar.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(sidebar.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      `/dashboard/manage/${section.id}`,
    );
    await expect(page.getByRole("main").getByRole("navigation")).toHaveCount(0);
    for (const other of sections.filter((item) => item.id !== section.id)) {
      await expect(page.getByRole("heading", { name: other.heading, level: 2 })).toHaveCount(0);
    }
  }

  await page.reload();
  await expect(page.getByRole("heading", { name: "Usuários", level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Setores", level: 1 })).toBeVisible();
  await sidebar.getByRole("link", { name: "Perguntas", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Perguntas ativas" })).toBeVisible();
});

test("complaint filter keeps its category and sidebar navigation works on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/manage/ouvidoria");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/manage\/ouvidoria\?tagId=$/);
  await expect(page.getByRole("heading", { name: "Ouvidoria", level: 1 })).toBeVisible();
  const sidebar = page.getByRole("navigation", { name: "Área da equipe" });
  await expect(page.getByRole("main").getByRole("navigation")).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "Usuários", exact: true })).toBeVisible();
  expect(await sidebar.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await sidebar.getByRole("link", { name: "Formulários", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Publicar pesquisa" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Criar setor" })).toHaveCount(0);
});
