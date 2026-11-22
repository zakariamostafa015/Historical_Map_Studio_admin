import { readdirSync } from "node:fs";

export function validateEmptyBaseline(directory: string) {
  const entries = readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name !== ".gitkeep" || !entry.isFile()) {
      throw new Error(`Unexpected entry in the Phase 00 data directory: ${entry.name}`);
    }
  }
}

if (require.main === module) {
  validateEmptyBaseline("data");
  console.log("Phase 00 data baseline verified: zero canonical collections.");
}
