# Multi-Tenant Feature Flag Management System

A complete multi-tenant feature flag management stack built with Node.js/Express (Backend API) and vanilla HTML/CSS/JavaScript (Frontend Portals). This system allows creating tenant organizations, managing organization-level feature flags, and evaluating flags dynamically.

---

## Architecture & Port Mapping

The stack runs 4 distinct services simultaneously using a unified launcher (`run-all.js`):

| Service | Port | Description |
| :--- | :--- | :--- |
| **Backend API** | `5000` | Node.js Express server handling JWT authentication, tenant provisioning, and feature flag CRUD operations. |
| **Super Admin Portal** | `3001` | Infrastructure dashboard for registering new tenants/organizations. |
| **Org Admin Portal** | `3002` | Dashboard for organization administrators to create, edit, and toggle feature flags. |
| **End User Portal** | `3003` | Evaluator client simulating how end users query active feature flags. |

---

## Screenshots

### 1. Super Admin Dashboard (Tenant Provisioning)
![Super Admin Dashboard](./screenshots/super-admin-dashboard.png)

### 2. Client Portal (Feature Flag Evaluator)
![Client Portal](./screenshots/end-user-portal.png)

---

## How to Run

### Method A: Running with Docker (Recommended)

Make sure you have **Docker** / **Docker Desktop** installed and running on your system.

1. **Build the Docker Image**:
   ```bash
   docker build -t multi-tenant-app .
   ```

2. **Run the Container**:
   ```bash
   docker run -d -p 5000:5000 -p 3001:3001 -p 3002:3002 -p 3003:3003 --name multi-tenant-container multi-tenant-app
   ```

3. **Stop & Manage the Container**:
   - Stop the container: `docker stop multi-tenant-container`
   - Start it again: `docker start multi-tenant-container`
   - Delete/Clean up: `docker rm multi-tenant-container`

---

### Method B: Running Locally (Node.js)

Ensure you have **Node.js** (v18+) installed.

1. **Install Dependencies**:
   Install dependencies for the root stack and the backend service:
   ```bash
   # Install root dependencies
   npm install

   # Install backend dependencies
   cd backend
   npm install
   cd ..
   ```

2. **Set Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   JWT_SECRET=multi_tenant_feature_flag_secret_token_2026
   SUPER_ADMIN_USERNAME=superadmin
   SUPER_ADMIN_PASSWORD=supersecure123
   ```

3. **Start the Stack**:
   ```bash
   npm start
   ```

---

## How to Use & Workflow

### 1. Provision a Tenant
- Open the **Super Admin Portal**: [http://localhost:3001](http://localhost:3001)
- Log in with credentials:
  - **Username**: `superadmin`
  - **Password**: `supersecure123`
- Create a new Organization (e.g., `Acme Corp`). This generates a **Tenant Identifier (Slug)** and a **Unique Organization ID**.

### 2. Manage Feature Flags
- Open the **Org Admin Portal**: [http://localhost:3002](http://localhost:3002)
- Register/Login as an administrator for your organization slug.
- Add features and toggle them ON or OFF.

### 3. Evaluate Flags as an End User
- Open the **End User Portal**: [http://localhost:3003](http://localhost:3003)
- Select your Organization from the dropdown.
- Input a feature key (e.g., `enable_dark_mode`) and click **Query Status** to see the feature state.
