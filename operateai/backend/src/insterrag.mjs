import dotenv from 'dotenv';
import { MilvusClient, DataType, MetricType, IndexType } from '@zilliz/milvus2-sdk-node';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { DocxLoader } from '@langchain/community/document_loaders/fs/docx';
import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';

// 配置 dotenv
dotenv.config();

// 配置项（仅保留文档加载和 Milvus 相关）
const CONFIG = {
  DOCS_DIR: path.join(path.dirname(new URL(import.meta.url).pathname), 'docs'), // 业务文档存放目录
  MILVUS: {
    host: process.env.MILVUS_HOST || 'localhost',
    port: parseInt(process.env.MILVUS_PORT) || 19530,
    collectionName: process.env.MILVUS_COLLECTION || 'business_ops_docs',
    vectorDim: 1024, // 向量维度
  },
  TEXT_SPLITTER: {
    chunkSize: 1000, // 每个文本片段最大字符数
    chunkOverlap: 100, // 片段重叠字符数（保证上下文）
  },
  EMBEDDINGS: {
    openAIApiKey: process.env.TONGYI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  }
};

// 初始化 Milvus 客户端
const milvusClient = new MilvusClient({
  address: `${CONFIG.MILVUS.host}:${CONFIG.MILVUS.port}`
});

// 初始化嵌入模型
const embeddings = new AlibabaTongyiEmbeddings({
  apiKey: CONFIG.EMBEDDINGS.openAIApiKey,
  modelName: "text-embedding-v3",
  dimension: CONFIG.MILVUS.vectorDim,
});

// 自定义 .doc 加载器（兼容旧版 doc 格式）
class DocLoader {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async load() {
    try {
      const buffer = fs.readFileSync(this.filePath);
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value || '';
      
      // 返回 LangChain 标准的 Document 格式
      return [
        {
          pageContent: text,
          metadata: {
            source: this.filePath,
            filename: path.basename(this.filePath),
            fileType: 'doc'
          },
        },
      ];
    } catch (error) {
      throw new Error(`加载 .doc 文件失败 ${this.filePath}：${error.message}`);
    }
  }
}

/**
 * 创建或获取集合
 */
async function ensureCollection() {
  try {
    // 检查集合是否存在
    const hasCollection = await milvusClient.hasCollection({
      collection_name: CONFIG.MILVUS.collectionName
    });

    if (!hasCollection.value) {
      console.log('创建集合...');
      await milvusClient.createCollection({
        collection_name: CONFIG.MILVUS.collectionName,
        fields: [
          { name: 'id', data_type: DataType.VarChar, max_length: 100, is_primary_key: true },
          { name: 'doc_id', data_type: DataType.VarChar, max_length: 100 },
          { name: 'doc_name', data_type: DataType.VarChar, max_length: 200 },
          { name: 'doc_type', data_type: DataType.VarChar, max_length: 50 },
          { name: 'chunk_index', data_type: DataType.Int32 },
          { name: 'content', data_type: DataType.VarChar, max_length: 10000 },
          { name: 'vector', data_type: DataType.FloatVector, dim: CONFIG.MILVUS.vectorDim }
        ]
      });
      console.log('✓ 集合创建成功');

      // 创建索引
      console.log('创建索引...');
      await milvusClient.createIndex({
        collection_name: CONFIG.MILVUS.collectionName,
        field_name: 'vector',
        index_type: IndexType.IVF_FLAT,
        metric_type: MetricType.COSINE,
        params: { nlist: 1024 }
      });
      console.log('✓ 索引创建成功');
    }
      
    // 确保集合已加载
    try {
      await milvusClient.loadCollection({ collection_name: CONFIG.MILVUS.collectionName });
      console.log('✓ 集合已加载');
    } catch (error) {
      console.log('✓ 集合已处于加载状态');
    }

  } catch (error) {
    console.error('创建集合时出错:', error.message);
    throw error;
  }
}

/**
 * 获取文本的向量嵌入
 */
async function getEmbedding(text) {
  const result = await embeddings.embedQuery(text);
  return result;
}

/**
 * 控制并发数量的映射函数
 */
async function mapWithConcurrencyLimit(array, asyncFn, concurrencyLimit = 5) {
  const results = [];
  const executing = [];

  for (const [index, item] of array.entries()) {
    const promise = asyncFn(item, index).then(result => {
      executing.splice(executing.indexOf(promise), 1);
      return result;
    });

    results.push(promise);
    executing.push(promise);

    if (executing.length >= concurrencyLimit) {
      await Promise.race(executing);
    }
  }

  return Promise.all(results);
}

/**
 * 将文档块批量插入到 Milvus
 */
async function insertChunksBatch(chunks, docId, docName, docType) {
  try {
    if (chunks.length === 0) {
      return 0;
    }

    // 为每个文档块生成向量并构建插入数据，限制并发数量为5
    const insertData = await mapWithConcurrencyLimit(
      chunks,
      async (chunk, chunkIndex) => {
        const vector = await getEmbedding(chunk.pageContent);
        // 手动生成 ID：doc_id_chunkIndex
        return {
          id: `${docId}_${chunkIndex}`,
          doc_id: docId,
          doc_name: docName,
          doc_type: docType,
          chunk_index: chunkIndex,
          content: chunk.pageContent,
          vector: vector
        };
      },
      5 // 最多同时处理5个请求
    );

    // 批量插入到 Milvus
    const insertResult = await milvusClient.insert({
      collection_name: CONFIG.MILVUS.collectionName,
      data: insertData
    });

    return Number(insertResult.insert_cnt) || 0;
  } catch (error) {
    console.error(`插入文档 ${docName} 的数据时出错:`, error.message);
    console.error('错误详情:', error);
    throw error;
  }
}

