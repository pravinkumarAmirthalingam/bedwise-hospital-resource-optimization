# BEDWISE — Comprehensive Production Readiness Audit

## Section 1 — Executive Summary

### Overall assessment

Bedwise is a functional prototype with a Spring Boot/JPA backend and a React/Vite frontend. It demonstrates basic hospital, bed, admission, patient, ambulance, and role concepts, but it is **not ready for production deployment**. The most important blockers are incomplete hospital-level tenant isolation, predictable credentials, browser storage of raw passwords, race-prone admission logic, missing validation and migration controls, and almost no automated test coverage.

### Technology stack

- **Backend:** Java 17, Spring Boot 4.1.1, Spring MVC, Spring Security, Spring Data JPA
- **Database:** MySQL
- **Frontend:** React 19, React Router 7, Axios, Vite 8, Recharts
- **API documentation:** springdoc OpenAPI/Swagger
- **Containerization:** Docker multi-stage image for the Spring Boot application
- **Build tooling:** Maven wrapper, npm

### Architecture

The backend follows a controller → service → repository → JPA entity structure. The frontend uses page components, a global authentication context, API modules, and reusable layouts/components. Hospital and bed data is returned largely as JPA entities rather than dedicated response DTOs. The application uses HTTP Basic authentication and no JWT/session-based backend login endpoint.

### Major strengths

- Clear separation between controllers, services, and repositories in the backend.
- Hospital and bed ownership checks exist for some bed and admission operations.
- BCrypt password encoding is configured.
- The frontend has loading, empty, error, retry, and confirmation states in several workflows.
- Admission and discharge operations are marked `@Transactional`.
- `application-cloud.properties` externalizes database settings for cloud deployment.

### Major weaknesses

1. Patient and ambulance records are not associated with a hospital, while hospital administrator operations do not scope those records.
2. Seeded privileged credentials and local database passwords are committed or exposed to users.
3. Raw Basic-auth usernames and passwords are persisted in browser `sessionStorage`.
4. Admission creation has no database-level locking or uniqueness enforcement against concurrent double-booking.
5. JPA uses `hibernate.ddl-auto=update` instead of a controlled migration system.
6. Request validation is almost entirely absent.
7. The test suite contains only the default context-load test.
8. Deployment lacks health checks, monitoring, frontend container configuration, CI/CD, and backup/recovery documentation.

---

## Section 2 — Backend Audit

### Architecture and design

The controller/service/repository layering is recognizable and constructor-based dependency injection is used consistently. However:

- Several services perform authentication, authorization, business logic, and data access in the same class.
- Patient and ambulance services duplicate CRUD patterns but lack hospital scoping.
- Entities are returned directly by APIs, so database/domain models are coupled to API contracts.
- There is no mapper layer or response DTO strategy, except `HospitalOccupancyDTO`.
- No global `@ControllerAdvice` is present for consistent error responses.
- `@Valid`/`@Validated` and request DTO validation are absent.

### API design

- REST paths are mostly conventional, but the patient path is `/api/patient` rather than the conventional `/api/patients`.
- No pagination or sorting exists for list endpoints.
- No API versioning exists.
- CRUD endpoints return inconsistent response types and plain strings for deletes.
- The available-bed endpoint supports a type filter, but the API still loads the entire result set.
- There is no PATCH/update-bed endpoint or explicit bed status transition endpoint.
- Missing GET-by-ID for patients and ambulances is not an immediate defect, but limits the API.
- Delete admission is commented out.

### Spring Security

- HTTP Basic authentication is implemented through `DaoAuthenticationProvider`.
- Passwords are BCrypt-encoded.
- `/api/hospitals/**` requires `SUPER_ADMIN`.
- Beds, patients, admissions, and ambulances require `SUPER_ADMIN` or `HOSPITAL_ADMIN`.
- All other requests require authentication.

Confirmable defects:

- The CORS configuration trusts wildcard subdomains on Render, Vercel, and Netlify while also allowing credentials: `src/main/java/com/hospital/resource/hospital_resource_optimization/config/SecurityConfig.java:53-75`.
- Authentication state is not represented by a `/me` or identity endpoint; the frontend derives role from usernames.
- The application has no logout endpoint or server-side session revocation because Basic authentication is stateless.
- No method-level authorization is used, so authorization depends on service implementation consistency.

