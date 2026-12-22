"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Field } from "@/components/ui/Field";
import { createClient } from "@/lib/supabase/client";
import { renderBlogMarkdown } from "@/lib/blog";
import {
  REPOSITORY_AUDIENCES,
  REPOSITORY_BUCKET,
  REPOSITORY_FILE_ACCEPT,
  REPOSITORY_SECTIONS,
  REPOSITORY_UPLOAD_HINT,
  fileExtension,
  fileTypeLabel,
  formatFileSize,
  parseVideoUrl,
  providerLabel,
  repositoryFileError,
  sortedParts,
  watchUrlForEmbed,
  type RepositoryResource,
} from "@/lib/repository";
import { saveRepositoryItem, type RepositoryItemState } from "./actions";

type EditorKind = "file" | "video" | "link";

interface EditorPart {
  key: string;
  part_id?: string;
  kind: EditorKind;
  label: string;
  url: string;
  file_path?: string;
  file_name?: string;
  content_type?: string;
  size_bytes?: number;
  /** Uploaded in this visit and not yet saved — removing it deletes the object. */
  fresh?: boolean;
  uploading?: boolean;
  progress?: number;
  uploadError?: string;
}

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()));

function initialParts(item: RepositoryResource | null): EditorPart[] {
  if (!item) return [];
  return sortedParts(item).map((p) => ({
    key: p.id,
    part_id: p.id,
    kind: p.kind === "embed" ? "video" : p.kind,
    label: p.label ?? "",
    url: p.kind === "embed" ? (p.embed_url ? watchUrlForEmbed(p.embed_url) ?? p.embed_url : "") : (p.link_url ?? ""),
    file_path: p.file_path ?? undefined,
    file_name: p.file_name ?? undefined,
    content_type: p.content_type ?? undefined,
    size_bytes: p.size_bytes ?? undefined,
  }));
}

/**
 * Add or edit a Repository item (0145): who it's for, where it sits, optional
 * formatted text (Markdown with a toolbar and the blog's preview renderer) and
 * any number of attachments — documents (uploaded straight from this browser
 * to the private `repository` bucket, so Vercel's request-size limit doesn't
 * apply), YouTube/Vimeo videos and links.
 */
