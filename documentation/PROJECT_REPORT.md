# FormFlow – Cloud & DevOps Capstone Project

## 1. Project Overview
FormFlow is a Dockerized three-tier form management application. Users can create forms, publish them, submit responses, and view collected responses.

## 2. Architecture
- Frontend: Next.js and React.
- Backend: Node.js and Express.
- Database: Supabase PostgreSQL.
- Containers: Docker.
- Image registry: Docker Hub.
- CI/CD: GitHub Actions.
- Cloud hosting: Azure Linux Virtual Machine (Ubuntu 24.04).

## 3. Deployment Architecture
The frontend and backend run as separate Docker containers on an Azure Linux VM.

- Frontend: http://172.174.242.180:3000
- Backend health endpoint: http://172.174.242.180:4000/api/health
- Docker Hub:
  - peakcloude/formflow-frontend
  - peakcloude/formflow-backend

## 4. CI/CD Pipeline
The GitHub Actions workflow is located at:
.github/workflows/ci.yml

On pushes to the main branch, the workflow:
1. Checks out the repository.
2. Sets up Docker Buildx.
3. Validates Docker Compose configuration.
4. Builds the backend and frontend images.
5. Publishes versioned images to Docker Hub using the Git commit SHA.
6. Connects to the Azure Linux VM through SSH.
7. Pulls the new images and replaces the running containers.

Pull requests run the build and validation steps without deploying.

## 5. Deployment Verification
The following were verified:
- GitHub Actions workflow completed successfully.
- Both Docker containers ran the versioned images.
- Backend health endpoint returned status healthy.
- Live frontend opened successfully.
- Form creation and application functionality were tested.

## 6. Rollback
A rollback test was performed by stopping the current frontend container and starting an earlier known image. The earlier frontend version was observed. The latest frontend image was subsequently restored.

Rollback evidence should be included in documentation/screenshots.

## 7. Design Decisions
- Docker provides consistent application environments.
- Separate frontend and backend containers simplify deployment.
- Supabase PostgreSQL avoids maintaining a database server on the VM.
- Docker Hub stores versioned images.
- GitHub Actions automates image publishing and deployment.
- SSH keys are used for secure deployment access.
- Secrets are stored in GitHub Actions secrets rather than committed to source control.

## 8. Challenges and Resolutions
### Challenge: Frontend could not reach the backend
The frontend initially used localhost as its API address. This caused requests from the browser to target the user's own computer instead of the cloud VM.

Resolution: The frontend Docker build was configured with the VM backend URL:
http://172.174.242.180:4000

### Challenge: Azure database provisioning
The initial Azure database provisioning path encountered subscription and regional limitations.

Resolution: Supabase PostgreSQL was used as the external database.

### Challenge: CI/CD workflow configuration
The GitHub Actions workflow initially failed because of YAML syntax and indentation errors.

Resolution: The workflow was corrected and successfully executed.

## 9. Incident Report
- Symptom: The deployed frontend could not communicate with the backend.
- Investigation: The frontend was found to be configured with localhost as its API base URL.
- Root cause: The browser interpreted localhost as the user's own computer.
- Fix: Rebuilt the frontend with the Azure VM backend URL and redeployed the versioned image.
- Reflection: Deployment configuration must use addresses reachable by the client, and live testing is necessary after deployment.

## 10. Project Links
- Source code: https://github.com/peakcloude/formflow
- GitHub Actions: https://github.com/peakcloude/formflow/actions
- Frontend: http://172.174.242.180:3000
- Backend health: http://172.174.242.180:4000/api/health

## 11. Evidence
Screenshots are stored in:
documentation/screenshots/

Include screenshots of the application, successful GitHub Actions run, Docker containers, VM deployment, and rollback test.

## Phase 0 — Design Worksheet

### 2.1 Tier Boundaries

FormFlow uses a three-tier architecture consisting of a frontend, backend, and database.

**Tier 1 — Frontend (Next.js container)**
- Displays the user interface, form builder, and response pages.
- Collects user input and sends API requests to the backend.
- Runs independently using its own Dockerfile and Docker image.

**Tier 2 — Backend (Express.js container)**
- Handles API requests, application logic, validation, and database operations.
- Communicates with the frontend through HTTP APIs.
- Runs independently using its own Dockerfile and Docker image.

