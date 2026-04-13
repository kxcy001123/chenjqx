// 知识库文档处理功能

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { textToVector } from './embedding.mjs';
import { insertVectors } from './milvus.mjs';

// 获取当前模块的目录路径
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 文档存储目录
const DOCUMENTS_DIR = path.join(__dirname, '../documents');

/**
 * 处理上传的文档
 * @param {Object} file 上传的文件对象
 * @returns {Promise<void>}
 */
async function processDocument(file) {
  try {
    // 确保文档目录存在
    await fs.mkdir(DOCUMENTS_DIR, { recursive: true });
    
    // 移动文件到文档目录
    const filePath = path.join(DOCUMENTS_DIR, file.originalname);
    await fs.rename(file.path, filePath);
    
    // 读取文件内容
    const content = await fs.readFile(filePath, 'utf-8');
    
    // 简单的文本分段处理（按段落分割）
    const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    // 将每个段落转换为向量并存储
    const vectors = [];
    const texts = [];
    
    for (const paragraph of paragraphs) {
      const trimmedParagraph = paragraph.trim();
      if (trimmedParagraph.length > 0) {
        const vector = await textToVector(trimmedParagraph);
        vectors.push(vector);
        texts.push(trimmedParagraph);
      }
    }
    
    // 插入向量到 Milvus
    await insertVectors(vectors, texts);
    
    console.log(`Document ${file.originalname} processed successfully`);
  } catch (error) {
    console.error('Error processing document:', error);
    throw error;
  }
}

export { processDocument };