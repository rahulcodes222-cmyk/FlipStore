import mongoose, { Schema, Model } from 'mongoose';

export type HomepageSectionKey = 'deals-of-day' | 'trending' | 'best-selling' | 'home-lifestyle';
export type HomepageSectionMode = 'manual' | 'auto' | 'hybrid';

export interface IHomepageDealOverride {
  productId: string;
  dealPrice?: number | null;
  badges?: string[];
}

export interface IHomepageSection {
  key: HomepageSectionKey;
  title: string;
  subtitle?: string;
  enabled: boolean;
  mode: HomepageSectionMode;
  limit: number;
  productIds: string[];
  viewAllHref?: string;
  timerEndsAt?: Date | string | null;
  dealOverrides?: IHomepageDealOverride[];
  updatedBy?: mongoose.Types.ObjectId | string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IHomepageSectionDocument extends IHomepageSection, mongoose.Document {
  _id: mongoose.Types.ObjectId;
}

const homepageSectionSchema = new Schema<IHomepageSectionDocument>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: ['deals-of-day', 'trending', 'best-selling', 'home-lifestyle'],
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, default: '', trim: true, maxlength: 240 },
    enabled: { type: Boolean, default: true },
    mode: { type: String, enum: ['manual', 'auto', 'hybrid'], default: 'manual' },
    limit: { type: Number, default: 5, min: 1, max: 20 },
    productIds: { type: [String], default: [] },
    viewAllHref: { type: String, default: '', trim: true, maxlength: 300 },
    timerEndsAt: { type: Date, default: null },
    dealOverrides: {
      type: [
        new Schema(
          {
            productId: { type: String, required: true, trim: true },
            dealPrice: { type: Number, default: null, min: 0 },
            badges: { type: [String], default: [] },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    updatedBy: { type: Schema.Types.ObjectId as any, ref: 'User', default: null },
  },
  { timestamps: true },
);

homepageSectionSchema.index({ key: 1 }, { unique: true });

const MODEL_NAME = 'HomepageSection';
if (process.env.NODE_ENV !== 'production' && mongoose.models[MODEL_NAME]) {
  mongoose.deleteModel(MODEL_NAME);
}

const HomepageSectionModel: Model<IHomepageSectionDocument> =
  (mongoose.models[MODEL_NAME] as Model<IHomepageSectionDocument>) ||
  mongoose.model<IHomepageSectionDocument>(MODEL_NAME, homepageSectionSchema);

export default HomepageSectionModel;
export { HomepageSectionModel };
