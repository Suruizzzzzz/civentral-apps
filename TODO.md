# Prioritized Multi-Repository Remediation To-Do List

**Repositories Covered:**
1. **Admin Web Frontend:** `C:\xampp\htdocs\civentral-education-scholarship`
2. **Backend API & Database:** `C:\xampp\htdocs\civentral-education-backend`
3. **Citizen Mobile App:** `C:\Users\user\civentral-apps`

*Ordered by defense risk, security/privacy severity, and evaluation rubric impact.*

---

## P0 — Critical Security, Privacy & Governance Blockers

- [x] **1. Enforce Real Page & Endpoint RBAC (Remove Permissive Auth Fallbacks)**
  - **Target Repo & Exact Files:**
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\src\Middleware\PermissionMiddleware.php`
    - Backend: `C:\xampp\htdocs\civentral-education-backend\modules\monitoring\controllers\MonitoringController.php`, `modules\scholarship-application\controllers\ApplicationReportsController.php`, `modules\scholarship-grant\controllers\GrantReportsController.php`, `modules\scholarship-renewals\controllers\RenewalReportsController.php`, `modules\scholarship-grant\controllers\ScholarshipDisbursementController.php`, `integrations\superadmin\SuperadminClient.php`, `middleware\RoleMiddleware.php`, `middleware\StaffAuthHelper.php`
  - **Why It Matters (Checklist):** *Section 2 — Role-Based Access Control (RBAC).* Web `PermissionMiddleware::require()` currently defaults `$hasPermission = true` when `$grantedResources` is empty or any `user_id` session exists, `MonitoringController::exportPdf()`/`exportReport()` and `ApplicationReportsController` lack auth checks, and `ScholarshipDisbursementController` / `SuperadminClient` fall back to mock admin IDs when `APP_ENV=local`.
  - **Acceptance Criteria:**
    - [x] Web `PermissionMiddleware::require()` fails closed (`403 Forbidden`) when `$grantedResources` is empty or lacks the requested permission slug (unless `is_superadmin` / `is_global_access` is explicitly true).
    - [x] All staff/report/export endpoints (`MonitoringController::exportPdf`, `exportReport`, `ApplicationReportsController`, `GrantReportsController`, `RenewalReportsController`) require `StaffAuthHelper::authenticateStaff()` and check authorized staff roles via `RoleMiddleware` / `ScholarshipAdminAuthHelper`.
    - [x] Unauthenticated requests to report/export/disbursement routes return HTTP `401`, unauthorized roles return HTTP `403`, and mock user fallbacks only activate when `APP_ENV=local` AND `ALLOW_DEV_AUTH_FALLBACK=true` is explicitly set.

- [x] **2. Enable TLS Certificate Verification & HTTPS Enforcement on Web Proxy**
  - **Target Repo & Exact Files:**
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\config\proxy.php`, `.htaccess`, `src\bootstrap.php`, `sso\callback.php`
  - **Why It Matters (Checklist):** *Section 2 — TLS Encryption.* `config/proxy.php:27` explicitly sets `CURLOPT_SSL_VERIFYPEER` to `false`, exposing employee/citizen auth proxy calls to MITM attacks.
  - **Acceptance Criteria:**
    - [x] `proxyRequest()` sets `CURLOPT_SSL_VERIFYPEER => true` and `CURLOPT_SSL_VERIFYHOST => 2` for all `https://` targets (skipping verification only for explicit `localhost`/`127.0.0.1` dev URLs).
    - [x] Non-local HTTP requests to Admin Web redirect to `https://` when running behind production TLS (`X-Forwarded-Proto` / `HTTPS`).

