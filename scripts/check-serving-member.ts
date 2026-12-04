// Run: npx tsx scripts/check-serving-member.ts
import assert from "node:assert/strict";
import { servingMember } from "../lib/contact";

assert.equal(servingMember("Winnipeg"), servingMember("winnipeg, MB")); // chat vs form format
assert.ok(servingMember("Winnipeg"));
assert.ok(servingMember("Red Deer, AB"));
assert.equal(servingMember("Toronto"), undefined);
assert.equal(servingMember(""), undefined);
assert.equal(servingMember("Other"), undefined);
console.log("serving-member: all checks passed", servingMember("Winnipeg"), "/", servingMember("Calgary"));
