import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { isValidCalendarDate } from '@expirea/shared';

const sourceSubSchema = new Schema(
  {
    sourceName: { type: String, required: true, trim: true, maxlength: 120 },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value: string) => {
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'https:' || parsed.protocol === 'http:';
          } catch {
            return false;
          }
        },
        message: 'sourceUrl must be a valid http or https URL',
      },
    },
  },
  { _id: false },
);

const stepSubSchema = new Schema(
  {
    order: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    detail: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { _id: false },
);

const feeSubSchema = new Schema(
  {
    amount: { type: Number, default: null, min: 0 },
    currency: { type: String, default: 'INR', trim: true, maxlength: 8 },
    notes: { type: String, default: '', trim: true, maxlength: 400 },
  },
  { _id: false },
);

const documentTypeSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    region: { type: String, required: true, trim: true, maxlength: 80 },
    authority: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, default: '', trim: true, maxlength: 600 },
    validityRule: { type: String, required: true, trim: true, maxlength: 600 },
    validityDays: { type: Number, default: null, min: 1 },
    renewalWindow: { type: String, required: true, trim: true, maxlength: 400 },
    steps: { type: [stepSubSchema], default: [] },
    requiredItems: { type: [String], default: [] },
    fee: {
      type: feeSubSchema,
      default: () => ({ amount: null, currency: 'INR', notes: '' }),
    },
    sources: { type: [sourceSubSchema], default: [] },
    lastVerified: {
      type: String,
      default: null,
      validate: {
        validator: (value: string | null) => value === null || isValidCalendarDate(value),
        message: 'lastVerified must be a valid YYYY-MM-DD calendar date or null',
      },
    },
    status: {
      type: String,
      enum: ['verified', 'unverified'],
      default: 'unverified',
      required: true,
    },
    archived: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  { timestamps: true },
);

documentTypeSchema.pre('validate', function enforceVerificationRule(next) {
  if (this.status === 'verified') {
    const hasSourceUrl = Array.isArray(this.sources) && this.sources.some((s) => Boolean(s?.sourceUrl));
    if (!hasSourceUrl) {
      this.invalidate('sources', 'A record cannot become verified without a sourceUrl.');
    }
    if (!this.lastVerified) {
      this.invalidate('lastVerified', 'A record cannot become verified without lastVerified.');
    }
  }
  next();
});

documentTypeSchema.index({ archived: 1, category: 1, region: 1 });
documentTypeSchema.index({ archived: 1, status: 1, lastVerified: 1 });
documentTypeSchema.index({ name: 'text', category: 'text', authority: 'text', summary: 'text' });

export type DocumentTypeDoc = InferSchemaType<typeof documentTypeSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const DocumentTypeModel =
  mongoose.models.DocumentType ?? mongoose.model('DocumentType', documentTypeSchema);
