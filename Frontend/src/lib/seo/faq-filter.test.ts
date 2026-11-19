import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filterSafeFaqItems, isSafeFaqForSchema } from "./faq-filter.ts";

describe("isSafeFaqForSchema", () => {
  it("keeps ordinary fee FAQ", () => {
    assert.equal(
      isSafeFaqForSchema({
        q: "هزینه خدمات املاک پالیز چقدر است؟",
        a: "مشاوره اولیه رایگان است و کارمزد پیش از قرارداد اعلام می‌شود.",
      }),
      true,
    );
  });

  it("rejects app and absolute-legal overclaims", () => {
    assert.equal(
      isSafeFaqForSchema({
        q: "آیا اپلیکیشن موبایل دارید؟",
        a: "بله برای اندروید و iOS.",
      }),
      false,
    );
    assert.equal(
      isSafeFaqForSchema({
        q: "آیا املاک تأیید شده‌اند؟",
        a: "بله. تمام املاک پیش از انتشار تأیید سندی می‌شوند.",
      }),
      false,
    );
  });

  it("filterSafeFaqItems drops unsafe only", () => {
    const out = filterSafeFaqItems([
      { q: "چطور ثبت کنم؟", a: "با هماهنگی مشاوران ثبت کنید." },
      { q: "اپ؟", a: "اندروید و iOS آماده است." },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.q, "چطور ثبت کنم؟");
  });
});
