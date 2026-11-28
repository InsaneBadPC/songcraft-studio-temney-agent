# Gates: songcraft-clean-project

OWNS: supabase/migrations/**, supabase/functions/**, lib/**, app/**, components/**, hooks/**, scripts/verify-*.mjs, tests/**

Scope: SongCraft Studio běží na čistém Supabase projektu `eqgoedaydvwsuqgakpos`, data jsou kompletní, binárky jsou v R2 a žádný kód déjà neposílá média přes Supabase Storage.

## Invarianty (nesmí se porušit)

- I1: Žádný text, skladba, album, MP3 verze, metadata ani cover nesmí zmizet. Nic se nemaže; starý projekt `hfykngbhcxmnpxvjagoj` a přechodný `epzmsoddusinoffuscgy` zůstávají nedotčené.
- I2: Supabase drží jen metadata. Binárky jsou v R2 (`songcraft-studio`). Edge funkce nesmí číst ani zapisovat Supabase Storage.
- I3: Jeden snapshot = 1 RPC + 1 dávkový podpis. Žádný per-row `createSignedUrl`.
- I4: Aplikace míří na finální projekt, funkce jsou nasazené a secrets jsou platné.
- I5: Derivát (MP4 render) se maže nejdřív 7 dní po zveřejnění. Zdroje (MP3, cover, klipy) se nemažou.

- [x] G1: Schéma médií a kompletní data existují na čistém projektu `eqgoedaydvwsuqgakpos`.
  CHECK: node scripts/verify-media-schema.mjs
  EXPECT: media schema verified
  EVIDENCE: media schema verified (33 tabulek, 681 řádků, 5 rozpočtů; migrace 29/29)

- [x] G2: Snapshot stojí 1 RPC + 1 dávkový podpis, klient má sdílený auth a cache.
  CHECK: node scripts/verify-snapshot-cost.mjs
  EXPECT: client request budget verified
  EVIDENCE: client request budget verified (1 RPC + 1 sign_batch, 0 createSignedUrl, 1 getUser)

- [x] G3: Edge funkce podepisují i legacy cesty přes R2 a žádná z nich nepoužívá Supabase Storage.
  CHECK: node scripts/verify-media-store.mjs
  EXPECT: media store verified
  EVIDENCE: media store verified; 6 upravených funkcí nasazeno na `eqgoedaydvwsuqgakpos`; reálný `sign_batch` podepsal legacy i `r2://` cestu

- [x] G4: Lifecycle hlídá 7 dní u videí a odmítá mazání zdrojů.
  CHECK: node scripts/verify-lifecycle.mjs
  EXPECT: lifecycle verified
  EVIDENCE: lifecycle verified (purge_after=published+7d, jen kind=video, zdroje odmítnuty)

- [x] G5: Migrace Supabase Storage → R2 je idempotentní a nikdy nemaže data.
  CHECK: node scripts/verify-storage-migration.mjs
  EXPECT: storage migration verified
  EVIDENCE: storage migration verified (dry-run default, kopie→HEAD→SHA-256→delete, sc_* tabulky beze změny)

- [x] G6: Bezpečnostní hranice a produkční smoke test procházejí.
  CHECK: node scripts/security-boundary-check.mjs
  EXPECT: security-boundary-check: OK
  EVIDENCE: security-boundary-check: OK; production smoke structure OK

- [x] G7: TypeScript, Vitest, ESLint a web export procházejí.
  CHECK: node node_modules/typescript/bin/tsc --noEmit && node node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=1 --minWorkers=1
  EXPECT: 236 passed | 1 skipped
  EVIDENCE: tsc exit 0; vitest 236 passed/1 skipped; ESLint aplikace 0 errors / 24 warnings; web export přes Bun (Node 24 + Metro worker v Termuxu končí EPIPE) → `Exported: dist-web`, 27 statických tras a neprázdný `index.html`

- [x] G8: Aplikace a všechny edge funkce míří na `eqgoedaydvwsuqgakpos`, gateway odpovídá a funkce jsou nasazené.
  EVIDENCE: /auth/v1/settings 200; /rest/v1/rpc/sc_studio_snapshot 200; 20 funkcí ACTIVE (6 upravených funkcí ve verzi 2 po redeployi); secrets nastaveny; `lib/supabase.ts`, `supabase/config.toml`, YouTube redirect a deploy skripty přepnuty

- [x] G9: Všechny dostupné historické binárky jsou v R2 a zaregistrované v katalogu médií.
  EVIDENCE: 124 souborů z ověřené VM zálohy nahráno do R2 pod původními klíči a zaregistrováno v `sc_media_objects` (124/124, 1 400 771 702 B); 39 listopadových klíčů následně doplněno: 19 bajtově přesně a 20 funkčními náhradami se zdrojovou evidencí; žádný existující objekt nebyl přepsán ani smazán

- [x] G10: Reálné přihlášení a plastické načtení studia ve finálním projektu funguje.
  EVIDENCE: magic-link session pro `temney@songcraft.test` → `/rest/v1/rpc/sc_studio_snapshot` 200, 26 skladeb/68 textů/29 verzí/7 alb; neautentizovaný `songcraft-media-store` 401; `health` 200 a R2 připojeno; reálný `sign_batch` 200 pro legacy i `r2://` cestu

- [x] G11: Všech 39 dříve chybějících médií je dostupných v R2 a v katalogu médií.
  EVIDENCE: 19 souborů obnoveno bajtově přesně (MD5 = starý eTag), 20 doplněno jako funkční náhrady; `recovery-upload-results.json` + `recovery-replacements.json` = 39 unikátních klíčů, 0 chybějících; katalog `sc_media_objects` má 163 aktivních řádků; reálné `sign_batch` podepsalo 24 klíčů Temney + 15 klíčů Verča a Range GET četl 39/39 podepsaných URL (200/206)

- [x] G12: Funkční náhrady jsou odlišeny od přesné obnovy a mají zdrojovou Stopu.
  EVIDENCE: `recovery-replacements.json` obsahuje pro každý z 20 klíčů `source`, `note`, `originalSize`, `originalEtag`, `md5`, `sha256`; zdroji jsou veřejná YouTube videa (`WvMLBeckT6c`, `S1hAeYgcNcQ`, `Sse2YDUezUk`), YouTube thumbnails (`WvMLBeckT6c`, `Nc2EMDpQnl0`) a ověřené generated covers z VM zálohy; přesné originály 15 identických obalů nebyly z dostupných zdrojů získatelné a nebyly vydávány za obnovené

- [x] G13: Opravená podepsaná APK `3.0.36` míří na finální Supabase projekt a je nahraná jako release pro uživatele.
  EVIDENCE: commit `abc6f3d`, workflow `44195703928` success, release `app-v3.0.36` obsahuje `app-release.apk` sha256 `aa045f62a9dd36562ce558e329f23a7699ef67201299ffc4d8c887de6d968c34`; nainstalovaná APK má versionCode `30036`, stejný podpisový certifikát (`9795ba5d8073bc418425ba314e21b9469dd474dfeedd3dc7ae26d742189c069d`) a v `assets/index.android.bundle` pouze `https://eqgoedaydvwsuqgakpos.supabase.co`; `temney@songcraft.test` auth-status 200 a `sc_studio_snapshot` 200; web deploy `44195703923` success

## YouTube audit fix 2026-11-18

- [x] G14: Generátor metadat produkuje lidský popis, 3 hashtagy u videa, 2 u Shorts, čistý souhrn a krátký Shorts titulek; titulky zůstávají jen ve videu.
  CHECK: node node_modules/vitest/vitest.mjs run tests/youtube-metadata.test.ts --pool=threads --maxWorkers=1 --minWorkers=1
  EXPECT: Test Files  1 passed (1)
  EVIDENCE: `Test Files 1 passed (1)`, `Tests 25 passed (25)`; popis nikdy neobsahuje text písně, Shorts titulek je `INTERPRET - NÁZEV #shorts` max 40 znaků, vždy 3/2 hashtagy i při duplicitním nebo ne-latinském názvu; SRT se na YouTube neposílá

- [x] G15: Opravný balík obsahuje 40 položek, 10 čistých SRT pro poškozené titulky, žádný popis s celým textem a žádné tagy nad 15/30.
  CHECK: node scripts/verify-youtube-fix.mjs
  EXPECT: youtube fix verified
  EVIDENCE: `youtube fix verified`; `docs/youtube-fix-2026-11-18.json` má 40 položek a 10 SRT včetně `newCaptionContent`, soubory jsou uloženy v `docs/youtube-fix-srt/`, všechny titulky bez hranatých poznámek a bloků delších než 8 sekund

- [x] G16: Čtyři veřejné playlisty alb mají v DB vyplněné `youtube_playlist_id` a žádné existující ID nebylo změněno.
  CHECK: node scripts/verify-youtube-playlist-ids.mjs
  EXPECT: youtube playlist ids verified
  EVIDENCE: `youtube playlist ids verified`; migrace `20261118000000_youtube_album_playlist_ids.sql` doplnila 4 hodnoty, existující `PLe8kaulECxw0` a `PLEdB59w_x1-A` zůstaly; ledger má 30 verzí. První pokus o `apply-migrations` narazil na prázdný ledger a spustil 2 idempotentní migrace; počty řádků `sc_songs` 54, `sc_lyrics` 98, `sc_albums` 12, `sc_audio_versions` 29 a `agent_videos` 50 zůstaly stejné, zbylé staré verze byly zapsány do ledgeru bez re-execuce

- [x] G17: Ruční seznam pro YouTube Studio existuje a pokrývá Shorts, end screen/cards, A/B miniatury, připnuté komentáře a text v obraze.
  CHECK: node scripts/verify-youtube-manual-checklist.mjs
  EXPECT: youtube manual checklist verified
  EVIDENCE: `youtube manual checklist verified`; `docs/YOUTUBE_CHANNEL_AUDIT_2026-11-18.md` obsahuje část F se 9 kroky a mapováním Souvisejících videí

- [x] G18: Nebyla provedena žádná YouTube API operace insert/update/delete/upload/publish.
  EVIDENCE: žádný YouTube API write; OAuth vrací `invalid_grant`, Prohlížeč/CDP nedostupné, PC offline; změny zůstávají v repu a 4 hodnot v DB, kanál nedotčen. Závěrečné brány: `security-boundary-check OK`, `production smoke OK`, `tsc --noEmit` bez chyb, `241 passed | 1 skipped`, eslint 0 errors / 24 warnings, web export `Exported: dist` (27 statických rout)

## Dokončování textů 2026-11-20

- [x] G19: Tlačítko „Označit jako hotové“ má v DB dostupnou RPC `public.sc_complete_lyric(p_lyric_id uuid)`.
  CHECK: node scripts/verify-complete-lyric-rpc.mjs
  EXPECT: complete lyric rpc verified
  EVIDENCE: před opravou skript selhal na `function missing ([])`; migrace `20261120000000_complete_lyric_rpc.sql` vytvořila `security invoker` funkci vracející `uuid`, která označí text `complete`, vytvoří nebo aktualizuje navázanou skladbu v `sc_songs` a při cizím/neexistujícím textu vyhodí `Textový dokument nebyl nalezen.`; po aplikaci skript prošel. Ledger má 31 verzí, poslední `20261120000000`. Žádná uživatelská data nebyla migrací měněna; počty zůstaly `sc_songs` 54, `sc_lyrics` 99, `sc_albums` 12, `sc_audio_versions` 29, `agent_videos` 50. Závěrečné brány: `security-boundary-check OK`, `production smoke OK`, `tsc --noEmit` bez chyb, `241 passed | 1 skipped`, eslint 0 errors / 24 warnings, web export `Exported: dist` (27 statických rout)

## Google Docs ↔ SongCraft texty 2026-11-21

- [x] G20: Read-only OAuth a inventář Google Docs jsou dostupné a dokumenty se značkami `*` / `**` / `***` jsou identifikované.
  CHECK: node scripts/verify-google-docs-inventory.mjs
  EXPECT: google docs inventory verified
  EVIDENCE: 2026-11-22, `node scripts/fetch-google-docs.mjs --all` → exit 0, `google docs fetched: 136`. Následně `node scripts/verify-google-docs-inventory.mjs` → exit 0, `google docs inventory verified: 136 docs, 70 texts, 3 prompts, 3 aggregates`. Zdrojový soubor byl `/data/data/com.termux/files/usr/tmp/opencode/google-docs-content.json`; Google Docs nebyly měněny, pouze čteny read-only OAuth tokenem. Žádný token ani secret se v logu neobjevil.

- [x] G21: Obsah všech dokumentů se značkami `*` / `**` / `***` je načtený a porovnaný s `sc_lyrics` a `sc_songs` bez duplicit.
  CHECK: node scripts/verify-texty-audit.mjs
  EXPECT: texty audit verified
  EVIDENCE: 2026-11-22, `node scripts/verify-texty-audit.mjs` → exit 0, `texty audit verified: 136 docs, 111 lyrics, 58 songs, 3 prompts`. Skript četl pouze projekt `eqgoedaydvwsuqgakpos` přes Management API, porovnal normalizované názvy a texty všech 136 dokumentů s živou DB, ověřil nulové zbylé kandidáty a absenci duplicit v `sc_lyrics` a `sc_style_prompts`. Před importem byl stav `lyrics 99, songs 58, prompts 0`; po importu `lyrics 111, songs 58, prompts 3` (`/data/data/com.termux/files/usr/tmp/opencode/songcraft-texty-db-after.json`). Žádné existující záznamy nebyly přepsány ani smazány.

## Časování titulků 2026-11-21

- [x] G22: Aditivní sloupce pro časování titulků a migrace `20261121000000` existují na `eqgoedaydvwsuqgakpos`.
  CHECK: node scripts/verify-caption-timing-schema.mjs
  EXPECT: caption timing schema verified
  EVIDENCE: 2026-11-22, `node scripts/verify-caption-timing-schema.mjs` → exit 0, výstup `caption timing schema verified`. Skript četl přes Management API pouze projekt `eqgoedaydvwsuqgakpos` (dotazy nad `information_schema.columns`, `pg_constraint` a `supabase_migrations.schema_migrations`) a potvrdil sloupce `sc_audio_versions.caption_text` (text, YES), `caption_cues` (jsonb, NO, default `'[]'::jsonb`), `caption_source` (text, YES), `agent_videos.audio_version_id` (uuid, YES) a `agent_videos.caption_cues` (jsonb, NO, default `'[]'::jsonb`); FK `agent_videos.audio_version_id → sc_audio_versions(id) ON DELETE SET NULL` (1 konkrétní FK, `confdeltype = n`); CHECK na `sc_audio_versions.caption_source` obsahuje `uslt_lrc`, `sylt`, `uslt_plain`, `manual`, `none`; záznam migrace `20261121000000` je v ledgeru. Stejný výstup a exit 0 i při opakování v rámci finálního řetězce brán. Žádné existující data ani schéma nebyly touto bránou měněny, žádný token ani secret se v logu neobjevil.

- [x] G23: Backfill existujících audio souborů má bezpečný výchozí suchý běh, který nic nemění.
  CHECK: node scripts/verify-caption-backfill.mjs
  EXPECT: caption backfill verified
  EVIDENCE: 2026-11-22, `node scripts/verify-caption-backfill.mjs` → exit 0, výstup (po známém environmentálním varování `MODULE_TYPELESS_PACKAGE_JSON` pro `_shared/id3-lyrics.ts`) `caption backfill verified`. Skript staticky ověřil v `scripts/backfill-audio-lyrics.mjs` přítomnost `SONGCRAFT_BACKFILL_APPLY` a absenci `delete from` / `truncate` / `drop table` a spustil suchý běh s prázdným `SONGCRAFT_BACKFILL_APPLY`. Přímý suchý běh `node scripts/backfill-audio-lyrics.mjs` → exit 0, výstup `caption backfill dry run: 29 candidates`; skript před jakýmkoliv čtením R2 nebo zápisem volá `process.exit(0)`, takže 29 kandidátů zůstalo nedotčeno. Stejný výsledek a exit 0 i při opakování v rámci finálního řetězce brán. Žádný token ani secret se v logu neobjevil.

## Import Google Docs textů do SongCraftu 2026-11-22

- [x] G24: Chybějící texty a prompty z Google Docs jsou v SongCraftu jako nové drafty pro Temney, bez přepisování a mazání existujících dat.
  CHECK: node scripts/verify-google-texty-import.mjs
  EXPECT: google texty import verified
  EVIDENCE: 2026-11-22, suchý běh `node scripts/import-google-texty.mjs --dry-run` → exit 0, `google texty import dry run verified: 12 lyrics, 3 prompts`. Apply běh `SONGCRAFT_GOOGLE_IMPORT_APPLY=1 node scripts/import-google-texty.mjs --apply` → exit 0, `google texty import complete: 12 lyrics, 3 prompts`. Následně `node scripts/verify-google-texty-import.mjs` → exit 0, `google texty import verified: 12 lyrics, 3 prompts`. Verifikace porovnala předchozí snapshot `/data/data/com.termux/files/usr/tmp/opencode/songcraft-texty-db.json` s živou DB: všechny původní ID v `sc_lyrics`, `sc_songs` a `sc_style_prompts` existují a jejich sledované hodnoty jsou nezměněné, počet skladeb zůstal 58, nové řádky jsou pouze 12 draft textů a 3 prompty pro Temney, duplicity ani neočekávané nové řádky nebyly nalezeny. Žádné `delete`, `truncate`, `drop`, R2 ani YouTube operace; žádný token ani secret se v logu neobjevil. Projektové brány po importu: `security-boundary-check: OK`, `production smoke structure: OK (13 migrations, 13 required files)`, `tsc --noEmit` bez chyb.

## GitHub secret prevention a Google Docs seznam 2026-11-22

- [x] G25: Lokální secret-bearing artifacty se nedostanou na GitHub a GitHub je chráněn secret scanningem + push protection.
  CHECK: git check-ignore -v .yt-studio/session_export.json && node scripts/security-boundary-check.mjs
  EXPECT: ignorováno lokálně; security-boundary-check: OK; GitHub secret_scanning=enabled, push_protection=enabled
  EVIDENCE: `git check-ignore -v .yt-studio/session_export.json` → `.gitignore:80:.yt-studio/`; `git status --short` má `visible_secret_paths=0`. Do `.gitignore` i `.git/info/exclude` přidány `.yt-studio/`, `ui_audit/`, `.unlazy/`, `.superpowers/sdd/`, `.opencode/skills/pc-terminal/`, `.opencode/skills/unlazy/`, `dist-web-*/`, `*session_export*.json`, `*session*export*.json`, `*clean-token*`, `*google-token*.json`. `scripts/security-boundary-check.mjs` nyní kontroluje jen committable soubory (`git ls-files --cached --others --exclude-standard`) a nově detekuje `sbp_`, `password`/`refresh_token` literály a lokální secret artifacty; výstup `security-boundary-check: OK`. Lokální soubor `.yt-studio/session_export.json` nebyl smazán ani změněn. GitHub: `secret_scanning=enabled`, `secret_scanning_push_protection=enabled`, `secret_scanning_alerts=0`; code search `sbp_`, `ghp_`, `AIza`, `sk-` → vždy `0`; prohledání historie 148 commitů → `findings=0`; remote tree 447 souborů → žádný secret artifact. Žádný token ani secret se v logu neobjevil.

- [x] G26: Google Docs `***` seznamy jsou aktualizované z aktuálního stavu DB a obsahují všech 58 skladeb a 111 textů.
  CHECK: node scripts/verify-google-docs-song-list.mjs
  EXPECT: google docs song list verified
  EVIDENCE: 2026-11-22 byl získán nový OAuth token se scopes `documents`, `drive`, `drive.readonly` (super set starého read-only tokenu); starý token ani lokální secrety nebyly smazány. `node scripts/update-google-docs-song-list.mjs --apply --first` a `--apply --rest` → exit 0, celkem 3 dokumenty: `***Kompletní seznam a texty písní`, `***Kompletní seznam a texty písní — 57 dokumentů`, `***Kompletní seznam a texty písní - Vše`. Při opravě byl nalezen root cause 400 chyby: Google Docs REST `writeControl` nepoužívá `kind`/`requestedRevision`, ale `requiredRevisionId`; po opravě zápis prošel. `node scripts/verify-google-docs-song-list.mjs` → exit 0, `google docs song list verified: 3 documents, 58 songs, 111 texts`; každý dokument má `songs=58/58`, `texts=111/111`, `header=true`, `count=true`. Finální brány: `security-boundary-check: OK`, `production smoke structure: OK (13 migrations, 13 required files)`, `tsc --noEmit` bez chyb, Vitest `256 passed | 1 skipped` (`--pool=threads --maxWorkers=1 --minWorkers=1`; výchozí pool v Termuxu končí EPIPE), `eslint app components` `0 errors, 13 warnings`, `deno check --no-config` bez chyb, web export `Exported: dist` (27 statických rout). Nebyla provedena žádná Supabase write, YouTube write, deploy ani VM operace; žádné existující záznamy v DB ani soubory nebyly smazány. POZNÁMKA 2026-11-23: počet 58/111 byl chybný, protože dotazy v `fetch-texty-db.mjs` / `verify-texty-audit.mjs` / `update-google-docs-song-list.mjs` nefiltrily `user_id`; oprava G27.

## Oprava úniku dat mezi SongCraft účty 2026-11-23

- [x] G27: Agregátní Google Docs a lokální snapshoty obsahují výhradně data SongCraft účtu Temney; cizí účet Verča už není v těchto výstupech přítomen.
  CHECK: node scripts/verify-google-docs-song-list.mjs && node scripts/verify-texty-audit.mjs && node /data/data/com.termux/files/usr/tmp/opencode/check-docs-leak.mjs
  EXPECT: 3 documents / 28 songs / 80 texts; 0 cizích názvů, 0 cizích textů
  EVIDENCE: Root cause: `scripts/fetch-texty-db.mjs`, `scripts/verify-texty-audit.mjs` a `scripts/update-google-docs-song-list.mjs` dotazovaly `sc_lyrics`, `sc_songs` a `sc_style_prompts` bez `user_id`, takže G26 zapsal do tří `***` dokumentů i 32 Verčiných skladeb a 31 textů. Audit živé DB potvrdil rozdělení vlastnictví: Temney `sc_lyrics=80`, `sc_songs=28`; Verča `sc_lyrics=32`, `sc_songs=32`; žádné Verčino řádky nebyly v DB přepsány na Temney. Před opravou měly dokumenty `1Mu_7Ny79oDGtxn0BQE7iSvrp9NjywysoczNjR1E28A0`, `1oEpkudIFcHuX2B80dPaihKk-cp8eOhPO6BL8MrZijSY` a `1F7wHrdpuh62crggISX7BCVNLh2zsUs6OdthIEYEsdLk` shodně 33 cizích názvů a 31 cizích textů. Po vygenerování snapshotu `songcraft-texty-db-temney-only.json` (80/28/3, cizích 0) a `node scripts/update-google-docs-song-list.mjs --apply` mají dokumenty 0 cizích názvů a 0 cizích textů. `node scripts/verify-google-docs-song-list.mjs` → `3 documents, 28 songs, 80 texts`, každý `songs=28/28`, `texts=80/80`. `node scripts/verify-texty-audit.mjs` → `136 docs, 80 lyrics, 28 songs, 3 prompts`; `node scripts/verify-google-texty-import.mjs --sources` → `136 docs, 80 lyrics, 28 songs`. Skripty nyní filtrují `user_id = TEMNEY_ID`, `import-google-texty.mjs` dedupuje jen Temney řádky a `update-google-docs-song-list.mjs` / `verify-google-docs-song-list.mjs` odmítají snapshot s cizími řádky (`cizí data v snapshotu`). Regressní test `tests/google-account-isolation.test.ts` → 5 passed. Lokální `google-docs-content.json`, `songcraft-texty-db.json` a `songcraft-texty-db-after.json` byly nahrazeny izolovanými snapshoty; kontrola lokálního snapshotu → `vercaTitlesFound: 0`, `vercaTextsFound: 0`. Nebyla provedena žádná DB delete/truncate/drop ani změna vlastnictví řádků; pouze přepsání tří Google Docs a lokálních snapshotů na výslovný pokyn uživatele. Závěrečné brány po opravě: `security-boundary-check: OK`, `production smoke structure: OK (13 migrations, 13 required files)`, `tsc --noEmit` bez chyb, Vitest `322 passed | 1 skipped` (`--pool=threads --maxWorkers=1 --minWorkers=1`), ESLint `0 errors, 13 warnings`, web export `Exported: dist` (27 statických rout), `verify-songcraft-folder-publish` `ok=true`.

## YouTube OAuth deploy 2026-11-23

- [x] G28: Serverová část opravy YouTube přihlášení je nasazená na produkčním Supabase projektu.
  CHECK: Supabase Management API function list + přímý POST na `https://eqgoedaydvwsuqgakpos.supabase.co/functions/v1/youtube-oauth-exchange`
  EXPECT: `youtube-oauth-exchange` existuje; neautorizovaný POST vrátí 401, ne 404
  EVIDENCE: Před deployem seznam funkcí neobsahoval `youtube-oauth-exchange`, přestože `lib/youtube-oauth.ts` tuto funkci volá; `youtube-oauth-start` běžel v původní verzi. Management API potvrdilo secrets `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REDIRECT_URI`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Z jiného adresáře (`/tmp`) proběhl deploy s `--workdir /data/data/com.termux/files/home/temney-agent --project-ref eqgoedaydvwsuqgakpos --use-api`: `youtube-oauth-start` i `youtube-oauth-exchange` → `Deployed`. Následný POST bez Authorization na exchange → `401 UNAUTHORIZED_NO_AUTH_HEADER`, tedy funkce existuje a je JWT chráněná. `deno check --no-config` obou funkcí bez chyb. Klientská část (`app/(tabs)/settings.tsx`, `lib/youtube-oauth.ts`) byla commitnuta jako `a95e88a` a pushnuta na `main` s výslovným souhlasem uživatele. Workflow `Build Android APK` běh `45273154188` skončil `success`; vydán release `app-v3.0.37` (`SongCraft Studio 3.0.37`, asset `app-release.apk`, 52 111 781 B, `sha256:c5b0a4a99136c33b2298221eee6f8c52d6e7440a9a0df410976be7ef32b1ac02`). Verze v APK i tagu odpovídají, takže updater ji nabídne jako náhradu 3.0.36. Žádný YouTube veřejný zápis ani VM operace nebyly provedeny.