### Database and JPA

- Beds have a required lazy hospital relationship.
- Admissions require patient and bed relationships.
- Users have optional hospital and unique usernames.
- Patients and ambulances have no hospital relationship.
- `spring.jpa.hibernate.ddl-auto=update` may generate or alter schema automatically in a deployed environment.
- No Flyway or Liquibase migration configuration was found.
- No database indexes beyond primary/unique keys are visible.
- No pagination or projection queries are used.
- `AdmissionService.getAllAdmissions()` fetches all admissions and filters them in Java for hospital administrators: `AdmissionService.java:45-61`.
- Admission access loads patient and bed relationships lazily and may cause N+1 or serialization issues depending on transaction/session behavior.
- The `Bed.status` field has no database constraint or enum mapping.

### Business logic

Confirmed inconsistencies:

- An hospital administrator is prevented from creating an admission on another hospital's bed, but the patient is not checked for hospital ownership: `AdmissionService.java:74-105`. Patients have no hospital field: `Patient.java:5-20`.
- Super admins can create cross-hospital combinations in the same service because bed/patient ownership is not validated globally.
- Concurrent admission requests can both observe a bed as available before either commits; no pessimistic lock or conditional update exists: `AdmissionService.java:96-117`.
- There is no rule preventing one patient from having multiple active admissions.
- Discharge is allowed only if the admission status is `ACTIVE`, but status values are free strings.
- The backend permits deleting a bed even if it is currently occupied: `BedService.java:104-107`. The UI only disables deletion visually.
- Deleting a hospital can violate foreign key constraints for beds or users; JPA has no cascade policy.
- Bed status changes are not modeled through validated state transitions.

### Exception handling and reliability

- `ResponseStatusException` is used for some expected conditions.
- No `@ControllerAdvice`/`@Restable` global handler was found.
- No standard error envelope is defined.
- There is no request tracing/correlation ID.
- No application logging framework configuration or structured logging was found.
- `System.out.println` is used for user seeding.
- No circuit breakers or external-service handling are relevant because no external service integration was found.

### Backend performance

- Multiple list endpoints use `findAll()` and no pagination.
- `getAllAdmissions()` loads every admission into memory and filters in Java.
- Admin occupancy performs separate count queries per hospital.
- Bed and admission lists may issue additional lazy-load queries for hospitals/patients.
- No caching is configured.
- No connection-pool tuning is configured beyond framework defaults.
- JPA SQL logging is enabled in local properties and disabled in cloud properties.

---

## Section 3 — Frontend Audit

### Architecture

The frontend is organized into pages, layouts, contexts, API modules, and a few reusable components. State is mostly local to pages. There are no custom hooks or reducer/store abstraction, but the application is small enough that this is not itself a blocker.

Issues:

- Role preview tabs can change dashboard presentation, but they do not represent server authorization and do not alter API permissions.
- The shell hardcodes “Metro General Hospital” and “Metro General - East...” in some UI areas, instead of using the authenticated user's hospital.
- Dashboard uses mock-like role presentation controls, which can confuse real hospital users.
- Several components contain substantial inline styling and duplicated loading/error/action logic.
- There is no typed API contract or shared response/error model.

### API integration

- API modules consistently use Axios and the `/api` base URL.
- Login verifies credentials through a protected `/api/beds` call.
- Login has special `/api/hospitals` fallback logic to infer a super admin.
- NewAdmissionModal loads patients and beds through parallel requests.
- Frontend filtering/pagination for admissions and beds is performed on full client-side datasets.
- There is no Axios response interceptor for 401/403 session handling.
- There is no request cancellation for unmounted components or route changes.
- Axios timeout is 15 seconds, but cancellation and retry behavior are inconsistent.

### Authentication and authorization

