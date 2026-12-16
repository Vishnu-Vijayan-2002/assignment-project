const mongoose = require('mongoose');

const CATEGORIES = [
  'Architecture',
  'API Reference',
  'Cloud Infrastructure',
  'Release Notes',
  'Security',
];

const STATUSES = ['Draft', 'Published', 'Archived'];

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      unique: true,
      trim: true,
      minlength: [5, 'Title must be at least 5 characters long'],
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: '{VALUE} is not a supported category',
      },
      default: 'Architecture',
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      default: 'v1.0',
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: '{VALUE} is not a supported status',
      },
      default: 'Draft',
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },
    summary: {
      type: String,
      required: [true, 'Executive summary is required'],
      trim: true,
      maxlength: [300, 'Executive summary cannot exceed 300 characters'],
    },
    content: {
      type: String,
      required: [true, 'Markdown content is required'],
      minlength: [20, 'Content must be at least 20 characters long'],
    },
    tags: {
      type: [String],
      default: [],
    },
    readTimeMinutes: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Generates URL-friendly slug, normalizes tags, and calculates estimated reading time
 * before persisting a document.
 */
documentSchema.pre('save', function () {
  if (this.isModified('title') || !this.slug) {
    this.slug = String(this.title || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  if (this.isModified('content') || !this.readTimeMinutes) {
    const words = String(this.content || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    this.readTimeMinutes = Math.max(1, Math.ceil(words / 200));
  }

  if (this.isModified('tags') && Array.isArray(this.tags)) {
    this.tags = [...new Set(this.tags.map((tag) => String(tag).trim()).filter(Boolean))];
  }
});

module.exports = mongoose.model('Document', documentSchema);