- [x] **3. Implement Real Account Lockout & Login Rate Limiting**
  - **Target Repo & Exact Files:**
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\src\Security\LoginRateLimiter.php`, `src\Security\PasswordValidator.php`, `api\employee\login.php`, `api\citizen\login.php`, `api\citizen\register.php`, `api\employee\reset-password.php`, `api\citizen\change-password.php`, `api\employee\change-password.php`
  - **Why It Matters (Checklist):** *Section 2 — Account Lockout & Password Security.* No brute-force protection or temporary lockout previously existed inside the login proxy endpoints in `civentral-education-scholarship`.
  - **Acceptance Criteria:**
    - [x] Track failed login attempts per identifier + IP (max 5 failed attempts within 15 minutes using `flock`-protected storage in `LoginRateLimiter`).
    - [x] On the 6th attempt while locked, immediately return HTTP `429` with a `Retry-After` header and clear lockout countdown message without forwarding to Core API until the lockout window expires.
    - [x] Successful login clears the failure counter for that identifier/IP.
    - [x] Core API password hashing verified read-only (`C:\xampp\htdocs\civentral\api\citizen\gateway.php` and `api\employee\*.php` use `password_hash(..., PASSWORD_BCRYPT)` / `password_verify(...)`) and server-side password complexity validation (`PasswordValidator`) enforced in `api/citizen/register.php`, `api/employee/reset-password.php`, `api/citizen/change-password.php`, and `api/employee/change-password.php`.

- [x] **4. Replace Hardcoded Static 2FA Modal in Mobile App**
  - **Target Repo & Exact Files:**
    - Mobile: `C:\Users\user\civentral-apps\src\features\identity\profile\modals\TwoFactorAuthModal.tsx`, `src\features\identity\profile\components\ProfileSettingsTab.tsx`, `src\features\settings\SettingsScreen.tsx`, `src\services\auth-service.ts`
  - **Why It Matters (Checklist):** *Section 2 — Multi-Factor Authentication (MFA).* `TwoFactorAuthModal.tsx` previously displayed a hardcoded static TOTP secret (`CIVENTRAL-SEC-2026-X99Q`), static `BACKUP_CODES`, and approved any 6-digit string without backend validation.
  - **Acceptance Criteria:**
    - [x] Removed hardcoded `secretKey` (`CIVENTRAL-SEC-2026-X99Q`), static `BACKUP_CODES` constants, and local-only length check bypass.
    - [x] Converted `TwoFactorAuthModal.tsx` into a live backend-backed **Email OTP Two-Factor Authentication** flow using `AuthService.resendOtp(..., "Login")` and `AuthService.verifyOtp(..., "Login")` against Core Citizen API, with loading indicators, 60s resend cooldown, guest-mode blocking, and server error display.
    - [x] Enabling/disabling 2FA persists per citizen account across app restarts (`SecureStore` + `AuthService.restoreSession()` + `SettingsScreen`) and rejects invalid/expired OTP codes from the server.

- [x] **5. Implement Citizen "Right to Delete Data" / PII Anonymization Flow (RA 10173)**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\modules\citizen-scholarship-records\routes.php`, `controllers\CitizenScholarshipRecordsController.php`, `services\CitizenScholarshipRecordsService.php`, `repositories\CitizenScholarshipRecordsRepository.php`, `database\migrations\20261127_create_privacy_erasure_requests.sql`
    - Mobile: `C:\Users\user\civentral-apps\src\features\identity\profile\components\ProfileSettingsTab.tsx`, `src\features\identity\profile\modals\PrivacyErasureModal.tsx`, `src\services\profile-service.ts`, `src\features\settings\SettingsScreen.tsx`
  - **Why It Matters (Checklist):** *Section 2 — Right to Delete Data & Personal Data Protection (RA 10173).* Citizens previously could only withdraw applications; there was no account/data deletion or PII anonymization workflow.
  - **Acceptance Criteria:**
    - [x] Backend provides authenticated `POST /api/v1/education/citizen/privacy/erase-request` (guarded by `CitizenAuthHelper`, requiring `confirm_erasure: true`, and logging to `privacy_erasure_requests` & `scholarship_application_activity`) that anonymizes citizen PII snapshots (`citizen_id_number`, `verified_address_snapshot`, `residential_address`, coordinator interview notes/files) and purges uploaded application/renewal files within storage while preserving COA financial ledger integrity (or returns HTTP `409` if active applications, renewals, grants, or pending/undisbursed payroll releases exist).
    - [x] Mobile Settings screen exposes a "Request Data Deletion / Account Erasure" action (hidden in Guest Mode) with `PrivacyErasureModal` confirmation, clears local `SecureStore` / `AsyncStorage` / cached PDFs via `AuthService.logout()` on `200 OK`, and routes to `/(auth)`.

