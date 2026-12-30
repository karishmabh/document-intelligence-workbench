export type DocumentRecord = { id: number; filename: string; originalName: string; mimeType: string; content: string; uploadedAt: string };
export type Finding = { type: 'fact' | 'discrepancy' | 'missing' | 'insight'; field: string; value: string; explanation: string; sources: string[] };
export type AnalysisResult = { summary: string; findings: Finding[]; comparison: Array<{field:string; values:Record<string,string>; status:'match'|'mismatch'|'incomplete'}>; prompt: string; mode: 'mock'|'llm' };