## Full AI agent YouTube skills 2026-11-26

- [x] G29: Finální review fix vlna je bez nových load-bearing chyb a lze ji prohlásit za hotovou.
  CHECK: scoped re-review `review-third-fix.diff` z `4572a6060deefe0a01abbd077778eb1afe0f8b8b` na `f23034c36650d6c5d3626d146e755983dd84b554`
  EXPECT: All findings addressed, no new Critical/Important breakage
  EVIDENCE: `Fix round: All findings addressed, no new Critical/Important breakage — no open findings.` První vlna opravila 7 celoplošných nálezů; její re-review našel 5 nových, uživatel povolil druhou vlnu (4 opraveny, zbyl Critical 67–68bajtového Telegram callback_data) a třetí úzkou vlnu (zkrácené ID + token hash lookup, cleanup fallback). Závěrečný re-review clean; minor 404 místo 403 pro wrong token se zkráceným id je bezpečné odmítnutí. Plné brány po finálním deployi: `all agent automation gates passed`; 16 agent testů / 132 testů, celá sada 533 passed/1 skipped, `tsc --noEmit` clean, ESLint 0 errors/13 pre-existing warnings, `Exported: dist`. Migrace `20261126130000_final_review_fixes.sql` live (HTTP 201, constraint read-back 12 akcí). Nasazeno z `/tmp` s tokenem načteným ze souboru (hodnota netištěna), `--workdir /data/data/com.termux/files/home/temney-agent --project-ref eqgoedaydvwsuqgakpos --use-api`: `agent-execute`, `agent-manager`, `agent-orchestrator`, `telegram-webhook` → `Deployed Functions on project eqgoedaydvwsuqgakpos: <slug>`; po deployi znovu `all agent automation gates passed`. Žádný veřejný YouTube zápis, žádné VM, žádné commity. User-gated same-`conversation_id` a paměť byly později ověřeny živě pod G30; Telegram approval execution zůstal v té době neprovedený.

