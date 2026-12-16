import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle,
  ArrowUpRight,
  Code2,
  Eye,
  Save,
  X,
} from 'lucide-react';
import { CATEGORIES, STATUSES } from '../constants/docOptions';

const buildInitialForm = (document) => {
  if (document) {
    return {
      title: document.title || '',
      category: document.category || 'Architecture',
      version: document.version || 'v1.0',
      status: document.status || 'Draft',
      author: document.author || '',
      summary: document.summary || '',
      tagsInput: Array.isArray(document.tags) ? document.tags.join(', ') : '',
      content: document.content || '',
    };
  }

  return {
    title: '',
    category: 'Architecture',
    version: 'v1.0',
    status: 'Draft',
    author: '',
    summary: '',
    tagsInput: '',
    content: '',
  };
};

const bumpMinorVersion = (current) => {
  const trimmed = String(current || '').trim();
  if (!trimmed) return 'v1.1';

  const semverMatch = trimmed.match(/^(v?)(\d+)\.(\d+)(.*)$/i);
  if (semverMatch) {
    const [, prefix, major, minor, suffix] = semverMatch;
    return `${prefix || 'v'}${major}.${Number(minor) + 1}${suffix}`;
  }

  const singleMatch = trimmed.match(/^(v?)(\d+)$/i);
  if (singleMatch) {
    const [, prefix, major] = singleMatch;
    return `${prefix || 'v'}${major}.1`;
  }

  return 'v1.1';
};

