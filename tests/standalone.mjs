import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const dom = new JSDOM(readFileSync("Fretwise.html", "utf8"), {
  url: "https://example.test",
  runScripts: "dangerously",
  beforeParse(w) {
    w.scrollTo = () => {};
  },
});
await new Promise((r) => setTimeout(r, 150));
const d = dom.window.document;
assert.equal(d.querySelectorAll(".course").length, 12);
d.querySelector(".hero button").click();
await new Promise((r) => setTimeout(r, 120));
assert.equal(d.querySelectorAll(".instrument [role=button]").length, 150);

console.log("Standalone document rendered 12 courses and 150 fret positions");
for (const [name, count] of [
  ["Technique", 12],
  ["Ear", 16],
]) {
  const button = [...d.querySelectorAll("nav button")].find(
    (b) => b.textContent === name,
  );
  button.click();
  const selector = name === "Ear" ? ".strip" : ".studio .course";
  for(let i=0;i<80&&d.querySelectorAll(selector).length!==count;i++)
    await new Promise((r) => setTimeout(r, 25));
  assert.equal(
    d.querySelectorAll(name === "Ear" ? ".strip" : ".studio .course").length,
    count,
  );
}
dom.window.close();
console.log("Guest edition rendered Technique and Ear");