// 1. 加载并预处理所有文档
async function loadAndSplitDocuments() {
  // 检查文档目录
  if (!fs.existsSync(CONFIG.DOCS_DIR)) {
    fs.mkdirSync(CONFIG.DOCS_DIR, { recursive: true });
    console.warn(`文档目录不存在，已自动创建：${CONFIG.DOCS_DIR}`);
    console.warn('请将业务文档放入该目录后重新运行脚本！');
    process.exit(1);
  }

  const docs = [];
  const files = fs.readdirSync(CONFIG.DOCS_DIR);

  if (files.length === 0) {
    console.error(`文档目录 ${CONFIG.DOCS_DIR} 下无任何文件，请放入文档后重试！`);
    process.exit(1);
  }

  // 遍历加载所有支持的文档
  for (const file of files) {
    const filePath = path.join(CONFIG.DOCS_DIR, file);
    const ext = path.extname(file).toLowerCase();
    let loader;

    try {
      switch (ext) {
        case '.pdf':
          loader = new PDFLoader(filePath);
          break;
        case '.docx':
          loader = new DocxLoader(filePath);
          break;
        case '.doc':
          loader = new DocLoader(filePath);
          break;
        default:
          console.log(`[跳过] 不支持的文件格式：${file}`);
          continue;
      }

      // 加载文档并补充元数据
      const doc = await loader.load();
      const docsWithMeta = doc.map(d => ({
        ...d,
        metadata: { 
          ...d.metadata, 
          filename: file,
          fileType: ext.slice(1),
          loadTime: new Date().toISOString()
        },
      }));
      docs.push(...docsWithMeta);
      console.log(`[成功] 加载文件：${file}，提取文本长度：${doc[0]?.pageContent?.length || 0} 字符`);
    } catch (err) {
      console.error(`[失败] 加载文件 ${file} 出错：${err.message}`);
    }
  }

  if (docs.length === 0) {
    console.error('未加载到任何有效文档，请检查文件格式和内容！');
    process.exit(1);
  }

  // 分割文档为小片段
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: CONFIG.TEXT_SPLITTER.chunkSize,
    chunkOverlap: CONFIG.TEXT_SPLITTER.chunkOverlap,
  });
  const splitDocs = await splitter.splitDocuments(docs);
  console.log(`\n文档预处理完成：共加载 ${files.length} 个文件，分割为 ${splitDocs.length} 个文本片段`);
  
  return splitDocs;
}

// 2. 将文档片段写入 Milvus 向量库
async function insertIntoMilvus(splitDocs) {
  try {
    // 确保集合存在
    await ensureCollection();

    console.log(`\n开始写入 Milvus 向量库：`);
    console.log(`- Milvus 地址：${CONFIG.MILVUS.host}:${CONFIG.MILVUS.port}`);
    console.log(`- 集合名称：${CONFIG.MILVUS.collectionName}`);
    console.log(`- 待插入片段数：${splitDocs.length}`);

    // 按文档分组处理
    const docsByFile = {};
    splitDocs.forEach(doc => {
      const fileName = doc.metadata.filename;
      if (!docsByFile[fileName]) {
        docsByFile[fileName] = [];
      }
      docsByFile[fileName].push(doc);
    });

    let totalInserted = 0;
    
    // 遍历每个文档，进行批量插入
    for (const [fileName, docs] of Object.entries(docsByFile)) {
      console.log(`处理文档: ${fileName}...`);
      
      const docId = fileName.replace(/\./g, '_'); // 将文件名中的点替换为下划线作为ID
      const docType = docs[0].metadata.fileType;
      
      console.log(`  拆分为 ${docs.length} 个片段`);
      
      if (docs.length === 0) {
        console.log(`  跳过空文档\n`);
        continue;
      }

      console.log(`  生成向量并插入中...`);

      // 立即生成向量并插入该文档的所有片段
      const insertedCount = await insertChunksBatch(docs, docId, fileName, docType);
      totalInserted += insertedCount;
      
      console.log(`  ✓ 已插入 ${insertedCount} 条记录（累计: ${totalInserted}）\n`);
    }

    console.log(`\n✅ 向量入库完成！`);
    console.log(`- 成功插入 ${totalInserted} 个文本片段到 Milvus`);
    console.log(`- 可在问答服务中检索该集合获取相关文档`);
  } catch (err) {
    console.error(`\n❌ 向量入库失败：${err.message}`);
    console.error(err); // 打印完整错误堆栈
    process.exit(1);
  }
}

// 主执行函数
async function main() {
  console.log('=== 业务文档入库 Milvus 向量库 ===');
  try {
    // 步骤1：加载并分割文档
    const splitDocs = await loadAndSplitDocuments();
    // 步骤2：插入 Milvus
    await insertIntoMilvus(splitDocs);
  } catch (err) {
    console.error(`执行失败：${err.message}`);
    process.exit(1);
  }
}

// 启动脚本
main();