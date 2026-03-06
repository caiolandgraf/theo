// =============================================================================
// Theo — Seed Data
// Demo workspace with realistic developer content
// =============================================================================

import type {
    Canvas,
    CanvasEdge,
    CanvasNode,
    Issue,
    IssueLabel,
    Page,
    Project,
    Snippet,
    Workspace,
} from "@/types";
import { ulid } from "ulid";

// ---------------------------------------------------------------------------
// Stable IDs (so re-seeding is idempotent)
// ---------------------------------------------------------------------------

const WS_ID = "01HWKP1234567890WORKSPACE";
const PRJ_AUTH_ID = "01HWKP1234567890PROJAUTH";
const PRJ_API_ID = "01HWKP1234567890PROJAPI_";
const PRJ_INFRA_ID = "01HWKP1234567890PROJINFR";

const PAGE_HOME_ID = "01HWKP1234567890PAGEHOME";
const PAGE_ADR_ROOT_ID = "01HWKP1234567890PAGEADRR";
const PAGE_ADR_001_ID = "01HWKP1234567890PAGEADR1";
const PAGE_ADR_002_ID = "01HWKP1234567890PAGEADR2";
const PAGE_RFC_ROOT_ID = "01HWKP1234567890PAGERFC0";
const PAGE_RFC_001_ID = "01HWKP1234567890PAGERFC1";
const PAGE_RUNBOOK_ROOT_ID = "01HWKP1234567890PAGERUN0";
const PAGE_RUNBOOK_001_ID = "01HWKP1234567890PAGERUN1";
const PAGE_API_DOC_ID = "01HWKP1234567890PAGEAPI0";
const PAGE_MEETING_ID = "01HWKP1234567890PAGEMTG1";

const LABEL_BUG_ID = "01HWKP1234567890LABELBUG";
const LABEL_FEAT_ID = "01HWKP1234567890LABELFET";
const LABEL_CHORE_ID = "01HWKP1234567890LABELCHR";
const LABEL_AUTH_ID = "01HWKP1234567890LABELAUT";
const LABEL_PERF_ID = "01HWKP1234567890LABELPRF";
const LABEL_DOCS_ID = "01HWKP1234567890LABELDOC";

const CANVAS_ARCH_ID = "01HWKP1234567890CANVASRC";

const NOW = Date.now();
const DAY = 86_400_000;

// ---------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------

export const seedWorkspace: Workspace = {
  id: WS_ID,
  name: "My Workspace",
  slug: "my-workspace",
  description: "Personal developer workspace — notes, issues, and diagrams",
  iconEmoji: "⚡",
  color: "#6366F1",
  createdAt: NOW - 30 * DAY,
  updatedAt: NOW,
};

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export const seedProjects: Project[] = [
  {
    id: PRJ_AUTH_ID,
    workspaceId: WS_ID,
    name: "Auth Service",
    identifier: "AUTH",
    description: "Authentication & authorization microservice",
    status: "active",
    color: "#6366F1",
    iconEmoji: "🔐",
    pageId: null,
    leadId: null,
    startDate: NOW - 60 * DAY,
    targetDate: NOW + 30 * DAY,
    metadata: {},
    createdAt: NOW - 60 * DAY,
    updatedAt: NOW - 2 * DAY,
    deletedAt: null,
  },
  {
    id: PRJ_API_ID,
    workspaceId: WS_ID,
    name: "API Gateway",
    identifier: "API",
    description: "Central API gateway with rate limiting and routing",
    status: "active",
    color: "#10B981",
    iconEmoji: "🌐",
    pageId: null,
    leadId: null,
    startDate: NOW - 45 * DAY,
    targetDate: NOW + 60 * DAY,
    metadata: {},
    createdAt: NOW - 45 * DAY,
    updatedAt: NOW - 1 * DAY,
    deletedAt: null,
  },
  {
    id: PRJ_INFRA_ID,
    workspaceId: WS_ID,
    name: "Infrastructure",
    identifier: "INFRA",
    description: "Cloud infrastructure, CI/CD, and observability",
    status: "active",
    color: "#F59E0B",
    iconEmoji: "🏗️",
    pageId: null,
    leadId: null,
    startDate: NOW - 90 * DAY,
    targetDate: NOW + 90 * DAY,
    metadata: {},
    createdAt: NOW - 90 * DAY,
    updatedAt: NOW - 3 * DAY,
    deletedAt: null,
  },
];

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

export const seedLabels: IssueLabel[] = [
  {
    id: LABEL_BUG_ID,
    workspaceId: WS_ID,
    name: "bug",
    color: "#EF4444",
    description: "Something is broken",
  },
  {
    id: LABEL_FEAT_ID,
    workspaceId: WS_ID,
    name: "feature",
    color: "#6366F1",
    description: "New functionality",
  },
  {
    id: LABEL_CHORE_ID,
    workspaceId: WS_ID,
    name: "chore",
    color: "#6B7280",
    description: "Maintenance, refactoring, cleanup",
  },
  {
    id: LABEL_AUTH_ID,
    workspaceId: WS_ID,
    name: "auth",
    color: "#8B5CF6",
    description: "Authentication / authorization related",
  },
  {
    id: LABEL_PERF_ID,
    workspaceId: WS_ID,
    name: "performance",
    color: "#F59E0B",
    description: "Performance improvement",
  },
  {
    id: LABEL_DOCS_ID,
    workspaceId: WS_ID,
    name: "docs",
    color: "#10B981",
    description: "Documentation",
  },
];