export function RepositoryEditor({ item, adminId }: { item: RepositoryResource | null; adminId: string }) {
  const [state, action] = useActionState<RepositoryItemState, FormData>(saveRepositoryItem, {});
  const [body, setBody] = useState(item?.body_md ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [parts, setParts] = useState<EditorPart[]>(() => initialParts(item));
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [submitBlocked, setSubmitBlocked] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const xhrs = useRef(new Map<string, XMLHttpRequest>());
  const supabase = useMemo(() => createClient(), []);
  const preview = useMemo(() => (tab === "preview" ? renderBlogMarkdown(body).html : ""), [tab, body]);
  const published = item?.status === "published";
  const uploading = parts.some((p) => p.uploading);

  // Abort uploads still running if the editor goes away.
  useEffect(() => {
    const map = xhrs.current;
    return () => map.forEach((x) => x.abort());
  }, []);

  const update = (key: string, patch: Partial<EditorPart>) =>
    setParts((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  function move(key: string, delta: number) {
    setParts((list) => {
      const i = list.findIndex((p) => p.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function remove(part: EditorPart) {
    xhrs.current.get(part.key)?.abort();
    xhrs.current.delete(part.key);
    // A file uploaded in this visit and never saved has nothing pointing at it.
    if (part.fresh && part.file_path && !part.uploading) {
      void supabase.storage.from(REPOSITORY_BUCKET).remove([part.file_path]);
    }
    setParts((list) => list.filter((p) => p.key !== part.key));
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const problems: string[] = [];
    const accepted: File[] = [];
    for (const f of Array.from(files)) {
      const problem = repositoryFileError(f.name, f.type, f.size);
      if (problem) problems.push(problem);
      else accepted.push(f);
    }
    setFileErrors(problems);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (accepted.length === 0) return;

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      setFileErrors(["Your session has expired — sign in again to upload."]);
      return;
    }
    for (const file of accepted) {
      const key = newKey();
      const ext = fileExtension(file.name) || "bin";
      const path = `${adminId}/repository/${newKey()}.${ext}`;
      setParts((list) => [
        ...list,
        {
          key,
          kind: "file",
          label: "",
          url: "",
          file_name: file.name,
          content_type: file.type || "application/octet-stream",
          size_bytes: file.size,
          uploading: true,
          progress: 0,
        },
      ]);
      upload(key, file, path, token);
    }
  }

  function upload(key: string, file: File, path: string, token: string) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
    const objectPath = path.split("/").map(encodeURIComponent).join("/");
    const xhr = new XMLHttpRequest();
    xhrs.current.set(key, xhr);
    xhr.open("POST", `${base}/storage/v1/object/${REPOSITORY_BUCKET}/${objectPath}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "3600");
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) update(key, { progress: Math.round((e.loaded / e.total) * 100) });
    };
    xhr.onload = () => {
      xhrs.current.delete(key);
      if (xhr.status >= 200 && xhr.status < 300) {
        update(key, { uploading: false, progress: 100, file_path: path, fresh: true });
      } else {
        let message = `Upload failed (${xhr.status}).`;
        try {
          const body = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          message = `Upload failed: ${body.message ?? body.error ?? xhr.status}`;
        } catch {}
        if (xhr.status === 413) message = "That file is over the 50 MB limit.";
        update(key, { uploading: false, uploadError: message });
      }
    };
    xhr.onerror = () => {
      xhrs.current.delete(key);
      update(key, { uploading: false, uploadError: "Upload failed — check your connection and try again." });
    };
    xhr.send(file);
  }

  // --- formatting toolbar -------------------------------------------------
  function edit(transform: (sel: string) => { text: string; select?: [number, number] }) {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const { text, select } = transform(body.slice(start, end));
    const next = body.slice(0, start) + text + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const [a, b] = select ?? [text.length, text.length];
      el.setSelectionRange(start + a, start + b);
    });
  }
  const wrap = (before: string, after: string, placeholder: string) =>
    edit((sel) => {
      const inner = sel || placeholder;
      return { text: `${before}${inner}${after}`, select: [before.length, before.length + inner.length] };
    });
  const prefixLines = (make: (i: number) => string, placeholder: string) =>
    edit((sel) => {
      const lines = (sel || placeholder).split("\n");
      const text = lines.map((l, i) => `${make(i)}${l}`).join("\n");
      // Start on its own line.
      const el = bodyRef.current;
      const before = el ? body.slice(0, el.selectionStart ?? 0) : "";
      const lead = before && !before.endsWith("\n") ? "\n" : "";
      return { text: lead + text, select: [lead.length, lead.length + text.length] };
    });
  const TOOLS: { label: string; title: string; run: () => void; className?: string }[] = [
    { label: "B", title: "Bold", run: () => wrap("**", "**", "bold text"), className: "font-bold" },
    { label: "I", title: "Italic", run: () => wrap("*", "*", "italic text"), className: "italic" },
    { label: "H", title: "Heading", run: () => prefixLines(() => "## ", "Heading") },
    { label: "• List", title: "Bullet list", run: () => prefixLines(() => "- ", "List item") },
    { label: "1. List", title: "Numbered list", run: () => prefixLines((i) => `${i + 1}. `, "List item") },
    {
      label: "Link",
      title: "Link",
      run: () =>
        edit((sel) => {
          const text = sel || "link text";
          const out = `[${text}](https://)`;
          return { text: out, select: [text.length + 3, out.length - 1] };
        }),
    },
    { label: "❝ Quote", title: "Quote", run: () => prefixLines(() => "> ", "Quote") },
  ];

  const partsJson = JSON.stringify(
    parts.map((p) => ({
      part_id: p.part_id,
      kind: p.kind,
      label: p.label,
      url: p.url,
      file_path: p.file_path,
      file_name: p.file_name,
      content_type: p.content_type,
      size_bytes: p.size_bytes,
    })),
  );

  return (
    <form
      action={action}
      className="space-y-6"
      onSubmit={(e) => {
        if (uploading) {
          e.preventDefault();
          setSubmitBlocked("Wait for the uploads to finish, then save.");
        } else if (parts.some((p) => p.uploadError)) {
          e.preventDefault();
          setSubmitBlocked("Remove the documents that failed to upload, then save.");
        } else setSubmitBlocked(null);
      }}
    >
      {item && <input type="hidden" name="item_id" value={item.id} />}
      <input type="hidden" name="parts_json" value={partsJson} />
      {(submitBlocked || state.error) && (
        <p role="alert" className="rounded-xl bg-[var(--color-pink)] px-4 py-3 text-sm text-[var(--color-accent)]">
          {submitBlocked ?? state.error}
        </p>
      )}

      <section className="card space-y-4 p-6">
        <Field label="Title" htmlFor="title" required>
          <input
            id="title"
            name="title"
            className="input text-lg"
            maxLength={200}
            required
            defaultValue={item?.title ?? ""}
            placeholder="e.g. How to set up your brand profile"
          />
        </Field>
        <Field label="Short description" htmlFor="description" hint="Optional — one or two sentences shown under the title. Up to 1,000 characters.">
          <textarea id="description" name="description" rows={2} maxLength={1000} className="textarea" defaultValue={item?.description ?? ""} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="field-label">
              Who sees it <span className="text-[var(--color-accent)]">*</span>
            </legend>
            <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
              {REPOSITORY_AUDIENCES.map((a) => (
                <label key={a.value} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="audiences" value={a.value} defaultChecked={item?.audiences.includes(a.value) ?? false} />
                  {a.label}
                </label>
              ))}
            </div>
            <p className="field-hint">Only the ticked user types see it in their Repository. Admins see everything.</p>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
            <Field label="Section" htmlFor="section">
              <select id="section" name="section" className="select" defaultValue={item?.section ?? "guides"}>
                {REPOSITORY_SECTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Order" htmlFor="sort_order" hint="Lower first.">
              <input id="sort_order" name="sort_order" type="number" step={1} className="input" defaultValue={item?.sort_order ?? 0} />
            </Field>
          </div>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Text</h2>
            <p className="text-xs text-[var(--color-ink-soft)]">Optional — formatted text shown in the item, above its attachments.</p>
          </div>
          <div className="flex gap-1 rounded-full border border-[var(--color-les-line)] p-1 text-sm">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 font-semibold capitalize ${tab === t ? "bg-[var(--color-brand)] text-[var(--color-les-ink)]" : ""}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        {tab === "write" && (
          <div className="mt-4 flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
            {TOOLS.map((t) => (
              <button key={t.title} type="button" title={t.title} aria-label={t.title} onClick={t.run} className={`btn btn-ghost px-3 py-1 text-xs ${t.className ?? ""}`}>
                {t.label}
              </button>
            ))}
          </div>
        )}
        <textarea
          ref={bodyRef}
          name="body_md"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={12}
          maxLength={50000}
          className={`textarea mt-3 font-mono text-sm leading-relaxed ${tab === "write" ? "" : "hidden"}`}
          placeholder={"Write here — use the buttons above for bold, headings, lists and links."}
        />
        {tab === "preview" && (
          <div className="mt-4 rounded-2xl bg-[var(--color-les-ink)] p-6">
            {/* Same renderer as the Repository page; raw HTML is escaped. */}
            <div className="blog-prose" dangerouslySetInnerHTML={{ __html: preview || "<p>Nothing to preview yet.</p>" }} />
          </div>
        )}
      </section>

      <section className="card space-y-4 p-6">
        <div>
          <h2 className="font-semibold">Attachments</h2>
          <p className="text-xs text-[var(--color-ink-soft)]">
            Documents, videos and links, shown in this order. An item needs some text or at least one attachment.
          </p>
        </div>

        {parts.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-soft)]">No attachments yet.</p>
        ) : (
          <ol className="space-y-3">
            {parts.map((p, i) => (
              <li key={p.key} className="rounded-xl border border-[var(--color-les-line)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="chip text-[11px]">
                    {i + 1}. {p.kind === "file" ? `Document · ${fileTypeLabel(p.file_name)}` : p.kind === "video" ? "Video" : "Link"}
                  </span>
                  <div className="flex gap-1">
                    <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={() => move(p.key, -1)} disabled={i === 0} aria-label="Move up">
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost px-2 py-1 text-xs"
                      onClick={() => move(p.key, 1)}
                      disabled={i === parts.length - 1}
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                    <button type="button" className="btn btn-ghost px-2 py-1 text-xs text-[var(--color-accent)]" onClick={() => remove(p)}>
                      Remove
                    </button>
                  </div>
                </div>

                {p.kind === "file" && (
                  <div className="mt-3 text-sm">
                    <p className="font-medium">
                      {p.file_name}
                      {p.size_bytes ? <span className="text-[var(--color-ink-soft)]"> · {formatFileSize(p.size_bytes)}</span> : null}
                    </p>
                    {p.uploading && (
                      <div className="mt-2" aria-live="polite">
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--color-les-line)]">
                          <div className="h-full bg-[var(--color-brand)] transition-all" style={{ width: `${p.progress ?? 0}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-[var(--color-ink-soft)]">Uploading… {p.progress ?? 0}%</p>
                      </div>
                    )}
                    {p.uploadError && <p className="mt-1 text-xs text-[var(--color-accent)]">{p.uploadError}</p>}
                    {!p.uploading && !p.uploadError && p.fresh && <p className="mt-1 text-xs text-[var(--color-ink-soft)]">Uploaded — saved with the item.</p>}
                  </div>
                )}

                {p.kind === "video" && (
                  <div className="mt-3">
                    <label className="field-label" htmlFor={`url-${p.key}`}>
                      YouTube or Vimeo address
                    </label>
                    <input
                      id={`url-${p.key}`}
                      className="input"
                      value={p.url}
                      onChange={(e) => update(p.key, { url: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=… or https://vimeo.com/…"
                    />
                    <VideoHint url={p.url} />
                  </div>
                )}

                {p.kind === "link" && (
                  <div className="mt-3">
                    <label className="field-label" htmlFor={`url-${p.key}`}>
                      Web address
                    </label>
                    <input
                      id={`url-${p.key}`}
                      className="input"
                      value={p.url}
                      onChange={(e) => update(p.key, { url: e.target.value })}
                      placeholder="https://…"
                    />
                    <p className="field-hint">Opens in a new tab. Must be a secure https:// address.</p>
                  </div>
                )}

                <div className="mt-3">
                  <label className="field-label" htmlFor={`label-${p.key}`}>
                    Label <span className="font-normal text-[var(--color-ink-soft)]">(optional)</span>
                  </label>
                  <input
                    id={`label-${p.key}`}
                    className="input"
                    maxLength={200}
                    value={p.label}
                    onChange={(e) => update(p.key, { label: e.target.value })}
                    placeholder={p.kind === "file" ? p.file_name ?? "Shown instead of the file name" : "e.g. Watch the walkthrough"}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-wrap gap-2">
          <label className="btn btn-ghost cursor-pointer text-sm">
            + Add document
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={REPOSITORY_FILE_ACCEPT}
              className="sr-only"
              onChange={(e) => void addFiles(e.target.files)}
            />
          </label>
          <button type="button" className="btn btn-ghost text-sm" onClick={() => setParts((l) => [...l, { key: newKey(), kind: "video", label: "", url: "" }])}>
            + Add video (YouTube/Vimeo)
          </button>
          <button type="button" className="btn btn-ghost text-sm" onClick={() => setParts((l) => [...l, { key: newKey(), kind: "link", label: "", url: "" }])}>
            + Add link
          </button>
        </div>
        <p className="field-hint">{REPOSITORY_UPLOAD_HINT} You can pick several documents at once.</p>
        {fileErrors.length > 0 && (
          <ul role="alert" className="space-y-1 text-sm text-[var(--color-accent)]">
            {fileErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton intent="publish" className="btn btn-primary" disabled={uploading}>
          {published ? "Update published item" : "Publish"}
        </SubmitButton>
        <SubmitButton intent="draft" className="btn btn-ghost" disabled={uploading}>
          {published ? "Save (stays published)" : "Save draft"}
        </SubmitButton>
        {published && (
          <SubmitButton intent="unpublish" className="btn btn-ghost" disabled={uploading}>
            Unpublish
          </SubmitButton>
        )}
        {uploading && <span className="text-xs text-[var(--color-ink-soft)]">Waiting for uploads to finish…</span>}
      </div>
    </form>
  );
}

function VideoHint({ url }: { url: string }) {
  if (!url.trim()) return <p className="field-hint">Paste the video&apos;s address — watch, share, Shorts and unlisted links all work.</p>;
  const video = parseVideoUrl(url);
  if (video) return <p className="field-hint">✓ Plays on the page as a {providerLabel(video.provider)} video.</p>;
  return (
    <p className="field-hint">
      Not a YouTube or Vimeo video address we can play here — it&apos;ll be saved as a link that opens in a new tab.
    </p>
  );
}

function SubmitButton({
  intent,
  className,
  disabled,
  children,
}: {
  intent: string;
  className: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="intent" value={intent} className={className} disabled={pending || disabled}>
      {pending ? "Saving…" : children}
    </button>
  );
}
