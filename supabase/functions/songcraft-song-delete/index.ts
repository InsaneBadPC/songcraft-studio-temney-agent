import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createR2Client, mediaKey, parseR2Path } from "../_shared/r2.ts";
import { ownedMediaValue } from "../_shared/r2-media-url.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

type Row = Record<string, unknown>;
type DeleteProgress = {
  completedDeletes: string[];
  failedStep: string | null;
  deletedMediaCount: number;
  failedMediaKey: string | null;
};

const SONG_PATH_SOURCES = [
  { table: "sc_songs", songColumn: "id", columns: ["cover_path", "source_video_path"] },
  { table: "sc_audio_versions", songColumn: "song_id", columns: ["storage_path", "original_storage_path", "tagged_storage_path"] },
  { table: "sc_song_media", songColumn: "song_id", columns: ["storage_path"] },
  { table: "sc_video_jobs", songColumn: "song_id", columns: ["video_path"] },
  { table: "agent_videos", songColumn: "song_id", columns: ["storage_path", "output_path", "audio_storage_path", "source_video_path", "cover_lead_path", "short_background_path"] },
  { table: "agent_image_assets", songColumn: "song_id", columns: ["base_image_path", "final_image_path"] },
  { table: "agent_media_uploads", songColumn: "song_id", columns: ["storage_path"] },
  { table: "motion_recipes", songColumn: "song_id", columns: ["source_storage_path"] },
  { table: "youtube_publications", songColumn: "song_id", columns: ["thumbnail_path"] },
  { table: "sc_cover_jobs", songColumn: "entity_id", columns: ["cover_path"] },
] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ownedKey(userId: string, value: unknown): string | null {
  const owned = ownedMediaValue(userId, value);
  if (!owned) return null;
  const parsed = parseR2Path(owned);
  if (parsed && parsed.bucket !== "songcraft-studio") return null;
  const key = mediaKey(owned);
  return key && key.startsWith(`${userId}/`) ? key : null;
}

function addPaths(target: Set<string>, userId: string, rows: Row[], columns: readonly string[]): void {
  for (const row of rows) {
    for (const column of columns) {
      const key = ownedKey(userId, row[column]);
      if (key) target.add(key);
    }
  }
}

async function selectRows(admin: any, table: string, columns: string, filters: (query: any) => any): Promise<Row[]> {
  const { data, error } = await filters(admin.from(table).select(columns));
  if (error) throw new Error(`select ${table}`);
  return (data ?? []) as unknown as Row[];
}

