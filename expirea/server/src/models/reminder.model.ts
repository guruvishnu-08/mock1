import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { isValidCalendarDate } from '@expirea/shared';

const reminderSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userDocumentId: {
      type: Schema.Types.ObjectId,
      ref: 'UserDocument',
      required: true,
    },
    offsetDays: {
      type: Number,
      required: true,
      min: 0,
      max: 365,
    },
    expiryDate: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => isValidCalendarDate(v),
        message: 'expiryDate must be YYYY-MM-DD',
      },
    },
    triggerDate: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => isValidCalendarDate(v),
        message: 'triggerDate must be YYYY-MM-DD',
      },
    },
    dismissed: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  { timestamps: true },
);

// Prevent duplicate reminders for the same user document, offset, and expiry date.
reminderSchema.index(
  { userId: 1, userDocumentId: 1, offsetDays: 1, expiryDate: 1 },
  { unique: true },
);
reminderSchema.index({ userId: 1, dismissed: 1, triggerDate: 1 });

export type ReminderDoc = InferSchemaType<typeof reminderSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ReminderModel = mongoose.models.Reminder ?? mongoose.model('Reminder', reminderSchema);