// ---------------------------------------------------------------------------
// Issues
// ---------------------------------------------------------------------------

export const seedIssues: Issue[] = [
  // AUTH project
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 1,
    identifier: "AUTH-1",
    title: "Implement JWT refresh token rotation",
    status: "in-progress",
    priority: "urgent",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_FEAT_ID, LABEL_AUTH_ID],
    estimate: 5,
    dueDate: NOW + 7 * DAY,
    sortOrder: 0,
    metadata: {},
    createdAt: NOW - 14 * DAY,
    updatedAt: NOW - 1 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 2,
    identifier: "AUTH-2",
    title: "Fix session invalidation race condition on logout",
    status: "todo",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_BUG_ID, LABEL_AUTH_ID],
    estimate: 3,
    sortOrder: 1,
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 2 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 3,
    identifier: "AUTH-3",
    title: "Add passkey (WebAuthn) support",
    status: "backlog",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_FEAT_ID, LABEL_AUTH_ID],
    estimate: 13,
    sortOrder: 2,
    metadata: {},
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 4,
    identifier: "AUTH-4",
    title: "Reduce JWT validation latency by 40%",
    status: "in-review",
    priority: "medium",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_PERF_ID, LABEL_AUTH_ID],
    estimate: 3,
    sortOrder: 3,
    metadata: {},
    createdAt: NOW - 8 * DAY,
    updatedAt: NOW - 1 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 5,
    identifier: "AUTH-5",
    title: "Write integration tests for OAuth2 PKCE flow",
    status: "todo",
    priority: "medium",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_CHORE_ID, LABEL_AUTH_ID],
    estimate: 2,
    sortOrder: 4,
    metadata: {},
    createdAt: NOW - 6 * DAY,
    updatedAt: NOW - 6 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_AUTH_ID,
    parentId: null,
    number: 6,
    identifier: "AUTH-6",
    title: "Migrate bcrypt to argon2id for password hashing",
    status: "done",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_CHORE_ID, LABEL_AUTH_ID],
    estimate: 2,
    completedAt: NOW - 3 * DAY,
    sortOrder: 5,
    metadata: {},
    createdAt: NOW - 15 * DAY,
    updatedAt: NOW - 3 * DAY,
    deletedAt: null,
  },
  // API project
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_API_ID,
    parentId: null,
    number: 1,
    identifier: "API-1",
    title: "Implement rate limiting per API key (sliding window)",
    status: "in-progress",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_FEAT_ID],
    estimate: 5,
    sortOrder: 0,
    metadata: {},
    createdAt: NOW - 12 * DAY,
    updatedAt: NOW - 2 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_API_ID,
    parentId: null,
    number: 2,
    identifier: "API-2",
    title: "Add request tracing with OpenTelemetry",
    status: "todo",
    priority: "medium",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_FEAT_ID],
    estimate: 5,
    sortOrder: 1,
    metadata: {},
    createdAt: NOW - 9 * DAY,
    updatedAt: NOW - 9 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_API_ID,
    parentId: null,
    number: 3,
    identifier: "API-3",
    title: "Document all v2 endpoints in OpenAPI 3.1",
    status: "in-progress",
    priority: "medium",
    assigneeId: null,
    pageId: PAGE_API_DOC_ID,
    labelIds: [LABEL_DOCS_ID],
    estimate: 3,
    sortOrder: 2,
    metadata: {},
    createdAt: NOW - 7 * DAY,
    updatedAt: NOW - 1 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_API_ID,
    parentId: null,
    number: 4,
    identifier: "API-4",
    title: "Gateway returns 503 instead of 502 on upstream timeout",
    status: "done",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_BUG_ID],
    estimate: 1,
    completedAt: NOW - 5 * DAY,
    sortOrder: 3,
    metadata: {},
    createdAt: NOW - 11 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  // INFRA project
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_INFRA_ID,
    parentId: null,
    number: 1,
    identifier: "INFRA-1",
    title: "Set up Kubernetes cluster on EKS with Karpenter autoscaling",
    status: "done",
    priority: "urgent",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_FEAT_ID],
    estimate: 13,
    completedAt: NOW - 10 * DAY,
    sortOrder: 0,
    metadata: {},
    createdAt: NOW - 45 * DAY,
    updatedAt: NOW - 10 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_INFRA_ID,
    parentId: null,
    number: 2,
    identifier: "INFRA-2",
    title: "Configure Grafana dashboards for all services",
    status: "in-progress",
    priority: "medium",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_CHORE_ID],
    estimate: 5,
    sortOrder: 1,
    metadata: {},
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 2 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    projectId: PRJ_INFRA_ID,
    parentId: null,
    number: 3,
    identifier: "INFRA-3",
    title: "P95 latency alert not firing when Redis is down",
    status: "todo",
    priority: "high",
    assigneeId: null,
    pageId: null,
    labelIds: [LABEL_BUG_ID],
    estimate: 2,
    sortOrder: 2,
    metadata: {},
    createdAt: NOW - 4 * DAY,
    updatedAt: NOW - 1 * DAY,
    deletedAt: null,
  },
];

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const homeContent = `# Welcome to Theo ⚡

> Your local-first, keyboard-native developer workspace.

This is your workspace home. Everything lives here — notes, decisions, runbooks, API docs, and issues.

## Quick Links

- [[ADRs]] — Architecture Decision Records
- [[RFCs]] — Request for Comments
- [[Runbooks]] — Operational guides
- [[API Documentation]] — Service endpoints

## Getting Started

Press \`⌘K\` to open the command palette and navigate to anything instantly.

Use \`⌘P\` to fuzzy-search pages. Use \`⌘I\` to jump to an issue.

## Recent Activity

Everything you need to pick up where you left off is in the sidebar under **Recents**.

---

*"The best tool is the one that gets out of your way."*
`;

