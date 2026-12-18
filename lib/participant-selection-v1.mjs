// SPDX-License-Identifier: MIT
// Pure policy checks. Provide a validated packet and a locally verified
// session snapshot. Never accept the snapshot from the packet or its sender.
const reference = /^[0-9a-f]{32}$/
const handle = /^[a-z][a-z0-9-]{0,31}$/
function safeName(part) {
  return typeof part === "string" && handle.test(part) && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(part)
}
export function conversationPath(owner, peer) {
  if (!safeName(owner) || !safeName(peer) || peer === owner) return null
  return ["yawn-ai", "yawn-company", "signals", "users", owner, "chat", peer].join("/")
}
const deny = Object.freeze({ view: "unavailable", canShare: false, canDelegate: false })
const noExtra = (obj, keys) => !!obj && typeof obj === "object" && !Array.isArray(obj) &&
  [null, Object.prototype].includes(Object.getPrototypeOf(obj)) && Object.keys(obj).every(k => keys.includes(k))
const token = value => typeof value === "string" && reference.test(value)
export function reviewSelection(packet, local) {
  if (!noExtra(packet, ["format","audience","authority","source","question","state","canDelegate","includeMedia"]) ||
      packet.format !== "yawn.participant-selection/v1" || packet.audience !== "only_me" ||
      packet.authority !== "none" || packet.state !== "proposal" || packet.includeMedia !== false ||
      packet.canDelegate !== false || typeof packet.question !== "string" || !packet.question.trim() ||
      [...packet.question].length > 500 || !noExtra(packet.source, ["service","message","picture"])) return deny
  const src = packet.source
  if (src.service !== "signal" || !token(src.message) || !local || local.local !== true || local.human !== true ||
      local.role !== "owner" || !token(local.actor) || local.actor !== local.owner ||
      !token(local.company) || !(local.approvedCompanies instanceof Set) || !local.approvedCompanies.has(local.company) ||
      !Number.isSafeInteger(local.revision) || local.revision < 1 || local.revision !== local.expectedRevision ||
      local.message !== src.message || local.takenBack !== false) return deny
  if (!Object.hasOwn(src,"picture")) return { ...deny, view: "message" }
  const slot = local.slot
  if (!token(src.picture) || !noExtra(slot, ["format","audience","authority","message","picture","state","evidence","includeMedia","canDelegate","canShare"]) ||
      slot.format !== "yawn.participant-picture/v1" || slot.authority !== "none" || slot.audience !== "only_me" ||
      slot.message !== src.message || slot.picture !== src.picture || slot.includeMedia !== false ||
      slot.canDelegate !== false || slot.canShare !== false) return deny
  if (slot.state === "missing" && slot.evidence === "unavailable") return { ...deny, view: "missing" }
  if (slot.state === "possible" && slot.evidence === "review_needed") return { ...deny, view: "review" }
  if (slot.state === "matched" && slot.evidence === "independent_metadata") return { ...deny, view: "labelled_match" }
  if (slot.state === "saved" && slot.evidence === "export_id") return { ...deny, view: "saved" }
  return deny
}
