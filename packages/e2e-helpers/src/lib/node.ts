import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { GenerateLicenseFileOptions, GetLicenseFileTextOptions } from "generate-license-file";

/**
 * Calls a function of the built library in a new Node process and returns its result, which has to survive a round
 * trip through JSON.
 *
 * Calling it from the test itself would run it on Bun, and Bun resolves "generate-license-file" to the source files
 * through the tsconfig `paths`. Node resolves it through the package's `exports`, so this covers what gets published,
 * on whichever version of Node is installed.
 */
export const callLibraryInNode = async <Name extends keyof Library>(
  functionName: Name,
  ...args: LibraryArguments[Name]
): Promise<Awaited<ReturnType<Library[Name]>>> => {
  const serialisedCall = JSON.stringify({ functionName, args });
  const { stdout } = await execFileAsync("node", ["--input-type=module", "--eval", script, serialisedCall]);
  return JSON.parse(stdout);
};

type Library = typeof import("generate-license-file");

/** Spelt out because `Parameters` only sees the last overload of an overloaded function */
type LibraryArguments = {
  generateLicenseFile: [input: string | string[], outputPath: string, options?: GenerateLicenseFileOptions];
  getLicenseFileText: [input: string | string[], options?: GetLicenseFileTextOptions];
  getProjectLicenses: Parameters<Library["getProjectLicenses"]>;
};

const execFileAsync = promisify(execFile);

const script = `
  import * as library from "generate-license-file";

  const { functionName, args } = JSON.parse(process.argv[1]);
  const result = await library[functionName](...args);
  const serialisedResult = JSON.stringify(result ?? null);
  process.stdout.write(serialisedResult);
`;
