import { test } from "node:test";
import assert from "node:assert/strict";
import { answerUrl, fireUrl, kindPhrase, shareFireText, shareText } from "./share.ts";

test("the shared text credits the author and links to the answer", () => {
  const url = answerUrl("https://tavernfire.com", "f1", "a1");
  assert.equal(url, "https://tavernfire.com/fires/f1#entry-a1");
  assert.equal(
    shareText({ name: "Marrow", concept: "A bone collector.", authorName: "Dun" }, url),
    "Marrow\nA bone collector.\n\nby Dun on Tavernfire\nhttps://tavernfire.com/fires/f1#entry-a1",
  );
  assert.match(shareText({ name: "X", concept: "Y", authorName: null }, url), /by someone on Tavernfire/);
});

test("a shared fire asks the question and links to the fire", () => {
  assert.equal(
    shareFireText(["Rust", "Lantern", "Oath"], "an NPC", fireUrl("https://tavernfire.com", "f1")),
    "Three sparks: Rust, Lantern, Oath. Can you make an NPC from all three? Answer on Tavernfire\nhttps://tavernfire.com/fires/f1",
  );
});

test("each type reads naturally in the shared sentence", () => {
  assert.equal(kindPhrase("npc"), "an NPC");
  assert.equal(kindPhrase("item"), "an item");
  assert.equal(kindPhrase("unknown"), "something");
});
