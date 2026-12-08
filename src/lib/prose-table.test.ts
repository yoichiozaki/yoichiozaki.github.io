import { describe, expect, it } from "vitest";
import { tableLabel } from "@/components/ProseTableFrame";

describe("tableLabel", () => {
  it("names a scrollable table after its header cells, skipping empty ones", () => {
    expect(tableLabel(["", "Run A", "Run B"], { label: "Table: {headers}", separator: ", " })).toBe(
      "Table: Run A, Run B",
    );
  });

  it("cuts a long header row at a cell boundary", () => {
    const headers = ["Round", "3 rows solved (training)", "Component rewritten", "Correct by my scoring (parent → child)", "Result"];
    expect(tableLabel(headers, { label: "Table: {headers}", separator: ", " })).toBe(
      "Table: Round, 3 rows solved (training), Component rewritten…",
    );
  });
});