- Raw username/password are stored in `sessionStorage`: `AuthContext.jsx:7-24, 59-60`.
- The same credentials are converted to a Basic Authorization header: `axios.js:10-12`.
- Role is derived by exact username rather than server-provided identity: `AuthContext.jsx:79-83`.
- Seeded credentials are publicly displayed on the login page: `LoginPage.jsx:130-132`.
- Protected routes prevent navigation only when the React context has no user; API authorization remains the real security boundary.
- An expired or revoked account is not automatically detected unless a request is made and handling is added.
- CORS wildcard patterns and Basic credentials raise cross-origin risk.

### UI/UX and design

Strengths include responsive CSS, status badges, loading indicators, empty states, confirmations, and mobile navigation.

Potential gaps:

- Browser `alert()` is used for important failures and confirmations instead of accessible dialogs.
- Several interactive dashboard cards have `role="button"` and `tabIndex`, but no keyboard `onKeyDown` handling.
- Some status styles rely on unavailable or maintenance state labels not represented by backend validation.
- The role tabs do not alter backend-visible scope and may imply functionality.
- Notification and “Transfer Request” UI contains mock behavior or nonfunctional controls.
- Forms rely on browser constraints in some places but do not consistently validate values at the backend.
- No accessibility test suite or automated accessibility audit was found.

### Frontend performance

- Full hospital, bed, patient, and admission lists are loaded and filtered in the browser.
- React StrictMode intentionally repeats mount effects in development, but API calls are not canceled or deduplicated.
- No route-based code splitting/lazy loading was found.
- Recharts is included but the audit could not identify whether all bundle paths are used.
- No bundle analysis, performance budget, or frontend caching strategy was found.

### Frontend security

- No `dangerouslySetInnerHTML` usage or direct HTML rendering was found.
- Credentials and account hints are the major direct secret exposure.
- Input values are rendered through React text interpolation rather than unsafe HTML.
- Dependency lockfiles exist, but no repository-provided npm audit or component-security evidence was found.

---

## Section 4 — Integration Audit

### Confirmed contracts

The frontend admission payload `{ patientId, bedId }` matches `AdmissionController.AdmissionRequest`. Admission API methods match controller mappings. Bed, patient, and hospital API modules correspond to backend paths.

### Mismatches and risks

- The frontend calls `/api/patient` while the conventional resource and UI naming is patients; this is a contract naming issue but currently consistent.
- Hospital administrators receive bed-scoped admission data, but patient APIs are global, so the modal can combine patients and beds across hospitals.
- Frontend new-bed hospital selection exists only for super admins. For hospital admins, the current code still sends a hospital ID, but the backend rechecks it against the authenticated hospital.
- The frontend has no server-provided role or hospital identity. It derives role and may display different hospital metadata than the user's actual assignment.
- 401/403 responses do not uniformly terminate the frontend session or redirect to login.
- API error bodies may not be consistently shaped. Most frontend code reads `response.data.message`, while Spring exception responses can differ.
- Local frontend proxy is correct for development, but production CORS and base URL handling are deployment-dependent.
- Date formatting uses browser locale/timezone for `LocalDateTime`; no explicit timezone contract was found.
- Admission, bed, and patient lists are not paginated, so contract behavior may degrade as data volume grows.

### Verified workflow

The core admission flow is: load patients and beds → create a patient if needed → select a bed → POST `/api/admissions` → service loads patient and bed → verifies bed status and hospital for non-super-admin users → marks bed occupied → saves admission. Discharge loads the admission, checks hospital access, verifies active status, marks bed available, and sets admission discharged.

The workflow is vulnerable to cross-hospital patient mismatches and concurrent bed assignment.

---

