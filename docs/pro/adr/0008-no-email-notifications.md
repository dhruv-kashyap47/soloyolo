# ADR-0008: No email notifications at launch — copy the approval link

- **Status:** Accepted — Sprint 0
- **Owner:** SoloYolo Pro

## Context

There is no email provider today (§2.5). Free tools have no email gate, and clients can approve or decline without an account (§3.1). Client email must not be collected unless the user explicitly adds it; approval links do not require it (§8.7).

Solo support load is a known risk, mitigated by a narrow MVP with in-app help (§15). Email notifications/reminders are already outside the launch scope and out of the scope-cut order (§3.3).

## Decision

- **No email sending at launch** (§5.10).
- Approval links are copied and sent by the freelancer through their own email or WhatsApp; in-app pending approvals and overdue blockers are the reminder mechanism (§5.10).
- Email notifications/reminders are a post-launch Sprint 7 candidate, gated on at least 20 paying workspaces or clear activation/conversion data (§5.10, §14 Sprint 7).
- Do not build automated email reminders in Sprints 1–6; email is already out of scope (§3.3).
- Do not introduce an email provider or collect client email implicitly; privacy copy keeps the free tools account-free and Pro opt-in (§8.7, §2.5).

## Consequences

**Positive**

- Lower scope and no email vendor, deliverability, spam, or email-PII handling (§5.10, §15).
- Approval requires no client account or email address, which keeps the flow privacy-friendly and fast (§3.1, §8.7).
- Support load stays contained by the narrow MVP and in-app reminders (§15, §5.10).

**Negative**

- Approval completion may be lower without reminders — the recorded tradeoff (§5.14).
- Freelancers must copy and send each link themselves.
- The decision depends on tracking approval completion rate as a success metric to justify a future email feature (§1.5, §14 Sprint 7).

## Alternatives rejected

- **An email provider with automated approval/reminder notifications at launch** — deferred to Sprint 7; it adds a vendor, PII handling, and scope (§5.10, §15, §3.3).
- **Requiring a client email address or account to approve** — rejected; approval is secret-link-only and one change request per link at launch (§3.1, §8.7, §16 D-11).
- **Automated email reminders as the reminder mechanism** — in-app pending approvals and overdue blockers serve that role at launch (§5.10).

## Verification / confirmation status

- **[Confirmed]** There is no email provider today and free tools impose no email gate (§2.5, §3.1).
- **[Decision]** Copy-link-only is locked; no email at launch (§16 D-18) and the tradeoff is recorded (§5.14). Email is already out of the scope-cut order (§3.3).
- **[Open]** Approval completion rate is tracked as a success metric to inform the Sprint 7 decision on email reminders (§1.5, §14). No Sprint 0 vendor verification is needed because no email vendor is introduced.

## TASKPRO section references

§1.5, §1.6, §2.5, §3.1, §3.3, §5.10, §5.14, §8.7, §14 (Sprint 7), §15, §16 (D-11, D-18).