- [x] **6. Complete Privacy Notices & Consent Checkboxes Across Auth Entry Points**
  - **Target Repo & Exact Files:**
    - Mobile: `C:\Users\user\civentral-apps\src\components\PrivacyPolicyModal.tsx`, `src\features\auth\screens\AuthEntryScreen.tsx`, `src\features\identity\components\AuthScreen.tsx`, `src\features\auth\screens\RegisterScreen.tsx`, `src\features\auth\hooks\useRegisterForm.ts`
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\login.php`
  - **Why It Matters (Checklist):** *Section 2 — Personal Data Protection & Consent Management (RA 10173).* `AuthEntryScreen.tsx` & `AuthScreen.tsx` previously showed 1-line placeholder alerts, `RegisterScreen.tsx` had no privacy consent checkbox, and Web `login.php` had no RA 10173 notice.
  - **Acceptance Criteria:**
    - [x] `RegisterScreen.tsx` & `useRegisterForm.ts` require checking an explicit RA 10173 Data Privacy & Terms consent checkbox before submitting registration (displaying a validation error if unchecked and linking directly to `PrivacyPolicyModal`).
    - [x] `AuthEntryScreen.tsx` & `AuthScreen.tsx` open a full scrollable RA 10173 Privacy Policy & Terms modal (`PrivacyPolicyModal`, replacing the 1-line `Alert.alert` stubs).
    - [x] Web `login.php` includes a concise RA 10173 Data Privacy Notice & interactive Privacy Notice modal link (`#privacyNoticeModal`) in the footer/form matching the `#176B87` zero-radius modal design.

- [x] **7. Field-Level PII Encryption at Rest, XSS Escaping Fix & AI Prompt Guards**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\src\Shared\FieldEncryptionService.php`, `database\migrations\20261127_widen_encrypted_citizen_id_column.sql`, `modules\scholarship-application\repositories\ScholarshipApplicationRepository.php`, `modules\scholarship-matching\services\ScholarshipMatchingService.php`, `integrations\openai\OpenAIClient.php`
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\assets\js\education-scholarship\monitoring-reports.js`, `config\database.php`
  - **Why It Matters (Checklist):** *Section 2 — Database Encryption, AI Prompt Protection, Source Code Security.* Sensitive PII columns were stored in plaintext, `monitoring-reports.js:604` interpolated `${s.institution_name}` without `escapeHtml()`, `ScholarshipMatchingService`/`OpenAIClient` lacked prompt-injection sanitizers on text queries, and Web `config/database.php:51` interpolated `{$db}` in `CREATE DATABASE`.
  - **Acceptance Criteria:**
    - [x] AES-256-GCM (`FieldEncryptionService` using `openssl_encrypt`/`openssl_decrypt`, 12-byte IV, 16-byte tag, `enc:v1:` prefix) encrypts sensitive PII fields (`citizen_id_number`, `verified_address_snapshot`, `residential_address`) on write and decrypts on read (preserving legacy plaintext compatibility and throwing in production when `APP_ENCRYPTION_KEY` is unset).
    - [x] `monitoring-reports.js` wraps `${s.institution_name}` (and dynamic chart legend text/colors) in `escapeHtml()`, and Web `config/database.php` whitelists identifier characters (`preg_replace('/[^a-zA-Z0-9_]/', '', $db)`).
    - [x] `OpenAIClient::searchScholarshipKnowledge()` and `ScholarshipMatchingService` strip control characters, zero-width/bidi controls, and prompt-override patterns (`"ignore previous instructions"`, `"system:"`, `<|...|>`, `[INST]`) and bound input lengths before calling OpenAI Responses API.

---

## P1 — Core Functionality, Data Interoperability & Database Deliverables