async function deleteRows(admin: any, table: string, filters: (query: any) => any, progress: DeleteProgress): Promise<void> {
  const { error } = await filters(admin.from(table).delete());
  if (error) {
    progress.failedStep = table;
    throw new Error(`delete ${table}`);
  }
  progress.completedDeletes.push(table);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Použij POST požadavek." }, 405);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Chybí přihlášení." }, 401);
  const url = Deno.env.get("SUPABASE_URL") || Deno.env.get("SONGCRAFT_SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SONGCRAFT_SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SONGCRAFT_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Externí cloud není správně nakonfigurován." }, 500);

  const authClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Neplatné přihlášení." }, 401);

  const input = await request.json().catch(() => null) as { songId?: unknown } | null;
  const songId = typeof input?.songId === "string" ? input.songId.trim() : "";
  if (!UUID.test(songId)) return json({ error: "Skladba nebyla nalezena." }, 404);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  let song: Row;
  try {
    const { data, error } = await admin
      .from("sc_songs")
      .select("id,user_id")
      .eq("id", songId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return json({ error: "Skladbu se nepodařilo načíst." }, 500);
    if (!data) return json({ error: "Skladba nebyla nalezena." }, 404);
    song = data as Row;
  } catch {
    return json({ error: "Smazání skladby selhalo." }, 500);
  }

  const candidatePaths = new Set<string>();
  const progress: DeleteProgress = { completedDeletes: [], failedStep: null, deletedMediaCount: 0, failedMediaKey: null };
  let publicationIds: string[] = [];
  try {
    for (const source of SONG_PATH_SOURCES) {
      const columns = [...source.columns, source.songColumn];
      let query = admin.from(source.table).select(columns.join(",")).eq("user_id", user.id);
      query = source.table === "sc_cover_jobs"
        ? query.eq("entity_type", "song").eq(source.songColumn, songId)
        : query.eq(source.songColumn, songId);
      const { data, error } = await query;
      if (error) throw new Error(`select ${source.table}`);
      const rows = (data ?? []) as unknown as Row[];
      addPaths(candidatePaths, user.id, rows, source.columns);
      if (source.table === "youtube_publications") {
        publicationIds = rows.map((row) => String(row.id)).filter((id) => UUID.test(id));
      }
    }

    const remainingSongs = await selectRows(admin, "sc_songs", "id,cover_path,source_video_path", (query) => query.eq("user_id", user.id).neq("id", songId));
    const lyrics = await selectRows(admin, "sc_lyrics", "cover_path", (query) => query.eq("user_id", user.id));
    const albums = await selectRows(admin, "sc_albums", "cover_path", (query) => query.eq("user_id", user.id));
    const videos = await selectRows(admin, "agent_videos", "cover_lead_path", (query) => query.eq("user_id", user.id));
    const registry = await selectRows(admin, "sc_media_objects", "storage_path", (query) => query.eq("user_id", user.id));

    const _excludedPaths = new Set<string>();
    addPaths(_excludedPaths, user.id, remainingSongs, ["cover_path", "source_video_path"]);
    addPaths(_excludedPaths, user.id, lyrics, ["cover_path"]);
    addPaths(_excludedPaths, user.id, albums, ["cover_path"]);
    addPaths(_excludedPaths, user.id, videos, ["cover_lead_path"]);
    for (const row of registry) {
      const key = ownedKey(user.id, row.storage_path);
      if (key && !candidatePaths.has(key)) _excludedPaths.add(key);
    }

    const deletablePaths = [...candidatePaths].filter((key) => !_excludedPaths.has(key));
    const r2 = deletablePaths.length ? createR2Client() : null;

    if (publicationIds.length) {
      await deleteRows(admin, "youtube_stats", (query) => query.in("youtube_publication_id", publicationIds).eq("user_id", user.id), progress);
    }
    await deleteRows(admin, "youtube_publications", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "agent_image_assets", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "agent_media_uploads", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "agent_content_calendar", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "agent_recommendations", (query) => query.eq("related_song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "agent_videos", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "motion_recipes", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "sc_video_jobs", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "sc_song_media", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "sc_audio_versions", (query) => query.eq("song_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "sc_cover_jobs", (query) => query.eq("entity_type", "song").eq("entity_id", songId).eq("user_id", user.id), progress);
    await deleteRows(admin, "sc_songs", (query) => query.eq("id", songId).eq("user_id", user.id), progress);

    if (r2) {
      for (const key of deletablePaths) {
        try {
          await r2.deleteObject(key);
          progress.deletedMediaCount += 1;
        } catch (error) {
          progress.failedMediaKey = key;
          throw error;
        }
      }
    }
  } catch {
    const partial = progress.completedDeletes.length > 0 || progress.deletedMediaCount > 0;
    console.error("songcraft-song-delete partial failure", {
      songId,
      partial,
      failedStep: progress.failedStep,
      failedMediaKey: progress.failedMediaKey,
      completedDeletes: progress.completedDeletes,
      deletedMediaCount: progress.deletedMediaCount,
    });
    return json({
      error: "Smazání skladby selhalo.",
      partial,
      failedStep: progress.failedStep,
      completedDeletes: progress.completedDeletes,
      deletedMediaCount: progress.deletedMediaCount,
    }, 500);
  }

  return json({ ok: true, songId: String(song.id) });
});
