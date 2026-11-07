import test from "node:test";
import assert from "node:assert/strict";
import {
  extractInternalEntities,
  tokenizeTextWithLinks,
} from "./internal-links.ts";

test("extractInternalEntities handles absolute and relative property URLs", () => {
  const text = "لطفا این فایل https://crm.amlak.ir/properties/prop-101 و همچنین /properties/prop-102 را بررسی کنید.";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 2);
  assert.equal(entities[0].type, "property");
  assert.equal(entities[0].id, "prop-101");
  assert.equal(entities[1].type, "property");
  assert.equal(entities[1].id, "prop-102");
});

test("extractInternalEntities handles listings, customers and deals", () => {
  const text = "ملک: /listings/item-99، مشتری: /customers/cust-555 و قرارداد: /deals/deal-888";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 3);
  assert.equal(entities[0].type, "property");
  assert.equal(entities[0].id, "item-99");
  assert.equal(entities[1].type, "customer");
  assert.equal(entities[1].id, "cust-555");
  assert.equal(entities[2].type, "deal");
  assert.equal(entities[2].id, "deal-888");
});

test("extractInternalEntities converts /properties/new and /properties/sheets into page preview cards", () => {
  const text = "به صفحه /properties/new یا /properties/sheets بروید";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 2);
  assert.equal(entities[0].type, "page");
  assert.equal(entities[0].pathname, "/properties/new");
  assert.equal(entities[0].pageMeta?.title, "ثبت ملک جدید");

  assert.equal(entities[1].type, "page");
  assert.equal(entities[1].pathname, "/properties/sheets");
  assert.equal(entities[1].pageMeta?.title, "شیت و چاپ املاک");
});

test("extractInternalEntities recognizes general dashboard pages like /dashboard, /map, /settings, /reports", () => {
  const text = "برو توی https://crm.amlak.com/dashboard بعدش /map و نهایتا /settings";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 3);
  assert.equal(entities[0].type, "page");
  assert.equal(entities[0].pathname, "/dashboard");
  assert.equal(entities[0].pageMeta?.title, "داشبورد مدیریت");

  assert.equal(entities[1].type, "page");
  assert.equal(entities[1].pathname, "/map");
  assert.equal(entities[1].pageMeta?.title, "نقشه هوشمند املاک");

  assert.equal(entities[2].type, "page");
  assert.equal(entities[2].pathname, "/settings");
  assert.equal(entities[2].pageMeta?.title, "تنظیمات سامانه");
});

test("extractInternalEntities strips trailing punctuation and handles query params", () => {
  const text = "مشاهده کنید: /properties/prop-777?tab=details&view=map. عالی است!";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 1);
  assert.equal(entities[0].type, "property");
  assert.equal(entities[0].id, "prop-777");
});

test("extractInternalEntities deduplicates same entity", () => {
  const text = "/dashboard و دوباره https://site.com/dashboard";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 1);
  assert.equal(entities[0].pathname, "/dashboard");
});

test("extractInternalEntities recognizes support article links with slug", () => {
  const text = "این مقاله رو حتما بخون: https://crm.amlak.com/support/articles/customer-management بسیار مفیده";
  const entities = extractInternalEntities(text);

  assert.equal(entities.length, 1);
  assert.equal(entities[0].type, "article");
  assert.equal(entities[0].id, "customer-management");
  assert.equal(entities[0].pathname, "/support/articles/customer-management");
});

test("tokenizeTextWithLinks tokenizes text and links correctly for internal pages", () => {
  const text = "سلام صفحه /dashboard رو چک کن";
  const tokens = tokenizeTextWithLinks(text);

  assert.equal(tokens.length, 3);
  assert.equal(tokens[0].type, "text");
  assert.equal(tokens[0].content, "سلام صفحه ");
  assert.equal(tokens[1].type, "link");
  assert.equal(tokens[1].content, "/dashboard");
  assert.equal(tokens[1].isInternal, true);
  assert.equal(tokens[2].type, "text");
  assert.equal(tokens[2].content, " رو چک کن");
});
