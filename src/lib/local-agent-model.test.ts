import { describe, expect, test } from "vitest";
import { agents } from "@/agents";
import model from "./local-agent-weights.json";
import { suggestLocalAgent } from "./local-agent-model.mjs";

describe("bundled local agent model", () => {
  test.each([
    ["Which SQL index would fix this database query?", "eng-db"],
    ["This React modal has broken keyboard focus and CSS overflow.", "eng-frontend"],
    ["Draft installation documentation and a quickstart guide.", "misc-docs"],
    ["Stabilize flaky Playwright tests by checking assertions.", "qa-automation"],
  ])("suggests a registered specialist for %s", (draft, id) => {
    expect(suggestLocalAgent(model, draft)).toBe(id);
    expect(agents.some((agent) => agent.id === id)).toBe(true);
  });

  test.each(["", "Tell me a joke about the moon.", "index index index", "constructor toString"])(
    "abstains on insufficient evidence for %s",
    (draft) => expect(suggestLocalAgent(model, draft)).toBeNull(),
  );
});
