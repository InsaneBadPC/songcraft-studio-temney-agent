import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, type PropsWithChildren } from "react";
import { AppState, Platform } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { normalizeOptionalId } from "@/lib/client-input";
import { clearUserClientData } from "@/lib/client-session-cleanup";
import { studioSnapshotQueryKey } from "@/lib/query-keys";

import { addExternalSongMedia, archiveExternalDocument, callExternalMediaFunction, checkExternalCoverGeneration, checkExternalYoutubeVideo, completeExternalDocument, createExternalAlbum, createExternalCoverGeneration, createExternalDocument, createExternalRhymeWord, createExternalSong, createExternalStylePrompt, createExternalVersion, createExternalYoutubeVideo, createVideoTabRender, deleteExternalRhymeWord, deleteExternalSongComplete, deleteExternalStylePrompt, deleteExternalVersion, exportExternalLibrary, exportExternalLyricsTxt, exportExternalTaggedCopy, generateExternalYoutubeText, getExternalStudioSnapshot, hideExternalSongFromLibrary, importExternalDocx, importExternalGoogleDocument, importExternalPdf, removeExternalSongMedia, reorderExternalSongMedia, restoreExternalDocument, setExternalFinalVersion, setExternalPrimaryVersion, setExternalSongFinished, setExternalSongMediaSceneMs, type CenterEffect, type ExternalVideoMode, type VideoTabMode, type YoutubeCopyAction, type YoutubeEffect, updateExternalAlbum, updateExternalDocument, updateExternalSong, updateExternalStylePrompt, updateExternalVersion, uploadToExternalStorage } from "@/lib/external-studio";
import { supabase } from "@/lib/supabase";

const unavailable = async (_input?: unknown) => { throw new Error("Tato externí operace se právě dokončuje. Zkus ji znovu za okamžik."); };
const directProvider = ({ children }: PropsWithChildren<{ client?: unknown; queryClient?: unknown }>) => children;

function useStudioUtils() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return {
    studio: {
      snapshot: {
        invalidate: () => queryClient.invalidateQueries({ queryKey: studioSnapshotQueryKey(user?.id) }),
      },
    },
  };
}

function useStudioSnapshotQuery(_input?: undefined, options?: { enabled?: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: studioSnapshotQueryKey(user?.id),
    queryFn: getExternalStudioSnapshot,
    enabled: Boolean(user?.id) && (options?.enabled ?? true),
    // Signed URL obrázků platí 45 minut. Obnovit je dřív, než vyprší, a to
    // i po návratu z pozadí, kde se focus event na Androidu nespustí.
    refetchInterval: 45 * 60 * 1000,
    refetchOnWindowFocus: true,
    // Bez staleTime se každý fokus okna refetchnul snapshot (= dva requesty
    // na každou obrazovku). 5 minut znamená: data se obnoví jen když jsou
    // fakt stará, uživatel přitom vidí aktuální data z cache.
    staleTime: 5 * 60 * 1000,
  });
  useEffect(() => {
    if (Platform.OS === "web") return;
    // Návrat do aplikace z pozadí: obnovíme jen když jsou data starší než
    // staleTime. Dřív se invalidace volala vždy, takže každé otevření appky
    // znamenalo nový snapshot (a dřív ~160 requestů).
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      const snapshot = queryClient.getQueryData(studioSnapshotQueryKey(user?.id));
      const age = snapshot ? Date.now() - ((snapshot as { fetchedAt?: number }).fetchedAt ?? 0) : Number.POSITIVE_INFINITY;
      if (!Number.isFinite(age) || age > 5 * 60 * 1000) {
        void queryClient.invalidateQueries({ queryKey: studioSnapshotQueryKey(user?.id) });
      }
    });
    return () => subscription.remove();
  }, [queryClient, user?.id]);
  return query;
}

function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      let userId: string | undefined;
      try {
        const { data } = await supabase.auth.getUser();
        userId = data.user?.id;
      } catch {
        // Starší/mockované auth klienty mohou getUser nemít; signOut pořád zkusíme.
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await clearUserClientData(queryClient, userId);
      return { success: true } as const;
    },
  });
}

/**
 * Kompatibilní klient zachovává rozhraní obrazovek, ale volá přímo externí
 * Supabase. Název zůstal zachován, aby migrace nepřerušila navigaci aplikace.
 */