**Tier 3 — Database (PostgreSQL)**
- Stores form definitions, questions, and submitted responses.
- Provides persistent data storage separately from the application services.
- Local development uses PostgreSQL through Docker Compose. Production uses managed Supabase PostgreSQL.

**Reason for separating the tiers**

The frontend, backend, and database have different responsibilities and dependencies. Separating them allows each application service to be built, updated, scaled, and maintained independently. It also keeps database storage separate from the application processes and allows database access to be controlled through the backend.


### FormFlow Three-Tier Architecture Diagram

```text
             USERS
               |
               v
    +------------------------+
    |   FRONTEND CONTAINER   |
    |      Next.js           |
    |                        |
    | Forms, Dashboard, UI   |
    +------------------------+
               |
          HTTP API
               |
               v
    +------------------------+
    |   BACKEND CONTAINER    |
    |      Express.js        |
    |                        |
    | API, Logic, Validation |
    +------------------------+
               |
        Database Queries
               |
               v
    +------------------------+
    |    DATABASE TIER       |
    |      PostgreSQL        |
    |                        |
    | Production: Supabase   |
    | Local: Docker Compose  |
    +------------------------+
```

### 2.2 Versioning and Tagging Strategy

FormFlow uses Git commit SHA tags to identify Docker image versions. Images are not identified only by the mutable `latest` tag.

**Image tagging**
- Frontend image: `peakcloude/formflow-frontend:sha-<full-commit-sha>`
- Backend image: `peakcloude/formflow-backend:sha-<full-commit-sha>`
- Example: `sha-f85fe0e3389d7d4d6cea2a460a231f8f6129c438`.

GitHub Actions builds and publishes both images to Docker Hub using the commit SHA associated with the source code.

**Identifying the live production version**

The running image tags are checked directly on the Azure Linux VM using:

`docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"`

This identifies the exact frontend and backend image versions currently running in production.

**Rollback procedure**

1. Identify the previously deployed, known-good commit SHA from Docker Hub or GitHub Actions.
2. Locate the corresponding frontend and backend image tags.
3. Pull the selected image versions from Docker Hub.
4. Stop and remove the currently running application containers.
5. Start the selected image versions using the correct ports, network settings, environment variables, and configuration.
6. Check the frontend in a browser and test the backend health endpoint.
7. Confirm the running image tags on the VM.

A rollback image-switch test was performed. The older frontend image displayed an incorrect localhost API configuration, so the latest frontend image was restored. This limitation was identified rather than treating the test as a fully successful functional rollback.

### 2.3 Secrets Handling Plan

FormFlow keeps sensitive credentials outside the source code and Dockerfiles.

**GitHub Actions Secrets**
- `DOCKERHUB_USERNAME` — Docker Hub account username.
- `DOCKERHUB_TOKEN` — Docker Hub access token.
- `VM_HOST` — Azure VM address.
- `VM_USER` — Azure VM SSH username.
- `VM_SSH_PRIVATE_KEY` — private SSH deployment key.

These values are stored in the repository's GitHub Actions Secrets and are accessed by the CI/CD workflow when required.

**Azure VM environment file**

Production Supabase PostgreSQL connection credentials are stored in the protected `~/.env` file on the Azure VM. The backend container receives these settings through Docker's `--env-file` option.

The database settings include the PostgreSQL host, port, database name, username, and password.

**Public application configuration**

`NEXT_PUBLIC_API_BASE_URL` is supplied as a frontend build argument. It is a public API address, not a password or secret.

**Security rules**
- No passwords, database credentials, access tokens, or private SSH keys are hardcoded in Dockerfiles.
- No secrets are committed to the Git repository.
- GitHub Actions Secrets are used for deployment credentials.
- Production database credentials remain on the Azure VM in its environment file.
- No third-party API keys are currently required by the application.


#### Complete Secrets and Credentials Inventory