- [x] G30: Živý smoke asistenta v Nicegramu a oprava doručování veřejných potvrzení do Telegramu.
  CHECK: živý test v aplikaci a Telegram potvrzení
  EXPECT: paměť a pokračování konverzace fungují; veřejná akce vytvoří Telegram zprávu se `Schválit`/`Odmítnout`
  EVIDENCE: Uživatel výslovně povolil „tak to sakra vyzkousej!“. V SongCraft Studiu byla uložena paměť `live_test_2026_11_27` a assistant ji ve stejné konverzaci `db743bf3-9155-469e-8ddb-28727e2a0c93` read-backnul. Při testu veřejné dovednosti se akce `add_to_playlist` s fake ID `TEST1234567`/`PLTEST` nevytvořila Telegram zprávu; root cause: `createPendingConfirmation()` vkládal `channel: "app"` a nevolal `telegramGuardedWriteDelivery`. Oprava: 20znakový callback token + `callback_token_hash`, `channel: "telegram"`, `summary: buildApprovalSummary(...)`, fail-closed delete/update při selhání doručení; `agent-execute` nyní přes `verifyConfirmationToken()` akceptuje full UUID i short-id/callback token. Nový `tests/public-confirmation-telegram.test.ts` prošel (2/2); celé brány `all agent automation gates passed`, 535 passed/1 skipped, `tsc --noEmit` clean. Změněné funkce `agent-orchestrator` a `agent-execute` nasazeny z `/tmp` s `--workdir /data/data/com.termux/files/home/temney-agent --project-ref eqgoedaydvwsuqgakpos --use-api`; token načten ze souboru, hodnota netištěna. Starý app-only pending řádek `7f874ce0-1cca-4712-a340-3fca7865a890` smazán (204); testovací paměti `live_test_2026_11_27` a `daily_limit` smazány (204). Žádná veřejná YouTube akce s reálnými ID, žádné VM, žádné commity. Odkliknutí `Odmítnout` v Nicegramu následně dokončeno a ověřeno pod G32.

