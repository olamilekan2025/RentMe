
import { Request, Response } from "express";
import mongoose from "mongoose";

import Property from "../models/property.model";
import PropertyReview, {
  PROPERTY_REVIEW_STATUSES,
} from "../models/property-review.model";
import Rental from "../models/rental.model";
import { notifyUserById } from "../services/notification.service";

const REVIEW_POPULATE = [
  {
    path: "property",
    select:
      "title slug town address type bedrooms bathrooms images status",
  },
  { path: "author", select: "fullName" },
  { path: "owner", select: "fullName role" },
];

function serializeReview(review: unknown) {
  const doc = (
    review as { toObject?: () => Record<string, unknown> }
  ).toObject
    ? (review as { toObject: () => Record<string, unknown> }).toObject()
    : (review as Record<string, unknown>);

  return {
    ...doc,
    id: String(doc._id),
    _id: undefined,
    __v: undefined,
  };
}

function validId(id: unknown): id is string {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

/**
 * USER: list the authenticated author's own property reviews.
 */
export async function getMyReviews(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authorId = res.locals.authUser.id;

    const reviews = await PropertyReview.find({ author: authorId })
      .populate(REVIEW_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        reviews: reviews.map((review) => serializeReview(review)),
      },
    });
  } catch (error) {
    console.error("Get my reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your reviews.",
    });
  }
}

/**
 * USER: submit a review for a property they genuinely rented.
 * Eligibility is verified entirely server-side:
 *  - the rental must belong to the authenticated tenant
 *  - the rental must be for the specified property
 *  - the tenancy must have started (startDate <= now)
 *  - the rental must not be terminated
 *  - one review per rental (unique index + pre-check)
 *  - the author can never be the property owner
 */
export async function createReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authorId = res.locals.authUser.id;
    const { propertyId, rentalId, rating, title, comment } =
      req.body ?? {};

    if (!validId(propertyId) || !validId(rentalId)) {
      res.status(400).json({
        success: false,
        message: "Invalid property or rental reference.",
      });
      return;
    }

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400).json({
        success: false,
        message: "Rating must be a whole number between 1 and 5.",
      });
      return;
    }

    const cleanTitle =
      typeof title === "string" ? title.trim() : "";
    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (cleanTitle.length > 120) {
      res.status(400).json({
        success: false,
        message: "Review title must be 120 characters or fewer.",
      });
      return;
    }

    if (cleanComment.length < 10 || cleanComment.length > 2000) {
      res.status(400).json({
        success: false,
        message:
          "Your review must be between 10 and 2000 characters.",
      });
      return;
    }

    // Rental must belong to this tenant, for this property, active,
    // started, and not terminated.
    const rental = await Rental.findOne({
      _id: rentalId,
      tenant: authorId,
      property: propertyId,
      status: "ACTIVE",
    }).select("tenant property owner startDate endDate status");

    if (!rental) {
      res.status(404).json({
        success: false,
        message:
          "No eligible rental found for this property. You can only review properties you are currently renting.",
      });
      return;
    }

    if (new Date(rental.startDate).getTime() > Date.now()) {
      res.status(400).json({
        success: false,
        message:
          "Your tenancy for this property has not started yet, so it cannot be reviewed.",
      });
      return;
    }

    const property = await Property.findById(propertyId).select(
      "owner isSample"
    );

    if (!property) {
      res.status(404).json({
        success: false,
        message: "Property not found.",
      });
      return;
    }

    if (String(property.owner) === authorId) {
      res.status(403).json({
        success: false,
        message: "You cannot review your own property.",
      });
      return;
    }

    const existing = await PropertyReview.findOne({
      rental: rental._id,
    }).select("_id");

    if (existing) {
      res.status(409).json({
        success: false,
        message: "You have already reviewed this rental.",
      });
      return;
    }

    let review;
    try {
      review = await PropertyReview.create({
        author: authorId,
        property: propertyId,
        rental: rental._id,
        owner: property.owner,
        rating,
        title: cleanTitle || undefined,
        comment: cleanComment,
        status: "PENDING",
      });
    } catch (error) {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        res.status(409).json({
          success: false,
          message: "You have already reviewed this rental.",
        });
        return;
      }
      throw error;
    }

    const populated = await PropertyReview.findById(review._id)
      .populate(REVIEW_POPULATE)
      .lean();

    res.status(201).json({
      success: true,
      message:
        "Your review has been submitted and is pending moderation.",
      data: {
        review: populated ? serializeReview(populated) : null,
      },
    });
  } catch (error) {
    console.error("Create property review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit your review. Please try again.",
    });
  }
}

