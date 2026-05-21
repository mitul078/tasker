const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title must be ≤ 200 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Description must be ≤ 500 characters'],
    },
    completed: {
      type: Boolean,
      default: false,
      index: true,
    },
    date: {
      type: String,   // YYYY-MM-DD (local date string)
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
  },
  { timestamps: true }
);

taskSchema.index({ date: 1, createdAt: 1 });
taskSchema.index({ date: 1, completed: 1 });

module.exports = mongoose.model('Task', taskSchema);
