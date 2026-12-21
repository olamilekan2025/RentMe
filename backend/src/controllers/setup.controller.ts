// import type { Request, Response } from "express";
// import mongoose from "mongoose";
// import bcrypt from "bcryptjs";
// import { timingSafeEqual } from "crypto";
// import { z } from "zod";

// import User from "../models/user.model";

// const setupSchema = z.object({
//   fullName: z.string().trim().min(2).max(100),
//   email: z.string().trim().email().max(254),
//   password: z.string().min(12).max(128),
// });

// function isValidSetupKey(providedKey: string, actualKey: string): boolean {
//   const provided = Buffer.from(providedKey);
//   const actual = Buffer.from(actualKey);

//   return (
//     provided.length === actual.length &&
//     timingSafeEqual(provided, actual)
//   );
// }

// export async function createSuperAdmin(
//   req: Request,
//   res: Response
// ): Promise<void> {
//   // This bootstrap endpoint must never be available in production.
//   if (process.env.NODE_ENV === "production") {
//     res.sendStatus(404);
//     return;
//   }

//   const setupKey = process.env.SUPER_ADMIN_SETUP_KEY;

//   if (!setupKey) {
//     res.status(503).json({
//       success: false,
//       message: "Super Admin setup is not configured.",
//     });
//     return;
//   }

//   const providedKey = req.get("x-super-admin-setup-key") || "";

//   if (!isValidSetupKey(providedKey, setupKey)) {
//     res.status(401).json({
//       success: false,
//       message: "Invalid setup key.",
//     });
//     return;
//   }

//   const validation = setupSchema.safeParse(req.body);

//   if (!validation.success) {
//     res.status(400).json({
//       success: false,
//       message: "Please provide a valid name, email and password of at least 12 characters.",
//     });
//     return;
//   }

//   const fullName = validation.data.fullName;
//   const email = validation.data.email.toLowerCase();
//   const password = validation.data.password;

//   let lockAcquired = false;

//   // MongoDB's unique _id prevents two simultaneous bootstrap requests.
//  const setupLocks = mongoose.connection.collection<{ _id: string; createdAt: Date }>(
//   "system_setup_locks"
// );

//   try {
//     const existingAdmin = await User.exists({ role: "SUPER_ADMIN" });

//     if (existingAdmin) {
//       res.status(409).json({
//         success: false,
//         message: "A Super Admin account already exists.",
//       });
//       return;
//     }

//     const existingUser = await User.exists({ email });

//     if (existingUser) {
//       res.status(409).json({
//         success: false,
//         message: "An account with this email already exists.",
//       });
//       return;
//     }

//     try {
//       await setupLocks.insertOne({
//         _id: "super-admin-bootstrap",
//         createdAt: new Date(),
//       });

//       lockAcquired = true;
//     } catch (error) {
//       res.status(409).json({
//         success: false,
//         message: "Super Admin setup has already been attempted or is in progress.",
//       });
//       return;
//     }

//     // Check again after acquiring the lock.
//     const adminAfterLock = await User.exists({ role: "SUPER_ADMIN" });

//     if (adminAfterLock) {
//       await setupLocks.deleteOne({ _id: "super-admin-bootstrap" });
//       lockAcquired = false;

//       res.status(409).json({
//         success: false,
//         message: "A Super Admin account already exists.",
//       });
//       return;
//     }

//     const passwordHash = await bcrypt.hash(password, 12);

//     const admin = await User.create({
//       fullName,
//       email,
//       passwordHash,
//       role: "SUPER_ADMIN",
//       status: "ACTIVE",
//       emailVerifiedAt: new Date(),
//     });

//     res.status(201).json({
//       success: true,
//       message: "Super Admin account created successfully.",
//       user: {
//         id: admin._id,
//         fullName: admin.fullName,
//         email: admin.email,
//         role: admin.role,
//         status: admin.status,
//       },
//     });
//   } catch (error) {
//     console.error("Super Admin setup error:", error);

//     // Release the lock if account creation failed.
//     if (lockAcquired) {
//       await setupLocks.deleteOne({ _id: "super-admin-bootstrap" }).catch(() => {
//         console.error("Could not release Super Admin setup lock.");
//       });
//     }

//     res.status(500).json({
//       success: false,
//       message: "Could not create the Super Admin account.",
//     });
//   }
// }