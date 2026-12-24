import { describe, expect, it } from "bun:test";
import { callLibraryInNode } from "@generate-license-file/e2e-helpers";

describe("getLicenseFileText", () => {
  it("should match snapshot", async () => {
    const inputPaths = ["./package.json", "./../npm-package/package.json"];

    const result = await callLibraryInNode("getLicenseFileText", inputPaths);

    expect(result).toMatchSnapshot();
  });
});