const adrRootContent = `# Architecture Decision Records

An **Architecture Decision Record (ADR)** captures a significant architectural decision, its context, and its consequences.

## Active ADRs

| # | Title | Status | Date |
|---|-------|--------|------|
| [ADR-001](ADR-001) | Authentication Library Selection | Accepted | 2024-03-01 |
| [ADR-002](ADR-002) | Event Sourcing for Audit Log | Accepted | 2024-03-15 |

## Creating a New ADR

Use \`⌘K → new adr\` to create a new ADR from the template.

ADRs should be written **at the time of the decision** — not after. The goal is to capture *why* a decision was made, not just *what* was decided.
`;

const adr001Content = `---
type: adr
id: ADR-001
status: accepted
date: 2024-03-01
---

# ADR-001: Authentication Library Selection

## Status

**Accepted** — Superseded by none.

## Context

We needed to choose an authentication library for the Auth Service. The requirements were:
- Support for JWT with RS256 signing
- Built-in refresh token rotation
- Go-native implementation (no CGO dependencies)
- Active maintenance with security audit history

We evaluated three options:
1. **golang-jwt/jwt** — most popular, minimal dependencies
2. **lestrrat-go/jwx** — full JWK/JWKS support, more complex
3. **cristalhq/jwt** — zero allocation design, minimal API

## Decision

We chose **golang-jwt/jwt v5** for its balance of simplicity, widespread adoption, and security track record.

The JWK support from \`lestrrat-go/jwx\` is not needed at this stage since we control both issuers and consumers. If we introduce external identity providers (e.g., Cognito, Auth0), we will revisit this decision.

## Consequences

**Positive:**
- Simple API reduces chance of implementation errors
- Extensive community usage means faster bug detection
- Easy to find examples and audit existing integrations

**Negative:**
- Limited JWK/JWKS support may require a library change if we add external IdPs
- No built-in key rotation utilities — we implement our own

## Alternatives Considered

| Library | Reason Not Chosen |
|---------|-------------------|
| lestrrat-go/jwx | Over-engineered for our current needs; complex API |
| cristalhq/jwt | Too minimal; lacks community validation |
| dgrijalva/jwt-go | Deprecated, known CVEs |
`;

const adr002Content = `---
type: adr
id: ADR-002
status: accepted
date: 2024-03-15
---

# ADR-002: Event Sourcing for Audit Log

## Status

**Accepted**

## Context

The Auth Service handles sensitive operations: logins, logouts, token issuances, permission changes, and account lockouts. Compliance requirements (SOC2, GDPR) require a tamper-evident audit trail.

Options considered:
1. **Append-only SQL table** — simplest, no ordering guarantees
2. **Event sourcing with Kafka** — high operational overhead
3. **Event sourcing with Postgres WAL + logical decoding** — complex setup
4. **Immutable event log table with ULID ordering** — simple, correct, fast

## Decision

Use an **immutable append-only events table** in Postgres with ULID primary keys. No events are ever updated or deleted. A separate process compresses old events into snapshots after 90 days.

This gives us:
- Total ordering via ULID (time-sortable, monotonic)
- Tamper evidence via sequential integrity checks
- Simple query model (no projection needed for audit)
- Zero operational overhead compared to Kafka

## Consequences

**Positive:**
- Simple to implement and audit
- No additional infrastructure
- Full history of every auth event forever (with 90-day compression)

**Negative:**
- Not suitable for read-model projections at scale (not a problem for audit use)
- Compression step must be carefully tested to avoid data loss
`;

const rfcRootContent = `# Request for Comments

RFCs are for **significant technical decisions that benefit from broader input** before being finalized.

## Workflow

\`\`\`
Draft → In Review → Final
                 ↘ Withdrawn
\`\`\`

## Active RFCs

| # | Title | Status | Author |
|---|-------|--------|--------|
| [RFC-001](RFC-001) | JWT Token Rotation Strategy | Final | @you |

## When to Write an RFC

Write an RFC when:
- The change affects more than one service
- The design has non-obvious trade-offs
- You want async feedback before implementation
- The change is irreversible (data model, protocol changes)
`;

