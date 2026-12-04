import { test } from "node:test";
import assert from "node:assert/strict";
import { answerPost, answerUrl, firePost, kindNoun, shareIntentUrl, shareText, teaser } from "./share.ts";

test("the shared text credits the author and links to the answer", () => {
  const url = answerUrl("https://tavernfire.com", "f1", "a1");
  assert.equal(url, "https://tavernfire.com/fires/f1#entry-a1");
  assert.equal(
    shareText({ name: "Marrow", concept: "A bone collector.", authorName: "Dun" }, url),
    "Marrow\nA bone collector.\n\nby Dun on Tavernfire\nhttps://tavernfire.com/fires/f1#entry-a1",
  );
  assert.match(shareText({ name: "X", concept: "Y", authorName: null }, url), /by someone on Tavernfire/);
});

test("each place gets an address that pre-fills the post and the link", () => {
  const url = "https://tavernfire.com/fires/f1#entry-a1";
  const post = answerPost("Marrow & Co", "A bone collector.", "Dun");
  assert.equal(post, "Marrow & Co: A bone collector. (by Dun on Tavernfire)");
  const bsky = new URL(shareIntentUrl("bluesky", post, url));
  assert.equal(bsky.origin, "https://bsky.app");
  assert.equal(bsky.searchParams.get("text"), `${post}\n${url}`);
  const x = new URL(shareIntentUrl("x", post, url));
  assert.equal(x.searchParams.get("text"), post);
  assert.equal(x.searchParams.get("url"), url);
  const reddit = new URL(shareIntentUrl("reddit", post, url));
  assert.equal(reddit.searchParams.get("title"), post);
  assert.equal(reddit.searchParams.get("url"), url);
});

test("a shared fire asks the question and credits the lighter", () => {
  assert.equal(
    firePost(["Bulbous", "Slimy", "Underdark"], "creature", "LightReign"),
    "Bulbous, Slimy, Underdark. What creature fits all three? Lit by LightReign on Tavernfire",
  );
  assert.equal(firePost(["A", "B", "C"], "npc", "Dun"), "A, B, C. What NPC fits all three? Lit by Dun on Tavernfire");
  assert.equal(firePost(["A", "B", "C"], "culture", "Dun"), "A, B, C. What fits all three? Lit by Dun on Tavernfire");
  assert.equal(kindNoun("item"), "item");
  assert.equal(kindNoun("nope"), null);
});

test("a long idea is cut at a word; a short one is kept whole", () => {
  assert.equal(teaser("Slug creature"), "Slug creature");
  const long = "A slow grey slug the size of a horse that sings to the walls of the cave and eats the light from lanterns when no one is watching it closely.";
  const t = teaser(long);
  assert.ok(t.endsWith("\u2026"));
  assert.ok(t.length <= 121);
  assert.ok(long.startsWith(t.slice(0, -1)));
  assert.ok(!t.slice(0, -1).endsWith(" "));
  assert.equal(teaser("  spaced \n out  "), "spaced out");
});
