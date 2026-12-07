-- The shift system was removed: sales no longer belong to a shift.
ALTER TABLE "sales" DROP CONSTRAINT "sales_shift_id_fkey";
DROP INDEX "sales_shift_id_idx";
ALTER TABLE "sales" DROP COLUMN "shift_id";
DROP TABLE "shifts";
DROP TYPE "ShiftStatus";

-- Old shift notifications would link to a page that no longer exists
DELETE FROM "notifications" WHERE "link" = '/shifts';
