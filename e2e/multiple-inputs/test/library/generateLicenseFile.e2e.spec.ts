import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { callLibraryInNode } from "@generate-license-file/e2e-helpers";

describe("generateLicenseFile", () => {
  let temporaryDirectory = "";

  beforeEach(async () => {
    const prefix = path.join(os.tmpdir(), "generate-license-file-");
    temporaryDirectory = await fs.mkdtemp(prefix);
  });

  afterEach(() => fs.rm(temporaryDirectory, { recursive: true, force: true }));

  it("should match snapshot", async () => {
    const inputPaths = ["./package.json", "./../npm-package/package.json"];
    const outputPath = path.join(temporaryDirectory, "path.txt");

    await callLibraryInNode("generateLicenseFile", inputPaths, outputPath);

    const fileContent = await fs.readFile(outputPath, "utf8");
    expect(fileContent).toMatchSnapshot();
  });
});
