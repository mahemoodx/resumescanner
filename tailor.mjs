import { matchingSkills, skillPosition } from "./score.mjs";
export const heading =
  /^(?:(?:professional|career|personal|executive) (?:summary|profile|objective)|summary|about me|objective|profile|(?:technical |core |professional |key |soft |hard )?skills|technologies|core competencies|(?:work |professional |relevant |internship |industry )?experience|employment(?: history)?|education(?:al qualifications)?|(?:academic |personal |selected |key )?projects?|internships?|certifications?|courses|training|achievements|awards|languages|interests|publications|volunteering|leadership|references|additional information)\s*:?$/i;
const skillHead =
  /^(?:(?:technical|core|professional|key|soft|hard) skills|skills|technologies|core competencies):?$/i;
const bullet = /^[•▪●‣*–-]\s+/;
export function tailor(source, job, ai) {
  // Only reorder standalone skill names and complete adjacent bullet sentences.
  // Job text and generated text are never copied into the document.
  const lines = source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((t) => t.trim());
  if (/^[^@|]{2,48}\s*\|\s*[^|]*@/.test(lines[0])) {
    const [title, ...contact] = lines[0].split("|");
    lines.splice(0, 1, title.trim(), contact.join("|").trim());
  }
  const out = [],
    chosen = ai?.source?.trim();
  let inSkills = false,
    moved = 0,
    prioritized = false;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (heading.test(line)) inSkills = skillHead.test(line);
    const label = line.match(
      /^((?:(?:technical|core|professional|key|soft|hard) skills|skills|technologies|tools|frameworks|programming languages)\s*:\s*)(.+)$/i,
    );
    const list = label ? label[2] : line;
    if ((label || inSkills) && list.includes(",")) {
      const parts = list.split(",").map((t) => t.trim());
      const order = new Map(
        parts.map((name) => [name, skillPosition(name, job)]),
      );
      if (parts.every((name) => order.get(name) !== null)) {
        const sorted = parts
          .slice()
          .sort((a, b) => order.get(a) - order.get(b));
        if (sorted.some((t, k) => t !== parts[k])) {
          line = (label?.[1] || "") + sorted.join(", ");
          moved++;
        }
      }
    }
    if (bullet.test(line)) {
      let end = i + 1;
      while (end < lines.length && bullet.test(lines[end])) end++;
      const run = lines.slice(i, end);
      const rank = (t) =>
        matchingSkills(t, job).length * 2 +
        Number(!!chosen && t.includes(chosen));
      if (
        run.length > 1 &&
        run.every(
          (t) =>
            /^(built|developed|designed|analyzed|analysed|implemented|managed|led|created|delivered|maintained|automated|reduced|increased|improved|supported|coordinated|organized|launched)\b/i.test(
              t.replace(bullet, ""),
            ) &&
            /[.!?]$/.test(t) &&
            !/(?:19|20)\d\d|\b(?:present|previously|then|afterward|subsequently|this|these|that|those)\b/i.test(
              t,
            ),
        ) &&
        (!lines[end] || heading.test(lines[end]))
      ) {
        const sorted = run.slice().sort((a, b) => rank(b) - rank(a));
        if (sorted.some((t, k) => t !== run[k])) {
          moved++;
          prioritized =
            (!!chosen && sorted.some((t) => t.includes(chosen))) || prioritized;
        }
        out.push(...sorted);
        i = end - 1;
        continue;
      }
    }
    out.push(line);
  }
  return {
    text: out
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
    moved,
    prioritized,
  };
}
