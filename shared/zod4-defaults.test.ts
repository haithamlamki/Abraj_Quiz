import test from "node:test";
import assert from "node:assert/strict";
import {
  brandingSchema,
  insertBankQuestionSchema,
  insertTenantSchema,
  partialWithoutDefaults,
  updateTenantSchema,
} from "./schema";

// Regression guards for the zod 3 -> 4 upgrade. Zod 4 changed two default
// semantics that type-checking cannot catch:
//  1. .default() now applies inside .optional(), so .partial() fills absent
//     keys with defaults (a PATCH would overwrite stored values).
//  2. .default({}) short-circuits (returns {} without parsing it), so nested
//     object defaults vanish. .prefault({}) restores the zod-3 behavior.

test("tenant PATCH leaves absent keys absent (no domains/status/branding wipe)", () => {
  const parsed = updateTenantSchema.parse({ name: "Renamed" });
  assert.deepEqual(parsed, { name: "Renamed" });
});

test("tenant PATCH with partial branding does not inject branding defaults", () => {
  const parsed = updateTenantSchema.parse({ branding: { appName: "X" } });
  assert.deepEqual(parsed, { branding: { appName: "X" } });
});

test("tenant PATCH still fills nested defaults inside a provided object", () => {
  const parsed = updateTenantSchema.parse({ branding: { colors: { primary: "red" } } });
  assert.deepEqual(parsed.branding?.colors, { primary: "red", secondary: "hsl(184, 85%, 35%)" });
});

test("tenant insert keeps its defaults", () => {
  const parsed = insertTenantSchema.parse({ slug: "t", name: "T" });
  assert.deepEqual(parsed, { slug: "t", name: "T", domains: [], branding: {}, features: {}, status: "active" });
});

test("brandingSchema.parse({}) resolves nested color and pdf defaults", () => {
  const parsed = brandingSchema.parse({});
  assert.equal(parsed.colors.primary, "hsl(184, 100%, 47%)");
  assert.equal(parsed.colors.secondary, "hsl(184, 85%, 35%)");
  assert.deepEqual(parsed.pdf.primaryColor, [1, 158, 189]);
});

test("bank question partial update omits tags when not provided", () => {
  const parsed = partialWithoutDefaults(insertBankQuestionSchema).parse({ subject: "math" });
  assert.equal("tags" in parsed, false);
});
