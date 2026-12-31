import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { isValidCalendarDate } from '@expirea/shared';

const snapshotSourceSchema = new Schema(
  {
    sourceName: { type: String, required: true },
    sourceUrl: { type: String, required: true },
  },
  { _id: false },
);

const snapshotItemSchema = new Schema(
  {
    documentTypeId: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    region: { type: String, required: true },
    authority: { type: String, required: true },
    validityRule: { type: String, required: true },
    renewalWindow: { type: String, required: true },
    feeText: { type: String, default: '' },
    requiredItems: { type: [String], default: [] },
    status: { type: String, enum: ['verified', 'unverified'], required: true },
    lastVerified: {
      type: String,
      default: null,
      validate: {
        validator: (v: string | null) => v === null || isValidCalendarDate(v),
        message: 'lastVerified must be YYYY-MM-DD or null',
      },
    },
    sources: { type: [snapshotSourceSchema], default: [] },
  },
  { _id: false },
);

const comparisonSnapshotSchema = new Schema(
  {
    capturedAt: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => isValidCalendarDate(v),
        message: 'capturedAt must be YYYY-MM-DD',
      },
    },
    items: { type: [snapshotItemSchema], required: true },
  },
  { _id: false },
);

const recordSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['decision', 'learning'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    tags: {
      type: [String],
      default: [],
    },
    linkedDocumentTypeIds: {
      type: [Schema.Types.ObjectId],
      ref: 'DocumentType',
      default: [],
    },
    comparisonSnapshot: {
      type: comparisonSnapshotSchema,
      default: null,
      immutable: true,
    },
  },
  { timestamps: true },
);

recordSchema.index({ userId: 1, createdAt: -1 });
recordSchema.index({ userId: 1, type: 1 });
recordSchema.index({ userId: 1, tags: 1 });

export type RecordDoc = InferSchemaType<typeof recordSchema> & { _id: mongoose.Types.ObjectId };
export const RecordModel = mongoose.models.Record ?? mongoose.model('Record', recordSchema);
