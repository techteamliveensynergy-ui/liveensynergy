// Copies every Storage file from the old Supabase project to the new one.
// The database dump carries the file LIST, not the files. Safe to run again.
//
//   OLD_URL=... OLD_SERVICE_KEY=... NEW_URL=... NEW_SERVICE_KEY=... \
//     node scripts/region-move/copy-storage.mjs
import { createClient } from "@supabase/supabase-js";

const { OLD_URL, OLD_SERVICE_KEY, NEW_URL, NEW_SERVICE_KEY } = process.env;
if (!OLD_URL || !OLD_SERVICE_KEY || !NEW_URL || !NEW_SERVICE_KEY) {
  console.error("Set OLD_URL, OLD_SERVICE_KEY, NEW_URL and NEW_SERVICE_KEY.");
  process.exit(1);
}
if (OLD_URL === NEW_URL) {
  console.error("OLD_URL and NEW_URL are the same project.");
  process.exit(1);
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const from = createClient(OLD_URL, OLD_SERVICE_KEY, options);
const to = createClient(NEW_URL, NEW_SERVICE_KEY, options);

const must = ({ data, error }, what) => {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
};

/** Every file in a bucket. Folders come back with no id. */
async function* walk(bucket, prefix = "") {
  for (let offset = 0; ; offset += 100) {
    const page = must(
      await from.storage.from(bucket).list(prefix, { limit: 100, offset, sortBy: { column: "name", order: "asc" } }),
      `list ${bucket}/${prefix}`,
    );
    for (const item of page) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) yield { path, meta: item.metadata ?? {} };
      else yield* walk(bucket, path);
    }
    if (page.length < 100) return;
  }
}

const existing = new Set(must(await to.storage.listBuckets(), "list new buckets").map((b) => b.id));
let copied = 0;
const failed = [];
for (const b of must(await from.storage.listBuckets(), "list old buckets")) {
  const settings = { public: b.public, fileSizeLimit: b.file_size_limit, allowedMimeTypes: b.allowed_mime_types };
  must(
    existing.has(b.id) ? await to.storage.updateBucket(b.id, settings) : await to.storage.createBucket(b.id, settings),
    `bucket ${b.id}`,
  );
  let n = 0;
  for await (const { path, meta } of walk(b.id)) {
    try {
      const file = must(await from.storage.from(b.id).download(path), "download");
      must(
        await to.storage.from(b.id).upload(path, file, {
          upsert: true,
          contentType: meta.mimetype || file.type || "application/octet-stream",
          cacheControl: String(meta.cacheControl ?? "3600").replace("max-age=", ""),
        }),
        "upload",
      );
      n++;
    } catch (e) {
      failed.push(`${b.id}/${path}: ${e.message}`);
    }
  }
  copied += n;
  console.log(`${b.id}: ${n} files`);
}
console.log(`Copied ${copied} files, ${failed.length} failed.`);
for (const f of failed) console.log("  FAILED", f);
process.exit(failed.length ? 1 : 0);
