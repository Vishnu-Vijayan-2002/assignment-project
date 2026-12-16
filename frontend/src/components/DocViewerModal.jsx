import { useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Calendar,
  Clock,
  Edit3,
  Hash,
  Tag,
  User,
  X,
} from 'lucide-react';

const formatDate = (dateValue) => {
  if (!dateValue) return 'N/A';
  return new Date(dateValue).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function DocViewerModal({ document, onClose, onEdit }) {
  useEffect(() => {
    if (!document) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [document, onClose]);

  if (!document) return null;

  const statusClass = `status-badge status-${String(document.status || 'Draft').toLowerCase()}`;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel modal-panel-xl">
        <div className="modal-header viewer-header">
          <div className="viewer-header-content">
            <div className="badge-row">
              <span className={statusClass}>{document.status}</span>
              <span className="version-badge">{document.version}</span>
              <span className="category-badge">{document.category}</span>
            </div>
            <h2 id="viewer-modal-title" className="viewer-title">
              {document.title}
            </h2>
            {document.slug && (
              <div className="viewer-slug">
                <Hash size={13} />
                <span>{document.slug}</span>
              </div>
            )}
          </div>

          <div className="viewer-header-actions">
            {onEdit && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEdit(document)}
              >
                <Edit3 size={15} />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close reader"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body viewer-body">
          <div className="viewer-meta-bar">
            <span className="meta-item">
              <User size={15} />
              <span>{document.author}</span>
            </span>
            <span className="meta-item">
              <Clock size={15} />
              <span>{document.readTimeMinutes || 1} min read</span>
            </span>
            <span className="meta-item">
              <Calendar size={15} />
              <span>Updated {formatDate(document.updatedAt)}</span>
            </span>
          </div>

          <div className="viewer-summary-box">
            <span className="summary-label">Executive Summary</span>
            <p>{document.summary}</p>
          </div>

          {Array.isArray(document.tags) && document.tags.length > 0 && (
            <div className="viewer-tags">
              <Tag size={14} className="tags-icon" />
              {document.tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <article className="markdown-body viewer-markdown">
            <ReactMarkdown>{document.content}</ReactMarkdown>
          </article>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done Reading
          </button>
        </div>
      </div>
    </div>
  );
}