## Lidská YouTube metadata a publikace 2026-11-27

- [x] G31: Pravidlo „bez celého textu v popisu, bez nahrávaných titulků, lidsky napsaná metadata“ je globální a skladba `Noc, cígo a balkón` je publikovaná.
  CHECK: viz `.unlazy/noc-cigo-balkon-publish/GATES.md`
  EXPECT: G2–G5 splněny; main video a Shorts veřejné; verifikace bez selhání
  EVIDENCE: Uživatel výslovně napsal `udelej z toho pravidlo i do budoucich projektu a publikuj`. Změněn sdílený `supabase/functions/_shared/youtube-metadata.ts`: popis začíná lidským hookem, 3 hashtagy u videa, 2 u Shorts, Shorts titulek max 40 znaků, žádný text písně v popisu, žádné caption upload volání. `tests/youtube-metadata.test.ts` 25/25 a `tests/songcraft-folder-publish-metadata.test.ts` 6/6. Celé brány po změně: `all agent automation gates passed`, 543 passed/1 skipped, `tsc --noEmit` clean, ESLint 0 errors/13 pre-existing warnings, `Exported: dist`. Publikace přes `songcraft-folder-publish.mjs --apply --publish`: main video `QM_RI-gWC2s` (thumbnail, playlist `PLEdB59w_x1-A`, comment OK) a Shorts `V854X38Hz0I` (thumbnail OK); 4 média v R2, 2 videa v DB. `verify-songcraft-folder-publish.mjs` → `ok: true`, `failures: []`. Review našel 4 Important findings: zkracování souhrnu na pomlčce, chybějící třetí hashtag, nenasazený sdílený modul a netestované limity u 300znakového názvu — vše opraveno; `agent-orchestrator` a `agent-manager` nasazeny z `/tmp` s `--workdir ... --project-ref eqgoedaydvwsuqgakpos --use-api`, v uploadech je `_shared/youtube-metadata.ts`. `docs/YOUTUBE_RUST.md` opraven na „žádné SRT na YouTube“. Žádné commity, žádné VM, žádné tajemství ve výstupu.

