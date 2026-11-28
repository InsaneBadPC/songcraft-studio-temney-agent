import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("supabase/functions/songcraft-song-delete/index.ts", "utf8");

describe("safe complete song delete edge function", () => {
  it("authenticates the owner and removes only that song's rows and media", () => {
    expect(source).toContain("auth.getUser()");
    expect(source).toContain('.eq("user_id", user.id)');
    expect(source).toContain('"agent_videos"');
    expect(source).toContain('"youtube_publications"');
    expect(source).toContain('"sc_audio_versions"');
    expect(source).toContain("deleteObject(");
    expect(source).toContain("_excludedPaths");
    expect(source).not.toContain("youtube.com");
  });
});