## Section 5 — Security Audit

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | src/main/java/com/hospital/resource/hospital_resource_optimization/service/PatientService.java | 20-48 | Hospital admins can list/update/delete every patient because patient records have no hospital ownership or service-level scope | 10/10 |
| 2 | 🟠 HIGH | src/main/java/com/hospital/resource/hospital_resource_optimization/service/AmbulanceService.java | 18-48 | Hospital admins can list/update/delete every ambulance because ambulance records have no hospital ownership or scope | 9/10 |
| 3 | 🟠 HIGH | src/main/java/com/hospital/resource/hospital_resource_optimization/service/AdmissionService.java | 74-117 | A hospital administrator can pair a patient from outside the assigned hospital with a bed from the assigned hospital | 9/10 |
| 4 | 🟠 HIGH | src/main/java/com/hospital/resource/hospital_resource_optimization/config/DataSeeder.java | 32-41 | Predictable super-admin, hospital-admin, and public credentials are seeded on startup | 10/10 |
| 5 | 🟠 HIGH | src/main/resources/application.properties | 5-7 | Database username/password are committed and SSL is disabled | 10/10 |
| 6 | 🟠 HIGH | bedwise-frontend/src/context/AuthContext.jsx; bedwise-frontend/src/api/axios.js | 24,34,59-60;10-12 | Raw passwords are stored in browser sessionStorage and reused as Basic auth | 10/10 |
| 7 | 🟠 HIGH | src/main/java/com/hospital/resource/hospital_resource_optimization/service/AdmissionService.java | 96-117 | Concurrent requests can double-book the same bed because status is checked and written without locking or conditional update | 9/10 |
| 8 | 🟡 MEDIUM | src/main/java/com/hospital/resource/hospital_resource_optimization/config/SecurityConfig.java | 53-75 | CORS trusts wildcard hosting subdomains while enabling credentials and arbitrary headers | 8/10 |
| 9 | 🟡 MEDIUM | bedwise-frontend/src/pages/LoginPage.jsx | 130-132 | Seeded credentials are disclosed in the login UI | 10/10 |
| 10 | 🟡 MEDIUM | src/main/java/com/hospital/resource/hospital_resource_optimization/config/SecurityConfig.java | 35-46 | Authorization is route-level and not protected method-level; service methods are not consistently tenant-aware | 8/10 |

Additional security recommendations:

- Replace HTTP Basic plus browser-password storage with a short-lived, revocable authentication mechanism and secure cookies or in-memory bearer tokens.
- Add server-provided `/me` identity and hospital membership.
- Add method-level or service-level authorization for every tenant-sensitive operation.
- Add password-reset and account-management processes; disable public seeded credentials.
- Restrict CORS to exact production frontend origins.
- Serve production database traffic with TLS and rotate committed credentials.
- Remove database credentials and secrets from source, generated `out/` artifacts, IDE metadata, and build images.
- Add rate limiting, account lockout/monitoring, security headers, and audit logging.

---

## Section 6 — Testing Audit

### Existing tests

The only test source found is:

- `src/test/java/com/hospital/resource/hospital_resource_optimization/HospitalResourceSystemApplicationTests.java`
- It contains only `@SpringBootTest` and `contextLoads()`.

No frontend test configuration or test files were found. No JavaScript test framework dependency is declared. No controller, service, repository, security, tenant-isolation, or end-to-end tests were found.

### Missing critical tests

- Spring Security test for unauthenticated and role-restricted endpoints.
- Two-hospital isolation tests for beds, admissions, patients, and ambulances.
- Login tests for invalid credentials and all roles.
- Admission tests for missing patient/bed, occupied/maintenance beds, cross-hospital patient/bed combinations, and concurrent requests.
- Discharge tests for active/discharged admissions and cross-hospital access.
- Bed deletion tests for occupied and cross-hospital beds.
- Hospital deletion tests and referential integrity behavior.
- Request validation and malformed JSON tests.
- Repository tests for derived queries and constraints.
- Frontend login, protected routing, logout, 401/403 handling, modal, pagination/filter, and form validation tests.
- API contract tests for request/response shape and error envelope.
- Database migration tests and startup tests against a clean and upgraded schema.

---

## Section 7 — Production Readiness

### Unsafe configuration

- Local MySQL password is committed.
- Cloud JDBC settings depend on environment variables, which is an improvement, but those variables are not documented or validated.
- `ddl-auto=update` can mutate production schema.
- SQL logging is enabled locally.
- Spring devtools is included as a runtime dependency.
- CORS is broad.
- Default user passwords are predictable.

### Docker and deployment

The backend Dockerfile builds and packages the application, selects a cloud profile, and uses the container `PORT`.

Missing or weak areas:

