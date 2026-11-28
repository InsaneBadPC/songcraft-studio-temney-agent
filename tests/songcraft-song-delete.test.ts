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

  it("validates the R2 client before the first delete and keeps DB before R2", () => {
    expect(source).toContain("const r2 = deletablePaths.length ? createR2Client() : null;");
    expect(source.indexOf("createR2Client()")).toBeLessThan(source.indexOf('await deleteRows(admin, "youtube_stats"'));
    expect(source.indexOf('await deleteRows(admin, "sc_songs"')).toBeLessThan(source.indexOf("r2.deleteObject("));
  });

  it("surfaces partial state when a delete step fails", () => {
    expect(source).toContain("console.error(");
    expect(source).toContain("completedDeletes: progress.completedDeletes");
    expect(source).toContain("failedStep: progress.failedStep");
    expect(source).toContain("deletedMediaCount: progress.deletedMediaCount");
  });
});
