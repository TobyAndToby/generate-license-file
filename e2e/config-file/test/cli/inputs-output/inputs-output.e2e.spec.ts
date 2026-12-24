import { describe, expect, it } from "bun:test";
import { exec } from "node:child_process";
import fs from "node:fs/promises";
import { promisify } from "node:util";
import { output as outputFileName } from "./config.js";

const execAsync = promisify(exec);

describe("cli", () => {
  it("should match snapshot when inputs and outputs are provided via config file", async () => {
    const configPath = "./test/cli/inputs-output/config.js";

    await execAsync(`node ../../packages/generate-license-file/bin/generate-license-file -c ${configPath}`);

    const result = await fs.readFile(outputFileName, "utf8");
    expect(result).toMatchSnapshot();

    await fs.unlink(outputFileName);
  });
});
