import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.methodology.findUnique({
    where: { code: "S.1.2" },
  });

  if (existing) {
    console.log("S.1.2 already seeded, skipping.");
    return;
  }

  await prisma.methodology.create({
    data: {
      code: "S.1.2",
      title: "Discrimination Policy",
      description:
        "Extract verbatim commitments on non-discrimination, equal opportunity, and ILO convention references.",
      taskBlocks: {
        create: [
          {
            code: "TB1",
            title: "List of the types of discrimination the company is committed to eliminate",
            sortOrder: 1,
            indicatorLabel: "S.2.1 - Tb_1",
            objective: `Find and extract all exact sentences or paragraphs where the company commits to eliminate or prohibit discrimination in employment access, training, working conditions, and other employment practices, typically by:
• stating equal opportunity / non-discrimination commitments;
• listing protected characteristics (e.g., race, colour, sex/gender, religion, political opinion, national extraction, social origin, etc.);
• or referencing compliance with ILO/UN principles or applicable law relating to nondiscrimination.`,
            methodologyRef: `This indicator awards credit when a company commits to eliminating discrimination in access to employment, training, and working conditions, generally across protected characteristics such as race, colour, sex, religion, political opinion, national extraction, or social origin.`,
            keywords: `• equal opportunity employer; equality of opportunity; equal employment opportunity (EEO)
• non-discrimination; prohibit discrimination; zero tolerance for discrimination; free from discrimination and harassment
• access to employment; access to training; working conditions; all employment practices; recruiting; hiring; training; promotions; pay and benefits; transfers; career development
• race; colour/color; ethnicity; national origin; nationality; national extraction; social origin; sex; gender; gender identity; gender expression; pregnancy; maternity; age; disability; health; medical condition; genetic information; religion; belief; ideology; political opinion/affiliation; marital/family/civil partnership status; sexual orientation; veteran/military status; union membership; "any other status protected by law"
• ILO; UN Guiding Principles; UN Global Compact; OECD Guidelines; applicable/local law; statutory provisions take priority`,
            instructions: `1. Scan the company document end-to-end.
2. Prioritize sections such as:
o Code of Conduct
o Human Rights Policy
o Sustainability Report
o ESG Policies
o Labor/Employee Relations or People/HR policy sections
3. Identify sentences or paragraphs that:
o Explicitly prohibit or commit to eliminating discrimination; and/or
o Describe equal opportunity across employment access, training, working conditions, or broader employment practices; and/or
o List protected characteristics or cite ILO/UN/local law non-discrimination requirements.
4. Extract all relevant citations that match the above—do not omit partial matches that use "including," "such as," or provide a non-exhaustive list of characteristics.
5. Copy the text exactly as written in the document (verbatim).
6. Do not summarize or modify the text.
7. If the same commitment appears in multiple places (e.g., Code of Conduct and Human Rights Policy), capture each occurrence as a separate citation.`,
            outputFormat: `Indicator: S.2.1 - Tb_1
Citation 1:
"Exact sentence from document"
Citation 2:
"Exact sentence from document"
Citation 3:
"Exact sentence from document"`,
          },
          {
            code: "TB2",
            title: "Commitment to ensure equal opportunity",
            sortOrder: 2,
            indicatorLabel: "S.1.2 - Tb_2",
            objective: `Find and extract exact sentences or paragraphs where the company commits to providing equal opportunity, specifically in:
• Employment (hiring, selection, compensation, promotion)
• Training
• Career development and advancement
• Access to opportunities (general or specific)
The commitment must go beyond avoiding discrimination. It must explicitly state that the company ensures or provides equal opportunity.`,
            methodologyRef: `The indicator awards credit when a policy commits to providing equal employment and/or career development opportunities through:
• Statements describing equal opportunity as a principle or commitment.
• Language referencing equal access to opportunities.
• Commitments to merit-based or skills-based employment`,
            keywords: `Equal Opportunity Terms
• "equal opportunity employer"
• "committed to equal opportunity"
• "equality of opportunity"
• "equal employment opportunity (EEO)"
• "equal access to opportunities"
• "equal access to employment/training"
• "equal opportunities for employment, training, and career development"
• "equal opportunity across all employment practices"
• "equal opportunities based on merit and skills"
Merit-Based / Skills-Based Language
• "based on merit"
• "based on individual talents and abilities"
• "based on skills, competencies"
• "fair treatment in all employment practices"
Opportunity Scope Terms
• hiring
• recruiting
• training
• promotions
• pay and benefits
• career development / advancement
• workforce mobility`,
            instructions: `1. Scan the company document in full.
2. Prioritize sections where equal opportunity language typically appears:
o Code of Conduct
o Human Rights Policy
o Sustainability or ESG reports
o Diversity & Inclusion policies
o Labor / Employee Relations / HR / People sections
3. Identify all sentences or paragraphs where the company:
o Commits to equal employment opportunity
o Commits to equal career development/training opportunities
o Uses merit-based or skills-based language to define opportunity
o States equal access to opportunities
4. Extract all relevant citations (do not skip partial statements or clauses).
5. Copy the text exactly as written—no rewriting, summarizing, or consolidating.
6. If the same commitment appears in multiple sections/documents, extract each separately.`,
            outputFormat: `Indicator: S.1.2 - Tb_2
Citation 1:
"Exact sentence from document"
Citation 2:
"Exact sentence from document"
Citation 3:
"Exact sentence from document"`,
          },
          {
            code: "TB3",
            title: "Reference to the ILO conventions",
            sortOrder: 3,
            indicatorLabel: "S.1.2 - Tb_3",
            objective: `Identify and extract all exact sentences or paragraphs in which the company explicitly references the International Labour Organization (ILO) or any of its Core / Fundamental Conventions relevant to discrimination, equal treatment, or fundamental labor rights. This includes:
• References to ILO Convention No. 111
• References to ILO Core Conventions / Fundamental Conventions
• References to the ILO Declaration on Fundamental Principles and Rights at Work
• References to the Fundamental Social Principles contained in ILO Conventions
• Any explicit statement of alignment or compliance with ILO standards
The extracted text must include explicit naming or citation of ILO, not implied alignment.`,
            methodologyRef: `Credit is awarded when the company makes clear reference to at least one relevant ILO convention, including:
• ILO Convention No. 111 on Discrimination
• ILO Declaration on Fundamental Principles and Rights at Work
• Any of the eight ILO Core Conventions
The reference must be explicit (e.g., naming ILO conventions, ILO standards, or ILO Fundamental Principles).`,
            keywords: `ILO-Specific Terms
• "International Labour Organization (ILO)"
• "ILO Conventions"
• "Fundamental ILO Conventions"
• "Core ILO Conventions"
• "ILO Convention No. 111"
• "International Labour Organisation conventions"
• "Fundamental Social Principles contained in ILO Conventions"
• "Rights arising under ILO conventions"
Related Global Standards
• "UN International Labour Organisation"
• "UN Global Compact principles"
• "Declaration on Fundamental Principles and Rights at Work"
• "International Bill of Human Rights" (when listed together with ILO references)`,
            instructions: `1. Scan the entire company document for any references to the International Labour Organization (ILO) or its conventions.
2. Prioritize sections where such references typically occur:
o Code of Conduct
o Human Rights Policy
o Sustainability or ESG Reports
o Labor Standards or Employment Practices sections
o Supplier or Partner Codes of Conduct
3. Identify all sentences or paragraphs where the company:
o Explicitly names the ILO
o References any ILO Convention
o References Core / Fundamental ILO Conventions
o References ILO Fundamental Principles
o Describes commitments based on or aligned with ILO standards
4. Extract all relevant citations, including partial sentences or clauses that contain the ILO reference.
5. Copy text exactly as written—verbatim, with no edits or summarization.
6. If the ILO reference appears multiple times across sections, extract each instance separately.`,
            outputFormat: `Indicator: S.1.2 - Tb_3
Citation 1:
"Exact sentence from document"
Citation 2:
"Exact sentence from document"
Citation 3:
"Exact sentence from document"`,
          },
        ],
      },
    },
  });

  console.log("Seeded methodology S.1.2 with TB1, TB2, TB3.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