const rfc001Content = `---
type: rfc
id: RFC-001
status: final
authors: ["you"]
---

# RFC-001: JWT Token Rotation Strategy

## Summary

This RFC proposes a **sliding-window refresh token rotation** strategy for the Auth Service to balance security with user experience.

## Motivation

Our current implementation issues long-lived access tokens (24h) with no rotation. This is a security risk: a stolen token is valid for up to 24 hours with no mechanism to revoke it short of rotating the signing key globally.

We need a strategy that:
1. Limits the blast radius of a stolen token
2. Does not force users to re-authenticate frequently
3. Works correctly in concurrent tab/device scenarios

## Detailed Design

### Token Lifetimes

| Token Type | Lifetime | Storage |
|------------|----------|---------|
| Access token | 15 minutes | Memory only (no localStorage) |
| Refresh token | 7 days | HttpOnly Secure cookie |

### Rotation Protocol

1. Client receives \`access_token\` (15m) + \`refresh_token\` (7d) on login
2. When \`access_token\` expires, client calls \`POST /auth/refresh\`
3. Server validates \`refresh_token\`, issues **new** \`access_token\` + **new** \`refresh_token\`
4. Old \`refresh_token\` is **immediately invalidated** (single-use)
5. If old \`refresh_token\` is used again → **security event**, invalidate entire session family

### Concurrency Handling

A 30-second grace window allows concurrent requests to use the old refresh token. All requests within the grace window receive the same new token pair.

\`\`\`
         t=0          t=15m          t=15m+30s
client:   ──── access ─────|── refresh ──|── invalid ──▶
server:                    │             │
                     new tokens      old token
                      issued         rejected
\`\`\`

## Drawbacks

- Additional database write on every refresh (but amortized over 15m windows)
- Grace window introduces a small reuse window (acceptable trade-off)

## Alternatives

**Long-lived access tokens (current):** Simple but unacceptable security posture.

**Short-lived access tokens without refresh:** Forces frequent re-auth, bad UX.

**Opaque tokens + central validation:** Good security but adds latency on every request (cache helps but adds complexity).

## Unresolved Questions

- Should we implement token families for device tracking? (Proposed: v2)
- Cross-device logout: should revoking one device revoke all? (Proposed: opt-in setting)
`;

const runbookRootContent = `# Runbooks

Runbooks are **step-by-step operational guides** for handling incidents, deployments, and maintenance tasks.

A good runbook:
- Has a clear **trigger condition** ("when to use this")
- Lists all **prerequisites** (access, tools, context)
- Has **numbered steps** with expected outputs
- Includes a **rollback** section
- Has been **tested recently** (check the \`last_tested\` date)

## Available Runbooks

| Runbook | Service | Severity | Last Tested |
|---------|---------|----------|-------------|
| [Rotate JWT Keys](Rotate-JWT-Keys) | auth-service | P1 | 2024-03-01 |
`;

const runbook001Content = `---
type: runbook
service: auth-service
severity: P1
last_tested: 2024-03-01
owner: "@you"
estimated_duration: 20 minutes
---

# Runbook: Rotate JWT Signing Keys

## When to Use This

Use this runbook when:
- A signing key has been compromised or suspected compromised
- Scheduled key rotation (every 90 days)
- Recovering from a signing key leak in logs

⚠️ **This will invalidate all active sessions.** Users will be forced to log in again.

## Prerequisites

- [ ] AWS CLI configured with \`prod\` profile
- [ ] Access to \`auth-service\` Kubernetes namespace
- [ ] \`kubectl\` configured for prod cluster
- [ ] PagerDuty incident opened (for compromise scenarios)
- [ ] Approval from team lead (for scheduled rotations)

## Steps

### 1. Generate New Key Pair

\`\`\`bash
# Generate RSA-4096 private key
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 \
  -out new_private_key.pem

# Extract public key
openssl rsa -pubout -in new_private_key.pem -out new_public_key.pem

# Verify
openssl rsa -in new_private_key.pem -check
\`\`\`

Expected output: \`RSA key ok\`

### 2. Upload to AWS Secrets Manager

\`\`\`bash
# Upload private key
aws secretsmanager put-secret-value \\
  --profile prod \\
  --secret-id auth/jwt/signing-key \\
  --secret-string "$(cat new_private_key.pem)"

# Upload public key (for verifier services)
aws secretsmanager put-secret-value \\
  --profile prod \\
  --secret-id auth/jwt/verification-key \\
  --secret-string "$(cat new_public_key.pem)"
\`\`\`

### 3. Rolling Restart auth-service

\`\`\`bash
kubectl rollout restart deployment/auth-service -n auth
kubectl rollout status deployment/auth-service -n auth
\`\`\`

Wait for: \`deployment "auth-service" successfully rolled out\`

### 4. Verify New Key Is Active

\`\`\`bash
# Get a fresh token and decode header
TOKEN=$(curl -s -X POST https://auth.internal/login \\
  -d '{"email":"test@internal","password":"test"}' \\
  -H "Content-Type: application/json" | jq -r .access_token)

# Decode header (kid should match new key)
echo $TOKEN | cut -d. -f1 | base64 -d | jq .
\`\`\`

### 5. Invalidate All Active Sessions

\`\`\`bash
# This purges the token family table — ALL users will be logged out
kubectl exec -it deploy/auth-service -n auth -- \\
  auth-service admin purge-sessions --confirm
\`\`\`

### 6. Notify Stakeholders

- Post in #engineering-alerts: "JWT signing key rotation complete. All users will need to log in again."
- Update PagerDuty incident (if applicable)
- Log rotation in the security changelog

## Rollback

If issues arise after restart:

\`\`\`bash
# Restore previous key version
aws secretsmanager restore-secret-version \\
  --profile prod \\
  --secret-id auth/jwt/signing-key \\
  --version-stage AWSPREVIOUS

kubectl rollout undo deployment/auth-service -n auth
kubectl rollout status deployment/auth-service -n auth
\`\`\`

## Verification

After rollback, confirm the old \`kid\` is back in token headers.

Check error rates in Grafana: [Auth Service Dashboard](https://grafana.internal/d/auth)
`;