- No frontend Dockerfile was found.
- No `docker-compose`/orchestration configuration was found.
- No container health check or application `/actuator/health` endpoint dependency was found.
- The Docker runtime does not set an explicit non-root user or resource limits.
- No CI/CD workflow was found.
- No deployment rollback or release strategy was found.
- No database backup, restore, retention, or disaster-recovery procedure was found.
- No monitoring, metrics, tracing, alerting, or centralized logging configuration was found.
- No horizontal scaling/concurrency design was found.

### Operations

- Error and audit logging are insufficient for clinical resource operations.
- There is no stable API error format.
- The application does not expose clear startup readiness checks.
- MySQL availability and schema migration failure behavior are not managed through a migration startup gate.
- No secrets manager integration or external configuration documentation was found.

---

## Section 8 — Bug Register

| ID | Severity | Status | Affected files/locations | Finding | Real-world impact | Recommended solution | Verification |
|---|---|---|---|---|---|---|---|
| BED-001 | 🔴 CRITICAL | Confirmed | `AdmissionService.java:96-117`, `Admission.java:19-20`, `Bed.java:14-15` | Bed is double-bookable concurrently | Two active admissions can reference the same bed; occupancy and bed availability become inconsistent | Pessimistic/optimistic locking or one conditional status update plus database uniqueness/active-admission constraint | Run concurrent admission integration test against two transactions; exactly one succeeds |
| BED-002 | 🟠 HIGH | Confirmed | `PatientService.java:20-48`, `Patient.java:5-20`, `PatientController.java:18-38` | No patient hospital tenant | Hospital A admin can view/change/delete Hospital B patients | Add hospital association and tenant-scoped repository/service checks | Two-hospital role test for list/get/update/delete |
| BED-003 | 🟠 HIGH | Confirmed | `AmbulanceService.java:18-48`, `Ambulance.java:5-15`, `AmbulanceController.java:18-38` | No ambulance hospital tenant | Ambulance resources leak across hospitals and can be changed/deleted by any hospital admin | Add hospital association, scoping, and ownership checks | Two-hospital list/update/delete test |
| BED-004 | 🟠 HIGH | Confirmed | `AdmissionService.java:74-105`, `Patient.java:5-20` | Cross-hospital patient/bed admission | One hospital can admit a patient from any hospital to its bed | Add patient hospital ownership and validate patient/bed/user hospital consistently | Reject cross-hospital IDs and accept same-hospital IDs |
| BED-005 | 🟠 HIGH | Confirmed | `DataSeeder.java:32-41`, `LoginPage.jsx:130-132` | Predictable privileged accounts | Public attacker can use known admin credentials when deployed unchanged | Remove seeded production passwords, require bootstrap secret or disable seeding outside dev/test | Verify accounts cannot be guessed and seeding is profile-gated |
| BED-006 | 🟠 HIGH | Confirmed | `application.properties:5-7`, `out/production/bedwise-by-medicore/main/resources/application.properties:7` | Committed database credential and TLS-disabled URL | Stolen repository/artifact credential enables database access and plaintext transport | Rotate credentials, use environment/secrets manager, require TLS | Scan repository/artifacts and verify production JDBC TLS |
| BED-007 | 🟠 HIGH | Confirmed | `AuthContext.jsx:24,34,59-60`, `axios.js:10-12` | Raw Basic-auth passwords in sessionStorage | Same-origin scripts/XSS can steal credentials | Replace Basic browser credentials with secure server authentication/session | Inspect browser storage and test XSS/session behavior |
| BED-008 | 🟡 MEDIUM | Confirmed | `SecurityConfig.java:53-75` | Broad wildcard CORS with credentials | Attacker-controlled hosting subdomains may become trusted origins | Use exact allowlists derived from environment | Preflight test trusted/untrusted origins |
| BED-009 | 🟡 MEDIUM | Confirmed | `BedService.java:104-107` | Backend allows occupied-bed deletion | UI protection is bypassed, and database/admission consistency can break | Reject deletion of occupied or referenced beds | API test for occupied bed; verify 409 |
| BED-010 | 🟡 MEDIUM | Confirmed | `PatientController.java:18-38`, `BedController.java:20-48`, all controller request bodies | Missing request validation | Negative ages, blank names, invalid status/hospital IDs can reach persistence | Add `@Valid`, DTOs, and constraint annotations | Negative/malformed payload test suite |
| BED-011 | 🟡 MEDIUM | Confirmed | `application.properties:10-12`, `application-cloud.properties:8` | `ddl-auto=update` and no migration system | Production schema may mutate unexpectedly or startup may proceed with incompatible schema | Add Flyway/Liquibase migration lifecycle | Clean upgrade and rollback tests |
| BED-012 | 🟡 MEDIUM | Confirmed | `AdmissionService.java:45-61`, all list services | Full-list queries/no pagination | Memory pressure and slow responses increase with records | Pageable/sorted endpoints and projections/DTOs | Load test with large datasets |
| BED-013 | 🟡 MEDIUM | Confirmed | `HospitalResourceSystemApplicationTests.java:1-13` | No meaningful automated tests | Regressions and security failures can reach production | Add unit, security, integration, and E2E tests | CI gate and coverage evidence |
| BED-014 | 🟡 MEDIUM | Confirmed | `AuthContext.jsx:17-83`, `axios.js:3-19` | No server identity endpoint or 401 interceptor | Role/hospital UI can be wrong and expired sessions remain visible | Implement `/me`, token/session lifecycle, and Axios interceptor | Test role changes, logout, 401, and session expiry |
| BED-015 | 🟡 MEDIUM | Confirmed | `HospitalService.java:61-63` | Hospital deletion lacks explicit dependency policy | Deleting a referenced hospital may fail with generic 500 or remove tenant data unexpectedly | Reject referenced deletion or perform audited cascade with explicit policy | Test hospital with beds/users/admissions |
| BED-016 | 🟡 MEDIUM | Confirmed | `app.jsx` protected routes, `AppShell.jsx:26-31, 173` | Frontend role/hospital UI uses hardcoded or inferred values | Users may see misleading hospital identity or role preview | Render server identity and only show authorized actions | Verify two hospital/user identities |
| BED-017 | 🟡 MEDIUM | Potential risk | `AdmissionService.java:51-61,139-139`; `Bed.java:14-15`; `Admission.java:15-20` | Lazy relationships/N+1/serialization can cause inconsistent API performance | HTTP serialization or N+1 queries may slow or fail under load | DTO mapping and repository fetch strategies | Measure SQL count and serialization tests |
| BED-018 | 🟡 MEDIUM | Potential risk | `src/Dockerfile:1-17` | Backend image lacks health check/non-root/resource guidance | Container may run after critical dependencies fail or run privileged | Add `/actuator/health`, non-root user, restart/limits guidance | Deployment startup/readiness test |
| BED-019 | ⚪ LOW | Confirmed | `BedController.java:31-48`, `PatientController.java:18-38`, `AmbulanceController.java:18-38` | Inconsistent API naming and response formats | Integrators receive strings and entities rather than stable contracts | Define versioned DTO/error contracts and consistent routes | Contract test suite |
| BED-020 | ⚪ LOW | Confirmed | `bedwise-frontend/src/layouts/AppShell.jsx:173`, AdminPage and Dashboard mock controls | Hardcoded/mock UI controls | Nonfunctional or misleading operational controls | Remove mock controls or clearly label and implement features | UI workflow review |