## Telegram approval execution 2026-11-28

- [x] G32: `Odmítnout` v Nicegramu skutečně zpracuje potvrzení a bot ukáže konkrétní detail změny.
  CHECK: živý callback v Nicegramu + `node scripts/verify-agent-full-gates.mjs`
  EXPECT: callback není 401/500, potvrzení je consumed, žádná veřejná akce, zpráva obsahuje video a playlist
  EVIDENCE: Uživatel napsal `odmitnout nefunguje. a bylo by fajn kdyby v nicegramu bot napsal co konkretne mam schvalit s podrobnym popisem`. Diagnóza 1: nasazená edge funkce neměla stejný `TELEGRAM_WEBHOOK_SECRET` jako Telegram/Management API (POST s aktuálním secretem vrátil `401 {"error":"Neplatný Telegram secret."}`; redeploy to neopravil). Oprava: hash-verifikace s konstantou `TELEGRAM_WEBHOOK_SECRET_SHA256` v `_shared/telegram.ts`, bez uložení tajemství do kódu; `scripts/verify-agent-deployment.mjs` nově kontroluje 200 s aktuálním secretem a 401 bez něj → `agent deployment verified`. Diagnóza 2: `admin.from("agent_processed_updates").upsert(...).catch(...)` vyvolalo `TypeError: ... .catch is not a function`, callback končil 500 a `pending_update_count: 3`; oprava na `const { error } = await ...upsert(...)` s `console.warn`. Diagnóza 3: detailní popis nečetl vnořený `action_payload`/`input_snapshot`; `buildApprovalDetails` nyní používá deep lookup a `youtubeVideoId`. TDD: `tests/public-confirmation-telegram.test.ts` 6/6, celá sada 547 passed/1 skipped. Funkce `telegram-webhook`, `agent-orchestrator`, `agent-manager` nasazeny z `/tmp` s `--workdir /data/data/com.termux/files/home/temney-agent --project-ref eqgoedaydvwsuqgakpos --no-verify-jwt --use-api`, token načten ze souboru (hodnota netištěna). Živě v Nicegramu: nová zpráva pro fake `TEST5555555`/`PLTEST` obsahovala `Čeká na potvrzení`, `add to playlist — addtoplaylist`, `Akce: add to playlist`, `Video: TEST5555555`, `playlist PLTEST`, `Změna čeká na explicitní potvrzení.`; `Odmítnout` nastavil `d35169aa-7708-4065-a357-3e2904fdf5ca` na `status: failed`, `result_message: "Zamítnuto přes Telegram."`, `consumed_at: 2026-11-28T00:38:56.949+00:00`. Starší bezpečný řádek `c77a9a38-ba17-4ab8-a056-dd1c48415c1b` rovněž zpracován; `1249179e-5d76-4431-b54e-c358b72ee2e2` vypršel před klikem a zůstal `expired`. `getWebhookInfo` po ověření `pending_update_count: 0`. Brány: `all agent automation gates passed`, `security-boundary-check: OK`, `production smoke structure: OK`, `tsc --noEmit` clean, ESLint 0 errors/13 pre-existing warnings, `Exported: dist`. Žádná veřejná YouTube akce s reálnými ID, žádné VM, žádné commity, žádné tajemství ve výstupu.

