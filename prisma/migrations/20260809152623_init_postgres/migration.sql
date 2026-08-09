-- CreateTable
CREATE TABLE "Methodology" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Methodology_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskBlock" (
    "id" TEXT NOT NULL,
    "methodologyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "methodologyRef" TEXT NOT NULL DEFAULT '',
    "keywords" TEXT NOT NULL DEFAULT '',
    "instructions" TEXT NOT NULL,
    "outputFormat" TEXT NOT NULL,
    "indicatorLabel" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TaskBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Run" (
    "id" TEXT NOT NULL,
    "methodologyId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL DEFAULT '',
    "pdfFileName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CitationResult" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "taskBlockId" TEXT NOT NULL,
    "taskBlockCode" TEXT NOT NULL,
    "indicatorLabel" TEXT NOT NULL,
    "rawOutput" TEXT NOT NULL,
    "citations" TEXT NOT NULL DEFAULT '[]',

    CONSTRAINT "CitationResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Methodology_code_key" ON "Methodology"("code");

-- CreateIndex
CREATE UNIQUE INDEX "TaskBlock_methodologyId_code_key" ON "TaskBlock"("methodologyId", "code");

-- AddForeignKey
ALTER TABLE "TaskBlock" ADD CONSTRAINT "TaskBlock_methodologyId_fkey" FOREIGN KEY ("methodologyId") REFERENCES "Methodology"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Run" ADD CONSTRAINT "Run_methodologyId_fkey" FOREIGN KEY ("methodologyId") REFERENCES "Methodology"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitationResult" ADD CONSTRAINT "CitationResult_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CitationResult" ADD CONSTRAINT "CitationResult_taskBlockId_fkey" FOREIGN KEY ("taskBlockId") REFERENCES "TaskBlock"("id") ON DELETE CASCADE ON UPDATE CASCADE;