/**
 * USER (author) / property owner / SUPER_ADMIN: view a single review.
 */
export async function getReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const { id } = req.params;

    if (!validId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    const review = await PropertyReview.findById(id).populate(
      REVIEW_POPULATE
    );

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    const isAuthor = String(review.author) === authUser.id;
    const isOwner = String(review.owner) === authUser.id;
    const isAdmin = authUser.role === "SUPER_ADMIN";

    if (!isAuthor && !isOwner && !isAdmin) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        review: serializeReview(review),
      },
    });
  } catch (error) {
    console.error("Get property review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve this review.",
    });
  }
}

/**
 * LANDLORD / AGENT: list PUBLISHED+PENDING reviews on their properties.
 */
export async function getReceivedReviews(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;

    const filter =
      authUser.role === "SUPER_ADMIN"
        ? {}
        : { owner: authUser.id };

    const reviews = await PropertyReview.find(filter)
      .populate(REVIEW_POPULATE)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      data: {
        reviews: reviews.map((review) => serializeReview(review)),
      },
    });
  } catch (error) {
    console.error("Get received reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve property reviews.",
    });
  }
}

/**
 * USER author: edit their own review while it is still PENDING.
 */
export async function updateReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authorId = res.locals.authUser.id;
    const { id } = req.params;
    const { rating, title, comment } = req.body ?? {};

    if (!validId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400).json({
        success: false,
        message: "Rating must be a whole number between 1 and 5.",
      });
      return;
    }

    const cleanTitle =
      typeof title === "string" ? title.trim() : "";
    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (cleanTitle.length > 120 || cleanComment.length < 10 || cleanComment.length > 2000) {
      res.status(400).json({
        success: false,
        message:
          "Please check the title (max 120 characters) and comment (10–2000 characters).",
      });
      return;
    }

    const review = await PropertyReview.findOne({
      _id: id,
      author: authorId,
    });

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    if (review.status !== "PENDING") {
      res.status(409).json({
        success: false,
        message:
          "Only pending reviews can be edited. Published or moderated reviews are final.",
      });
      return;
    }

    review.rating = rating;
    review.title = cleanTitle || undefined;
    review.comment = cleanComment;
    await review.save();

    const populated = await PropertyReview.findById(review._id)
      .populate(REVIEW_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Your review has been updated.",
      data: {
        review: populated ? serializeReview(populated) : null,
      },
    });
  } catch (error) {
    console.error("Update property review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update your review. Please try again.",
    });
  }
}

/**
 * USER author: delete their own review.
 */
export async function deleteReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authorId = res.locals.authUser.id;
    const { id } = req.params;

    if (!validId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    const result = await PropertyReview.findOneAndDelete({
      _id: id,
      author: authorId,
    });

    if (!result) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Your review has been deleted.",
    });
  } catch (error) {
    console.error("Delete property review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete your review. Please try again.",
    });
  }
}

/**
 * Property owner / SUPER_ADMIN: respond to a review on their property.
 */
export async function respondToReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const authUser = res.locals.authUser;
    const { id } = req.params;
    const { text } = req.body ?? {};

    if (!validId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    const cleanText = typeof text === "string" ? text.trim() : "";

    if (cleanText.length < 2 || cleanText.length > 2000) {
      res.status(400).json({
        success: false,
        message:
          "Response must be between 2 and 2000 characters.",
      });
      return;
    }

    const review = await PropertyReview.findById(id);

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    if (
      authUser.role !== "SUPER_ADMIN" &&
      String(review.owner) !== authUser.id
    ) {
      res.status(403).json({
        success: false,
        message:
          "You can only respond to reviews on your own properties.",
      });
      return;
    }

    review.ownerResponse = {
      text: cleanText,
      respondedBy: new mongoose.Types.ObjectId(authUser.id),
      respondedAt: new Date(),
    };
    await review.save();

    const populated = await PropertyReview.findById(review._id)
      .populate(REVIEW_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Your response has been published with the review.",
      data: {
        review: populated ? serializeReview(populated) : null,
      },
    });
  } catch (error) {
    console.error("Respond to review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to save your response. Please try again.",
    });
  }
}

