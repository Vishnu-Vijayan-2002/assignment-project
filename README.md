# DocuMint — Technical Whitepaper & API Documentation Hub

A full-stack MERN application built for engineering teams to author, version, publish, search, and read technical whitepapers, architecture RFCs, security advisories, release notes, and API reference documentation in Markdown.

---

## Core Features and Functionality

- **Publication Registry & CRUD Lifecycle**: Create, read, update, and delete technical documentation records persisted in MongoDB with automatic timestamps (`createdAt`, `updatedAt`).
- **Automated Schema Intelligence (`pre('save')` Hooks)**:
  - Generates a URL-safe lowercase `slug` from the publication `title`.
  - Computes `readTimeMinutes` from the Markdown content word count (`Math.max(1, Math.ceil(wordCount / 200))`).
  - Deduplicates and trims `tags` automatically before persistence.
- **One-Click Semantic Version Bumping**: Increment minor versions (e.g., `v1.0` → `v1.1`) directly inside the editor modal without manual typing errors.
- **Live Markdown Authoring & Reader Mode**:
  - Toggle seamlessly between raw Markdown input and a live `ReactMarkdown` preview while authoring.
  - Read publications in a dedicated reader modal featuring status/version/category badges, executive summary callout, metadata bar, tags, and styled fenced code blocks.
- **Debounced Full-Field Search & Multi-Facet Filtering**:
  - 300ms debounced keyword search across `title`, `summary`, `author`, and `tags` using regex-escaped, case-insensitive MongoDB `$or` queries.
  - Filter by Category (`Architecture`, `API Reference`, `Cloud Infrastructure`, `Release Notes`, `Security`) and Status (`Draft`, `Published`, `Archived`).
- **Live Summary Metric Cards**: Tracks **Total Publications**, **Published Live**, and **Drafts** across the workspace.
- **Structured Validation & Error Handling**: Client-side form validation paired with backend Mongoose `ValidationError`, duplicate-key (`11000`), invalid `ObjectId` (`400`), and `404` JSON fallback handling.

---

## Technologies Used

| Layer | Stack |
| :--- | :--- |
| **Frontend** | React 19, Vite, Axios, `react-markdown`, `lucide-react`, CSS3 |
| **Backend** | Node.js, Express 5, Mongoose 9, `cors`, `dotenv` |
| **Database** | MongoDB (Atlas or local MongoDB instance) |

---

## Application Architecture & REST API Endpoints

### Folder Structure

```text
documint-hub/
├── backend/
│   ├── config/
│   │   └── db.js                # MongoDB connection via MONGO_URI
│   ├── controllers/
│   │   └── docController.js     # CRUD, search/filtering, and error handling
│   ├── models/
│   │   └── Document.js          # Mongoose schema & pre('save') hooks
│   ├── routes/
│   │   └── docRoutes.js         # Express router mapped to /api/docs
│   ├── .env                     # PORT and MONGO_URI configuration
│   ├── .gitignore
│   ├── package.json
│   └── server.js                # Express app, middleware, health & 404 fallback
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DocEditorModal.jsx
│   │   │   ├── DocViewerModal.jsx
│   │   │   └── Navbar.jsx
│   │   ├── constants/
│   │   │   └── docOptions.js
│   │   ├── services/
│   │   │   └── api.js           # Centralized Axios client & error extractor
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── screenshots/
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Query / Body | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Health check returning API status & timestamp | `200` |
| `GET` | `/api/docs` | `?category=&status=&search=` | List publications sorted by `updatedAt` descending | `200`, `500` |
| `GET` | `/api/docs/:id` | URL param `:id` | Retrieve a single publication by MongoDB ObjectId | `200`, `400`, `404` |
| `POST` | `/api/docs` | JSON publication payload | Create a new publication (runs validation & hooks) | `201`, `400` |
| `PUT` | `/api/docs/:id` | JSON partial/full payload | Update publication via `doc.save()` to recalculate hooks | `200`, `400`, `404` |
| `DELETE` | `/api/docs/:id` | URL param `:id` | Permanently delete a publication by ID | `200`, `400`, `404` |

---

## Setup and Installation Instructions

### Prerequisites
- Node.js (v18+ recommended) and npm
- A MongoDB Atlas cluster or local MongoDB server URI

### 1. Configure Backend Environment
Navigate to `backend/` and update `backend/.env` with your MongoDB connection string:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/documint?retryWrites=true&w=majority
```