const apiDocContent = `---
type: api-doc
---

# API Documentation — Auth Service v2

Base URL: \`https://api.internal/auth/v2\`

All endpoints require \`Content-Type: application/json\`.

---

## Authentication

### POST /login

Authenticate with email and password.

**Request:**
\`\`\`json
{
  "email": "user@example.com",
  "password": "hunter2"
}
\`\`\`

**Response 200:**
\`\`\`json
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 900
}
\`\`\`

Refresh token is set as an \`HttpOnly\` cookie: \`rt=<token>; Secure; SameSite=Strict\`

**Errors:**

| Status | Code | Description |
|--------|------|-------------|
| 401 | \`invalid_credentials\` | Email or password incorrect |
| 429 | \`rate_limited\` | Too many attempts. Retry after header contains wait time. |
| 423 | \`account_locked\` | Account locked after 10 failed attempts |

---

### POST /refresh

Exchange a refresh token for a new token pair.

**Request:** No body needed. Reads \`rt\` cookie automatically.

**Response 200:**
\`\`\`json
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 900
}
\`\`\`

**Errors:**

| Status | Code | Description |
|--------|------|-------------|
| 401 | \`token_expired\` | Refresh token expired |
| 401 | \`token_reused\` | Token reuse detected — session invalidated |
| 401 | \`token_invalid\` | Token malformed or signature invalid |

---

### POST /logout

Invalidate the current session.

**Request:** No body needed.

**Response 204:** No content.

---

### GET /me

Get the currently authenticated user.

**Headers:** \`Authorization: Bearer <access_token>\`

**Response 200:**
\`\`\`json
{
  "id": "01HW...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "roles": ["engineer"],
  "created_at": "2024-01-15T10:00:00Z"
}
\`\`\`

---

## Tokens

### GET /jwks.json

Public JSON Web Key Set for token verification.

**Response 200:**
\`\`\`json
{
  "keys": [
    {
      "kty": "RSA",
      "use": "sig",
      "kid": "2024-03-key-1",
      "n": "...",
      "e": "AQAB"
    }
  ]
}
\`\`\`
`;

const meetingContent = `# Architecture Sync — 2024-03-20

**Attendees:** Engineering team

**Agenda:**
1. JWT rotation RFC review
2. ADR-002 status update
3. API Gateway rate limiting design

---

## Notes

### JWT Rotation

RFC-001 was approved. Implementation starts this sprint (AUTH-1).

Key decisions:
- 15-minute access token lifetime ✅
- 7-day refresh token in HttpOnly cookie ✅
- 30-second grace window for concurrent requests ✅

**Action item:** @you to start implementation by EOW.

### Event Sourcing

ADR-002 approved. ULID-based append-only events table.

Compression job design still needed — assigned to INFRA team.

### Rate Limiting

Sliding window algorithm chosen over token bucket for more predictable behavior under burst load.

Redis sorted sets for the sliding window implementation.

**Action item:** API-1 to be started next sprint.

---

## Decisions

- [ ] AUTH-1 implementation review by 2024-03-27
- [ ] Schedule load testing for rate limiter before release
`;

