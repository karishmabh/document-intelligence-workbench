import type { DocumentRecord, AnalysisResult, Finding } from './types.js';

// Deterministic mock analysis: transparent fallback when no LLM key is configured.
// Keeps each document separate and attaches provenance to every finding.
export function analyzeDocuments(documents: DocumentRecord[], prompt: string): AnalysisResult {
  const findings: Finding[] = [];
  const fields = ['company name','address','licence number','revenue','registration date','email','phone'];
  const extracted: Record<string, Record<string,string>> = {};
  for (const doc of documents) {
    extracted[doc.originalName] = {};
    const text = doc.content;
    for (const field of fields) {
      const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const patterns = [new RegExp(`(?:${escaped})\\s*[:,-]\\s*([^\\n,;]+)`, 'i'), new RegExp(`(${field})\\s+([^\\n,;]+)`, 'i')];
      for (const re of patterns) { const match = text.match(re); if (match) { extracted[doc.originalName][field] = (match[match.length-1] || '').trim().slice(0,160); break; } }
    }
    findings.push({type:'fact',field:'Document received',value:doc.originalName,explanation:`${text.length.toLocaleString()} characters extracted from this document.`,sources:[doc.originalName]});
  }
  const comparison = fields.map(field => {
    const values: Record<string,string> = {};
    for (const doc of documents) values[doc.originalName] = extracted[doc.originalName][field] || 'Not found';
    const present = Object.values(values).filter(v => v !== 'Not found');
    const unique = new Set(present.map(v => v.toLowerCase()));
    const status = present.length < documents.length ? 'incomplete' : unique.size > 1 ? 'mismatch' : 'match';
    if (status === 'mismatch') findings.push({type:'discrepancy',field,value:[...unique].join(' vs '),explanation:`Different ${field} values were found across the uploaded documents. Review the source documents to confirm the correct value.`,sources:Object.keys(values).filter(k=>values[k]!=='Not found')});
    if (status === 'incomplete') findings.push({type:'missing',field,value:`Found in ${present.length} of ${documents.length} document(s)`,explanation:`The ${field} was not identified in every document.`,sources:Object.keys(values).filter(k=>values[k]!=='Not found')});
    return {field,values,status};
  });
  const allText = documents.map(d=>d.content).join('\n');
  const summary = `Analysed ${documents.length} document(s) against your instruction. Extracted ${allText.length.toLocaleString()} characters. ${findings.filter(f=>f.type==='discrepancy').length} potential discrepancy/discrepancies and ${findings.filter(f=>f.type==='missing').length} missing-field alert(s) were identified. This is a rule-based demo analysis, not a verified legal or financial assessment.`;
  return {summary,findings,comparison,prompt,mode:'mock'};
}