---

## Section 9 — Recommended Improvements

### 1. Establish a tenant model

- **What:** Add `Hospital` ownership to `Patient` and `Ambulance`; add tenant fields to all existing hospital resources; create service/repository scope helpers.
- **Why:** Prevent cross-hospital disclosure and modification.
- **Affected:** Patient/Ambulance entities, repositories, services, controllers, admission logic, frontend payloads.
- **Benefit:** Consistent authorization and reliable hospital isolation.
- **Considerations:** Migration of existing patient/ambulance data and assignment strategy for records with no owner.

### 2. Replace browser-stored Basic passwords

- **What:** Introduce a login endpoint, server session or short-lived revocable token, `/me` endpoint, secure storage policy, logout/revocation, and Axios 401/403 handling.
- **Why:** Remove raw credential exposure and make role/hospital identity authoritative.
- **Affected:** Security config, user details, frontend auth context/API client/routes.
- **Benefit:** Revocable authentication and reduced XSS impact.
- **Considerations:** CSRF if cookie sessions are chosen, secure cookie flags, refresh policy, CORS.

### 3. Add controlled database migrations

- **What:** Add Flyway or Liquibase and move from `ddl-auto=update` to `validate`/migration.
- **Why:** Prevent ad hoc schema changes and support upgrades.
- **Affected:** POM, application properties, migration scripts.
- **Benefit:** Reproducible schema and safer production deployments.
- **Considerations:** Baseline existing databases and preserve data.