export const seedPages: Page[] = [
  {
    id: PAGE_HOME_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "note",
    title: "Home",
    slug: "home",
    emoji: "🏠",
    content: homeContent,
    contentText: homeContent,
    isPinned: true,
    isFavorite: false,
    isArchived: false,
    position: 0,
    depth: 0,
    tags: [],
    metadata: {},
    createdAt: NOW - 30 * DAY,
    updatedAt: NOW,
    deletedAt: null,
  },
  {
    id: PAGE_ADR_ROOT_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "note",
    title: "ADRs",
    slug: "adrs",
    emoji: "📋",
    content: adrRootContent,
    contentText: adrRootContent,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 1,
    depth: 0,
    tags: ["architecture"],
    metadata: {},
    createdAt: NOW - 25 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_ADR_001_ID,
    workspaceId: WS_ID,
    parentId: PAGE_ADR_ROOT_ID,
    type: "adr",
    title: "ADR-001: Auth Library Selection",
    slug: "adr-001-auth-library",
    emoji: "🔐",
    status: "accepted",
    content: adr001Content,
    contentText: adr001Content,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 0,
    depth: 1,
    tags: ["architecture", "auth"],
    metadata: { adrNumber: 1 },
    createdAt: NOW - 25 * DAY,
    updatedAt: NOW - 15 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_ADR_002_ID,
    workspaceId: WS_ID,
    parentId: PAGE_ADR_ROOT_ID,
    type: "adr",
    title: "ADR-002: Event Sourcing for Audit Log",
    slug: "adr-002-event-sourcing",
    emoji: "📊",
    status: "accepted",
    content: adr002Content,
    contentText: adr002Content,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 1,
    depth: 1,
    tags: ["architecture", "database"],
    metadata: { adrNumber: 2 },
    createdAt: NOW - 15 * DAY,
    updatedAt: NOW - 10 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_RFC_ROOT_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "note",
    title: "RFCs",
    slug: "rfcs",
    emoji: "📝",
    content: rfcRootContent,
    contentText: rfcRootContent,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 2,
    depth: 0,
    tags: ["architecture"],
    metadata: {},
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_RFC_001_ID,
    workspaceId: WS_ID,
    parentId: PAGE_RFC_ROOT_ID,
    type: "rfc",
    title: "RFC-001: JWT Token Rotation Strategy",
    slug: "rfc-001-jwt-rotation",
    emoji: "🔄",
    status: "final",
    content: rfc001Content,
    contentText: rfc001Content,
    isPinned: false,
    isFavorite: true,
    isArchived: false,
    position: 0,
    depth: 1,
    tags: ["auth", "security"],
    metadata: { rfcNumber: 1, authors: ["you"] },
    createdAt: NOW - 18 * DAY,
    updatedAt: NOW - 8 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_RUNBOOK_ROOT_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "note",
    title: "Runbooks",
    slug: "runbooks",
    emoji: "📖",
    content: runbookRootContent,
    contentText: runbookRootContent,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 3,
    depth: 0,
    tags: ["operations"],
    metadata: {},
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_RUNBOOK_001_ID,
    workspaceId: WS_ID,
    parentId: PAGE_RUNBOOK_ROOT_ID,
    type: "runbook",
    title: "Rotate JWT Signing Keys",
    slug: "runbook-rotate-jwt-keys",
    emoji: "🔑",
    content: runbook001Content,
    contentText: runbook001Content,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 0,
    depth: 1,
    tags: ["auth", "operations", "security"],
    metadata: {
      service: "auth-service",
      severity: "P1",
      lastTestedAt: NOW - 20 * DAY,
    },
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 20 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_API_DOC_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "api-doc",
    title: "Auth Service API v2",
    slug: "auth-service-api-v2",
    emoji: "🌐",
    content: apiDocContent,
    contentText: apiDocContent,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 4,
    depth: 0,
    tags: ["api", "auth"],
    metadata: {},
    createdAt: NOW - 12 * DAY,
    updatedAt: NOW - 3 * DAY,
    deletedAt: null,
  },
  {
    id: PAGE_MEETING_ID,
    workspaceId: WS_ID,
    parentId: null,
    type: "meeting",
    title: "Architecture Sync — 2024-03-20",
    slug: "arch-sync-2024-03-20",
    emoji: "🗓️",
    content: meetingContent,
    contentText: meetingContent,
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    position: 5,
    depth: 0,
    tags: ["meeting"],
    metadata: {},
    createdAt: NOW - 11 * DAY,
    updatedAt: NOW - 11 * DAY,
    deletedAt: null,
  },
];

// ---------------------------------------------------------------------------
// Snippets
// ---------------------------------------------------------------------------

