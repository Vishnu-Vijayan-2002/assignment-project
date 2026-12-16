const mongoose = require('mongoose');
const Document = require('../models/Document');

const ALLOWED_FIELDS = [
  'title',
  'category',
  'version',
  'status',
  'author',
  'summary',
  'content',
  'tags',
];

const normalizeTags = (tags) => {
  if (Array.isArray(tags)) {
    return tags.map((tag) => String(tag).trim()).filter(Boolean);
  }
  if (typeof tags === 'string') {
    return tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
};

const handleDocumentError = (res, error, fallbackMessage) => {
  if (error?.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'A publication with this title already exists. Please use a unique title.',
    });
  }

  if (error?.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: errors.join('. '),
      errors,
    });
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value provided for ${error.path || 'field'}.`,
    });
  }

  console.error(fallbackMessage, error);
  return res.status(500).json({
    success: false,
    message: fallbackMessage || 'An unexpected server error occurred.',
  });
};

/**
 * GET /api/docs
 * List documents with optional category, status, and keyword search filters.
 */
const getDocuments = async (req, res) => {
  try {
    const { category, status, search } = req.query;
    const filter = {};

    if (category && category.trim() && category.trim() !== 'All') {
      filter.category = category.trim();
    }

    if (status && status.trim() && status.trim() !== 'All') {
      filter.status = status.trim();
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { summary: regex },
        { author: regex },
        { tags: regex },
      ];
    }

    const documents = await Document.find(filter).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    return handleDocumentError(res, error, 'Failed to fetch publications.');
  }
};

/**
 * GET /api/docs/:id
 * Fetch a single document by MongoDB ObjectId.
 */
const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Publication not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    return handleDocumentError(res, error, 'Failed to retrieve publication.');
  }
};

/**
 * POST /api/docs
 * Create a new publication.
 */
const createDocument = async (req, res) => {
  try {
    const payload = {};

    for (const field of ALLOWED_FIELDS) {
      if (req.body[field] !== undefined) {
        payload[field] = field === 'tags' ? normalizeTags(req.body[field]) : req.body[field];
      }
    }

    const document = new Document(payload);
    const savedDocument = await document.save();

    return res.status(201).json({
      success: true,
      data: savedDocument,
    });
  } catch (error) {
    return handleDocumentError(res, error, 'Failed to create publication.');
  }
};

/**
 * PUT /api/docs/:id
 * Update an existing publication via doc.save() so pre-save hooks recalculate slug & readTimeMinutes.
 */
const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Publication not found.',
      });
    }

    for (const field of ALLOWED_FIELDS) {
      if (req.body[field] !== undefined) {
        document[field] = field === 'tags' ? normalizeTags(req.body[field]) : req.body[field];
      }
    }

    const updatedDocument = await document.save();

    return res.status(200).json({
      success: true,
      data: updatedDocument,
    });
  } catch (error) {
    return handleDocumentError(res, error, 'Failed to update publication.');
  }
};

/**
 * DELETE /api/docs/:id
 * Delete a publication by ID.
 */
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const deletedDocument = await Document.findByIdAndDelete(id);

    if (!deletedDocument) {
      return res.status(404).json({
        success: false,
        message: 'Publication not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Publication deleted successfully.',
      data: { _id: deletedDocument._id },
    });
  } catch (error) {
    return handleDocumentError(res, error, 'Failed to delete publication.');
  }
};

module.exports = {
  getDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
};

