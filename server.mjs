import { semantic } from "./semantic.mjs";
import { carefulReview } from "./selective.mjs";
import { assess } from "./analysis.mjs";
import http from "node:http";
import { safeModel } from "./select-model.mjs";
import { readFileSync } from "node:fs";
import { agent, complete, publicError, defaultModel } from "./review.mjs";
export { agent };
const html = readFileSync("public/index.html", "utf8").replace(
  "<title>",
  '<meta name="local-embeddings" content="yes"><title>',
);
const key = process.env.GROQ_API_KEY?.trim();
export function start() {
  return http
    .createServer(async (req, res) => {
      const reply = (status, data) => {
        res.writeHead(status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify(data));
      };
      if (req.url === "/" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
        return res.end(
          key
            ? html
                .toString()
                .replace(
                  "<title>",
                  '<meta name="review-enabled" content="yes"><title>',
                )
            : html,
        );
      }
      if (
        !["/semantic", "/review", "/rewrite"].includes(req.url) ||
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json" ||
        req.headers.origin !== (
  process.env.RENDER_EXTERNAL_URL ||
  "http://" + req.headers.host
)
      )
        return reply(403, {});
      if (!key && req.url !== "/semantic")
        return reply(503, {
          error: "AI suggestions are currently unavailable.",
        });
      try {
        let body = "";
        req.setEncoding("utf8");
        for await (const part of req) {
          body += part;
          if (body.length > 60000)
            return reply(413, { error: "Shorten your documents." });
        }
        const { resume, job, target, meta } = JSON.parse(body);
        if (
          (target !== undefined &&
            (!Array.isArray(target) ||
              !target.length ||
              target.length > 30 ||
              target.some(
                (t) => typeof t !== "string" || !t.trim() || t.length > 500,
              ))) ||
          typeof resume !== "string" ||
          typeof job !== "string" ||
          resume.length + job.length > 24000
        )
          return reply(400, {
            error: "Use up to 24,000 characters combined for AI review.",
          });
        if (req.url === "/semantic") {
          try {
            return reply(200, await semantic(resume, job, target));
          } catch {
            return reply(503, {
              error: "Local model unavailable. Check the models folder.",
            });
          }
        }
        if (req.url === "/rewrite") {
          const report = assess(
            resume,
            job,
            target,
            target ? { title: job.split("\n")[0] } : null,
          );
          return reply(
            200,
            await carefulReview(resume, report, job, meta || {}, complete),
          );
        }
        reply(200, await agent(resume, job, complete, target));
      } catch (e) {
        const detail = publicError(e);
        console.error(req.url, detail.code, e.status || 502);
        reply(e.status === 429 ? 429 : 502, detail);
      }
    })
    .listen(process.env.PORT || 5000, "0.0.0.0", () => {
      console.log("Open http://127.0.0.1:5000");
      console.log(
        key
          ? "AI configured: " +
              (safeModel(process.env.GROQ_MODEL || defaultModel) ||
                "custom model") +
              " (run npm run check:ai to verify)"
          : "Local mode. Configure .env and restart to enable AI.",
      );
    })
    .on("error", (err) => {
      console.error(
        err.code === "EADDRINUSE"
          ? "Port 5000 is busy. Stop the old server with Ctrl+C in its terminal, then restart."
          : "Server could not start.",
      );
      process.exitCode = 1;
    });
}
if (process.argv[1]?.endsWith("server.mjs")) start();