| Secret or configuration | Purpose | Storage location |
|---|---|---|
| `PGPASSWORD` | Supabase PostgreSQL database password | Azure VM `~/.env` |
| `PGHOST` | PostgreSQL server hostname | Azure VM `~/.env` |
| `PGPORT` | PostgreSQL connection port | Azure VM `~/.env` |
| `PGDATABASE` | PostgreSQL database name | Azure VM `~/.env` |
| `PGUSER` | PostgreSQL database username | Azure VM `~/.env` |
| `DOCKERHUB_USERNAME` | Docker Hub account authentication | GitHub Actions Secrets |
| `DOCKERHUB_TOKEN` | Docker Hub access token | GitHub Actions Secrets |
| `VM_HOST` | Azure VM deployment address | GitHub Actions Secrets |
| `VM_USER` | Azure VM SSH username | GitHub Actions Secrets |
| `VM_SSH_PRIVATE_KEY` | Secure SSH authentication for deployment | GitHub Actions Secrets |

**Other configuration**

`NEXT_PUBLIC_API_BASE_URL` is supplied during the frontend build. It is a public API address, not a secret. The application currently requires no separate third-party API keys.

**Security statement**

No passwords, database credentials, access tokens or private SSH keys are hardcoded in Dockerfiles or committed to the Git repository. GitHub Actions Secrets protect deployment credentials, while production database settings are stored in the Azure VM's `~/.env` file and passed to the backend container at runtime.


## Phase 3 — Build Tasks Implementation Note

**Difference Between Local and Production Deployment**

The local Docker Compose configuration runs the frontend, backend, and PostgreSQL services together for development.

In production, PostgreSQL is provided by managed Supabase, so only the frontend and backend containers are deployed to the Azure Linux VM.

This implementation keeps production database management separate from application hosting while maintaining the three-tier architecture.


## Incident Report — Frontend API Connection Failure

### 1. Symptom

After deploying FormFlow to the Azure Linux VM, the frontend was accessible through the browser, but API-dependent operations did not work correctly.

The problem was observed when the deployed frontend attempted to communicate with the backend using an incorrect localhost API address. The issue was identified through the browser error page and unsuccessful frontend-to-backend communication.

The backend was independently checked through its health endpoint.

### 2. Investigation Trail

The following checks were carried out in order:

1. **Checked frontend accessibility:** Opened the frontend using the VM's public IP and confirmed that the web page loaded. This ruled out a complete frontend deployment failure.

2. **Checked backend health:** Accessed the backend health endpoint at `http://172.174.242.180:4000/api/health`. The endpoint returned a healthy response, ruling out a completely unavailable backend service.

3. **Investigated the frontend API address:** Checked the frontend API configuration and identified that the frontend was using a localhost address instead of the publicly reachable backend address.

4. **Checked the Docker build configuration:** Reviewed the frontend Dockerfile and GitHub Actions workflow to identify how `NEXT_PUBLIC_API_BASE_URL` was supplied during the image build.

5. **Corrected and redeployed:** Configured the frontend build to use `http://172.174.242.180:4000` and rebuilt and redeployed the frontend image.

### 3. Root Cause

The frontend image contained an incorrect API base URL pointing to localhost. In a user's browser, localhost refers to the user's own device rather than the Azure VM, so the frontend could not reach the deployed backend correctly.

### 4. Fix and Verification

**Fix applied:**
- Corrected the frontend API base URL.
- Supplied the correct VM backend address through the `NEXT_PUBLIC_API_BASE_URL` build argument.
- Rebuilt and published the frontend Docker image with a commit-SHA tag.
- Redeployed the corrected image to the Azure Linux VM.

**Before and after evidence:**
- Before: The deployed frontend displayed an error because it was using the incorrect localhost API address.
- After: The corrected frontend loaded successfully, the backend health endpoint returned a healthy response, and form creation was tested successfully.

Supporting screenshots are stored in `documentation/screenshots/`.

### 5. Design Reflection

The Phase 0 three-tier architecture made this failure easier to isolate because the frontend, backend, and database had separate responsibilities. However, the original design did not sufficiently account for the difference between a localhost address during local development and a publicly reachable backend address in production. This made the configuration error more likely to occur during deployment. The investigation was easier because the backend health endpoint could be tested independently. To improve the design, I would explicitly document separate development and production API configurations, validate the frontend API address during the CI/CD build, and add an automated post-deployment test that checks frontend-to-backend communication before considering a deployment successful.

