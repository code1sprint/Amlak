import test from "node:test";
import assert from "node:assert/strict";

import { resolvePublicMarketingHref } from "./public-href.ts";

test("maps featured hashes to /listings by default", () => {
  assert.equal(resolvePublicMarketingHref("#featured"), "/listings");
  assert.equal(resolvePublicMarketingHref("/#featured"), "/listings");
});

test("keeps #featured on home when keepFeaturedHash is set", () => {
  assert.equal(
    resolvePublicMarketingHref("#featured", {
      onHome: true,
      keepFeaturedHash: true,
    }),
    "#featured",
  );
});

test("leaves other home hashes alone", () => {
  assert.equal(resolvePublicMarketingHref("#faq", { onHome: true }), "#faq");
});

test("prefixes hashes off-home", () => {
  assert.equal(resolvePublicMarketingHref("#faq"), "/#faq");
});

test("passes through absolute paths", () => {
  assert.equal(resolvePublicMarketingHref("/about"), "/about");
  assert.equal(resolvePublicMarketingHref("/listings"), "/listings");
});
