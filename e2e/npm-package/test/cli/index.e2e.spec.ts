import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { exec } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { describeEachLineEnding, describeRelativeAndAbsolutePaths } from "@generate-license-file/e2e-helpers";
import type { LineEnding } from "generate-license-file";

const execAsync = promisify(exec);

const allLineEndings: LineEnding[] = ["crlf", "lf"];

describe("cli", () => {
  describeRelativeAndAbsolutePaths("./package.json", packageJsonPath => {
    let outputFileName = "";

    let input = "";
    let output = "";

    let requiresUnlink = true;

    beforeEach(() => {
      outputFileName = `test-${Math.floor(Math.random() * 1000)}.txt`;

      input = packageJsonPath;
      output = `${path.dirname(packageJsonPath)}/${outputFileName}`;

      requiresUnlink = true;
    });

    afterEach(async () => {
      if (requiresUnlink) {
        await fs.unlink(output);
      }
    });

    it("should match snapshot with just --input and --output", async () => {
      await execAsync(
        `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output}`,
      );

      const result = await fs.readFile(output, "utf8");
      expect(result).toMatchSnapshot();
    });

    it("should match snapshot with --output given before --input", async () => {
      await execAsync(
        `node ../../packages/generate-license-file/bin/generate-license-file --output ${output} --input ${input}`,
      );

      const result = await fs.readFile(output, "utf8");
      expect(result).toMatchSnapshot();
    });

    it("should match snapshot using -i and -o", async () => {
      await execAsync(`node ../../packages/generate-license-file/bin/generate-license-file -i ${input} -o ${output}`);

      const result = await fs.readFile(output, "utf8");
      expect(result).toMatchSnapshot();
    });

    it("should match snapshot with --input and --output wrapped in double quotes", async () => {
      await execAsync(
        `node ../../packages/generate-license-file/bin/generate-license-file --input "${input}" --output "${output}"`,
      );

      const result = await fs.readFile(output, "utf8");
      expect(result).toMatchSnapshot();
    });

    describe("overwrite", () => {
      it("should overwrite the file if --overwrite is given", async () => {
        const fileContent = "File content to be overwritten";

        await fs.writeFile(output, fileContent);

        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --overwrite`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).not.toMatch(fileContent);
      });
    });

    describeEachLineEnding((lineEnding, lineEndingLiteral) => {
      let lineEndingsNotUnderTest: LineEnding[] = [];

      beforeEach(() => {
        lineEndingsNotUnderTest = allLineEndings.filter(x => x !== lineEnding);
      });

      it("should match snapshot when --eol is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --eol ${lineEnding}`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).toMatchSnapshot();
      });

      it("should contain the correct line ending value", async () => {
        const expectedLineEndingValue = lineEndingLiteral;

        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --eol ${lineEnding}`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).toContain(`package!${expectedLineEndingValue}https://`);
      });

      for (const otherLineEnding of lineEndingsNotUnderTest) {
        it(`should not contain the incorrect line ending value (${otherLineEnding})`, async () => {
          const incorrectLineEndingValue = lineEndingLiteral;

          await execAsync(
            `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --eol ${lineEnding}`,
          );

          const result = await fs.readFile(output, "utf8");
          expect(result).not.toContain(`package!${incorrectLineEndingValue}https://`);
        });
      }
    });

    describe("no-spinner", () => {
      it("should match snapshot when --no-spinner is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --no-spinner`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).toMatchSnapshot();
      });
    });

    describe("ci", () => {
      it("should match snapshot when --ci is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --ci`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).toMatchSnapshot();
      });
    });

    describe("omit-versions", () => {
      it("should match snapshot when --omit-versions is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --omit-versions`,
        );

        const result = await fs.readFile(output, "utf8");
        expect(result).toMatchSnapshot();
      });
    });

    describe("version", () => {
      beforeEach(() => (requiresUnlink = false));

      it("should not produce an output when --version is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --input ${input} --output ${output} --version`,
        );

        await expect(fs.stat(output)).rejects.toThrow();
      });

      it("should not produce an output when -v is given", async () => {
        await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file -i ${input} -o ${output} -v`,
        );

        await expect(fs.stat(output)).rejects.toThrow();
      });

      it("should return the current version when --version is given", async () => {
        const { version: versionInPackageJson } = JSON.parse(
          await fs.readFile("../../packages/generate-license-file/package.json", "utf8"),
        );

        const { stdout } = await execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --version`,
        );

        expect(stdout.trim()).toBe(`v${versionInPackageJson}`);
      });

      it("should return the current version when -v is given", async () => {
        const { version: versionInPackageJson } = JSON.parse(
          await fs.readFile("../../packages/generate-license-file/package.json", "utf8"),
        );

        const { stdout } = await execAsync(`node ../../packages/generate-license-file/bin/generate-license-file -v`);

        expect(stdout.trim()).toBe(`v${versionInPackageJson}`);
      });
    });
  });

  describe("input validation", () => {
    it("should fail without producing an output when the input is not named package.json", async () => {
      const output = `test-${Math.floor(Math.random() * 1000)}.txt`;

      await expect(
        execAsync(
          `node ../../packages/generate-license-file/bin/generate-license-file --ci --input ./package2.json --output ${output}`,
        ),
      ).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining("./package2.json is not named package.json"),
      });

      await expect(fs.stat(output)).rejects.toThrow();
    });
  });
});
