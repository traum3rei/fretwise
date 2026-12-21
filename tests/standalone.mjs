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
dom.window.close();
console.log("Standalone document rendered 12 courses and 150 fret positions");