export const seedSnippets: Snippet[] = [
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "JWT Decode (Go)",
    description:
      "Parse and validate a JWT access token using golang-jwt/jwt v5",
    content: `func ParseAccessToken(tokenString string, publicKey *rsa.PublicKey) (*Claims, error) {
	token, err := jwt.ParseWithClaims(
		tokenString,
		&Claims{},
		func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodRSA); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return publicKey, nil
		},
		jwt.WithExpirationRequired(),
		jwt.WithIssuedAt(),
	)
	if err != nil {
		return nil, fmt.Errorf("invalid token: %w", err)
	}

	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, errors.New("invalid token claims")
	}

	return claims, nil
}`,
    language: "go",
    tags: ["auth", "jwt", "go"],
    isFavorite: true,
    usageCount: 12,
    createdAt: NOW - 20 * DAY,
    updatedAt: NOW - 5 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "Sliding Window Rate Limiter (Redis + Go)",
    description: "Redis-backed sliding window rate limiter using sorted sets",
    content: `func (r *RateLimiter) Allow(ctx context.Context, key string, limit int, window time.Duration) (bool, error) {
	now := time.Now().UnixMilli()
	windowStart := now - window.Milliseconds()

	pipe := r.redis.Pipeline()

	// Remove expired entries
	pipe.ZRemRangeByScore(ctx, key, "0", strconv.FormatInt(windowStart, 10))

	// Count current requests
	countCmd := pipe.ZCard(ctx, key)

	// Add current request
	pipe.ZAdd(ctx, key, redis.Z{Score: float64(now), Member: now})

	// Set TTL
	pipe.Expire(ctx, key, window)

	if _, err := pipe.Exec(ctx); err != nil {
		return false, fmt.Errorf("rate limiter pipeline error: %w", err)
	}

	return countCmd.Val() < int64(limit), nil
}`,
    language: "go",
    tags: ["redis", "rate-limiting", "go"],
    isFavorite: false,
    usageCount: 7,
    createdAt: NOW - 15 * DAY,
    updatedAt: NOW - 8 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "useDebounce Hook (TypeScript)",
    description: "React hook for debouncing a value — useful for search inputs",
    content: `import { useEffect, useState } from 'react'

export function useDebounce<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delayMs)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delayMs])

  return debouncedValue
}

// Usage:
// const debouncedSearch = useDebounce(searchQuery, 300)`,
    language: "typescript",
    tags: ["react", "hooks", "typescript"],
    isFavorite: true,
    usageCount: 23,
    createdAt: NOW - 30 * DAY,
    updatedAt: NOW - 10 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "Kubernetes Health Check Probe",
    description: "Standard liveness and readiness probe configuration",
    content: `livenessProbe:
  httpGet:
    path: /healthz/live
    port: 8080
  initialDelaySeconds: 15
  periodSeconds: 10
  failureThreshold: 3
  timeoutSeconds: 5

readinessProbe:
  httpGet:
    path: /healthz/ready
    port: 8080
  initialDelaySeconds: 5
  periodSeconds: 5
  failureThreshold: 3
  timeoutSeconds: 3

startupProbe:
  httpGet:
    path: /healthz/startup
    port: 8080
  failureThreshold: 30
  periodSeconds: 10`,
    language: "yaml",
    tags: ["kubernetes", "devops", "health-check"],
    isFavorite: false,
    usageCount: 4,
    createdAt: NOW - 25 * DAY,
    updatedAt: NOW - 25 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "Postgres Connection Pool (Go)",
    description:
      "Production-ready pgxpool configuration with sensible defaults",
    content: `func NewPool(ctx context.Context, dsn string) (*pgxpool.Pool, error) {
	config, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, fmt.Errorf("parse db config: %w", err)
	}

	config.MaxConns = 25
	config.MinConns = 5
	config.MaxConnLifetime = 1 * time.Hour
	config.MaxConnIdleTime = 30 * time.Minute
	config.HealthCheckPeriod = 1 * time.Minute
	config.ConnConfig.ConnectTimeout = 5 * time.Second

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("create pool: %w", err)
	}

	if err := pool.Ping(ctx); err != nil {
		return nil, fmt.Errorf("ping database: %w", err)
	}

	return pool, nil
}`,
    language: "go",
    tags: ["postgres", "database", "go"],
    isFavorite: false,
    usageCount: 6,
    createdAt: NOW - 22 * DAY,
    updatedAt: NOW - 22 * DAY,
    deletedAt: null,
  },
  {
    id: ulid(),
    workspaceId: WS_ID,
    title: "OpenTelemetry Span (Go)",
    description: "Create a traced span with attributes and error recording",
    content: `func (s *Service) ProcessRequest(ctx context.Context, req *Request) (*Response, error) {
	ctx, span := otel.Tracer("auth-service").Start(ctx, "ProcessRequest",
		trace.WithAttributes(
			attribute.String("request.id", req.ID),
			attribute.String("user.id", req.UserID),
		),
	)
	defer span.End()

	result, err := s.doWork(ctx, req)
	if err != nil {
		span.RecordError(err)
		span.SetStatus(codes.Error, err.Error())
		return nil, err
	}

	span.SetAttributes(attribute.String("result.status", result.Status))
	span.SetStatus(codes.Ok, "")
	return result, nil
}`,
    language: "go",
    tags: ["observability", "opentelemetry", "tracing", "go"],
    isFavorite: false,
    usageCount: 3,
    createdAt: NOW - 18 * DAY,
    updatedAt: NOW - 18 * DAY,
    deletedAt: null,
  },
];

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------

const nodeId = (n: number) => `CANVAS_NODE_${String(n).padStart(4, "0")}`;
const edgeId = (n: number) => `CANVAS_EDGE_${String(n).padStart(4, "0")}`;

