import { describe, it, expect } from 'vitest';
import { analyzeDocuments } from './analyzer.js';
import type { DocumentRecord } from './types.js';
const doc=(id:number,name:string,content:string):DocumentRecord=>({id,filename:`${id}.txt`,originalName:name,mimeType:'text/plain',content,uploadedAt:'2026-01-01'});
describe('analyzeDocuments',()=>{
 it('flags conflicting company names and preserves source document names',()=>{
  const result=analyzeDocuments([doc(1,'form.txt','Company name: Northwind Ltd\nRevenue: 100'),doc(2,'statement.txt','Company name: Northwind Trading\nRevenue: 100')],'Compare the documents');
  const name=result.comparison.find(row=>row.field==='company name');
  expect(name?.status).toBe('mismatch');
  expect(result.findings.some(f=>f.type==='discrepancy'&&f.sources.includes('form.txt')&&f.sources.includes('statement.txt'))).toBe(true);
 });
 it('reports a field missing from one document',()=>{
  const result=analyzeDocuments([doc(1,'a.txt','Company name: Acme'),doc(2,'b.txt','Address: Delhi')],'Find missing information');
  expect(result.comparison.find(row=>row.field==='company name')?.status).toBe('incomplete');
 });
});