### 4. Prevent double-booking

- **What:** Add transaction-safe conditional status update/row lock and an active-admission invariant for bed ID.
- **Why:** Concurrent admissions currently may both succeed.
- **Affected:** AdmissionService, BedRepository, Admission entity/schema, integration tests.
- **Benefit:** Data integrity and accurate occupancy.
- **Considerations:** Lock timeout, retry behavior, index/constraint design.

### 5. Add validation and API DTOs

- **What:** Create request/response DTOs, `@Valid` annotations, constraints, and a global exception handler.
- **Why:** Current entity binding exposes persistence models and accepts malformed values.
- **Affected:** Controllers, entities, services, frontend contracts.
- **Benefit:** Stable API, clear errors, and safer input handling.
- **Considerations:** Preserve source behavior while defining explicit field and status constraints.

### 6. Implement pagination and projections

- **What:** Add `Pageable` list endpoints and repository fetch joins or DTO projections.
- **Why:** Prevent full-table loads and N+1 queries.
- **Affected:** Repositories, services, controllers, frontend data rendering.
- **Benefit:** Better response time and memory usage.
- **Considerations:** Frontend pagination UI and backward-compatible API design.

### 7. Rotate/separate secrets and credentials

- **What:** Remove committed passwords, use environment/secret stores, rotate database credentials, and require TLS.
- **Why:** Prevent repository leakage and direct database access.
- **Affected:** Properties, Docker/deployment environment, generated artifacts and source control.
- **Benefit:** Reduced credential compromise.
- **Considerations:** Secret rotation and `.gitignore`/history cleanup outside this audit scope.

### 8. Remove predictable seed accounts

- **What:** Gate seeding to dev/test, require initial bootstrap credentials from secrets, or force password reset.
- **Why:** Known usernames/passwords are an immediate production exploit path.
- **Affected:** DataSeeder and deployment profiles.
- **Benefit:** Eliminates default privileged access.

### 9. Add method-level authorization and audit logging

- **What:** Authorize by both role and tenant at service/controller boundaries and record administrative and discharge/admission actions.
- **Why:** Route-level checks alone do not guarantee tenant isolation.
- **Affected:** Services, security configuration, logging/audit infrastructure.
- **Benefit:** Defense in depth and forensic evidence.

### 10. Improve frontend session and error handling

- **What:** Add `/me`, 401/403 handling, route redirects, accessible confirmation/error dialogs, and server-returned hospital/role values.
- **Why:** Frontend state is currently inferred and inconsistent with backend identity.
- **Affected:** AuthContext, Axios, App, layouts, pages, components.
- **Benefit:** Reliable UX and fewer stale sessions.

### 11. Add testing and CI gates

- **What:** Add unit, MVC, Security, JPA, integration, frontend, and E2E tests; run them in CI before deployment.
- **Why:** The current suite does not validate behavior or security.
- **Affected:** Test source, frontend tooling, build pipeline.
- **Benefit:** Regression prevention and measurable release quality.

### 12. Productionize operations

- **What:** Add health/readiness, metrics, centralized logs, deployment alerting, backups, restore tests, frontend deployment, CORS allowlists, and container hardening.
- **Why:** Current deployment lacks operational evidence and recovery mechanisms.
- **Affected:** Docker, Spring config, CI/CD, infrastructure, database.
- **Benefit:** Availability and faster incident response.

---

## Section 10 — Prioritized Implementation Roadmap

### Phase 1: Critical fixes

