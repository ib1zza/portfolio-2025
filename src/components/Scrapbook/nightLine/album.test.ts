import { expect, it } from "vitest";
import { printShow } from "./album";

it("keeps both Night Line typefaces available offline without allowing remote fonts", () => {
  const png = "data:image/png;base64,AA==";
  const html = printShow({ background: png, pictures: [png] }, "Night Line", []);
  const page = new DOMParser().parseFromString(html, "text/html");
  const policy = page.querySelector<HTMLMetaElement>('meta[http-equiv="Content-Security-Policy"]');
  expect(policy?.content).toContain("default-src 'none';");
  expect(policy?.content).toContain("font-src data:;");

  const css = page.querySelector("style")?.textContent ?? "";
  const faces = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  expect(faces).toHaveLength(2);
  for (const name of ["ChiKareGo2", "FindersKeepers"]) {
    const face = faces.find(rule => rule.includes(name));
    expect(face).toContain("data:font/woff2;base64,");
  }
});
