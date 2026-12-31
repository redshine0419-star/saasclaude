-- 수납 관리 (2026-12): 청구서·청구 항목·납부 기록, 학원별 청구일·납부 기한·안내 문구. 여러 번 실행해도 안전하다
-- AlterTable
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "tuitionBillingDay" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS "tuitionDueDays" INTEGER NOT NULL DEFAULT 7,
ADD COLUMN IF NOT EXISTS "tuitionGuide" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "tuition_invoices" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "dueDate" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'issued',
    "total" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "createdBy" TEXT,
    "waivedAt" TIMESTAMP(3),
    "waivedBy" TEXT,

    CONSTRAINT "tuition_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "tuition_invoice_items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "feeId" TEXT,
    "extraCostId" TEXT,
    "label" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "tuition_invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "tuition_payments" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "paidAt" DATE NOT NULL,
    "cashReceipt" BOOLEAN NOT NULL DEFAULT false,
    "memo" TEXT,
    "recordedBy" TEXT,

    CONSTRAINT "tuition_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "tuition_invoices_tenantId_period_idx" ON "tuition_invoices"("tenantId", "period");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "tuition_invoices_tenantId_studentId_period_key" ON "tuition_invoices"("tenantId", "studentId", "period");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "tuition_invoice_items_tenantId_invoiceId_idx" ON "tuition_invoice_items"("tenantId", "invoiceId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "tuition_payments_tenantId_paidAt_idx" ON "tuition_payments"("tenantId", "paidAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "tuition_payments_invoiceId_idx" ON "tuition_payments"("invoiceId");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_invoices" ADD CONSTRAINT "tuition_invoices_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_invoice_items" ADD CONSTRAINT "tuition_invoice_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "tuition_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_invoice_items" ADD CONSTRAINT "tuition_invoice_items_feeId_fkey" FOREIGN KEY ("feeId") REFERENCES "fees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_invoice_items" ADD CONSTRAINT "tuition_invoice_items_extraCostId_fkey" FOREIGN KEY ("extraCostId") REFERENCES "extra_costs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_payments" ADD CONSTRAINT "tuition_payments_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "tuition_payments" ADD CONSTRAINT "tuition_payments_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "tuition_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