const canvasNodes: CanvasNode[] = [
  // Client
  {
    id: nodeId(1),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 80,
    y: 180,
    width: 140,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "Web Client",
    style: {
      fill: "#1E1E2E",
      stroke: "#6366F1",
      strokeWidth: 2,
      shapeVariant: "rounded-rectangle",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // API Gateway
  {
    id: nodeId(2),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 320,
    y: 180,
    width: 160,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "API Gateway",
    style: {
      fill: "#1A2A1A",
      stroke: "#10B981",
      strokeWidth: 2,
      shapeVariant: "rounded-rectangle",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Auth Service
  {
    id: nodeId(3),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 580,
    y: 80,
    width: 150,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "Auth Service",
    style: {
      fill: "#1E1A2E",
      stroke: "#8B5CF6",
      strokeWidth: 2,
      shapeVariant: "rounded-rectangle",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // User Service
  {
    id: nodeId(4),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 580,
    y: 200,
    width: 150,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "User Service",
    style: {
      fill: "#1A1A2E",
      stroke: "#6366F1",
      strokeWidth: 2,
      shapeVariant: "rounded-rectangle",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Notification Service
  {
    id: nodeId(5),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 580,
    y: 320,
    width: 150,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "Notification Svc",
    style: {
      fill: "#1A1A1A",
      stroke: "#6B7280",
      strokeWidth: 2,
      shapeVariant: "rounded-rectangle",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Postgres
  {
    id: nodeId(6),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 820,
    y: 80,
    width: 130,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "PostgreSQL",
    style: {
      fill: "#1A1E2E",
      stroke: "#3B82F6",
      strokeWidth: 2,
      shapeVariant: "cylinder",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Redis
  {
    id: nodeId(7),
    canvasId: CANVAS_ARCH_ID,
    type: "shape",
    x: 820,
    y: 200,
    width: 130,
    height: 60,
    rotation: 0,
    zIndex: 1,
    label: "Redis",
    style: {
      fill: "#2E1A1A",
      stroke: "#EF4444",
      strokeWidth: 2,
      shapeVariant: "cylinder",
      fontColor: "#E8E8E8",
      fontSize: 13,
      textAlign: "center",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Sticky note
  {
    id: nodeId(8),
    canvasId: CANVAS_ARCH_ID,
    type: "sticky",
    x: 300,
    y: 350,
    width: 200,
    height: 100,
    rotation: -2,
    zIndex: 2,
    label: "Rate limiting uses Redis sliding window. See API-1.",
    style: {
      fill: "#F59E0B",
      fontColor: "#1A1A1A",
      fontSize: 12,
      textAlign: "left",
      cornerRadius: 4,
    },
    metadata: {},
    createdAt: NOW - 5 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  // Frame label
  {
    id: nodeId(9),
    canvasId: CANVAS_ARCH_ID,
    type: "text",
    x: 80,
    y: 30,
    width: 400,
    height: 40,
    rotation: 0,
    zIndex: 0,
    label: "System Architecture — Auth + API Gateway",
    style: {
      fontColor: "#9CA3AF",
      fontSize: 18,
      textAlign: "left",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 10 * DAY,
  },
];

const canvasEdges: CanvasEdge[] = [
  {
    id: edgeId(1),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(1),
    toNodeId: nodeId(2),
    fromAnchor: "right",
    toAnchor: "left",
    label: "HTTPS",
    style: {
      stroke: "#6B7280",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(2),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(2),
    toNodeId: nodeId(3),
    fromAnchor: "right",
    toAnchor: "left",
    label: "JWT Verify",
    style: {
      stroke: "#8B5CF6",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
      curved: true,
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(3),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(2),
    toNodeId: nodeId(4),
    fromAnchor: "right",
    toAnchor: "left",
    style: {
      stroke: "#6366F1",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(4),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(2),
    toNodeId: nodeId(5),
    fromAnchor: "right",
    toAnchor: "left",
    style: {
      stroke: "#6B7280",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
      strokeDash: [4, 4],
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(5),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(3),
    toNodeId: nodeId(6),
    fromAnchor: "right",
    toAnchor: "left",
    label: "Sessions",
    style: {
      stroke: "#3B82F6",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(6),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(3),
    toNodeId: nodeId(7),
    fromAnchor: "right",
    toAnchor: "left",
    label: "Rate limit",
    style: {
      stroke: "#EF4444",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
  {
    id: edgeId(7),
    canvasId: CANVAS_ARCH_ID,
    fromNodeId: nodeId(2),
    toNodeId: nodeId(7),
    fromAnchor: "bottom",
    toAnchor: "left",
    label: "Rate limit",
    style: {
      stroke: "#EF4444",
      strokeWidth: 1.5,
      arrowEnd: "arrow",
      strokeDash: [6, 3],
      curved: true,
    },
    metadata: {},
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * DAY,
  },
];

export const seedCanvas: Canvas = {
  id: CANVAS_ARCH_ID,
  workspaceId: WS_ID,
  pageId: null,
  title: "System Architecture",
  description: "Auth + API Gateway architecture overview",
  viewportX: 0,
  viewportY: 0,
  viewportZoom: 1,
  nodes: canvasNodes,
  edges: canvasEdges,
  metadata: {},
  createdAt: NOW - 10 * DAY,
  updatedAt: NOW - 5 * DAY,
  deletedAt: null,
};

// ---------------------------------------------------------------------------
// Seed function
// ---------------------------------------------------------------------------

export interface SeedData {
  workspace: Workspace;
  projects: Project[];
  labels: IssueLabel[];
  issues: Issue[];
  pages: Page[];
  snippets: Snippet[];
  canvas: Canvas;
}

export function getSeedData(): SeedData {
  return {
    workspace: seedWorkspace,
    projects: seedProjects,
    labels: seedLabels,
    issues: seedIssues,
    pages: seedPages,
    snippets: seedSnippets,
    canvas: seedCanvas,
  };
}
