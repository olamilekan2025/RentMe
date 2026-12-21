import { randomBytes } from "crypto";
import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import { z } from "zod";

import Expense, {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_STATUSES,
  type ExpenseCategory,
  type ExpensePaymentMethod,
} from "../models/expense.model";
import Property from "../models/property.model";
import {
  createSignedDocumentUrl,
  deletePrivateDocument,
  storePrivateDocument,
} from "../services/document-storage.service";
import { isAllowedDocument } from "../utils/file-signature";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

const createSchema = z.object({
  propertyId: objectIdSchema,
  category: z.enum(EXPENSE_CATEGORIES as unknown as [string, ...string[]]),
  description: z.string().trim().min(3).max(1000),
  amount: z.number().positive().max(100_000_000),
  expenseDate: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      message: "Invalid expense date.",
    }),
  paymentMethod: z.enum(
    EXPENSE_PAYMENT_METHODS as unknown as [string, ...string[]]
  ),
});

const updateSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORIES as unknown as [string, ...string[]]),
    description: z.string().trim().min(3).max(1000),
    amount: z.number().positive().max(100_000_000),
    expenseDate: z
      .string()
      .trim()
      .refine((value) => !Number.isNaN(new Date(value).getTime()), {
        message: "Invalid expense date.",
      }),
    paymentMethod: z.enum(
      EXPENSE_PAYMENT_METHODS as unknown as [string, ...string[]]
    ),
    status: z.enum(EXPENSE_STATUSES as unknown as [string, ...string[]]),
    voidReason: z.string().trim().max(500).optional(),
  })
  .partial();

const listQuerySchema = z.object({
  propertyId: objectIdSchema.optional(),
  category: z.enum(EXPENSE_CATEGORIES as unknown as [string, ...string[]]).optional(),
  status: z.enum(EXPENSE_STATUSES as unknown as [string, ...string[]]).optional(),
  from: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(new Date(value).getTime()))
    .optional(),
  to: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(new Date(value).getTime()))
    .optional(),
});

const EXPENSE_POPULATE = [
  {
    path: "property",
    select: "title slug town address type images status",
  },
  { path: "recordedBy", select: "fullName role" },
];

function getAuthUser(res: Response) {
  return res.locals.authUser as
    | { id: string; role?: string }
    | undefined;
}