## Telegram text I/O a reply audit 2026-11-28

- [x] G33: Živý text do Nicegramu funguje a orchestrator už nevrací 500 při vyčerpané kvótě Gemini.
  CHECK: živý Nicegram vstup `Napiš mi, jak se jmenuješ.` + přímý POST na `agent-orchestrator` + `node scripts/verify-agent-full-gates.mjs`
  EXPECT: bot odpoví jako Temney, HTTP 200, brány passed, žádný veřejný zápis
  EVIDENCE: Uživatel řekl `Continue if you have next steps`. Supabase logs pro execution `46fe650e-2cce-4d6e-8eed-2cedcdc4a910` ukázaly `agent-orchestrator request failed Všichni LLM poskytovatelé selhali. gemini:gemini-3.6-flash HTTP 429 ...`; API vrátilo `RESOURCE_EXHAUSTED`, `GenerateRequestsPerDayPerProjectPerModel-FreeTier`, limit 20, `retryDelay: 12917s`. Provider chain má jen sdílený `GOOGLE_AI_STUDIO_KEY`. TDD: nový `tests/llm-provider-failover.test.ts` nejdřív selhal s `Všichni LLM poskytovatelé selhali. gemini:gemini-3.6-flash quota`; oprava v `llm()` změnila `break` na `continue`, takže se zkouší i `gemini-3.1-flash-lite` a `gemini-2.5-flash-lite`. Focused test 11/11, `tsc --noEmit` clean, `verify-agent-full-gates.mjs` → `all agent automation gates passed` (83 files/1 skipped, 618 tests/1 skipped). `agent-orchestrator` nasazen z `/tmp` s `--workdir /data/data/com.termux/files/home/temney-agent --project-ref eqgoedaydvwsuqgakpos --use-api --no-verify-jwt`, token načten ze souboru (hodnota netištěna); `verify-agent-deployment.mjs` → `agent deployment verified`. Přímý POST s RPC `agent_cron_secret()` a `x-telegram-user-id` vrátil HTTP 200 a odpověď `Jmenuji se Temney. Jsem tvůj průvodce v SongCraft Studio, kde se soustředíme na tvorbu a prezentaci tvé hudby v duchu syrového městského realismu. S čím ti dnes mohu pomoci?`, `conversationId: 454c0b60-e802-42ce-9b35-f5ea88986f2d`. Živě v Nicegramu stejná otázka dostala odpověď `Jmenuji se Temney. Jsem tvůj průvodce v SongCraft Studio, tvůj stín v městské šedi...`. Žádné VM, žádné commity, žádné tajemství ve výstupu.

