import { test } from "node:test";
import assert from "node:assert/strict";
import { answerUrl, shareText } from "./share.ts";

test("the shared text credits the author and links to the answer", () => {
  const url = answerUrl("https://tavernfire.com", "f1", "a1");
  assert.equal(url, "https://tavernfire.com/fires/f1#entry-a1");
  assert.equal(
    shareText({ name: "Marrow", concept: "A bone collector.", authorName: "Dun" }, url),
    "Marrow\nA bone collector.\n\nby Dun on Tavernfire\nhttps://tavernfire.com/fires/f1#entry-a1",
  );
  assert.match(shareText({ name: "X", concept: "Y", authorName: null }, url), /by someone on Tavernfire/);
});
