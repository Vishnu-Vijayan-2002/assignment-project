import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileCode2,
  FileText,
  Filter,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import Navbar from './components/Navbar';
import DocEditorModal from './components/DocEditorModal';
import DocViewerModal from './components/DocViewerModal';
import { CATEGORIES, STATUSES } from './constants/docOptions';
import {
  createDocument,
  deleteDocument,
  fetchDocuments,
  updateDocument,
} from './services/api';
import './App.css';

const formatShortDate = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [statsDocs, setStatsDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  // Search & filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editorError, setEditorError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [viewingDoc, setViewingDoc] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce keyword search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Auto-dismiss success toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const hasActiveFilters =
    categoryFilter !== 'All' || statusFilter !== 'All' || Boolean(debouncedSearch);

  useEffect(() => {
    let cancelled = false;

    const runFetch = async () => {
      try {
        const filters = {
          category: categoryFilter,
          status: statusFilter,
          search: debouncedSearch,
        };

        if (hasActiveFilters) {
          const [filteredData, allData] = await Promise.all([
            fetchDocuments(filters),
            fetchDocuments({}),
          ]);
          if (cancelled) return;
          setDocuments(filteredData);
          setStatsDocs(allData);
        } else {
          const data = await fetchDocuments({});
          if (cancelled) return;
          setDocuments(data);
          setStatsDocs(data);
        }
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load publications.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    runFetch();
    return () => {
      cancelled = true;
    };
  }, [categoryFilter, statusFilter, debouncedSearch, hasActiveFilters, reloadTick]);

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((prev) => prev + 1);
  };

  const metrics = useMemo(() => {
    const total = statsDocs.length;
    const published = statsDocs.filter((doc) => doc.status === 'Published').length;
    const drafts = statsDocs.filter((doc) => doc.status === 'Draft').length;
    return { total, published, drafts };
  }, [statsDocs]);

  const handleOpenCreate = () => {
    setEditingDoc(null);
    setEditorError('');
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (doc) => {
    setViewingDoc(null);
    setEditingDoc(doc);
    setEditorError('');
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    if (isSaving) return;
    setIsEditorOpen(false);
    setEditingDoc(null);
    setEditorError('');
  };

  const handleSaveDocument = async (payload) => {
    setIsSaving(true);
    setEditorError('');

    try {
      if (editingDoc?._id) {
        await updateDocument(editingDoc._id, payload);
        setToast(`Updated "${payload.title}" (${payload.version}).`);
      } else {
        await createDocument(payload);
        setToast(`Published "${payload.title}" (${payload.version}).`);
      }
      setIsEditorOpen(false);
      setEditingDoc(null);
      triggerReload();
    } catch (err) {
      setEditorError(err.message || 'Failed to save publication.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setIsDeleting(true);

    try {
      await deleteDocument(deleteTarget._id);
      const removedTitle = deleteTarget.title;
      setDeleteTarget(null);
      if (viewingDoc?._id === deleteTarget._id) {
        setViewingDoc(null);
      }
      setToast(`Deleted "${removedTitle}".`);
      triggerReload();
    } catch (err) {
      setError(err.message || 'Failed to delete publication.');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleResetFilters = () => {
    setLoading(true);
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  return (
    <div className="app-shell">
      <Navbar onNewPublication={handleOpenCreate} />

      <main className="main-container">
        {toast && (
          <div className="toast-banner" role="status" aria-live="polite">
            <CheckCircle2 size={18} />
            <span>{toast}</span>
          </div>
        )}

        {/* Summary Metrics */}
        <section className="metrics-grid" aria-label="Publication summary metrics">
          <div className="metric-card">
            <div className="metric-icon metric-icon-neutral">
              <Layers size={20} />
            </div>
            <div>
              <p className="metric-label">Total Publications</p>
              <p className="metric-value">{metrics.total}</p>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon metric-icon-emerald">
              <FileCode2 size={20} />
            </div>
            <div>
              <p className="metric-label">Published Live</p>
              <p className="metric-value">{metrics.published}</p>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon metric-icon-amber">
              <FileText size={20} />
            </div>
            <div>
              <p className="metric-label">Drafts</p>
              <p className="metric-value">{metrics.drafts}</p>
            </div>
          </div>
        </section>

        {/* Search and Filters */}
        <section className="toolbar-card" aria-label="Search and filter publications">
          <div className="search-box">
            <Search size={18} className="search-icon" aria-hidden="true" />
            <input
              type="text"
              className="search-input"
              placeholder="Search by title, summary, author, or #tag..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search publications"
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="filter-controls">
            <div className="filter-select-wrap">
              <Filter size={15} className="filter-icon" aria-hidden="true" />
              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(event) => {
                  setLoading(true);
                  setCategoryFilter(event.target.value);
                }}
                aria-label="Filter by category"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-select-wrap">
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(event) => {
                  setLoading(true);
                  setStatusFilter(event.target.value);
                }}
                aria-label="Filter by status"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetFilters}
              >
                Reset
              </button>
            )}
          </div>
        </section>

        {/* Error Banner */}
        {error && (
          <div className="alert-banner alert-error" role="alert">
            <div className="alert-content">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={triggerReload}
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Content Area */}
        {loading ? (
          <div className="loading-state" role="status" aria-live="polite">
            <Loader2 size={28} className="spin-icon" />
            <p>Loading technical publications...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <BookOpen size={30} />
            </div>
            <h3>
              {hasActiveFilters
                ? 'No matching publications found'
                : 'No technical publications yet'}
            </h3>
            <p>
              {hasActiveFilters
                ? 'Try adjusting your search keywords or clearing category and status filters.'
                : 'Create your first architecture whitepaper, API reference, or release note to build your documentation hub.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleResetFilters}
              >
                Clear All Filters
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenCreate}
              >
                <Plus size={17} />
                <span>Create First Publication</span>
              </button>
            )}
          </div>
        ) : (
          <section className="docs-grid" aria-label="Publications list">
            {documents.map((doc) => {
              const statusClass = `status-badge status-${String(
                doc.status || 'Draft'
              ).toLowerCase()}`;

              return (
                <article key={doc._id} className="doc-card">
                  <div className="doc-card-top">
                    <div className="badge-row">
                      <span className={statusClass}>{doc.status}</span>
                      <span className="version-badge">{doc.version}</span>
                      <span className="category-badge">{doc.category}</span>
                    </div>

                    <h2 className="doc-card-title">{doc.title}</h2>
                    <p className="doc-card-summary">{doc.summary}</p>
                  </div>

                  <div className="doc-card-bottom">
                    {Array.isArray(doc.tags) && doc.tags.length > 0 && (
                      <div className="doc-card-tags">
                        {doc.tags.slice(0, 4).map((tag) => (
                          <span key={tag} className="tag-chip">
                            #{tag}
                          </span>
                        ))}
                        {doc.tags.length > 4 && (
                          <span className="tag-more">+{doc.tags.length - 4}</span>
                        )}
                      </div>
                    )}

                    <div className="doc-card-meta">
                      <span className="meta-item" title={`Author: ${doc.author}`}>
                        <User size={13} />
                        <span>{doc.author}</span>
                      </span>
                      <span className="meta-item">
                        <Clock size={13} />
                        <span>{doc.readTimeMinutes || 1} min</span>
                      </span>
                      <span className="meta-item">
                        <Calendar size={13} />
                        <span>{formatShortDate(doc.updatedAt)}</span>
                      </span>
                    </div>

                    <div className="doc-card-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm btn-read"
                        onClick={() => setViewingDoc(doc)}
                      >
                        <BookOpen size={14} />
                        <span>Read</span>
                      </button>
                      <div className="action-icon-group">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenEdit(doc)}
                          aria-label={`Edit ${doc.title}`}
                        >
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setDeleteTarget(doc)}
                          aria-label={`Delete ${doc.title}`}
                        >
                          <Trash2 size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {isEditorOpen && (
        <DocEditorModal
          key={editingDoc?._id || 'new-publication'}
          document={editingDoc}
          onClose={handleCloseEditor}
          onSave={handleSaveDocument}
          isSubmitting={isSaving}
          serverError={editorError}
        />
      )}

      <DocViewerModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        onEdit={handleOpenEdit}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div className="modal-panel modal-panel-sm">
            <div className="modal-header">
              <h2 id="delete-dialog-title" className="modal-title">
                Delete Publication
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                aria-label="Close confirmation dialog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p className="confirm-text">
                Are you sure you want to permanently delete{' '}
                <strong>{deleteTarget.title}</strong> ({deleteTarget.version})? This
                action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                <Trash2 size={15} />
                <span>{isDeleting ? 'Deleting...' : 'Delete Publication'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
