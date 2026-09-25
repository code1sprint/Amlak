import assert from "node:assert/strict";
import { test } from "node:test";

import {
  allowedDealTransitions,
  isDealTerminal,
} from "./deal-transitions.ts";

test("OPEN can close or cancel", () => {
  assert.deepEqual(allowedDealTransitions("OPEN"), ["CLOSED", "CANCELLED"]);
});

test("legacy mid-pipeline statuses behave as OPEN", () => {
  assert.deepEqual(allowedDealTransitions("ACTIVE_NEGOTIATION"), [
    "CLOSED",
    "CANCELLED",
  ]);
  assert.equal(isDealTerminal("AGREED"), false);
});

test("CLOSED and CANCELLED are terminal", () => {
  assert.deepEqual(allowedDealTransitions("CLOSED"), []);
  assert.deepEqual(allowedDealTransitions("CANCELLED"), []);
  assert.equal(isDealTerminal("CLOSED"), true);
  assert.equal(isDealTerminal("CANCELLED"), true);
});