| Priority | Task | Dependencies |
|---|---|---|
| P0 | Add Patient and Ambulance hospital ownership and tenant-scoped CRUD | Data migration and authorization model |
| P0 | Prevent cross-hospital patient/bed admission | Tenant model and admission test fixtures |
| P0 | Prevent concurrent bed double-booking | Transaction/locking and database constraint design |
| P0 | Rotate database credentials and remove exposed secrets | Secret manager/environment configuration |
| P0 | Remove or disable predictable seeded credentials | Initial admin bootstrap process |
| P0 | Replace browser password storage with secure server authentication | Security design, `/me`, frontend auth changes |

### Phase 2: Backend improvements

| Priority | Task | Dependencies |
|---|---|---|
| P1 | Add DTO validation and global exception handling | API contract decisions |
| P1 | Add method/service-level authorization | Tenant model |
| P1 | Add bed deletion and state-transition validation | Domain state model |
| P1 | Introduce Flyway/Liquibase migrations | Database ownership and baseline |
| P1 | Add pagination and fetch projections | API contract and frontend pagination |
| P2 | Standardize API routes and response formats | DTO/error envelope |
| P2 | Add audit logging and operation history | Identity/model |

### Phase 3: Frontend improvements

| Priority | Task | Dependencies |
|---|---|---|
| P1 | Consume server role/hospital identity | `/me` endpoint |
| P1 | Add 401/403 logout/interceptor handling | Authentication replacement |
| P1 | Remove hardcoded hospital and mock controls | Server identity |
| P2 | Add accessible dialog components and keyboard interactions | UI component cleanup |
| P2 | Add frontend pagination and route lazy loading | Backend pagination and bundle configuration |
| P2 | Add cancellation and request deduplication | Axios architecture |

### Phase 4: Testing and quality

| Priority | Task | Dependencies |
|---|---|---|
| P1 | Add security and two-hospital isolation tests | Tenant implementation |
| P1 | Add concurrent admission integration tests | Locking implementation |
| P1 | Add controller/service/repository tests | Test database configuration |
| P2 | Add frontend component and E2E tests | Test framework and test fixtures |
| P2 | Add API contract tests | DTO/error contracts |
| P2 | Add CI coverage/quality gates | Test suites |

### Phase 5: Production readiness

| Priority | Task | Dependencies |
|---|---|---|
| P1 | Add health/readiness and metrics | Actuator/observability stack |
| P1 | Configure exact CORS origins and TLS | Production domains/database |
| P1 | Add frontend deployment/container configuration | Selected hosting platform |
| P1 | Define MySQL backups and restore tests | Database infrastructure |
| P2 | Add centralized logging/tracing/alerts | Monitoring platform |
| P2 | Add container hardening and resource limits | Platform/deployment |
| P2 | Document incident recovery and rollback | CI/CD and infrastructure |

---

## Section 11 — Final Assessment

### Production blockers

- Hospital tenant isolation is incomplete for patients and ambulances.
- Admission logic can combine cross-hospital data and double-book beds.
- Predictable privileged credentials and exposed database credentials are present.
- Raw passwords are stored in browser session storage.
- There is no meaningful test coverage or CI evidence.
- Database schema changes are uncontrolled.

### Important improvements before deployment

- Replace HTTP Basic credentials with a revocable authentication mechanism.
- Add server identity and method-level tenant authorization.
- Add request validation and consistent error responses.
- Add migration scripts and database constraints.
- Restrict CORS and production secrets.
- Add operational health, logs, metrics, and backups.

### Improvements that can be postponed

- UI mock-control cleanup and role preview redesign.
- Route-based code splitting and bundle optimization.
- API naming cleanup and advanced caching.
- Advanced observability and nonessential performance tuning.

### Overall readiness

**Not production-ready.** The application is suitable as a prototype or controlled demo, but it must first address tenant isolation, credential handling, concurrent admission integrity, secrets, migrations, and test coverage.

### Audit limitations

- No live database or deployed environment was available for runtime credential or CORS probing.
- No HTTP penetration test or load test was run because this task was restricted to read-only inspection and documentation.
- Dependency vulnerability status was not measured with a package audit.
- Full test coverage percentages could not be measured because no meaningful suite exists.
- Database migration and production backup state could not be verified beyond source/configuration inspection.
