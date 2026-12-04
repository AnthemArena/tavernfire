import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LINK_KEYS, LINK_MAX, cleanLink, cleanLinks, readLinks } from "./links.ts";

const rules = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");

test("a missing https:// is added and blanks are dropped", () => {
  assert.equal(cleanLink("ko-fi.com/marrow", "Ko-fi"), "https://ko-fi.com/marrow");
  assert.equal(cleanLink("   ", "Ko-fi"), null);
  assert.deepEqual(cleanLinks({ kofi: "ko-fi.com/a", website: "" }), { kofi: "https://ko-fi.com/a" });
});

test("only https addresses with a real host are accepted", () => {
  for (const bad of ["http://example.com", "javascript:alert(1)", "https://localhost", "https://user:pw@example.com", "not a link", "ftp://example.com/x"]) {
    assert.throws(() => cleanLink(bad, "Website"), `${bad} should be refused`);
  }
  assert.throws(() => cleanLink(`https://example.com/${"a".repeat(LINK_MAX)}`, "Website"));
});

test("stored links are read back safely", () => {
  assert.deepEqual(readLinks({ kofi: "https://ko-fi.com/a", website: "http://x.com", other: "https://y.com" }), {
    kofi: "https://ko-fi.com/a",
  });
  assert.deepEqual(readLinks(null), {});
});

test("the link keys and length in the rules match the code", () => {
  const m = rules.match(/l\.keys\(\)\.hasOnly\(\[([^\]]+)\]\)/);
  assert.ok(m, "validLinks not found in firestore.rules");
  const keys = [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1]);
  assert.deepEqual(keys.sort(), [...LINK_KEYS].sort());
  assert.ok(rules.includes(`url.size() <= ${LINK_MAX}`));
});
