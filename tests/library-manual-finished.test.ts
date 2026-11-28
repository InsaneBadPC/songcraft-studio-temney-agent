import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync("supabase/migrations/20261128020000_library_manual_finish_and_hidden.sql", "utf8");
const source = readFileSync("lib/external-studio.ts", "utf8");

describe("manual finish and library hide schema", () => {
  it("adds columns, types and mapping", () => {
    expect(migration).toContain("manual_finished_at timestamptz null");
    expect(migration).toContain("library_deleted_at timestamptz null");
    expect(source).toContain("manualFinishedAt: string | null");
    expect(source).toContain("libraryDeletedAt: string | null");
    expect(source).toContain("manualFinishedAt: row.manual_finished_at");
    expect(source).toContain("libraryDeletedAt: row.library_deleted_at");
  });
});
