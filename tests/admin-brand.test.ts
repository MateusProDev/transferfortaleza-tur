import assert from "node:assert/strict";
import test from "node:test";
import {
  DEVELOPER_CREDIT_NAME,
  DEVELOPER_CREDIT_URL,
  getDeveloperCreditName,
  getDeveloperCreditUrl,
} from "../src/lib/brand";
import { getCatalogWriteError } from "../src/lib/catalog-api-errors";

test("migrates the legacy developer credit to Lucrazi", () => {
  assert.equal(getDeveloperCreditName("TURVIA"), DEVELOPER_CREDIT_NAME);
  assert.equal(getDeveloperCreditUrl("https://transferfortalezatur.com.br/"), DEVELOPER_CREDIT_URL);
});

test("preserves an explicitly blank developer link", () => {
  assert.equal(getDeveloperCreditUrl(""), "");
});

test("surfaces the Firebase error code from catalog writes", () => {
  assert.deepEqual(
    getCatalogWriteError({ code: "permission-denied" }, "Falha ao salvar."),
    {
      error: "Falha ao salvar. Código Firebase: permission-denied.",
      code: "permission-denied",
    },
  );
});
