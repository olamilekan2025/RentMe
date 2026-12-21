
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";

import User from "../models/user.model";
import Property from "../models/property.model";

const DEMO_LANDLORD_EMAIL = "demo-landlord@rentmeosun.local";
const DEMO_LANDLORD_NAME = "RentMe Osun Demo Landlord";

const sampleProperties = [
  {
    slug: "modern-two-bedroom-flat-osogbo",
    title: "Modern Two Bedroom Flat",
    description:
      "A modern two-bedroom flat in Osogbo with a spacious living room, fitted kitchen, water supply and good road access.",
    town: "Osogbo",
    address: "Osogbo, Osun State",
    type: "Flat",
    bedrooms: 2,
    bathrooms: 2,
    price: 850000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1400&q=85",
    ],
    features: [
      "Spacious living room",
      "Fitted kitchen",
      "Water supply",
      "Good road access",
      "Secure environment",
    ],
    isFeatured: true,
  },
  {
    slug: "comfortable-mini-flat-ile-ife",
    title: "Comfortable Mini Flat",
    description:
      "A comfortable mini flat in Ile-Ife with a bedroom, living area, kitchen and accessible location.",
    town: "Ile-Ife",
    address: "Ile-Ife, Osun State",
    type: "Mini Flat",
    bedrooms: 1,
    bathrooms: 1,
    price: 450000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1400&q=85",
    ],
    features: [
      "Bedroom",
      "Living area",
      "Kitchen",
      "Water supply",
      "Accessible location",
    ],
    isFeatured: true,
  },
  {
    slug: "spacious-three-bedroom-apartment-ilesa",
    title: "Spacious Three Bedroom Apartment",
    description:
      "A spacious three-bedroom apartment in Ilesa with a large living room, parking space and water supply.",
    town: "Ilesa",
    address: "Ilesa, Osun State",
    type: "Flat",
    bedrooms: 3,
    bathrooms: 3,
    price: 1200000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1400&q=85",
    ],
    features: [
      "Three bedrooms",
      "Spacious living room",
      "Kitchen",
      "Parking space",
      "Water supply",
    ],
    isFeatured: false,
  },
  {
    slug: "neat-two-bedroom-apartment-ede",
    title: "Neat Two Bedroom Apartment",
    description:
      "A neat two-bedroom apartment in Ede with a comfortable living room, kitchen and accessible road.",
    town: "Ede",
    address: "Ede, Osun State",
    type: "Flat",
    bedrooms: 2,
    bathrooms: 2,
    price: 650000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1400&q=85",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1400&q=85",
    ],
    features: [
      "Two bedrooms",
      "Living room",
      "Kitchen",
      "Water supply",
      "Accessible road",
    ],
    isFeatured: false,
  },
  {
    slug: "family-duplex-iwo",
    title: "Family Duplex",
    description:
      "A spacious family duplex in Iwo with four bedrooms, multiple bathrooms, a spacious living area and parking.",
    town: "Iwo",
    address: "Iwo, Osun State",
    type: "Duplex",
    bedrooms: 4,
    bathrooms: 4,
    price: 1800000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1400&q=85",
    ],
    features: [
      "Four bedrooms",
      "Multiple bathrooms",
      "Spacious living area",
      "Kitchen",
      "Parking space",
    ],
    isFeatured: true,
  },
  {
    slug: "affordable-self-contain-ikirun",
    title: "Affordable Self Contain",
    description:
      "An affordable self-contained apartment in Ikirun with a private room, bathroom, kitchen area and water supply.",
    town: "Ikirun",
    address: "Ikirun, Osun State",
    type: "Self Contain",
    bedrooms: 1,
    bathrooms: 1,
    price: 300000,
    rentPeriod: "year",
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1400&q=85",
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1400&q=85",
    ],
    features: [
      "Private room",
      "Bathroom",
      "Kitchen area",
      "Water supply",
    ],
    isFeatured: false,
  },
];

async function seedDemoProperties(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled in production.");
  }

  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing from your backend .env file.");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB.");

  try {
    let demoLandlord = await User.findOne({
      email: DEMO_LANDLORD_EMAIL,
    });

    if (demoLandlord) {
      if (
        demoLandlord.role !== "LANDLORD" ||
        demoLandlord.fullName !== DEMO_LANDLORD_NAME ||
        demoLandlord.status !== "ACTIVE"
      ) {
        throw new Error(
          "The reserved demo landlord email belongs to an unexpected account. No account changes were made."
        );
      }

      console.log("Existing demo landlord account found.");
    } else {
      const randomPassword = randomBytes(32).toString("hex");
      const passwordHash = await hash(randomPassword, 12);

      demoLandlord = await User.create({
        fullName: DEMO_LANDLORD_NAME,
        email: DEMO_LANDLORD_EMAIL,
        passwordHash,
        role: "LANDLORD",
        status: "ACTIVE",
      });

      console.log("Development demo landlord account created.");
    }

    // Refuse to overwrite sample slugs owned by another account.
    for (const property of sampleProperties) {
      const existingProperty = await Property.findOne({
        slug: property.slug,
      });

      if (
        existingProperty &&
        existingProperty.owner.toString() !== demoLandlord._id.toString()
      ) {
        throw new Error(
          `Property slug "${property.slug}" already belongs to another account.`
        );
      }
    }

    for (const property of sampleProperties) {
      await Property.findOneAndUpdate(
        { slug: property.slug },
        {
          $set: {
            ...property,
            owner: demoLandlord._id,
            isSample: true,
            status: "AVAILABLE",
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      console.log(`Seeded: ${property.title}`);
    }

    console.log("------------------------------------");
    console.log("Demo property seeding completed.");
    console.log(`Properties processed: ${sampleProperties.length}`);
    console.log("Existing user accounts were not modified.");
    console.log("------------------------------------");
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

seedDemoProperties().catch((error: unknown) => {
  console.error("Demo seeding failed:", error);
  process.exitCode = 1;
});
