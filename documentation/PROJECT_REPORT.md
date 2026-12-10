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
