import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { DEFAULT_REMINDER_OFFSETS, DEFAULT_STATUS_THRESHOLDS } from '@expirea/shared';

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      required: true,
    },
    reminderOffsets: {
      type: [Number],
      default: () => [...DEFAULT_REMINDER_OFFSETS],
    },
    thresholds: {
      urgentMaxDays: {
        type: Number,
        default: DEFAULT_STATUS_THRESHOLDS.urgentMaxDays,
        min: 1,
        max: 180,
      },
      upcomingMaxDays: {
        type: Number,
        default: DEFAULT_STATUS_THRESHOLDS.upcomingMaxDays,
        min: 2,
        max: 365,
      },
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1 });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const UserModel = mongoose.models.User ?? mongoose.model('User', userSchema);
