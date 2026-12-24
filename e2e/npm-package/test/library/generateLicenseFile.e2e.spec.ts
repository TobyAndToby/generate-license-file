import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  callLibraryInNode,
  describeEachLineEnding,
  describeRelativeAndAbsolutePaths,
} from "@generate-license-file/e2e-helpers";
import type { LineEnding } from "generate-license-file";

const allLineEndings: LineEnding[] = ["crlf", "lf"];

describe("generateLicenseFile", () => {
  let temporaryDirectory = "";
  let outputDirectory = "";
  let outputPath = "";

  beforeEach(async () => {
    const prefix = path.join(os.tmpdir(), "generate-license-file-");
    temporaryDirectory = await fs.mkdtemp(prefix);
    outputDirectory = path.join(temporaryDirectory, "output", "path");
    outputPath = path.join(outputDirectory, "filename.txt");
  });

  afterEach(() => fs.rm(temporaryDirectory, { recursive: true, force: true }));

  describeRelativeAndAbsolutePaths("./package.json", packageJsonPath =>
    describeEachLineEnding((lineEnding, lineEndingLiteral) => {
      let lineEndingsNotUnderTest: LineEnding[] = [];

      beforeEach(() => {
        lineEndingsNotUnderTest = allLineEndings.filter(x => x !== lineEnding);
      });

      it("should match snapshot", async () => {
        await callLibraryInNode("generateLicenseFile", packageJsonPath, outputPath, { lineEnding });

        const fileContent = await fs.readFile(outputPath, "utf8");
        expect(fileContent).toMatchSnapshot();
      });

      it("should contain the correct line ending value", async () => {
        const expectedLineEndingValue = lineEndingLiteral;
        await callLibraryInNode("generateLicenseFile", packageJsonPath, outputPath, { lineEnding });

        const fileContent = await fs.readFile(outputPath, "utf8");
        expect(fileContent).toContain(expectedLineEndingValue);
      });

      for (const otherLineEnding of lineEndingsNotUnderTest) {
        it(`should not contain the incorrect line ending value (${otherLineEnding})`, async () => {
          const incorrectLineEndingValue = lineEndingLiteral;
          await callLibraryInNode("generateLicenseFile", packageJsonPath, outputPath, {
            lineEnding,
          });

          const fileContent = await fs.readFile(outputPath, "utf8");
          expect(fileContent).not.toContain(incorrectLineEndingValue);
        });
      }

      it("should write the file to the correct output path", async () => {
        await callLibraryInNode("generateLicenseFile", packageJsonPath, outputPath, { lineEnding });

        const writtenFiles = await fs.readdir(outputDirectory);
        expect(writtenFiles).toEqual(["filename.txt"]);
      });

      it("should create the output directory if it does not exist", async () => {
        await callLibraryInNode("generateLicenseFile", packageJsonPath, outputPath, { lineEnding });

        const directory = await fs.stat(outputDirectory);
        expect(directory.isDirectory()).toBe(true);
      });
    }),
  );

  it("should omit versions when omitVersions is true", async () => {
    await callLibraryInNode("generateLicenseFile", "./package.json", outputPath, {
      omitVersions: true,
    });

    const fileContent = await fs.readFile(outputPath, "utf8");
    expect(fileContent).toMatchSnapshot();
  });
});
