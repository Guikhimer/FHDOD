import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function begin(page: import("@playwright/test").Page, tablet = true) {
  await page.goto(`/p/pronto-atendimento${tablet ? "?tablet=1" : ""}`);
  await page
    .getByRole("button", { name: /TOQUE AQUI PARA COMEÇAR|Iniciar Avaliação Rápida/i })
    .click();
}

test("tablet abandonment warns, traps focus and clears patient choices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await begin(page);
  await page.getByRole("radio", { name: /Péssimo Nível 1 de 5/ }).check();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("radio", { name: "0", exact: true }).check();
  await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByLabel("Seu relato ou sugestão").fill("Relato inteiramente fictício");
  await page.getByRole("button", { name: /Sim, quero receber retorno/ }).click();
  await page.getByLabel("Telefone ou WhatsApp com DDD").fill("(00) 00000-0000");
  await page.clock.fastForward(120000);
  const dialog = page.getByRole("dialog", { name: "Você ainda está respondendo?" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar avaliação" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Apagar e recomeçar" })).toBeFocused();
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(result.violations).toEqual([]);
  await dialog.screenshot({ path: "test-results/tablet-inactivity.png" });
  await page.clock.fastForward(31000);
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: /TOQUE AQUI PARA COMEÇAR/ })).toBeVisible();
  await expect(page.getByText("Relato inteiramente fictício")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("button", { name: /TOQUE AQUI PARA COMEÇAR/ }).click();
  await expect(page.getByRole("radio", { name: /Péssimo Nível 1 de 5/ })).not.toBeChecked();
});

test("continuing or Escape preserves the assessment; pending submission never resets", async ({
  page,
}) => {
  await page.clock.install();
  await begin(page);
  await page.getByRole("radio", { name: /Bom Nível 4 de 5/ }).check();
  await page.clock.fastForward(120000);
  await page.getByRole("button", { name: "Continuar avaliação" }).click();
  await expect(page.getByRole("radio", { name: /Bom Nível 4 de 5/ })).toBeChecked();
  await page.clock.fastForward(120000);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("radio", { name: "10", exact: true }).check();
  let release: (() => void) | undefined;
  await page.route("**/api/surveys/pronto-atendimento", async (route) => {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.fulfill({ json: { ok: true, demonstration: true } });
  });
  await page.getByRole("button", { name: "Enviar avaliação" }).click();
  await expect.poll(() => Boolean(release)).toBe(true);
  // Mantém o relógio do timeout de rede parado; o relógio de inatividade é verificado
  // pela ausência do componente durante o envio, sem fingir uma rede que nunca expira.
  await expect(page.locator("dialog.tablet-idle-dialog")).toHaveCount(0);
  release!();
  await expect(
    page.getByRole("heading", { name: "Muito Obrigado pela sua Avaliação!" }),
  ).toBeVisible();
});

test("local demonstration never claims persistence or generates a protocol", async ({ page }) => {
  await begin(page, false);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("radio", { name: "0", exact: true }).check();
  await page.getByRole("button", { name: "Enviar avaliação" }).click();
  await expect(
    page.getByText("Nenhuma avaliação foi armazenada ou enviada ao hospital.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText(/Protocolo:|Referência do registro:/)).toHaveCount(0);
});

test("a mocked confirmed receipt displays only the backend reference and malformed success stays retryable", async ({
  page,
}) => {
  const id = "22222222-2222-4222-8222-222222222222";
  let attempts = 0;
  await page.route("**/api/surveys/pronto-atendimento", (route) =>
    route.fulfill({
      json:
        ++attempts === 1 ? { ok: true } : { ok: true, demonstration: false, id, repeated: true },
    }),
  );
  await begin(page, false);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("radio", { name: "10", exact: true }).check();
  await page.getByRole("button", { name: "Enviar avaliação" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Não foi possível confirmar",
  );
  await expect(page.getByRole("radio", { name: "10", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Enviar avaliação" }).click();
  await expect(page.getByText(`Referência do registro: ${id}`)).toBeVisible();
});
