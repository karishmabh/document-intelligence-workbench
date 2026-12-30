import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { db } from './db.js';
import { extractText } from './parser.js';
import { analyzeDocuments } from './analyzer.js';
import type { DocumentRecord } from './types.js';

const app = express(); app.use(cors()); app.use(express.json({limit:'2mb'}));
const uploadDir = path.resolve('uploads'); fs.mkdirSync(uploadDir,{recursive:true});
const storage = multer.diskStorage({destination:uploadDir,filename:(_req,file,cb)=>cb(null,`${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)});
const upload = multer({storage,limits:{fileSize:10*1024*1024,files:10},fileFilter:(_req,file,cb)=>{const ext=path.extname(file.originalname).toLowerCase(); cb(null,['.pdf','.txt','.csv'].includes(ext));}});
const insert = db.prepare('INSERT INTO documents(filename,original_name,mime_type,content) VALUES(?,?,?,?)');
app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
app.get('/api/documents',(_req,res)=>{const docs=db.prepare('SELECT id,original_name as originalName,mime_type as mimeType,uploaded_at as uploadedAt FROM documents ORDER BY id DESC').all();res.json(docs);});
app.post('/api/documents',upload.array('documents',10),async(req,res)=>{
  const files=(req.files as Express.Multer.File[])||[]; if(!files.length)return res.status(400).json({error:'Select at least one PDF, TXT, or CSV file.'});
  const accepted=[]; const errors=[];
  for(const file of files){try{const content=await extractText(file.path,file.mimetype,file.originalname);if(!content)throw new Error('Document is empty.');const info=insert.run(file.filename,file.originalname,file.mimetype,content);accepted.push({id:Number(info.lastInsertRowid),originalName:file.originalname,characters:content.length});}catch(e){errors.push({filename:file.originalname,error:e instanceof Error?e.message:'Could not process file'});}finally{fs.existsSync(file.path)&&fs.unlinkSync(file.path);}}
  res.status(accepted.length?201:422).json({documents:accepted,errors});
});
app.post('/api/analyze',(req,res)=>{
  const prompt=typeof req.body.prompt==='string'?req.body.prompt.trim():''; if(!prompt)return res.status(400).json({error:'Please enter an analysis instruction.'});
  const ids=Array.isArray(req.body.documentIds)?req.body.documentIds.map(Number):[];
  const rows=(ids.length?db.prepare(`SELECT id,filename,original_name as originalName,mime_type as mimeType,content,uploaded_at as uploadedAt FROM documents WHERE id IN (${ids.map(()=>'?').join(',')})`).all(...ids):db.prepare('SELECT id,filename,original_name as originalName,mime_type as mimeType,content,uploaded_at as uploadedAt FROM documents').all()) as DocumentRecord[];
  if(rows.length<1)return res.status(400).json({error:'Upload at least one readable document before analysis.'});
  const result=analyzeDocuments(rows,prompt);db.prepare('INSERT INTO analyses(prompt,result_json) VALUES(?,?)').run(prompt,JSON.stringify(result));res.json(result);
});
app.get('/api/analyses',(_req,res)=>{const rows=db.prepare('SELECT id,prompt,created_at as createdAt FROM analyses ORDER BY id DESC LIMIT 20').all();res.json(rows);});
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{const message=err instanceof Error?err.message:'Unexpected server error';res.status(400).json({error:message.includes('File too large')?'Each file must be 10 MB or smaller.':message});});
const port=Number(process.env.PORT||4000);app.listen(port,()=>console.log(`Document Workbench API running on http://localhost:${port}`));
