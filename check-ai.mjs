import { publicError } from "./review.mjs";
import { verify } from "./select-model.mjs";
console.log(
  "Testing with fictional data only. No resume or API key is printed.",
);
try {
  const model = await verify();
  console.log(
    "PASS: AI suggestions received. Working setting: GROQ_MODEL=" + model,
  );
  if (process.argv.includes("--start")) {
    process.env.GROQ_MODEL = model;
    const { start } = await import("./server.mjs");
    start();
  } else console.log("Use this setting in .env before running npm start.");
} catch (e) {
  console.error(publicError(e).error);
  if (["ACCESS_DENIED", "MODEL_UNAVAILABLE"].includes(e.code))
    console.error(
      "No tested model was accessible. Check your organization and project model permissions. Local scoring is still available with npm start.",
    );
  process.exitCode = 1;
}