function generateReference(): string {
  return `EXP-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function serializeExpense(expense: unknown) {
  const doc = (
    expense as { toObject?: () => Record<string, unknown> }
  ).toObject
    ? (expense as { toObject: () => Record<string, unknown> }).toObject()
    : (expense as Record<string, unknown>);

  const { _id, __v, ...rest } = doc;
  return {
    ...rest,
    id: String(_id),
    receiptKey: undefined,
    receiptFormat: undefined,
    voidedBy: undefined,
  };
}

async function findOwnedExpense(
  expenseId: string,
  authUser: { id: string; role?: string }
) {
  const expense = await Expense.findById(expenseId);

  if (!expense) return null;
  if (authUser.role === "SUPER_ADMIN") return expense;
  if (expense.owner.toString() !== authUser.id) return null;

  return expense;
}

// GET /api/v1/expenses/managed
export async function listManagedExpenses(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listQuerySchema.safeParse(req.query);
    const authUser = getAuthUser(res);

    if (!query.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted filters.",
      });
      return;
    }

    const filter: Record<string, unknown> = {};
    if (authUser.role !== "SUPER_ADMIN") {
      filter.owner = new Types.ObjectId(authUser.id);
    }
    if (query.data.propertyId) {
      filter.property = new Types.ObjectId(query.data.propertyId);
    }
    if (query.data.category) filter.category = query.data.category;
    if (query.data.status) {
      filter.status = query.data.status;
    } else {
      filter.status = "ACTIVE";
    }
    if (query.data.from || query.data.to) {
      filter.expenseDate = {};
      if (query.data.from) {
        (filter.expenseDate as Record<string, Date>).$gte = new Date(
          query.data.from
        );
      }
      if (query.data.to) {
        const to = new Date(query.data.to);
        to.setHours(23, 59, 59, 999);
        (filter.expenseDate as Record<string, Date>).$lte = to;
      }
    }

    const expenses = await Expense.find(filter)
      .populate(EXPENSE_POPULATE)
      .sort({ expenseDate: -1, createdAt: -1 })
      .limit(500)
      .lean();

    res.status(200).json({
      success: true,
      message: "Expenses retrieved successfully.",
      data: {
        expenses: expenses.map((expense) => {
          const serialized = serializeExpense(expense) as Record<
            string,
            unknown
          >;
          return {
            ...serialized,
            hasReceipt: Boolean(
              (expense as { receiptKey?: string }).receiptKey
            ),
          };
        }),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/expenses/:expenseId
export async function getExpense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.expenseId);
    const authUser = getAuthUser(res);

    if (!idValidation.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Invalid expense identifier.",
      });
      return;
    }

    const expense = await findOwnedExpense(idValidation.data, authUser);

    if (!expense) {
      res.status(404).json({
        success: false,
        message: "Expense not found.",
      });
      return;
    }

    const populated = await Expense.findById(expense._id)
      .populate(EXPENSE_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Expense retrieved successfully.",
      data: { expense: serializeExpense(populated) },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/expenses
export async function createExpense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bodyValidation = createSchema.safeParse(req.body);
    const authUser = getAuthUser(res);

    if (!bodyValidation.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const { propertyId, ...input } = bodyValidation.data;

    const property = await Property.findById(propertyId).select("owner");

    if (!property) {
      res.status(404).json({
        success: false,
        message: "Property not found.",
      });
      return;
    }

    // Ownership is derived from the property record — never from the request.
    if (
      authUser.role !== "SUPER_ADMIN" &&
      property.owner.toString() !== authUser.id
    ) {
      res.status(403).json({
        success: false,
        message: "You can only record expenses for your own properties.",
      });
      return;
    }

    const expense = await Expense.create({
      reference: generateReference(),
      owner: property.owner,
      property: property._id,
      category: input.category as ExpenseCategory,
      description: input.description,
      amount: input.amount,
      expenseDate: new Date(input.expenseDate),
      paymentMethod: input.paymentMethod as ExpensePaymentMethod,
      recordedBy: new Types.ObjectId(authUser.id),
      status: "ACTIVE",
    });

    const populated = await Expense.findById(expense._id)
      .populate(EXPENSE_POPULATE)
      .lean();

    res.status(201).json({
      success: true,
      message: "Expense recorded successfully.",
      data: { expense: serializeExpense(populated) },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/v1/expenses/:expenseId
export async function updateExpense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.expenseId);
    const bodyValidation = updateSchema.safeParse(req.body);
    const authUser = getAuthUser(res);

    if (!idValidation.success || !bodyValidation.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Please check the submitted information.",
      });
      return;
    }

    const expense = await findOwnedExpense(idValidation.data, authUser);

    if (!expense) {
      res.status(404).json({
        success: false,
        message: "Expense not found.",
      });
      return;
    }

    const body = bodyValidation.data;
    const hasFieldEdits = [
      "category",
      "description",
      "amount",
      "expenseDate",
      "paymentMethod",
    ].some((key) => key in body);

    if (expense.status === "VOID" && hasFieldEdits) {
      res.status(400).json({
        success: false,
        message:
          "Voided expenses cannot be edited. Restore the expense first.",
      });
      return;
    }

    if ("category" in body) {
      expense.category = body.category as ExpenseCategory;
    }
    if ("description" in body) expense.description = body.description as string;
    if ("amount" in body) expense.amount = body.amount as number;
    if ("expenseDate" in body) {
      expense.expenseDate = new Date(body.expenseDate as string);
    }
    if ("paymentMethod" in body) {
      expense.paymentMethod = body.paymentMethod as ExpensePaymentMethod;
    }

    if ("status" in body) {
      const nextStatus = body.status;
      if (nextStatus === "VOID" && expense.status !== "VOID") {
        expense.status = "VOID";
        expense.voidedAt = new Date();
        expense.voidedBy = new Types.ObjectId(authUser.id);
        expense.voidReason = body.voidReason?.trim() || undefined;
      } else if (nextStatus === "ACTIVE" && expense.status === "VOID") {
        expense.status = "ACTIVE";
        expense.voidedAt = undefined;
        expense.voidedBy = undefined;
        expense.voidReason = undefined;
      }
    }

    await expense.save();

    const populated = await Expense.findById(expense._id)
      .populate(EXPENSE_POPULATE)
      .lean();

    res.status(200).json({
      success: true,
      message: "Expense updated successfully.",
      data: { expense: serializeExpense(populated) },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/expenses/:expenseId/receipt
export async function uploadExpenseReceipt(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.expenseId);
    const authUser = getAuthUser(res);
    const file = req.file;

    if (!idValidation.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Invalid expense identifier.",
      });
      return;
    }

    const expense = await findOwnedExpense(idValidation.data, authUser);

    if (!expense) {
      res.status(404).json({
        success: false,
        message: "Expense not found.",
      });
      return;
    }

    if (expense.status === "VOID") {
      res.status(400).json({
        success: false,
        message: "Cannot attach a receipt to a voided expense.",
      });
      return;
    }

    if (!file?.buffer || !isAllowedDocument(file.buffer)) {
      res.status(400).json({
        success: false,
        message: "Please upload a valid JPG, PNG, WEBP image or PDF receipt.",
      });
      return;
    }

    const stored = await storePrivateDocument(
      file.buffer,
      file.mimetype,
      "expenses"
    );

    try {
      if (expense.receiptKey) {
        await deletePrivateDocument(expense.receiptKey);
      }

      expense.receiptKey = stored.storageKey;
      expense.receiptFormat = stored.format;
      expense.receiptFilename = file.originalname.slice(0, 255);
      await expense.save();
    } catch (error) {
      await deletePrivateDocument(stored.storageKey);
      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Receipt uploaded successfully.",
      data: {
        expense: {
          id: expense._id.toString(),
          hasReceipt: true,
          receiptFilename: expense.receiptFilename,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/expenses/:expenseId/receipt-url
export async function getExpenseReceiptUrl(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idValidation = objectIdSchema.safeParse(req.params.expenseId);
    const authUser = getAuthUser(res);

    if (!idValidation.success || !authUser) {
      res.status(400).json({
        success: false,
        message: "Invalid expense identifier.",
      });
      return;
    }

    const expense = await findOwnedExpense(idValidation.data, authUser);

    if (!expense?.receiptKey) {
      res.status(404).json({
        success: false,
        message: "Receipt not found.",
      });
      return;
    }

    const url = createSignedDocumentUrl(
      expense.receiptKey,
      expense.receiptFormat
    );

    res.status(200).json({
      success: true,
      message: "Receipt link generated.",
      data: { url },
    });
  } catch (error) {
    next(error);
  }
}
