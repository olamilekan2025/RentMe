import type { Payment, PaymentPurpose, PaymentStatus } from "@/lib/payments";
import type { DerivedRentalStatus, Rental, RentPeriod } from "@/lib/rentals";

/**
 * Rent arrears calculation.
 *
 * The backend stores no installment schedule or due dates — only the
 * tenancy window (startDate/endDate/terminatedAt), a per-period rentAmount
 * and rentPeriod. Amounts due are therefore derived by counting rent
 * periods that have started within the tenancy window:
 *
 *   - A period becomes chargeable once its start date is reached
 *     (rent is due at the start of each period).
 *   - For ended tenancies the window closes at terminatedAt/endDate;
 *     for active tenancies it closes at "now".
 *   - UPCOMING tenancies have no chargeable periods → nothing due.
 *
 * Only payments with purpose "RENT" and status "SUCCESSFUL" count toward
 * rent paid. Deposits, service fees, pending/failed/refunded records and
 * payments belonging to other tenancies are excluded.
 */

const PERIOD_MONTHS: Record<RentPeriod, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
};

export interface RentPeriodSlice {
  index: number;
  start: Date;
  end: Date;
  chargeable: boolean;
  fullyPaid: boolean;
  partiallyPaid: boolean;
  overdue: boolean;
}

export interface RentalArrears {
  rentalId: string;
  rentAmount: number;
  rentPeriod: RentPeriod;
  periods: RentPeriodSlice[];
  chargeablePeriods: number;
  totalDue: number;
  totalPaid: number;
  balance: number;
  hasPartialPayment: boolean;
  isFullyUnpaid: boolean;
  isOverdue: boolean;
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function minDate(a: Date, b: Date): Date {
  return a.getTime() <= b.getTime() ? a : b;
}

/** Tenancy hard end: terminatedAt wins, then endDate. */
function tenancyEnd(rental: Rental): Date {
  const end = new Date(rental.endDate);
  if (rental.terminatedAt) {
    const terminated = new Date(rental.terminatedAt);
    if (terminated.getTime() < end.getTime()) return terminated;
  }
  return end;
}

export function successfulRentPaid(
  rentalId: string,
  payments: Payment[]
): number {
  return payments
    .filter(
      (payment) =>
        payment.rental === rentalId &&
        payment.purpose === ("RENT" satisfies PaymentPurpose) &&
        payment.status === ("SUCCESSFUL" satisfies PaymentStatus)
    )
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function computeRentalArrears(
  rental: Rental,
  payments: Payment[],
  now: Date = new Date()
): RentalArrears {
  const stepMonths = PERIOD_MONTHS[rental.rentPeriod] ?? 1;
  const hardEnd = tenancyEnd(rental);
  // Chargeable window closes at the earlier of now and the tenancy end.
  const chargeHorizon = minDate(now, hardEnd);

  const periods: RentPeriodSlice[] = [];
  let cursor = new Date(rental.startDate);
  let guard = 0;

  while (cursor.getTime() <= hardEnd.getTime() && guard < 600) {
    const naturalEnd = addMonths(cursor, stepMonths);
    const end = minDate(naturalEnd, hardEnd);
    if (end.getTime() <= cursor.getTime()) break;
    const chargeable = cursor.getTime() <= chargeHorizon.getTime();
    periods.push({
      index: periods.length,
      start: new Date(cursor),
      end,
      chargeable,
      fullyPaid: false,
      partiallyPaid: false,
      overdue: false,
    });
    cursor = naturalEnd;
    guard += 1;
  }

  const paid = successfulRentPaid(rental.id, payments);
  const rentAmount = rental.rentAmount;
  const chargeablePeriods = periods.filter((p) => p.chargeable);

  // Chronological allocation: period i is covered once cumulative rent
  // paid reaches (i + 1) * rentAmount.
  let isOverdue = false;
  for (const period of periods) {
    if (!period.chargeable) continue;
    const coveredThrough = (period.index + 1) * rentAmount;
    const coveredFrom = period.index * rentAmount;
    period.fullyPaid = paid >= coveredThrough;
    period.partiallyPaid = !period.fullyPaid && paid > coveredFrom;
    // Overdue: the period has ended and rent for it is not fully paid.
    if (!period.fullyPaid && period.end.getTime() < now.getTime()) {
      period.overdue = true;
      isOverdue = true;
    }
  }

  const totalDue = chargeablePeriods.length * rentAmount;
  const balance = Math.max(0, totalDue - paid);

  return {
    rentalId: rental.id,
    rentAmount,
    rentPeriod: rental.rentPeriod,
    periods,
    chargeablePeriods: chargeablePeriods.length,
    totalDue,
    totalPaid: paid,
    balance,
    hasPartialPayment: paid > 0 && balance > 0,
    isFullyUnpaid: paid === 0 && balance > 0,
    isOverdue,
  };
}

export type ArrearsFilter = "ALL" | "PARTIAL" | "UNPAID" | "OVERDUE";

export function matchesArrearsFilter(
  arrears: RentalArrears,
  filter: ArrearsFilter
): boolean {
  if (arrears.balance <= 0) return false;
  switch (filter) {
    case "PARTIAL":
      return arrears.hasPartialPayment;
    case "UNPAID":
      return arrears.isFullyUnpaid;
    case "OVERDUE":
      return arrears.isOverdue;
    default:
      return true;
  }
}

export function derivedLabel(status: DerivedRentalStatus): string {
  return status.replace(/_/g, " ");
}
