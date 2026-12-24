import { describe, expect, it } from "bun:test";
import { callLibraryInNode, describeRelativeAndAbsolutePaths } from "@generate-license-file/e2e-helpers";
import type { ILicense } from "generate-license-file";

const sortLicenses = (licenses: ILicense[]) =>
  licenses
    .map(l => ({ ...l, dependencies: [...l.dependencies].sort() }))
    .sort((a, b) => a.dependencies[0].localeCompare(b.dependencies[0]));

describe("getProjectLicenses", () => {
  describeRelativeAndAbsolutePaths("./package.json", packageJsonPath => {
    it("should match snapshot", async () => {
      const result = await callLibraryInNode("getProjectLicenses", packageJsonPath);

      expect(sortLicenses(result)).toMatchSnapshot();
    });
  });

  it("should not include versions when omitVersions is true", async () => {
    const result = await callLibraryInNode("getProjectLicenses", "./package.json", {
      omitVersions: true,
    });

    expect(sortLicenses(result)).toMatchSnapshot();
  });
});
