# ADR-0003: Tigris private bucket with presigned URLs for files

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

Pro users need to attach small proof files (PDF/images) to change requests; free tools only handle a local logo and never upload (§3.1, §1.3). There is no file storage or email provider today (§2.5).

The architecture forbids new paid vendors at launch, and the 50 MB per-workspace quota is intended to keep the MVP inside Tigris's free-tier envelope at roughly 100 workspaces (architecture header, §5.6, §12.4). Tigris supports S3-compatible presigned URLs (§2.6).

## Decision

- Use a **private Tigris bucket with no public objects**, served through the custom domain `files.soloyolotools.com` for CSP simplicity, with S3-compatible presigned PUT/GET URLs (§5.6, §12.1).
- Upload flow: the API creates a pending attachment row and returns a presigned PUT URL; the client uploads directly to Tigris; the client confirms; the API HEADs the object, verifies size/type, and marks it ready; orphaned pending uploads are cleaned weekly (§5.6).
- Enforce limits of 10 MB per file, 50 MB per workspace, and 5 attachments per change request. Allow only PDF, PNG, JPEG, and WebP; no SVG, HTML, executables, or archives. Serve downloads with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff` (§5.6, §8.5).
- Do not virus-scan at launch; document the limitation and rely on the type/size allowlist. Add scanning before any untrusted public file distribution at scale (§5.6, §8.5).
- Delete objects on engagement/workspace deletion; run weekly orphan cleanup. Persist only object key, sanitized filename, content type, size, checksum, and status in `attachments` (§5.6, §6.2).
- Reuse the same bucket for the nightly compressed Turso backup under the `backups/` prefix (§5.5).

## Consequences

**Positive**

- Direct-to-storage uploads keep Worker CPU and egress low; objects are private by default (§5.6, §8.5).
- One storage vendor also serves as the backup destination, keeping launch infrastructure at ~$0–5/month (§12.4).
- Presigned, workspace-scoped downloads with short expiry support the strict CSP and tenant-isolation model (§5.6, §13.3).

**Negative**

- Presigning compatibility with the chosen SDK (or `aws4fetch`) on Workers must be proven; R2 remains an explicit fallback (§2.6, §15).
- Type, size, quota, and checksum enforcement plus orphan cleanup are required engineering work (§5.6, §8.5).
- No virus scanning at launch limits tolerance for untrusted files (§5.6).
- The 50 MB quota may need raising after real usage is measured (§5.6).

## Alternatives rejected

- **R2** — Tigris is the chosen provider; R2 is retained only as a fallback behind a storage interface if Workers presigning fails (§5.14, §15).
- **External links instead of uploads** — the recorded tradeoff chooses Tigris uploads for a better workflow, accepting the storage-security work (§5.14).
- **Public objects or inline rendering** — rejected on privacy and CSP grounds; downloads are forced attachments with `nosniff` (§5.6, §8.5).

## Verification / confirmation status

- **[Confirmed]** Tigris supports S3-compatible presigned URLs (§2.6).
- **[Assumption]** Presigned URL generation works on Workers with the chosen SDK or `aws4fetch`; prove it in the Sprint 0 spike. Sprint 0 acceptance requires "Tigris presigning confirmed on Workers" (§2.6, §14).
- **[Decision]** Tigris file uploads are launch-blocking and capped at the 50 MB workspace quota (§16 D-10, D-32).
- **[Open]** Confirm custom-domain behavior for `files.soloyolotools.com` (§17).

## TASKPRO section references

§1.3, §2.5, §2.6, §3.1, §3.3, §5.5, §5.6, §5.14, §6.2, §8.5, §12.1, §12.4, §13.3, §14 (Sprint 0), §15, §16 (D-10, D-32), §17.
