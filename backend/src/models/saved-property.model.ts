
import mongoose, { Document, Schema } from "mongoose";

export interface SavedPropertyDocument extends Document {
  user: mongoose.Types.ObjectId;
  property: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const savedPropertySchema = new Schema<SavedPropertyDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// A user can save a particular property only once.
savedPropertySchema.index(
  {
    user: 1,
    property: 1,
  },
  {
    unique: true,
  }
);

// Efficiently retrieve a user's saved properties.
savedPropertySchema.index({
  user: 1,
  createdAt: -1,
});

const SavedProperty = mongoose.model<SavedPropertyDocument>(
  "SavedProperty",
  savedPropertySchema
);

export default SavedProperty;
