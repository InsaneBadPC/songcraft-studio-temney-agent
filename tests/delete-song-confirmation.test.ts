import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const detail = readFileSync("app/song/[id].tsx", "utf8");
const sheet = readFileSync("components/delete-song-sheet.tsx", "utf8");

describe("song detail finish and delete confirmation", () => {
  it("wires finish and delete actions with a guarded confirmation sheet", () => {
    expect(detail).toContain("Hotová");
    expect(detail).toContain("Smazat");
    expect(detail).toContain("disabled={song.manualFinishedAt");
    expect(sheet).toContain("Jen z knihovny");
    expect(sheet).toContain("Komplet");
    expect(sheet).toContain("Potvrďte za");
    expect(sheet).toContain("disabled={!canConfirm}");
    expect(sheet).toContain("3000");
  });
});
