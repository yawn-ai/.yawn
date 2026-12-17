import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { parseRuntimeProfile } from "../lib/runtime-profile-v0.1.mjs";
import schema from "../schemas/target-pulse.v1.schema.json" with { type: "json" };

const key = "company.yawn/target-pulse-v1";
const valid = new Ajv2020({ strict: true }).compile(schema);

// Consume the bounded profile format. Never resolve references or dispatch work.
export function projectTargetPulse(text) {
  const pulse = parseRuntimeProfile(text).extensions?.[key];
  if (!valid(pulse)) throw new Error("Missing or invalid Target and Pulse v1 binding.");
  return JSON.stringify(pulse, null, 2) + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3 || !process.argv[2].endsWith(".yawn")) {
    console.error("Usage: node scripts/project-target-pulse.mjs path/to/profile.yawn");
    process.exitCode = 1;
  } else {
    try {
      process.stdout.write(projectTargetPulse(await readFile(process.argv[2], "utf8")));
    } catch {
      console.error("Could not read a valid Target and Pulse v1 binding from this profile.");
      process.exitCode = 1;
    }
  }
}
