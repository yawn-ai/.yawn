import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse } from "yaml";
import {
  parseRuntimeProfile, resolveRuntimeConfig, semanticProfileHash,
} from "../lib/runtime-profile-v0.1.mjs";
import { projectTargetPulse } from "../scripts/project-target-pulse.mjs";

const sample = (suffix) => readFile(new URL("../examples/target-pulse.v1." + suffix, import.meta.url), "utf8");
const text = await sample("yawn");
const profile = parseRuntimeProfile(text);
const key = "company.yawn/target-pulse-v1";
const pulse = profile.extensions[key];
const withPulse = (value) => JSON.stringify({ ...profile, extensions: { [key]: value } });
const project = (changes) => JSON.parse(projectTargetPulse(withPulse({ ...pulse, ...changes })));

test("the JSON-compatible YAML sidecar holds exactly one extension value", async () => {
  const sidecar = await sample("yml");
  assert.deepEqual(JSON.parse(sidecar), pulse);
  assert.deepEqual(parse(sidecar), pulse);
  assert.equal(projectTargetPulse(text), sidecar.replaceAll("\r\n", "\n"));
  assert.throws(() => parseRuntimeProfile(sidecar));
  assert.throws(() => projectTargetPulse(withPulse(undefined)));
});

test("only the declared events and states can be projected, and zero differs from unknown", () => {
  for (const trigger of ["experiment.prepared", "signal.changed", "target.selected"]) {
    for (const state of ["unresolved", "proposed", "confirmed"]) {
      const value = project({ trigger, state, weight: 0 });
      assert.deepEqual(value, { ...pulse, trigger, state, weight: 0 });
    }
  }
  const missing = { jobRef: null, workerRef: null, conditionRef: null, weight: null, state: "unresolved" };
  assert.deepEqual(project(missing), { ...pulse, ...missing });
  for (const field of ["jobRef", "workerRef"]) {
    assert.throws(() => project({ state: "confirmed", [field]: null }));
  }
  assert.equal(project({ state: "confirmed", conditionRef: null }).conditionRef, null);
});

test("missing keys, extra fields, unsupported versions and attempts to grant authority fail closed", () => {
  for (const name of Object.keys(pulse)) assert.throws(() => project({ [name]: undefined }));
  for (const change of [
    { version: 2 }, { trigger: "*" }, { state: "approved" }, { selfAuthorizationAllowed: true },
    { grant: true }, { label: "extra" }, { weight: "0.75" }, { conditionRef: [] },
  ]) assert.throws(() => project(change));
  assert.throws(() => projectTargetPulse(text.replace("0.25", ".inf")));
  assert.throws(() => projectTargetPulse(text + "    state: confirmed\n"));
});

test("opaque references and purpose are bounded, nonblank strings", () => {
  for (const name of ["targetRef", "jobRef", "workerRef", "conditionRef", "purpose"]) {
    for (const input of ["", "  \t", "x".repeat(1001), 7]) assert.throws(() => project({ [name]: input }));
    const opaque = "x".repeat(1000);
    assert.equal(project({ [name]: opaque })[name], opaque);
  }
  for (const name of ["targetRef", "purpose"]) assert.throws(() => project({ [name]: null }));
});

test("a confirmed link changes the document hash and grants no runtime capability", () => {
  const confirmed = parseRuntimeProfile(withPulse({ ...pulse, state: "confirmed", weight: 100 }));
  assert.notEqual(semanticProfileHash(confirmed), semanticProfileHash(profile));
  const result = resolveRuntimeConfig(confirmed.id, [confirmed]);
  assert.equal(result.status, "resolved");
  assert.deepEqual(result.config.capabilities, []);
  assert.deepEqual(result.config.rules, []);
  assert.equal(Object.hasOwn(result.config, "grants"), false);
});
