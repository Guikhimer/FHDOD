import { describe, expect, it } from "vitest";
import { initialSurveyState, surveyReducer, surveySteps } from "@/lib/survey-flow";
import { demoSurvey } from "@/lib/demo";

const date = "2026-12-03T12:00:00.000Z";
const key = "11111111-1111-4111-8111-111111111111";
function ready() {
  let state = surveyReducer(initialSurveyState(), { type: "start", attendedAt: date });
  state = surveyReducer(state, { type: "nps", value: 0 });
  return state;
}

describe("survey business flow", () => {
  it("keeps ratings optional and includes NPS even with no stored question", () => {
    const survey = { ...demoSurvey("pronto-atendimento")!, questions: [] };
    expect(surveySteps(survey, {})).toEqual([{ type: "nps", text: expect.any(String) }]);
    expect(surveyReducer(ready(), { type: "sending", submissionId: key }).sending).toBe(true);
  });
  it("requires NPS and a started assessment before sending", () => {
    const state = surveyReducer(initialSurveyState(), { type: "start", attendedAt: date });
    expect(surveyReducer(state, { type: "sending", submissionId: key }).sending).toBe(false);
    expect(
      surveyReducer(initialSurveyState(), {
        type: "success",
        receipt: { ok: true, demonstration: true },
      }).done,
    ).toBe(false);
  });
  it.each([0, 6, 10])("does not open complaints based on NPS %s alone", (value) => {
    const state = surveyReducer(ready(), { type: "nps", value });
    expect(
      surveySteps(demoSurvey("pronto-atendimento")!, state.answers).some(
        (step) => step.type === "complaint",
      ),
    ).toBe(false);
  });
  it("opens complaints on rating 1/2 and clears ineligible personal data when corrected", () => {
    let state = surveyReducer(ready(), { type: "answer", id: "question", value: 2 });
    expect(surveySteps(demoSurvey("pronto-atendimento")!, state.answers).at(-1)?.type).toBe(
      "complaint",
    );
    state = {
      ...state,
      comment: "Exemplo fictício",
      contact: "00000000000",
      consent: true,
      wantsContact: true,
    };
    state = surveyReducer(state, { type: "answer", id: "question", value: 4 });
    expect(state).toMatchObject({ comment: "", contact: "", consent: false, wantsContact: false });
  });
  it("clears an optional answer instead of sending it as zero", () => {
    let state = surveyReducer(ready(), { type: "answer", id: "question", value: 1 });
    state = surveyReducer(state, { type: "answer", id: "question", value: null });
    expect(state.answers).toEqual({});
  });
  it("preserves timestamp on back/start and key/answers on failed retries", () => {
    let state = surveyReducer(ready(), { type: "back" });
    state = surveyReducer(state, { type: "start", attendedAt: "2026-12-03T13:00:00.000Z" });
    state = surveyReducer(state, { type: "sending", submissionId: key });
    state = surveyReducer(state, { type: "failure", error: "Falha fictícia" });
    state = surveyReducer(state, { type: "sending", submissionId: "outra-chave" });
    expect(state).toMatchObject({ submissionId: key, attendedAt: date, nps: 0 });
  });
  it("does not reset or edit while a submission is pending", () => {
    const state = surveyReducer(ready(), { type: "sending", submissionId: key });
    expect(surveyReducer(state, { type: "reset" })).toBe(state);
    expect(surveyReducer(state, { type: "nps", value: 10 })).toBe(state);
    expect(surveyReducer(state, { type: "back" })).toBe(state);
  });
  it("erases all patient and retry data after completion and on reset", () => {
    let state = surveyReducer(ready(), { type: "sending", submissionId: key });
    const receipt = { ok: true as const, demonstration: false as const, id: key, repeated: false };
    state = surveyReducer(state, { type: "success", receipt });
    expect(state).toEqual({ ...initialSurveyState(), started: true, done: true, receipt });
    expect(surveyReducer(state, { type: "reset" })).toEqual(initialSurveyState());
  });
});