export const trpc = {
  Provider: directProvider,
  useUtils: useStudioUtils,
  auth: {
    logout: { useMutation: useLogoutMutation },
  },
  studio: {
    snapshot: { useQuery: useStudioSnapshotQuery },
    createCustomRhymeWord: { useMutation: () => useMutation({ mutationFn: ({ word }: { word: string }) => createExternalRhymeWord(word) }) },
    deleteCustomRhymeWord: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => deleteExternalRhymeWord(String(id)) }) },
    createAlbum: { useMutation: () => useMutation({ mutationFn: (input: { name: string; description?: string | null; releaseYear?: number | null; coverStorageKey?: string | null; coverUrl?: string | null }) => createExternalAlbum(input) }) },
    updateAlbum: { useMutation: () => useMutation({ mutationFn: (input: { id: string | number; name?: string; description?: string | null; releaseYear?: number | null; coverStorageKey?: string | null; sortOrder?: number }) => updateExternalAlbum({ ...input, id: String(input.id) }) }) },
    createDocument: { useMutation: () => useMutation({ mutationFn: (input: { title: string; albumId?: string | number | null; stylePrompt?: string | null; lyrics?: string | null; notes?: string | null; coverStorageKey?: string | null; coverUrl?: string | null }) => createExternalDocument({ ...input, albumId: input.albumId === null || input.albumId === undefined ? null : String(input.albumId) }) }) },
    updateDocument: { useMutation: () => useMutation({ mutationFn: (input: { id: string | number; title?: string; albumId?: string | number | null; stylePrompt?: string | null; lyrics?: string | null; notes?: string | null; coverStorageKey?: string | null; coverUrl?: string | null }) => updateExternalDocument({ ...input, id: String(input.id), albumId: input.albumId === null || input.albumId === undefined ? input.albumId : String(input.albumId) }) }) },
    completeDocument: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => completeExternalDocument(String(id)) }) },
    archiveDocument: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => archiveExternalDocument(String(id)) }) },
    restoreDocument: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => restoreExternalDocument(String(id)) }) },
    createSong: { useMutation: () => useMutation({ mutationFn: (input: { title: string; albumId?: string | number | null; stylePrompt?: string | null; stylePrompts?: string[]; lyrics?: string | null; notes?: string | null; coverStorageKey?: string | null; coverUrl?: string | null }) => createExternalSong({ ...input, albumId: input.albumId === null || input.albumId === undefined ? null : String(input.albumId) }) }) },
    updateSong: { useMutation: () => useMutation({ mutationFn: (input: { id: string | number; title?: string; albumId?: string | number | null; stylePrompt?: string | null; stylePrompts?: string[]; lyrics?: string | null; notes?: string | null; coverStorageKey?: string | null; coverUrl?: string | null; youtubeDescription?: string | null; youtubeTags?: string | null }) => updateExternalSong({ ...input, id: String(input.id), albumId: normalizeOptionalId(input.albumId) }) }) },
    setSongFinished: { useMutation: () => { const utils = useStudioUtils(); return useMutation({ mutationFn: ({ id, finished }: { id: string | number; finished: boolean }) => setExternalSongFinished(String(id), finished), onSuccess: () => utils.studio.snapshot.invalidate() }); } },
    hideSongFromLibrary: { useMutation: () => { const utils = useStudioUtils(); return useMutation({ mutationFn: ({ id }: { id: string | number }) => hideExternalSongFromLibrary(String(id)), onSuccess: () => utils.studio.snapshot.invalidate() }); } },
    deleteSongComplete: { useMutation: () => { const utils = useStudioUtils(); return useMutation({ mutationFn: ({ id }: { id: string | number }) => deleteExternalSongComplete(String(id)), onSuccess: () => utils.studio.snapshot.invalidate() }); } },
    upload: { useMutation: () => useMutation({ mutationFn: (input: { folder: "covers" | "audio" | "videos" | "media"; fileName: string; contentType: string; base64?: string | null; bytes?: ArrayBuffer; sourceUri?: string | null }) => uploadToExternalStorage(input) }) },
    // --- Doprovodna media piskne (vice obrazku / videi pro video) ---
    addSongMedia: { useMutation: () => useMutation({ mutationFn: (input: { songId: string | number; kind: "image" | "video"; storageKey: string; originalFileName?: string | null; mimeType?: string | null; byteSize?: number }) => addExternalSongMedia({ ...input, songId: String(input.songId) }) }) },
    removeSongMedia: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => removeExternalSongMedia(String(id)) }) },
    reorderSongMedia: { useMutation: () => useMutation({ mutationFn: ({ songId, orderedIds }: { songId: string | number; orderedIds: string[] }) => reorderExternalSongMedia(String(songId), orderedIds) }) },
    createVersion: { useMutation: () => useMutation({ mutationFn: (input: { songId: string | number; label: string; originalFileName: string; storageKey: string; storageUrl?: string; mimeType: string; byteSize: number; rating?: number; isPrimary?: boolean; id3Title?: string | null; id3Artist?: string | null; id3Album?: string | null; id3TrackNumber?: string | null; id3Year?: string | null; id3Genre?: string | null; id3Comment?: string | null }) => createExternalVersion({ ...input, songId: String(input.songId) }) }) },
    updateVersion: { useMutation: () => useMutation({ mutationFn: (input: { id: string | number; label?: string; rating?: number; id3Title?: string | null; id3Artist?: string | null; id3Album?: string | null; id3TrackNumber?: string | null; id3Year?: string | null; id3Genre?: string | null; id3Comment?: string | null }) => updateExternalVersion({ ...input, id: String(input.id) }) }) },
    setPrimaryVersion: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => setExternalPrimaryVersion(String(id)) }) },
    setFinalVersion: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => setExternalFinalVersion(String(id)) }) },
    deleteVersion: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => deleteExternalVersion(String(id)) }) },
    prepareManagedCopy: { useMutation: () => useMutation({ mutationFn: ({ id, label, note }: { id: string | number; label: string; note?: string | null }) => callExternalMediaFunction(String(id), label, note) }) },
    exportTaggedCopy: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => exportExternalTaggedCopy(String(id)) }) },
    exportWholeLibrary: { useMutation: () => useMutation({ mutationFn: ({ albumId }: { albumId?: string | number }) => exportExternalLibrary(albumId === undefined ? undefined : String(albumId)) }) },
    exportLyricsTxt: { useMutation: () => useMutation({ mutationFn: () => exportExternalLyricsTxt() }) },
    createCoverGeneration: { useMutation: () => useMutation({ mutationFn: ({ entityType, entityId, format, userNote }: { entityType: "song" | "lyric" | "album"; entityId: string | number; format?: "youtube_16_9"; userNote?: string | null }) => createExternalCoverGeneration(entityType, String(entityId), { format, userNote }) }) },
    checkCoverGeneration: { useMutation: () => useMutation({ mutationFn: ({ entityType, entityId, jobId, format }: { entityType: "song" | "lyric" | "album"; entityId: string | number; jobId: string; format?: "youtube_16_9" }) => checkExternalCoverGeneration(entityType, String(entityId), jobId, { format }) }) },
    createYoutubeVideo: { useMutation: () => useMutation({ mutationFn: ({ songId, versionId, effect, mode, galleryKind }: { songId: string | number; versionId: string | number; effect?: YoutubeEffect; mode?: ExternalVideoMode; galleryKind?: "image" | "video" | null }) => createExternalYoutubeVideo(String(songId), String(versionId), effect, mode, galleryKind) }) },
    checkYoutubeVideo: { useMutation: () => useMutation({ mutationFn: ({ songId, versionId, jobId }: { songId: string | number; versionId: string | number; jobId: string }) => checkExternalYoutubeVideo(String(songId), String(versionId), jobId) }) },
    // Tab Videa: vlastní sada režimů + volitelný efekt na obrázek skladby.
    createVideoTabRender: { useMutation: () => useMutation({ mutationFn: (input: { songId: string | number; versionId: string | number; mode: VideoTabMode; centerEffect?: CenterEffect | null; aspect?: "16:9" | "9:16"; shortBackgroundPath?: string | null }) => createVideoTabRender({ ...input, songId: String(input.songId), versionId: String(input.versionId) }) }) },
    setSongMediaSceneMs: { useMutation: () => useMutation({ mutationFn: ({ id, sceneMs }: { id: string | number; sceneMs: number }) => setExternalSongMediaSceneMs(String(id), sceneMs) }) },
    createStylePrompt: { useMutation: () => useMutation({ mutationFn: (input: { content: string; note?: string | null; rating?: number }) => createExternalStylePrompt(input).then(() => undefined) }) },
    updateStylePrompt: { useMutation: () => useMutation({ mutationFn: (input: { id: string | number; content?: string; note?: string | null; rating?: number }) => updateExternalStylePrompt({ ...input, id: String(input.id) }) }) },
    deleteStylePrompt: { useMutation: () => useMutation({ mutationFn: ({ id }: { id: string | number }) => deleteExternalStylePrompt(String(id)) }) },
    generateYoutubeText: { useMutation: () => useMutation({ mutationFn: ({ action, songId }: { action: YoutubeCopyAction; songId: string | number }) => generateExternalYoutubeText(action, String(songId)) }) },
    importDocx: { useMutation: () => useMutation({ mutationFn: ({ fileName, base64 }: { fileName: string; base64: string }) => importExternalDocx(fileName, base64).then((result) => result.id) }) },
    importPdf: { useMutation: () => useMutation({ mutationFn: ({ fileName, base64 }: { fileName: string; base64: string }) => importExternalPdf(fileName, base64).then((result) => result.id) }) },
    importGoogleDocument: { useMutation: () => useMutation({ mutationFn: ({ url, title }: { url: string; title?: string }) => importExternalGoogleDocument(url, title).then((result) => result.id) }) },
  },
};

export function createTRPCClient() { return {}; }
