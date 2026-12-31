import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const outdatedReportSchema = new Schema(
  {
    documentTypeId: {
      type: Schema.Types.ObjectId,
      ref: 'DocumentType',
      required: true,
      index: true,
    },
    reportedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['open', 'reviewed', 'resolved', 'dismissed'],
      default: 'open',
      required: true,
    },
  },
  { timestamps: true },
);

outdatedReportSchema.index({ status: 1, createdAt: -1 });

export type OutdatedReportDoc = InferSchemaType<typeof outdatedReportSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const OutdatedReportModel =
  mongoose.models.OutdatedReport ?? mongoose.model('OutdatedReport', outdatedReportSchema);
