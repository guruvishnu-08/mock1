import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { compareCalendarDates, isValidCalendarDate, type CalendarDate } from '@expirea/shared';

const userDocumentSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    documentTypeId: {
      type: Schema.Types.ObjectId,
      ref: 'DocumentType',
      required: true,
    },
    nickname: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    issueDate: {
      type: String,
      required: true,
      validate: {
        validator: (value: string) => isValidCalendarDate(value),
        message: 'issueDate must be a valid YYYY-MM-DD calendar date',
      },
    },
    expiryDate: {
      type: String,
      required: true,
      validate: {
        validator: (value: string) => isValidCalendarDate(value),
        message: 'expiryDate must be a valid YYYY-MM-DD calendar date',
      },
    },
  },
  { timestamps: true },
);

userDocumentSchema.pre('validate', function checkDateOrder(next) {
  if (isValidCalendarDate(this.issueDate) && isValidCalendarDate(this.expiryDate)) {
    if (compareCalendarDates(this.expiryDate as CalendarDate, this.issueDate as CalendarDate) <= 0) {
      this.invalidate('expiryDate', 'expiryDate must be after issueDate');
    }
  }
  next();
});

userDocumentSchema.index({ userId: 1, expiryDate: 1 });
userDocumentSchema.index({ userId: 1, documentTypeId: 1 });

export type UserDocumentDoc = InferSchemaType<typeof userDocumentSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const UserDocumentModel =
  mongoose.models.UserDocument ?? mongoose.model('UserDocument', userDocumentSchema);
