import { agent, complete, defaultModel, ReviewError } from "./review.mjs";
export function safeModel(value) {
  return /^[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)?$/i.test(value) &&
    !/^gsk_/i.test(value) &&
    value.length < 100
    ? value
    : "";
}
export async function chooseModel(preferred, run, log = () => {}) {
  const candidates = [
    ...new Set(
      [safeModel(preferred), defaultModel, "openai/gpt-oss-120b"].filter(
        Boolean,
      ),
    ),
  ];
  let last;
  for (const id of candidates) {
    log("Testing " + id);
    try {
      await run(id);
      return id;
    } catch (error) {
      log(
        id +
          " [" +
          (error instanceof ReviewError ? error.code : "INTERNAL") +
          "]",
      );
      if (!["MODEL_UNAVAILABLE", "ACCESS_DENIED"].includes(error.code))
        throw error;
      last = error;
    }
  }
  throw last;
}
export async function verify() {
  const selected = await chooseModel(
    process.env.GROQ_MODEL?.trim() || "",
    (id) =>
      agent(
        "Skills\nSQL, Excel\nProjects\nBuilt a dashboard using SQL to compare monthly sales across regions.",
        "Data Analyst: SQL, Excel and Python.",
        (messages, limit) => complete(messages, limit, id),
        ["sql", "excel", "python"],
      ),
    console.log,
  );
  return selected;
}
