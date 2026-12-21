
import mongoose, { Document, Schema, Types } from "mongoose";

export const USER_ROLES = [
  "SUPER_ADMIN",
  "LANDLORD",
  "AGENT",
  "USER",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = [
  "ACTIVE",
  "PENDING",
  "UNDER_REVIEW",
  "REJECTED",
  "SUSPENDED",
] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export interface UserDocument extends Document {
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  status: AccountStatus;
  emailVerifiedAt?: Date;
  lastLoginAt?: Date;
  publicSlug?: string;
  application?: {
    propertyOwnership?: string;
    state?: string;
    lga?: string;
    town?: string;
    residentialAddress?: string;
    agencyName?: string;
    businessAddress?: string;
    businessPhone?: string;
    businessEmail?: string;
    agencyRegistration?: string;
    professionalAssociation?: string;
    operatingLocation?: string;
    yearsOfExperience?: number;
    specialization?: string;
    languages?: string[];
    biography?: string;
    idType?: string;
    ownershipType?: string;
    ownerFullName?: string;
    ownerContact?: string;
    companyName?: string;
    companyRegistration?: string;
    position?: string;
    otherExplanation?: string;
    initialProperty?: {
      title: string;
      address: string;
      town: string;
      lga?: string;
      type?: string;
      bedrooms?: number;
      bathrooms?: number;
      declarationAccepted: boolean;
    };
    declarations?: {
      items: string[];
      policyVersion: string;
      acceptedAt: Date;
    };
    submittedAt?: Date;
    reviewedAt?: Date;
    reviewedBy?: Types.ObjectId;
    rejectionReason?: string;
    reviewNotes?: string;
    informationRequested?: string;
    informationRequestedAt?: Date;
  };
  notificationPreferences?: {
    emailEnabled?: boolean;
    accountUpdates?: boolean;
    verificationUpdates?: boolean;
    securityAlerts?: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: USER_ROLES,
      default: "USER",
      required: true,
    },

    status: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: "ACTIVE",
      required: true,
    },

    emailVerifiedAt: {
      type: Date,
    },

    lastLoginAt: {
      type: Date,
    },

    // Public-facing profile slug for agent directory pages.
    publicSlug: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },

    application: {
      propertyOwnership: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      state: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      lga: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      town: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      residentialAddress: {
        type: String,
        trim: true,
        maxlength: 300,
      },
      agencyName: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      businessAddress: {
        type: String,
        trim: true,
        maxlength: 300,
      },
      businessPhone: {
        type: String,
        trim: true,
        maxlength: 20,
      },
      businessEmail: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 254,
      },
      agencyRegistration: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      professionalAssociation: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      operatingLocation: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      yearsOfExperience: {
        type: Number,
        min: 0,
        max: 80,
      },
      specialization: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      languages: {
        type: [String],
        default: undefined,
      },
      biography: {
        type: String,
        trim: true,
        maxlength: 3000,
      },
      idType: {
        type: String,
        trim: true,
        maxlength: 50,
      },
      ownershipType: {
        type: String,
        enum: ["OWNER", "PROPERTY_MANAGER", "COMPANY_REPRESENTATIVE", "OTHER"],
      },
      ownerFullName: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      ownerContact: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      companyName: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      companyRegistration: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      position: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      otherExplanation: {
        type: String,
        trim: true,
        maxlength: 1000,
      },
      initialProperty: {
        title: {
          type: String,
          trim: true,
          maxlength: 150,
        },
        address: {
          type: String,
          trim: true,
          maxlength: 300,
        },
        town: {
          type: String,
          trim: true,
          maxlength: 100,
        },
        lga: {
          type: String,
          trim: true,
          maxlength: 100,
        },
        type: {
          type: String,
          trim: true,
          maxlength: 50,
        },
        bedrooms: {
          type: Number,
          min: 0,
          max: 30,
        },
        bathrooms: {
          type: Number,
          min: 0,
          max: 30,
        },
        declarationAccepted: {
          type: Boolean,
          default: false,
        },
      },
      declarations: {
        items: {
          type: [String],
          default: [],
        },
        policyVersion: {
          type: String,
          trim: true,
          maxlength: 20,
        },
        acceptedAt: {
          type: Date,
        },
      },
      submittedAt: {
        type: Date,
      },
      reviewedAt: {
        type: Date,
      },
      reviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      rejectionReason: {
        type: String,
        trim: true,
        maxlength: 1000,
      },
      reviewNotes: {
        type: String,
        trim: true,
        maxlength: 3000,
      },
      informationRequested: {
        type: String,
        trim: true,
        maxlength: 2000,
      },
      informationRequestedAt: {
        type: Date,
      },
    },
    notificationPreferences: {
      emailEnabled: {
        type: Boolean,
        default: true,
      },
      accountUpdates: {
        type: Boolean,
        default: true,
      },
      verificationUpdates: {
        type: Boolean,
        default: true,
      },
      securityAlerts: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
  }
);


userSchema.index({ publicSlug: 1 }, { unique: true, sparse: true });

const User = mongoose.model<UserDocument>("User", userSchema);

export default User;
