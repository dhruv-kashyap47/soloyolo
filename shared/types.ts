/**
 * SoloYolo Pro API contract (TASKPRO §7, revision 3).
 *
 * The Pro API lives at https://api.soloyolotools.com/api/v1. These types are
 * the shared vocabulary for the Worker and the Preact app. They are build-time
 * only: the free Astro site does not import them, and no Pro type is shipped to
 * a free-tool page. Runtime validation is added with Zod in Sprint 1.
 *
 * Conventions from TASKPRO §6.1 and §7.1:
 * - timestamps are integer epoch milliseconds in storage and ISO 8601 UTC in
 *   JSON; dates are ISO 8601 calendar dates;
 * - money is integer minor units plus an ISO 4217 currency code;
 * - durations are integer minutes; counts are integer words/slides/requests/
 *   rounds; FX rates are decimal strings;
 * - no client-supplied workspace_id, no PII in URLs, no floats for money or
 *   quantities.
 */

// ---------------------------------------------------------------------------
// Common
// ---------------------------------------------------------------------------

export type Id = string;
export type IsoDate = string;
export type IsoTimestamp = string;
export type CurrencyCode = string;
export type MinorUnits = number;
export type Quantity = number;

export interface Paginated<T> {
  items: readonly T[];
  nextCursor: string | null;
}

export interface PaginationQuery {
  limit?: number;
  cursor?: string;
}

export interface ErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
    details?: Record<string, string>;
  };
}

export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'gone'
  | 'conflict'
  | 'validation_failed'
  | 'rate_limited'
  | 'read_only'
  | 'entitlement_required'
  | 'internal_error';

export type Entitlement =
  | 'onboarding'
  | 'trial'
  | 'pro'
  | 'pro_until_period_end'
  | 'pro_grace'
  | 'read_only';

export interface FxSnapshot {
  /** Base-currency units per one unit of the quote currency. */
  rate: string;
  asOfDate: IsoDate;
  source: 'frankfurter' | 'manual';
}

// ---------------------------------------------------------------------------
// Domain entities (TASKPRO §6.2)
// ---------------------------------------------------------------------------

export interface User {
  id: Id;
  email: string;
  name: string;
  avatarUrl: string | null;
  trialStartedAt: IsoTimestamp | null;
  trialEndsAt: IsoTimestamp | null;
  createdAt: IsoTimestamp;
  lastLoginAt: IsoTimestamp | null;
}

