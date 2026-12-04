import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeFields } from "./server-firestore.ts";
import { fireImageText, firePreview, profilePreview } from "./previews.ts";

const wire = {
  sparks: { arrayValue: { values: [{ stringValue: "Bulbous" }, { stringValue: "Slimy" }, { stringValue: "Underdark" }] } },
  kind: { stringValue: "creature" },
  moderation: { stringValue: "ok" },
  requesterName: { stringValue: "LightReign" },
  answerCount: { integerValue: "1" },
  topAnswer: { mapValue: { fields: { name: { stringValue: "Gargler" }, snippet: { stringValue: "Slug creature" }, author: { nullValue: null } } } },
};

test("Firestore's typed values are read into plain ones", () => {
  const d = decodeFields(wire);
  assert.deepEqual(d.sparks, ["Bulbous", "Slimy", "Underdark"]);
  assert.equal(d.answerCount, 1);
  assert.deepEqual(d.topAnswer, { name: "Gargler", snippet: "Slug creature", author: null });
});

test("a fire's preview names its sparks, asks the question and shows the top answer", () => {
  const p = firePreview("abc", decodeFields(wire));
  assert.ok(p);
  assert.equal(p.title, "Bulbous, Slimy, Underdark (Creature)");
  assert.equal(p.description, "What creature fits all three? Lit by LightReign. Top answer: Gargler.");
  assert.equal(p.image, "/og/fire/abc");
});

test("a fire with no answers invites the first one", () => {
  const d = decodeFields({ ...wire, answerCount: { integerValue: "0" }, topAnswer: { nullValue: null } });
  assert.match(firePreview("abc", d)!.description, /No answers yet. Be the first./);
});

test("hidden or unreadable fires get no special preview", () => {
  assert.equal(firePreview("abc", null), null);
  assert.equal(firePreview("abc", decodeFields({ ...wire, moderation: { stringValue: "hidden" } })), null);
  assert.equal(firePreview("abc", decodeFields({ ...wire, sparks: { arrayValue: { values: [{ stringValue: "One" }] } } })), null);
  assert.equal(fireImageText(null), null);
});

test("the picture text is kept short", () => {
  const d = decodeFields({
    ...wire,
    sparks: { arrayValue: { values: [{ stringValue: "A".repeat(40) }, { stringValue: "B" }, { stringValue: "C" }] } },
  });
  const t = fireImageText(d)!;
  assert.ok(t.sparks[0].length <= 22);
  assert.equal(t.line, "What creature fits all three?");
  assert.equal(t.footer, "Lit by LightReign");
});

test("a profile's preview gives the name, rank and the bio", () => {
  const p = profilePreview({ displayName: "Marrow", xp: 60, bio: "I make bones." });
  assert.equal(p!.title, "Marrow");
  assert.equal(p!.description, "Flamebearer on Tavernfire. I make bones.");
  assert.equal(profilePreview({ displayName: null }), null);
});
