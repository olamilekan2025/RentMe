import { Router } from "express";

import {
  createExpense,
  getExpense,
  getExpenseReceiptUrl,
  listManagedExpenses,
  updateExpense,
  uploadExpenseReceipt,
} from "../controllers/expense.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { handleDocumentUpload } from "../middleware/upload";

const router = Router();

// All expense routes require an authenticated account.
router.use(authenticate);

// Property owners and admins manage expenses for their properties.
router.get(
  "/managed",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  listManagedExpenses
);

router.post(
  "/",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  createExpense
);

router.get(
  "/:expenseId",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getExpense
);

router.patch(
  "/:expenseId",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  updateExpense
);

router.post(
  "/:expenseId/receipt",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  handleDocumentUpload,
  uploadExpenseReceipt
);

router.get(
  "/:expenseId/receipt-url",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getExpenseReceiptUrl
);

export default router;
