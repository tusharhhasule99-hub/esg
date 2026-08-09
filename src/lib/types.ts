export type MethodologyListItem = {
  id: string;
  code: string;
  title: string;
  description: string;
  taskBlockCount: number;
};

export type TaskBlockDto = {
  id: string;
  code: string;
  title: string;
  objective: string;
  methodologyRef: string;
  keywords: string;
  instructions: string;
  outputFormat: string;
  indicatorLabel: string;
  sortOrder: number;
};

export type MethodologyDetail = {
  id: string;
  code: string;
  title: string;
  description: string;
  taskBlocks: TaskBlockDto[];
};

export type AnalyzeResultItem = {
  taskBlockId: string;
  taskBlockCode: string;
  title: string;
  indicatorLabel: string;
  citations: string[];
  rawOutput: string;
};

export type AnalyzeResponse = {
  runId: string;
  companyName: string;
  pdfFileName: string;
  methodology: {
    id: string;
    code: string;
    title: string;
  };
  results: AnalyzeResultItem[];
};
