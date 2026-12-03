import { z } from "zod";

/** Forma conferida no controlador e serviço de pesquisas da API principal. */
export const apiSubmissionResultSchema = z.object({ id: z.uuid(), repeated: z.boolean() });

/** Contrato do nosso BFF: demonstração nunca contém uma referência persistida. */
export const surveyReceiptSchema = z.discriminatedUnion("demonstration", [
  z.object({ ok: z.literal(true), demonstration: z.literal(true) }),
  apiSubmissionResultSchema.extend({ ok: z.literal(true), demonstration: z.literal(false) }),
]);

export type SurveyReceipt = z.infer<typeof surveyReceiptSchema>;
