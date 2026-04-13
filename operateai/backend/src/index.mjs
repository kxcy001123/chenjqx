import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import { createCollection } from './milvus.mjs';
import { answerQuestion } from './qna.mjs';
import { processDocument } from './document.mjs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 配置文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// 中间件
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// 初始化 Milvus 集合
createCollection().catch(console.error);

// 基础路由
app.get('/', (req, res) => {
  res.json({ message: 'Hello from OperateAI Backend!' });
});

// 问答接口（流式）
app.post('/api/qna', async (req, res) => {
  try {
    console.log('-----  开始问答接口（流式）', )
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }
    
    // 设置流式响应头
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    
    const result = await answerQuestion(question);
    
    // 处理流式响应
    for await (const chunk of result.answer) {
      res.write(chunk?.content || '');
    }
    
    res.end();
  } catch (error) {
    console.error('Error processing QNA request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 文档上传接口
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    await processDocument(req.file);
    res.json({ message: 'Document uploaded and processed successfully' });
  } catch (error) {
    console.error('Error processing document upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});