import { mkdir, writeFile } from "node:fs/promises";
import { z } from "zod";
import { specSchema } from "../src/core/spec.ts";

const schema = {
  ...z.toJSONSchema(specSchema, { io: "input" }),
  title: "hypelist-sync spec",
};

await mkdir("schema", { recursive: true });
await writeFile("schema/hypelist-sync.schema.json", `${JSON.stringify(schema, null, 2)}\n`);
console.log("Wrote schema/hypelist-sync.schema.json");