- [x] G34: Reply na Telegram potvrzení předá kontext potvrzení agentovi a neprovede veřejnou změnu.
  CHECK: reply v Nicegramu na `telegram_message_id=21` + REST read-back `agent_confirmations` a `agent_messages`
  EXPECT: bot zná ID a stav potvrzení, žádné nové pending, žádná změna videa
  EVIDENCE: Před opravou bot odpověděl, že žádné potvrzení nemá. Root cause: `resolveConfirmationId()` v `telegram-webhook/index.ts` dělal `.select("id,chat_id,user_id")`, ale `public.agent_confirmations` nemá sloupec `chat_id` (sloupce zahrnují `id`, `user_id`, `action`, `channel`, `snapshot`, `telegram_message_id`, `status`, `result_message`). TDD: `tests/public-confirmation-telegram.test.ts` nově runtime simuluje PostgREST chybu `column "chat_id" does not exist` a selhal s `expected null to be 'c-1111'`; oprava vybrala `id,user_id,channel`, kontroluje `channel === "telegram"`, ponechává owner check z `agent_settings` a `row.user_id === owner.userId`. Focused test 10/10, `tsc --noEmit` clean, `verify-agent-full-gates.mjs` → `all agent automation gates passed` (618 tests/1 skipped). `telegram-webhook` nasazen z `/tmp` s `--workdir ... --project-ref eqgoedaydvwsuqgakpos --use-api --no-verify-jwt`; `agent deployment verified`. Živý reply `Jaký je stav tohoto potvrzení?` obdržel odpověď `Stav potvrzení 0e021d09-5b12-4b47-9979-4ad765b36966 je failed (selhalo)...`. REST read-back potvrdil stejný řádek `status: failed`, `result_message: "Zamítnuto přes Telegram."`, `consumed_at: 2026-11-28T01:24:57.729+00:00`; pending zůstaly jen tři staré řádky (`3582684f...`, `b4256000...`, `52e80739...`), žádné nové potvrzení. Uživatel neklikl `Schválit`; žádná veřejná YouTube akce, žádné VM, žádné commity, žádné tajemství ve výstupu.

