import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("lib/external-studio.ts", "utf8");
const trpc = readFileSync("lib/trpc.ts", "utf8");

describe("owner scoped song library mutations", () => {
  it("exposes finish, hide and complete delete with owner filters and trpc wrappers", () => {
    expect(source).toContain("export async function setExternalSongFinished(");
    expect(source).toContain("export async function hideExternalSongFromLibrary(");
    expect(source).toContain("export async function deleteExternalSongComplete(");
    expect(source).toContain('functions.invoke("songcraft-song-delete"');
    expect(source.match(/\.eq\("user_id", user\.id\)/g)?.length).toBeGreaterThanOrEqual(2);
    expect(trpc).toContain("setSongFinished:");
    expect(trpc).toContain("hideSongFromLibrary:");
    expect(trpc).toContain("deleteSongComplete:");
  });
});