Install backend dependencies (if not already installed):

```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

---

## Instructions to Run the Application

Open two terminal windows from the project root (`documint-hub/`):

### Terminal 1 — Start the Backend API Server

```bash
cd backend
npm run dev
```

*(Or `npm start` for production mode without `nodemon`.)*  
The API will listen on `http://localhost:5000` with health check available at `http://localhost:5000/api/health`.

### Terminal 2 — Start the Frontend Dev Server

```bash
cd frontend
npm run dev
```

Open the local Vite URL printed in the terminal (typically `http://localhost:5173`) in your browser.

---

## Screenshots

### Dashboard & Metric Cards
![Dashboard View](./screenshots/dashboard.png)

### Create New Publication (Markdown Editor & Version Bumper)
![Create New Publication Editor Modal](./screenshots/editor.png)

### Edit Technical Publication
![Edit Technical Publication Modal](./screenshots/edit-publication.png)

### Document Reader View
![Reader Modal](./screenshots/reader.png)

---

## AI-Assisted Development Workflow & Verification Notes

1. **Schema & `pre('save')` Hooks (`backend/models/Document.js`)**:
   - Verified Mongoose 9 synchronous `pre('save')` hook execution without legacy `next` callbacks so `slug` regeneration, tag normalization, and `readTimeMinutes` computation run reliably on both `POST /api/docs` and `PUT /api/docs/:id`.
   - `updateDocument` intentionally loads the record via `findById()` and persists via `doc.save()` rather than `findByIdAndUpdate()`, ensuring derived fields stay synchronized when `title` or `content` changes.
2. **Search & Error Handling (`backend/controllers/docController.js`)**:
   - Incoming `?search=` strings are escaped for RegExp metacharacters before building case-insensitive `$or` filters across `title`, `summary`, `author`, and `tags`.
   - MongoDB duplicate-key errors (`error.code === 11000`), Mongoose `ValidationError`s, malformed JSON request bodies, and invalid `ObjectId` parameters all map to `400 Bad Request` responses with clear JSON messages.
3. **Live Markdown Editor & Version Bumping (`frontend/src/components/DocEditorModal.jsx`)**:
   - Client-side validation mirrors backend constraints (title ≥ 5 chars, summary ≤ 300 chars, content ≥ 20 chars) and pairs with an inline server-error banner for backend conflicts such as duplicate titles.
   - Includes a `Bump Version` utility incrementing minor versions (`v1.0` → `v1.1`) and a toggleable `ReactMarkdown` preview pane with live reading-time estimation.
4. **Centralized Axios Interception (`frontend/src/services/api.js`)**:
   - All API calls share a configured Axios instance with a response interceptor (`extractApiError`) that normalizes backend validation arrays, HTTP error messages, and unreachable-server network errors into consistent `Error` instances for UI alerts.

---

## Known Limitations

- **Authentication & RBAC**: User authentication and role-based access control (e.g., author-only edits or admin publishing gates) are not included in this single-workspace scope.
- **Revision History**: Updating a document increments its semantic version and overwrites the active document; historical diff snapshots per version are not persisted separately.
- **Markdown Sanitization / GFM Extensions**: `react-markdown` uses its default CommonMark parser without `remark-gfm` or syntax-highlighting plugins (such as `rehype-highlight`).
- **Database Required at Runtime**: The backend exits on startup (`process.exit(1)`) if `MONGO_URI` is missing or points to an unreachable cluster.