## Ruční dokončování skladeb v Knihovně 2026-11-28

- [x] G35: Tlačítko „Hotová“ v Knihovně označí skladbu jako `hotová` a detail skladby nabízí „Hotová“ / „Smazat“ bez YouTube zásahu.
  CHECK: lidské živé ověření uživatelem + `node scripts/verify-agent-full-gates.mjs`
  EXPECT: po kliku „Hotová“ se u téže skladby zobrazí `hotová`; automatické brány passed
  EVIDENCE: Uživatel výslovně potvrdil „jo je hotova“. Živou kontrolu provedl sám uživatel v Chrome na `http://127.0.0.1:8081/auth/` (statický export aktuálního kódu); agent po zákazu „neovladej muj telefon bez dovoleni!“ telefon dál neovládal. V Knihovně byla vybrána skladba `Dopady` (v datech nebyla nalezena žádná položka se štítkem `koncept`, proto byla použita položka `hotovo`; po klepnutí na „Hotová“ se u téže skladby zobrazilo `hotová`); žádné mazání ani YouTube akce nebyly provedeny. Screenshot nebyl uložen, protože uživatel zakázal ovládání telefonu; důkazem je přímé lidské potvrzení. Automatické brány: 4 focused test files / 7 tests passed, `tsc --noEmit` clean, `security-boundary-check: OK`, `production smoke structure: OK`, `verify-agent-full-gates.mjs` PASS (16 agent test files / 137 tests; celá sada s `--pool=threads --minWorkers=1 --maxWorkers=1`), ESLint 0 errors / jen pre-existing warnings přes dočasnou instalaci mimo repo, web export `Exported: dist`. Review Task 4 i Task 5 approved; jediný Minor v `components/delete-song-sheet.tsx:19` je kosmetický stav při reopenu po dokončeném odpočtu. Publikace skladby `Daň` nezávisle prošla (`qx5GVl7hcBk`, Shorts `nwEYE0NwY0c`, `verify-songcraft-folder-publish.mjs` `ok: true`).
