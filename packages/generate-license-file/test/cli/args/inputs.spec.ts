import { afterAll, beforeEach, describe, expect, it, vi } from "bun:test";
import enquirer from "enquirer";
import { Inputs } from "../../../src/lib/cli/args/inputs";
import type { CombinedConfig } from "../../../src/lib/cli/commands/main";
import { spinner } from "../../../src/lib/cli/spinner";
import { doesFileExist } from "../../../src/lib/utils/file.utils";

vi.mock("../../../src/lib/utils/file.utils", () => ({
  doesFileExist: vi.fn(),
}));

vi.mock("../../../src/lib/cli/spinner.ts", () => ({
  spinner: {
    start: vi.fn(),
    stop: vi.fn(),
    warn: vi.fn(),
    fail: vi.fn(),
  },
}));

vi.mock("enquirer", () => ({
  default: { prompt: vi.fn() },
}));

describe("Inputs", () => {
  const mockedPrompt = vi.mocked(enquirer.prompt);
  const mockedDoesFileExist = vi.mocked(doesFileExist);
  const mockedFailSpinner = vi.mocked(spinner.fail);
  const mockedWarnSpinner = vi.mocked(spinner.warn);

  let inputs: Inputs;

  beforeEach(() => {
    inputs = new Inputs();

    vi.resetAllMocks();
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  describe("resolve", () => {
    it("should return the inputted file name if the '--input' value is valid and exists", async () => {
      mockedDoesFileExist.mockResolvedValue(true);

      const inputFile = "./package.json";
      const args: CombinedConfig = {
        inputs: [inputFile],
      };

      const answer = await inputs.resolve(args);

      expect(answer).toStrictEqual([inputFile]);
    });

    it("should remove instances of unescaped double quotes", async () => {
      mockedDoesFileExist.mockResolvedValue(true);

      mockedPrompt.mockResolvedValueOnce({ value: '"./package."json"' });

      const args: CombinedConfig = {};
      const answer = await inputs.resolve(args);

      expect(answer).toStrictEqual(["./package.json"]);
    });

    it("should unescape escaped double quotes", async () => {
      mockedDoesFileExist.mockResolvedValue(true);

      mockedPrompt.mockResolvedValueOnce({ value: '\\"./my dir\\"/package.json' });

      const args: CombinedConfig = {};
      const answer = await inputs.resolve(args);

      expect(answer).toStrictEqual(['"./my dir"/package.json']);
    });

    describe("When the '--input' value is undefined", () => {
      it("should prompt for an input value", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
        mockedPrompt.mockResolvedValue({ value: "./package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledTimes(1);
      });

      it("should prompt for an input value with a message", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
        mockedPrompt.mockResolvedValue({ value: "./package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledWith(
          expect.objectContaining({
            message: "Package.json location: ",
          }),
        );
      });

      it("should prompt for an input value with an initial value of './package.json' if one is found", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
        mockedPrompt.mockResolvedValue({ value: "./package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledWith(
          expect.objectContaining({
            initial: "./package.json",
          }),
        );
      });

      it("should prompt for an input value with an empty initial value if one was not found", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        mockedPrompt.mockResolvedValue({ value: "./package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledWith(
          expect.objectContaining({
            initial: "",
          }),
        );
      });

      it("should prompt for a string value", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
        mockedPrompt.mockResolvedValue({ value: "./package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledWith(
          expect.objectContaining({
            type: "input",
          }),
        );
      });

      it("should not fail the spinner", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        mockedPrompt.mockResolvedValueOnce({ value: "./exists/package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedFailSpinner).toHaveBeenCalledTimes(0);
      });
    });

    describe("when the '--input' value doesn't exist", () => {
      it("should fail the spinner if the initial input value doesn't exist", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        mockedPrompt.mockResolvedValueOnce({ value: "./exists/package.json" });

        const args: CombinedConfig = {
          inputs: ["./not-exists/package.json"],
        };

        await inputs.resolve(args);

        expect(mockedFailSpinner).toHaveBeenCalledTimes(1);
      });

      it("should continue prompting for a value if the value doesn't exist", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        mockedPrompt
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./exists/package.json" });

        const args: CombinedConfig = {};

        await inputs.resolve(args);

        expect(mockedPrompt).toHaveBeenCalledTimes(4);
      });

      it("should continue failing the spinner if the value doesn't exist", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        mockedPrompt
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./not-exists/package.json" })
          .mockResolvedValueOnce({ value: "./exists/package.json" });

        const args: CombinedConfig = {
          inputs: ["./not-exists/package.json"],
        };

        await inputs.resolve(args);

        expect(mockedFailSpinner).toHaveBeenCalledTimes(4);
      });
    });

    describe("when the '--input' value is not named package.json", () => {
      it("should fail the spinner and prompt for another value", async () => {
        mockedDoesFileExist.mockResolvedValue(true);

        mockedPrompt.mockResolvedValueOnce({ value: "./package.json" });

        const args: CombinedConfig = {
          inputs: ["./package2.json"],
        };

        const answer = await inputs.resolve(args);

        expect(mockedFailSpinner).toHaveBeenCalledTimes(1);
        expect(mockedFailSpinner).toHaveBeenCalledWith(
          "./package2.json is not named package.json, so its dependencies cannot be resolved.",
        );
        expect(answer).toStrictEqual(["./package.json"]);
      });
    });

    describe("when multiple '--input' values are given", () => {
      describe("when the '--input' values are all valid and exist", () => {
        it("should return inputted file names if ", async () => {
          mockedDoesFileExist.mockResolvedValue(true);

          const inputFile1 = "./package.json";
          const inputFile2 = "./second/package.json";
          const args: CombinedConfig = {
            inputs: [inputFile1, inputFile2],
          };

          const answer = await inputs.resolve(args);

          expect(answer).toStrictEqual([inputFile1, inputFile2]);
        });
      });

      describe("when some of the '--input' values do not exist", () => {
        it("should warn the spinner for each value that does not exist", async () => {
          mockedDoesFileExist.mockImplementation((path: string) => {
            return Promise.resolve(path === "./exists/package.json");
          });

          mockedPrompt.mockResolvedValueOnce({ value: false });

          const args: CombinedConfig = {
            inputs: ["./does-not-exist/package.json", "./exists/package.json", "./also-does-not-exist/package.json"],
          };

          try {
            await inputs.resolve(args);
          } catch {
            // empty
          }

          expect(mockedWarnSpinner).toHaveBeenCalledTimes(2);
          expect(mockedWarnSpinner).toHaveBeenNthCalledWith(1, "./does-not-exist/package.json could not be found.");
          expect(mockedWarnSpinner).toHaveBeenNthCalledWith(
            2,
            "./also-does-not-exist/package.json could not be found.",
          );
        });

        it("should prompt the user if they want to cancel", async () => {
          mockedDoesFileExist.mockImplementation((path: string) => {
            return Promise.resolve(path === "./exists/package.json");
          });

          mockedPrompt.mockResolvedValueOnce({ value: false });

          const args: CombinedConfig = {
            inputs: ["./does-not-exist/package.json", "./exists/package.json"],
          };

          try {
            await inputs.resolve(args);
          } catch {
            // empty
          }

          expect(mockedPrompt).toHaveBeenCalledTimes(1);
          expect(mockedPrompt).toHaveBeenCalledWith({
            message: "One or more given --input files cannot be used. Do you want to continue?",
            name: "value",
            type: "confirm",
          });
        });

        it("should throw if the user wants to cancel", async () => {
          mockedDoesFileExist.mockImplementation((path: string) => {
            return Promise.resolve(path === "./exists/package.json");
          });

          mockedPrompt.mockResolvedValueOnce({ value: false });

          const args: CombinedConfig = {
            inputs: ["./does-not-exist/package.json", "./exists/package.json"],
          };

          await expect(inputs.resolve(args)).rejects.toThrowError("Process terminated by user");
        });

        it("should not throw if the user does not want to cancel", async () => {
          mockedDoesFileExist.mockImplementation((path: string) => {
            return Promise.resolve(path === "./exists/package.json");
          });

          mockedPrompt.mockResolvedValueOnce({ value: true });

          const args: CombinedConfig = {
            inputs: ["./does-not-exist/package.json", "./exists/package.json"],
          };

          await expect(inputs.resolve(args)).resolves.not.toThrowError();
        });
      });
    });
  });

  describe("parse", () => {
    describe("when one '--input' value is given", () => {
      it("should throw if the given input is undefined", async () => {
        const args: CombinedConfig = {
          inputs: undefined,
        };

        await expect(inputs.parse(args)).rejects.toThrow("No --input argument given.");
      });

      it("should throw if the given input does not exist", () => {
        mockedDoesFileExist.mockResolvedValueOnce(false);

        const args: CombinedConfig = {
          inputs: ["./package.json"],
        };

        return expect(inputs.parse(args)).rejects.toThrow("./package.json could not be found.");
      });

      it("should throw if the given input is not named package.json", async () => {
        mockedDoesFileExist.mockResolvedValue(true);

        const args: CombinedConfig = {
          inputs: ["./package2.json"],
        };

        await expect(inputs.parse(args)).rejects.toThrow(
          "./package2.json is not named package.json, so its dependencies cannot be resolved.",
        );
        expect(mockedWarnSpinner).toHaveBeenCalledWith(
          "./package2.json is not named package.json, so its dependencies cannot be resolved.",
        );
      });

      it("should return the given input if it exists", async () => {
        mockedDoesFileExist.mockResolvedValueOnce(true);

        const args: CombinedConfig = {
          inputs: ["./package.json"],
        };

        const result = await inputs.parse(args);

        expect(result).toStrictEqual(["./package.json"]);
      });
    });

    describe("when multiple '--input' values are given", () => {
      it("should warn for each of the values that don't exist", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        const args: CombinedConfig = {
          inputs: ["./does-not-exist/package.json", "./exists/package.json", "./also-does-not-exist/package.json"],
        };

        try {
          await inputs.parse(args);
        } catch {
          // empty
        }

        expect(mockedWarnSpinner).toHaveBeenCalledTimes(2);
        expect(mockedWarnSpinner).toHaveBeenNthCalledWith(1, "./does-not-exist/package.json could not be found.");
        expect(mockedWarnSpinner).toHaveBeenNthCalledWith(2, "./also-does-not-exist/package.json could not be found.");
      });

      it("should throw if any given file does not exist", async () => {
        mockedDoesFileExist.mockImplementation((path: string) => {
          return Promise.resolve(path === "./exists/package.json");
        });

        const args: CombinedConfig = {
          inputs: ["./does-not-exist/package.json", "./exists/package.json"],
        };

        await expect(inputs.parse(args)).rejects.toThrowError("One or more given --input files cannot be used");
      });
    });
  });
});