- [ ] **8. Add Automated Database Backup & Restore Scripts + Verification Runbook**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\scripts\backup-db.sh`, `scripts\restore-db.sh`, `scripts\backup-db.ps1` *(new)*, `docker-compose.yml`, `README.md`
  - **Why It Matters (Checklist):** *Section 6 — Automated Backup & Restore Procedures/Scripts.* Only a single manual snapshot (`storage/backups/backup_renewal_tables_20260920.sql`) exists.
  - **Acceptance Criteria:**
    - [ ] `backup-db.sh` / `backup-db.ps1` runs `mysqldump --single-transaction --routines --triggers`, compresses `.sql.gz` into `storage/backups/`, and prunes backups older than 14 days.
    - [ ] `restore-db.sh` validates the backup archive and restores cleanly into a target MySQL database with confirmation guard.
    - [ ] Tested on local MySQL/Docker with exit code 0 and documented cron schedule in `README.md`.

- [ ] **9. Create Formal Database Data Dictionary**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\docs\DATA_DICTIONARY.md` *(new, derived from `database\schema\education.sql` and `database\migrations\`)*
  - **Why It Matters (Checklist):** *Section 6 — Data Dictionary.* Panelists routinely check for a formal Data Dictionary covering all 63 tables, 100 FKs, and indexes.
  - **Acceptance Criteria:**
    - [ ] Documents all 63 tables in `education.sql` (plus migration updates) grouped by domain (A–G + Benefits).
    - [ ] Each table includes column name, data type/length, nullability, default, key (`PK`/`FK`/`UQ`/`IX`), referenced table/column, and purpose.

- [ ] **10. Implement CSV & Excel Bulk Import for Partner Schools**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\modules\partner-school\routes.php`, `controllers\PartnerSchoolController.php`, `services\PartnerSchoolService.php`, `repositories\PartnerSchoolRepository.php`
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\pages\education-scholarship\partner-school-database\partner-school-registry.php`, `assets\js\education-scholarship\partner-school-database\partner-school-api.js`, `assets\js\education-scholarship\partner-school-database\partner-school-registry.js`
  - **Why It Matters (Checklist):** *Section 4 — CSV Import, Excel Import, Bulk Upload, Invalid File Detection.* `PhpSpreadsheet` is currently used only for export; zero CSV or Excel import endpoints exist.
  - **Acceptance Criteria:**
    - [ ] Backend `POST /api/v1/partner-schools/import` accepts `.csv` and `.xlsx` (via `fgetcsv` and `PhpOffice\PhpSpreadsheet\IOFactory::load`), enforces MIME/extension/size checks, validates every row inside a DB transaction, and returns per-row summary (`inserted`, `skipped`/`errors`).
    - [ ] Backend `GET /api/v1/partner-schools/import-template` downloads a valid sample CSV/XLSX template.
    - [ ] Admin Web Partner School Registry has an "Import Schools (CSV/XLSX)" modal with file validation, template download, and row-error feedback.

- [ ] **11. Add Background Cron Runner & Scheduled Report / Period Jobs**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\scripts\cron-tasks.php` *(new)*, `modules\scholarship-application-period\repositories\ScholarshipApplicationPeriodRepository.php`, `integrations\mail\MailService.php`, `README.md`
  - **Why It Matters (Checklist):** *Section 1 — Background Processing & Section 5 — Scheduled Reports.* No cron/scheduled background tasks exist in any repo.
  - **Acceptance Criteria:**
    - [ ] CLI script `php scripts/cron-tasks.php` runs idempotently to: (a) transition `Upcoming` periods whose `opening_date <= CURDATE()` to `Open` and expired `Open` periods to `Closed`; (b) mark overdue compliance requests (`due_at < NOW()`) as `Overdue` and send reminder emails via `MailService`; (c) optionally email scheduled Monitoring/Application summary digests to configured admin recipients.
    - [ ] Safe to invoke via Docker/Linux `cron` or Windows Task Scheduler and documented in `README.md`.

---

## P2 — Reporting, Analytics & CI Hardening

- [ ] **12. Add CSV Export to Education Operational Reports + Auto-Refresh + Chart Drill-Down**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\modules\monitoring\controllers\MonitoringController.php`, `modules\scholarship-application\controllers\ApplicationReportsController.php`, `modules\scholarship-grant\controllers\GrantReportsController.php`, `modules\scholarship-renewals\controllers\RenewalReportsController.php`
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\pages\education-scholarship\monitoring-reports.php`, `assets\js\education-scholarship\monitoring-reports.js`, `assets\js\education-scholarship\scholarship-application\application-reports.js`, `assets\js\education-scholarship\scholarship-grant\grant-reports.js`, `assets\js\education-scholarship\renewal-application\renewal-reports.js`
  - **Why It Matters (Checklist):** *Section 3 — Real-Time / Auto-Refreshing Dashboard, Interactive Charts (drill-down), Report Export (CSV).* Education report pages currently export PDF and `.xlsx` only, lack auto-refresh polling, and charts lack click-to-drill-down filtering.
  - **Acceptance Criteria:**
    - [ ] Export dropdowns on Monitoring, Application, Grant, and Renewal reports support `?format=csv` (UTF-8 BOM `fputcsv`) alongside `.xlsx` and `.pdf` (and fix the misleading docblock in `ScholarshipApplicationController::export()`).
    - [ ] `monitoring-reports.js` includes a toggleable auto-refresh timer (e.g., every 60s, paused when tab is hidden) with a live "Last updated" timestamp.
    - [ ] Clicking a bar/slice in Application/Grant/Renewal reports filters the manifest table below by the clicked status/program/level (with a clear active-filter badge).

- [ ] **13. Add Dependency Vulnerability Audits to CI Pipeline**
  - **Target Repo & Exact Files:**
    - Backend: `C:\xampp\htdocs\civentral-education-backend\.github\workflows\ci.yml`
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\composer.json`
    - Mobile: `C:\Users\user\civentral-apps\package.json`
  - **Why It Matters (Checklist):** *Section 2 — Source Code & Dependency Security.* CI currently only runs `composer validate` and `php -l`.
  - **Acceptance Criteria:**
    - [ ] `.github/workflows/ci.yml` runs `composer audit` and `phpunit` on every push/PR.
    - [ ] `composer audit` (Web & Backend) and `npm audit --omit=dev` (Mobile) pass with zero critical/high unaddressed vulnerabilities documented.

---

## P3 — Offline Sync Recovery, Accessibility & UI/UX Polish

- [ ] **14. Add Network Connectivity Auto-Recovery (`NetInfo`) & Fix `ProfileService.updateProfile` Silent Success**
  - **Target Repo & Exact Files:**
    - Mobile: `C:\Users\user\civentral-apps\package.json`, `src\services\profile-service.ts`, `src\features\education\dashboard\ScholarshipDashboardScreen.tsx`, `src\features\identity\profile\hooks\useProfileData.ts`
  - **Why It Matters (Checklist):** *Section 1 — Offline Synchronization & Error Recovery.* Offline recovery currently requires manual pull-to-refresh or tapping Retry, and `ProfileService.updateProfile()` returns `status: 'success'` even when network requests fail.
  - **Acceptance Criteria:**
    - [ ] Connectivity listener automatically clears `OfflineNotice` and triggers background data refresh (`fetchProfileFromApi` / `loadData`) when device transitions from offline to online.
    - [ ] `ProfileService.updateProfile()` returns `status: 'error'` on HTTP/network failure instead of falsely reporting success.

- [ ] **15. Accessibility (ARIA / `accessibilityLabel`), Focus Trapping & WCAG Contrast Remediation**
  - **Target Repo & Exact Files:**
    - Web: `C:\xampp\htdocs\civentral-education-scholarship\includes\header.php`, `includes\sidebar.php`, `assets\js\common\modal-manager.js`, `pages\education-scholarship\monitoring-reports.php`, `pages\education-scholarship\partner-school-database\partner-school-registry.php`
    - Mobile: `C:\Users\user\civentral-apps\src\features\auth\screens\LoginScreen.tsx`, `src\features\auth\screens\RegisterScreen.tsx`, `src\features\identity\profile\modals\TwoFactorAuthModal.tsx`
  - **Why It Matters (Checklist):** *Section 7 — Keyboard Accessibility, Screen Reader Support, Color Contrast (WCAG).*
  - **Acceptance Criteria:**
    - [ ] `ModalManager` traps `Tab`/`Shift+Tab` focus inside the top active modal and restores focus to the trigger element on close.
    - [ ] Icon-only buttons, dropdown toggles, and interactive KPI cards in Web (`header.php`, `sidebar.php`, `partner-school-registry.php`) include `aria-label`, `aria-expanded`, and `role="button"` + `tabindex="0"` + `keydown` handlers; Mobile auth/settings inputs and buttons include `accessibilityLabel` and `accessibilityRole`.
    - [ ] Muted `text-slate-400` (`#94A3B8`) body/caption labels on light backgrounds (`#FFFFFF` / `#F8FAFC`) are upgraded to `text-slate-500`/`text-slate-600` (achieving >= 4.5:1 WCAG AA contrast).
