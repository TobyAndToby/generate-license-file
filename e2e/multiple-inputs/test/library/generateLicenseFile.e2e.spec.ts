import { afterAll, beforeEach, describe, expect, it, vi } from "bun:test";
import fs from "node:fs/promises";
import { generateLicenseFile } from "generate-license-file";

vi.mock("node:fs/promises", async importOriginal => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    default: { ...actual, writeFile: vi.fn(), mkdir: vi.fn() },
  };
});

describe("generateLicenseFile", () => {
  const mockedWriteFile = vi.mocked(fs.writeFile);

  beforeEach(() => vi.resetAllMocks());
  afterAll(() => vi.restoreAllMocks());

  it("should match snapshot", async () => {
    const inputPaths = ["./package.json", "./../npm-package/package.json"];
    const outputPath = "/output/path.txt";

    await generateLicenseFile(inputPaths, outputPath);

    const fileContent = mockedWriteFile.mock.calls[0][1];
    expect(fileContent).toMatchSnapshot();
  });
});