/**
 * PUBLIC: paginated published reviews + aggregate stats for a property.
 * No authentication required. Only PUBLISHED reviews are ever returned;
 * pending/rejected/hidden reviews cannot be reached through this endpoint.
 */
export async function getPublicPropertyReviews(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { propertyId } = req.params;

    if (!validId(propertyId)) {
      res.status(400).json({
        success: false,
        message: "Invalid property ID.",
      });
      return;
    }

    const property = await Property.findById(propertyId).select(
      "_id isSample"
    );

    if (!property || property.isSample) {
      res.status(404).json({
        success: false,
        message: "Property not found.",
      });
      return;
    }

    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(String(req.query.limit ?? "10"), 10) || 10)
    );
    const skip = (page - 1) * limit;

    const [reviews, statsRows] = await Promise.all([
      PropertyReview.find({
        property: propertyId,
        status: "PUBLISHED",
      })
        .populate("author", "fullName")
        .populate("owner", "fullName role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PropertyReview.aggregate([
        { $match: { property: new mongoose.Types.ObjectId(propertyId), status: "PUBLISHED" } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            averageRating: { $avg: "$rating" },
            distribution: { $push: "$rating" },
          },
        },
      ]),
    ]);

    const statsRow = statsRows[0];
    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    for (const rating of statsRow?.distribution ?? []) {
      if (rating >= 1 && rating <= 5) distribution[rating] += 1;
    }

    const total = statsRow?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.status(200).json({
      success: true,
      data: {
        reviews: reviews.map((review) => {
          const doc = review as unknown as Record<string, unknown>;
          const author = doc.author as
            | { fullName?: string }
            | null
            | undefined;
          const owner = doc.owner as
            | { fullName?: string; role?: string }
            | null
            | undefined;
          const ownerResponse = doc.ownerResponse as
            | { text?: string; respondedAt?: Date }
            | undefined;

          return {
            id: String(doc._id),
            rating: doc.rating,
            title: doc.title,
            comment: doc.comment,
            createdAt: doc.createdAt,
            reviewerName: author?.fullName ?? "RentMe Osun user",
            ownerName: owner?.fullName,
            ownerRole: owner?.role,
            ownerResponse: ownerResponse?.text
              ? {
                  text: ownerResponse.text,
                  respondedAt: ownerResponse.respondedAt,
                }
              : null,
          };
        }),
        stats: {
          total,
          averageRating:
            total > 0
              ? Math.round((statsRow.averageRating ?? 0) * 10) / 10
              : null,
          distribution,
        },
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error("Get public property reviews error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load reviews for this property.",
    });
  }
}

/**
 * SUPER_ADMIN: moderate a review's visibility status.
 */
export async function moderateReview(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};

    if (!validId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    if (
      typeof status !== "string" ||
      !(PROPERTY_REVIEW_STATUSES as readonly string[]).includes(status)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid moderation status.",
      });
      return;
    }

    const review = await PropertyReview.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate(REVIEW_POPULATE);

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found.",
      });
      return;
    }

    // Notify the author when moderation changes visibility.
    const propertyTitle =
      (review.property as { title?: string } | null)?.title ??
      "the property";
    const authorRef = review.author as { _id?: unknown } | unknown;
    const authorId =
      authorRef && typeof authorRef === "object" && "_id" in authorRef
        ? String((authorRef as { _id: unknown })._id)
        : String(authorRef);
    if (status === "PUBLISHED" || status === "REJECTED" || status === "HIDDEN") {
      const outcome =
        status === "PUBLISHED"
          ? "published"
          : status === "REJECTED"
            ? "not approved"
            : "hidden";
      void notifyUserById(
        authorId,
        `Review ${outcome}`,
        `Your review of ${propertyTitle} was ${outcome} by our moderation team.`,
        "accountUpdates",
        {
          type: "REVIEW",
          link: "/dashboard/user/reviews",
          dedupeKey: `review:${review._id}:moderated:${status}`,
        }
      );
    }

    res.status(200).json({
      success: true,
      message: `Review marked as ${status}.`,
      data: {
        review: serializeReview(review),
      },
    });
  } catch (error) {
    console.error("Moderate review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to moderate this review. Please try again.",
    });
  }
}
