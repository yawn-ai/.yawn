# RFC 0007 · From a Target selection to a Pulse review

**Draft v1.** This optional [Runtime Profile 0.1](../spec/runtime-profile.md)
extension describes one proposed, confirmed or unresolved relationship.
The host owns event delivery and each decision to act.

## Why this helps

When a person selects a control, they can ask what it is for, which condition
it serves and who should review a change. A work order can answer those
questions. A screenshot or a tally of clicks cannot establish the assignment.

For example, a newly prepared experiment may need someone to check its
success criterion. The [synthetic profile](../examples/target-pulse.v1.yawn)
names the proposed review, worker and condition. The worker can explain the
missing criterion and offer a test. The person responsible for the experiment
can then review that evidence or reject the suggestion.

## Record and projection

Store the value at `extensions["company.yawn/target-pulse-v1"]` in the
canonical `.yawn` profile. The [JSON Schema](../schemas/target-pulse.v1.schema.json)
requires exactly ten fields.

| Field | Meaning |
| --- | --- |
| `version` | The integer `1`. |
| `targetRef` | Stable host reference for the interface item. |
| `purpose` | A short, shareable explanation of the job this item serves. |
| `trigger` | `experiment.prepared`, `signal.changed` or `target.selected`. |
| `jobRef` | Reference to the specific work order, or `null` if unknown. |
| `workerRef` | Reference to the responsible worker, or `null` if unknown. |
| `conditionRef` | Reference to the condition the work serves, or `null` if unknown. |
| `state` | `unresolved` when the mapping is unclear, `proposed` for review, or `confirmed` when both job and worker are identified and the host has verified the relationship. |
| `weight` | A finite number in the host's units, or `null` if unknown. Preserve a measured zero. |
| `selfAuthorizationAllowed` | Always `false`. |

References are opaque. Each string must have 1–1000 Unicode code points
including at least one non-whitespace character. Keep names, private labels,
raw signals, credentials and screen contents out of these fields.

The [sidecar](../examples/target-pulse.v1.yml) is the extension value alone
in JSON syntax, a subset of YAML 1.2. It has no wrapper, independent identity
or adoption history. Regenerate it from the current profile if they differ.
The canonical record keeps its `.yawn` extension.

## What the host must check

1. Resolve the target in the active company and the viewer's authorized scope.
   Keep missing links unresolved. An inferred relationship needs review.
2. Match the selected event against a trusted host event. Use the host's stable
   event ID and binding revision to collapse retries. Suppress events caused
   by the same review so a proposal cannot trigger itself indefinitely.
3. Check current assignment, visibility, approvals and spending limits before
   any effect. A `confirmed` value with two plausible references still needs
   verification. A stale assignment or revoked grant must stop dispatch.
4. Keep the event, evidence, prior weight, rationale and resulting decision in
   the authorized host history. Let the person inspect and reverse a change.
   Repeated signals can bring a gap forward for review. Frequency alone cannot
   prove usefulness or grant a worker more authority.

## Alternatives, compatibility and verification

Using visible button text as an identifier breaks when a translation changes.
Letting the sidecar supply an action or a grant would let a copied file
authorize work. Both cases are outside this proposal.

No existing profile needs migration. Hosts without this extension can ignore
it. Removing it in a new revision retires the projection while preserving
the earlier record. Consumers that recognize the extension must validate it
separately from the base profile and hold unsupported shapes for review.

From the repository root after `npm ci`, print the projection and run the
[conformance tests](../tests/target-pulse.v1.test.mjs).

```sh
node scripts/project-target-pulse.mjs examples/target-pulse.v1.yawn
node --test tests/target-pulse.v1.test.mjs
```

The tests check the schema, sidecar equality, rejection of incomplete
confirmations and the absence of additional runtime capabilities. A host
must separately demonstrate replay handling, scope checks and reversals.
The unit of weight and the local process for confirming a binding remain
host choices. This proposal has no adoption or execution receipt.