export interface Workspace {
  id: Id;
  name: string;
  ownerUserId: Id;
  baseCurrency: CurrencyCode;
  timezone: string;
  storageUsedBytes: number;
  storageQuotaBytes: number;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface Client {
  id: Id;
  workspaceId: Id;
  name: string;
  company: string | null;
  email: string | null;
  notes: string | null;
  archivedAt: IsoTimestamp | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export type EngagementTemplate = 'retainer' | 'fixed_scope';
export type PeriodType = 'monthly' | 'project';
export type EngagementStatus = 'active' | 'paused' | 'completed' | 'archived';

export interface Engagement {
  id: Id;
  workspaceId: Id;
  clientId: Id;
  name: string;
  template: EngagementTemplate;
  periodType: PeriodType;
  currency: CurrencyCode;
  startDate: IsoDate;
  endDate: IsoDate | null;
  fx: FxSnapshot;
  status: EngagementStatus;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export type AllowanceUnit = 'minutes' | 'words' | 'slides' | 'requests' | 'rounds';
export type MeasurementMode = 'additive' | 'latest' | 'cumulative';

export interface Allowance {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  label: string;
  unit: AllowanceUnit;
  measurementMode: MeasurementMode;
  includedQty: Quantity;
  rateBasisQty: Quantity;
  overageRateMinor: MinorUnits;
  rolloverEnabled: boolean;
  rolloverCapQty: Quantity;
  sortOrder: number;
  status: 'active' | 'archived';
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface BillingPeriod {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  periodStart: IsoDate;
  periodEnd: IsoDate;
  status: 'open' | 'closed';
  closedAt: IsoTimestamp | null;
  reopenedAt: IsoTimestamp | null;
  reopenCount: number;
  createdAt: IsoTimestamp;
}

/** Derived per-allowance totals; automatic overage is an estimate only. */
export interface BillingPeriodAllowance {
  id: Id;
  workspaceId: Id;
  billingPeriodId: Id;
  allowanceId: Id;
  openingCarryQty: Quantity;
  includedQty: Quantity;
  baseUsedQty: Quantity;
  approvedExtraQty: Quantity;
  coveredOverageQty: Quantity;
  unbilledOverageQty: Quantity;
  /** Estimate only; never added to billableTotal. */
  unbilledOverageAmountMinor: MinorUnits;
  currency: CurrencyCode;
  fx: FxSnapshot | null;
  computedAt: IsoTimestamp;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface UsageEntry {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  billingPeriodId: Id;
  allowanceId: Id;
  occurredOn: IsoDate;
  quantity: Quantity;
  unit: AllowanceUnit;
  note: string | null;
  source: 'manual' | 'import';
  createdBy: Id;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface EngagementVersion {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  allowanceId: Id;
  versionNo: number;
  label: string;
  quantity: Quantity;
  unit: 'words' | 'slides';
  countMethod: string;
  contentHash: string | null;
  note: string | null;
  sourceFilename: string | null;
  occurredOn: IsoDate;
  createdBy: Id;
  createdAt: IsoTimestamp;
}

export interface RevisionRound {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  allowanceId: Id;
  roundNo: number;
  label: string | null;
  note: string | null;
  occurredOn: IsoDate;
  createdBy: Id;
  createdAt: IsoTimestamp;
}

export type ChangeRequestStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'declined'
  | 'completed'
  | 'cancelled';

export interface ChangeRequest {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  allowanceId: Id;
  billingPeriodId: Id;
  title: string;
  description: string;
  status: ChangeRequestStatus;
  requestedQty: Quantity;
  approvedQty: Quantity | null;
  coversOverageQty: Quantity;
  unit: AllowanceUnit;
  rateMinor: MinorUnits;
  rateBasisQty: Quantity;
  requestedAmountMinor: MinorUnits;
  approvedAmountMinor: MinorUnits | null;
  currency: CurrencyCode;
  fx: FxSnapshot | null;
  approvedViaLinkId: Id | null;
  version: number;
  createdBy: Id;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  approvedAt: IsoTimestamp | null;
  declinedAt: IsoTimestamp | null;
  completedAt: IsoTimestamp | null;
  cancelledAt: IsoTimestamp | null;
}

export type ApprovalLinkStatus = 'active' | 'revoked' | 'expired' | 'consumed';

export interface ApprovalLink {
  id: Id;
  workspaceId: Id;
  changeRequestId: Id;
  /** Only the first 8 characters are ever returned to the UI. */
  tokenPrefix: string;
  status: ApprovalLinkStatus;
  expiresAt: IsoTimestamp;
  createdBy: Id;
  createdAt: IsoTimestamp;
  lastViewedAt: IsoTimestamp | null;
  revokedAt: IsoTimestamp | null;
  revokedBy: Id | null;
  revokeReason: string | null;
  consumedAt: IsoTimestamp | null;
}

/** Returned exactly once when a link is created or regenerated. */
export interface ApprovalLinkToken {
  id: Id;
  token: string;
  url: string;
  expiresAt: IsoTimestamp;
}

export interface ApprovalDecision {
  id: Id;
  workspaceId: Id;
  changeRequestId: Id;
  approvalLinkId: Id;
  decision: 'approved' | 'declined';
  note: string | null;
  decidedAt: IsoTimestamp;
}

export interface Blocker {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  type: 'asset' | 'feedback' | 'approval' | 'access' | 'other';
  description: string;
  openedOn: IsoDate;
  resolvedOn: IsoDate | null;
  revisedDueDate: IsoDate | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface Attachment {
  id: Id;
  workspaceId: Id;
  engagementId: Id;
  changeRequestId: Id | null;
  objectKey: string;
  filename: string;
  contentType: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  checksum: string;
  status: 'pending' | 'ready' | 'deleted';
  uploadedBy: Id;
  createdAt: IsoTimestamp;
  readyAt: IsoTimestamp | null;
}

export type SubscriptionStatus =
  | 'active'
  | 'past_due'
  | 'on_hold'
  | 'canceled'
  | 'expired';

export interface Subscription {
  id: Id;
  workspaceId: Id;
  provider: 'dodo';
  providerCustomerId: string;
  providerSubscriptionId: string;
  providerPriceId: string;
  plan: 'pro_monthly' | 'pro_annual';
  billingInterval: 'month' | 'year';
  currency: CurrencyCode;
  status: SubscriptionStatus;
  currentPeriodStart: IsoTimestamp;
  currentPeriodEnd: IsoTimestamp;
  graceEndsAt: IsoTimestamp | null;
  cancelAt: IsoTimestamp | null;
  canceledAt: IsoTimestamp | null;
  endedAt: IsoTimestamp | null;
  lastWebhookAt: IsoTimestamp | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface FxRate {
  id: Id;
  baseCurrency: CurrencyCode;
  quoteCurrency: CurrencyCode;
  /** Decimal string: base units per one quote unit. */
  rate: string;
  asOfDate: IsoDate;
  source: 'frankfurter' | 'manual';
  providersJson: string | null;
  fetchedAt: IsoTimestamp;
  createdAt: IsoTimestamp;
}

// ---------------------------------------------------------------------------
// Summaries (TASKPRO §4.6)
// ---------------------------------------------------------------------------

export interface AllowanceSummary {
  allowanceId: Id;
  label: string;
  unit: AllowanceUnit;
  includedQty: Quantity;
  openingCarryQty: Quantity;
  baseUsedQty: Quantity;
  baseAllowanceQty: Quantity;
  baseOverageQty: Quantity;
  remainingQty: Quantity;
  approvedExtraQty: Quantity;
  coveredOverageQty: Quantity;
  unbilledOverageQty: Quantity;
  unbilledOverageAmountMinor: MinorUnits;
  approvedExtraAmountMinor: MinorUnits;
  nextOpeningCarryQty: Quantity;
  currency: CurrencyCode;
  baseCurrency: CurrencyCode;
  approvedExtraAmountBaseMinor: MinorUnits;
  /** True when coverage exceeds the current overage after a correction. */
  overCoverage: boolean;
}

export interface EngagementSummary {
  engagementId: Id;
  periodId: Id;
  currency: CurrencyCode;
  baseCurrency: CurrencyCode;
  allowances: readonly AllowanceSummary[];
  /** Approved extras only; automatic overage is never included. */
  billableTotalMinor: MinorUnits;
  billableTotalBaseMinor: MinorUnits;
  unbilledOverageAmountMinor: MinorUnits;
}

// ---------------------------------------------------------------------------
// Auth and workspace (§7.2, §7.3)
// ---------------------------------------------------------------------------

export interface MeResponse {
  user: User;
  workspace: Workspace | null;
  entitlement: Entitlement;
}

export interface EntitlementsResponse {
  entitlement: Entitlement;
  canWrite: boolean;
  canExport: boolean;
  trialEndsAt: IsoTimestamp | null;
  subscription: Subscription | null;
}

export interface CreateWorkspaceRequest {
  name: string;
  baseCurrency: CurrencyCode;
  timezone: string;
}

export interface UpdateWorkspaceRequest {
  name?: string;
  timezone?: string;
  /** Immutable after the first transaction; enforced server-side. */
  baseCurrency?: CurrencyCode;
}

export interface FxRatesResponse {
  base: CurrencyCode;
  asOfDate: IsoDate | null;
  source: 'frankfurter' | 'manual';
  stale: boolean;
  rates: Readonly<Record<CurrencyCode, FxSnapshot>>;
  attribution: string;
}

// ---------------------------------------------------------------------------
// Clients and engagements (§7.4, §7.5, §7.6)
// ---------------------------------------------------------------------------

export interface CreateClientRequest {
  name: string;
  company?: string;
  email?: string;
  notes?: string;
}

export type UpdateClientRequest = Partial<CreateClientRequest> & {
  archived?: boolean;
};

export interface CreateEngagementRequest {
  clientId: Id;
  name: string;
  template: EngagementTemplate;
  periodType: PeriodType;
  currency: CurrencyCode;
  startDate: IsoDate;
  endDate?: IsoDate;
  /** Defaults are supplied by the template; lines can be added later. */
  allowances?: readonly CreateAllowanceRequest[];
}

export type UpdateEngagementRequest = Partial<
  Pick<CreateEngagementRequest, 'name' | 'endDate' | 'periodType' | 'currency'>
> & { status?: EngagementStatus; archived?: boolean };

export interface CreateAllowanceRequest {
  label: string;
  unit: AllowanceUnit;
  measurementMode: MeasurementMode;
  includedQty: Quantity;
  rateBasisQty: Quantity;
  overageRateMinor: MinorUnits;
  rolloverEnabled?: boolean;
  rolloverCapQty?: Quantity;
  sortOrder?: number;
}

export type UpdateAllowanceRequest = Partial<CreateAllowanceRequest> & {
  archived?: boolean;
};

export interface OpenPeriodRequest {
  periodStart: IsoDate;
  periodEnd: IsoDate;
}

// ---------------------------------------------------------------------------
// Usage, versions, revisions (§7.7, §7.8)
// ---------------------------------------------------------------------------

export interface CreateUsageRequest {
  allowanceId: Id;
  occurredOn: IsoDate;
  quantity: Quantity;
  note?: string;
}

export type UpdateUsageRequest = Partial<CreateUsageRequest>;

export interface CreateVersionRequest {
  allowanceId: Id;
  label: string;
  quantity: Quantity;
  countMethod: string;
  contentHash?: string;
  note?: string;
  sourceFilename?: string;
  occurredOn: IsoDate;
}

export interface CreateRevisionRequest {
  allowanceId: Id;
  label?: string;
  note?: string;
  occurredOn: IsoDate;
}

// ---------------------------------------------------------------------------
// Change requests, approvals, blockers (§7.9, §7.10, §7.11)
// ---------------------------------------------------------------------------

export interface CreateChangeRequestRequest {
  allowanceId: Id;
  title: string;
  description: string;
  requestedQty: Quantity;
  /** Defaults to the allowance's rate basis and overage rate. */
  rateMinor?: MinorUnits;
  rateBasisQty?: Quantity;
  currency?: CurrencyCode;
  /** Caps the overage this request may cover; never exceeds approved qty. */
  requestedCoversOverageQty?: Quantity;
}

export type UpdateChangeRequestRequest = Partial<CreateChangeRequestRequest>;

export interface DecisionRequest {
  decision: 'approved' | 'declined';
  note?: string;
  approvedQty?: Quantity;
  coversOverageQty?: Quantity;
}

/** The only payload the public approval endpoint ever returns. */
export interface PublicApprovalResponse {
  status: ApprovalLinkStatus;
  expiresAt: IsoTimestamp;
  decision: ApprovalDecision['decision'] | null;
  clientDisplayName: string;
  engagementName: string;
  title: string;
  description: string;
  quantity: Quantity;
  unit: AllowanceUnit;
  amountMinor: MinorUnits;
  currency: CurrencyCode;
}

// ---------------------------------------------------------------------------
// Files, billing, exports (§7.12, §7.13, §7.14)
// ---------------------------------------------------------------------------

export interface CreateAttachmentRequest {
  engagementId: Id;
  changeRequestId?: Id;
  filename: string;
  contentType: Attachment['contentType'];
  sizeBytes: number;
  checksum: string;
}

export interface PresignedUpload {
  attachment: Attachment;
  method: 'PUT';
  url: string;
  headers: Readonly<Record<string, string>>;
}

export interface PresignedDownload {
  attachment: Attachment;
  method: 'GET';
  url: string;
  headers: Readonly<Record<string, string>>;
}

export interface CheckoutRequest {
  plan: 'pro_monthly' | 'pro_annual';
}

export interface CheckoutResponse {
  url: string;
}

export interface PortalResponse {
  url: string;
}

export interface DodoWebhookEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Idempotency (§7.1)
// ---------------------------------------------------------------------------

export type IdempotentOperation =
  | 'change_request.create'
  | 'approval_link.create'
  | 'usage.create'
  | 'version.create'
  | 'revision.create';
