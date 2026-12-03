import type { Survey } from "@/types";
import type { SurveyReceipt } from "@/lib/survey-receipt";

export type SurveyStep =
  | { type: "rating"; id: string; text: string; general: boolean }
  | { type: "nps"; text: string }
  | { type: "complaint" };

export type SurveyState = {
  started: boolean;
  step: number;
  answers: Record<string, number>;
  nps: number | null;
  comment: string;
  contact: string;
  consent: boolean;
  wantsContact: boolean;
  sending: boolean;
  done: boolean;
  error: string;
  submissionId: string | null;
  attendedAt: string | null;
  receipt: SurveyReceipt | null;
};

export const initialSurveyState = (): SurveyState => ({
  started: false,
  step: 0,
  answers: {},
  nps: null,
  comment: "",
  contact: "",
  consent: false,
  wantsContact: false,
  sending: false,
  done: false,
  error: "",
  submissionId: null,
  attendedAt: null,
  receipt: null,
});

type Action =
  | { type: "start"; attendedAt: string }
  | { type: "answer"; id: string; value: number | null }
  | { type: "nps"; value: number | null }
  | { type: "comment" | "contact" | "error"; value: string }
  | { type: "consent" | "wantsContact"; value: boolean }
  | { type: "advance"; lastStep: number }
  | { type: "back" }
  | { type: "sending"; submissionId: string }
  | { type: "success"; receipt: SurveyReceipt }
  | { type: "failure"; error: string }
  | { type: "reset" };

/** Somente estado em memória. Nenhuma resposta, telefone ou chave vai ao armazenamento do navegador. */
export function surveyReducer(state: SurveyState, action: Action): SurveyState {
  if (state.sending && action.type !== "success" && action.type !== "failure") return state;
  if (state.done && action.type !== "reset") return state;
  switch (action.type) {
    case "start":
      return { ...state, started: true, attendedAt: state.attendedAt ?? action.attendedAt };
    case "answer": {
      if (
        action.value !== null &&
        (!Number.isInteger(action.value) || action.value < 1 || action.value > 5)
      )
        return state;
      const answers = { ...state.answers };
      if (action.value === null) delete answers[action.id];
      else answers[action.id] = action.value;
      // Se a última nota baixa foi corrigida, o complemento deixa de ser elegível.
      return Object.values(answers).some((value) => value < 3)
        ? { ...state, answers }
        : { ...state, answers, comment: "", contact: "", consent: false, wantsContact: false };
    }
    case "nps":
      return action.value === null ||
        (Number.isInteger(action.value) && action.value >= 0 && action.value <= 10)
        ? { ...state, nps: action.value, error: "" }
        : state;
    case "comment":
    case "contact":
    case "error":
      return { ...state, [action.type]: action.value };
    case "consent":
      return { ...state, consent: action.value };
    case "wantsContact":
      return action.value
        ? { ...state, wantsContact: true }
        : { ...state, wantsContact: false, contact: "", consent: false };
    case "advance":
      return { ...state, step: Math.min(state.step + 1, action.lastStep), error: "" };
    case "back":
      return { ...state, step: Math.max(0, state.step - 1), started: state.step > 0, error: "" };
    case "sending":
      return state.nps === null || !state.attendedAt || !state.started
        ? state
        : {
            ...state,
            sending: true,
            submissionId: state.submissionId ?? action.submissionId,
            error: "",
          };
    case "success":
      return state.sending
        ? { ...initialSurveyState(), started: true, done: true, receipt: action.receipt }
        : state;
    case "failure":
      return { ...state, sending: false, error: action.error };
    case "reset":
      return initialSurveyState();
  }
}

export function surveySteps(survey: Survey, answers: Record<string, number>): SurveyStep[] {
  return [
    ...survey.questions
      .filter((q) => q.kind === "rating")
      .map((q) => ({
        type: "rating" as const,
        id: q.id,
        text: q.text,
        general: !q.sector_id,
      })),
    {
      type: "nps",
      text:
        survey.questions.find((q) => q.kind === "nps")?.text ||
        "De 0 a 10, quanto você recomendaria este hospital?",
    },
    ...(Object.values(answers).some((value) => value < 3) ? [{ type: "complaint" as const }] : []),
  ];
}