export default function DocEditorModal({
  document,
  onClose,
  onSave,
  isSubmitting,
  serverError,
}) {
  const [form, setForm] = useState(() => buildInitialForm(document));
  const [errors, setErrors] = useState({});
  const [isPreview, setIsPreview] = useState(false);

  const isEditing = Boolean(document?._id);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const parsedTags = useMemo(() => {
    return [
      ...new Set(
        form.tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      ),
    ];
  }, [form.tagsInput]);

  const estimatedReadMinutes = useMemo(() => {
    const words = form.content.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }, [form.content]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleBumpVersion = () => {
    setForm((prev) => ({
      ...prev,
      version: bumpMinorVersion(prev.version),
    }));
    if (errors.version) {
      setErrors((prev) => ({ ...prev, version: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const title = form.title.trim();
    const author = form.author.trim();
    const version = form.version.trim();
    const summary = form.summary.trim();
    const content = form.content.trim();

    if (!title) {
      nextErrors.title = 'Title is required.';
    } else if (title.length < 5) {
      nextErrors.title = 'Title must be at least 5 characters long.';
    }

    if (!author) {
      nextErrors.author = 'Author name is required.';
    }

    if (!version) {
      nextErrors.version = 'Version is required (e.g., v1.0).';
    }

    if (!summary) {
      nextErrors.summary = 'Executive summary is required.';
    } else if (summary.length > 300) {
      nextErrors.summary = 'Executive summary cannot exceed 300 characters.';
    }

    if (!content) {
      nextErrors.content = 'Markdown content is required.';
    } else if (content.length < 20) {
      nextErrors.content = 'Content must be at least 20 characters long.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      category: form.category,
      version: form.version.trim(),
      status: form.status,
      author: form.author.trim(),
      summary: form.summary.trim(),
      tags: parsedTags,
      content: form.content,
    };

    await onSave(payload);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="modal-panel modal-panel-lg">
        <div className="modal-header">
          <div>
            <h2 id="editor-modal-title" className="modal-title">
              {isEditing ? 'Edit Technical Publication' : 'Create New Publication'}
            </h2>
            <p className="modal-subtitle">
              {isEditing
                ? 'Update metadata, bump semantic version, or revise Markdown documentation.'
                : 'Publish a technical whitepaper, architecture RFC, or API reference guide.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close editor"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="editor-form" noValidate>
          <div className="modal-body">
            {serverError && (
              <div className="alert-banner alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{serverError}</span>
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="doc-title" className="form-label">
                  Publication Title <span className="required-mark">*</span>
                </label>
                <input
                  id="doc-title"
                  type="text"
                  className={`form-input ${errors.title ? 'input-error' : ''}`}
                  placeholder="e.g., Zero-Trust Service Mesh Architecture"
                  value={form.title}
                  onChange={handleChange('title')}
                  disabled={isSubmitting}
                />
                {errors.title && <p className="field-error">{errors.title}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="doc-author" className="form-label">
                  Author / Team <span className="required-mark">*</span>
                </label>
                <input
                  id="doc-author"
                  type="text"
                  className={`form-input ${errors.author ? 'input-error' : ''}`}
                  placeholder="e.g., Platform Architecture Team"
                  value={form.author}
                  onChange={handleChange('author')}
                  disabled={isSubmitting}
                />
                {errors.author && <p className="field-error">{errors.author}</p>}
              </div>
            </div>

            <div className="form-grid-3">
              <div className="form-group">
                <label htmlFor="doc-category" className="form-label">
                  Category
                </label>
                <select
                  id="doc-category"
                  className="form-select"
                  value={form.category}
                  onChange={handleChange('category')}
                  disabled={isSubmitting}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="doc-status" className="form-label">
                  Publication Status
                </label>
                <select
                  id="doc-status"
                  className="form-select"
                  value={form.status}
                  onChange={handleChange('status')}
                  disabled={isSubmitting}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="doc-version" className="form-label">
                  Version <span className="required-mark">*</span>
                </label>
                <div className="version-input-group">
                  <input
                    id="doc-version"
                    type="text"
                    className={`form-input mono-input ${errors.version ? 'input-error' : ''}`}
                    placeholder="v1.0"
                    value={form.version}
                    onChange={handleChange('version')}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-bump"
                    onClick={handleBumpVersion}
                    disabled={isSubmitting}
                    title="Increment minor version (e.g., v1.0 -> v1.1)"
                  >
                    <ArrowUpRight size={15} />
                    <span>Bump Version</span>
                  </button>
                </div>
                {errors.version && <p className="field-error">{errors.version}</p>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="doc-tags" className="form-label">
                Tags <span className="label-hint">(comma-separated)</span>
              </label>
              <input
                id="doc-tags"
                type="text"
                className="form-input"
                placeholder="e.g., kubernetes, oauth2, gateway, rest-api"
                value={form.tagsInput}
                onChange={handleChange('tagsInput')}
                disabled={isSubmitting}
              />
              {parsedTags.length > 0 && (
                <div className="tag-preview-row">
                  {parsedTags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <div className="label-between">
                <label htmlFor="doc-summary" className="form-label">
                  Executive Summary <span className="required-mark">*</span>
                </label>
                <span
                  className={`char-counter ${
                    form.summary.trim().length > 300 ? 'counter-over' : ''
                  }`}
                >
                  {form.summary.length}/300
                </span>
              </div>
              <textarea
                id="doc-summary"
                rows={2}
                maxLength={300}
                className={`form-textarea ${errors.summary ? 'input-error' : ''}`}
                placeholder="Concise overview of scope, architectural decisions, or API capabilities (max 300 characters)."
                value={form.summary}
                onChange={handleChange('summary')}
                disabled={isSubmitting}
              />
              {errors.summary && <p className="field-error">{errors.summary}</p>}
            </div>

            <div className="form-group">
              <div className="label-between editor-toolbar">
                <div>
                  <label htmlFor="doc-content" className="form-label">
                    Markdown Content <span className="required-mark">*</span>
                  </label>
                  <span className="editor-meta-hint">
                    ~{estimatedReadMinutes} min read
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsPreview((prev) => !prev)}
                >
                  {isPreview ? (
                    <>
                      <Code2 size={15} />
                      <span>Edit Markdown</span>
                    </>
                  ) : (
                    <>
                      <Eye size={15} />
                      <span>Live Preview</span>
                    </>
                  )}
                </button>
              </div>

              {isPreview ? (
                <div className="markdown-preview-box markdown-body">
                  {form.content.trim() ? (
                    <ReactMarkdown>{form.content}</ReactMarkdown>
                  ) : (
                    <p className="preview-empty">
                      Nothing to preview yet. Switch back to Edit Markdown to write content.
                    </p>
                  )}
                </div>
              ) : (
                <textarea
                  id="doc-content"
                  rows={11}
                  className={`form-textarea mono-textarea ${
                    errors.content ? 'input-error' : ''
                  }`}
                  placeholder={`# Overview\n\nDescribe the system architecture, endpoints, or security model in Markdown...\n\n\`\`\`http\nGET /api/v1/tokens\nAuthorization: Bearer <token>\n\`\`\``}
                  value={form.content}
                  onChange={handleChange('content')}
                  disabled={isSubmitting}
                />
              )}
              {errors.content && <p className="field-error">{errors.content}</p>}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              <Save size={16} />
              <span>
                {isSubmitting
                  ? 'Saving...'
                  : isEditing
                  ? 'Save Changes'
                  : 'Publish Document'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
