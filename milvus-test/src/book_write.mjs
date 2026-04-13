import "dotenv/config";
import { MilvusClient, DataType, MetricType, IndexType } from '@zilliz/milvus2-sdk-node';

import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import chalk from 'chalk';
import { parse } from 'path';
import { promises as fs } from 'fs';

const COLLECTION_NAME = 'book_chapters';
const VECTOR_DIM = 1024;
const CHUNK_SIZE = 500; // 拆分到 500 个字符
// 获取当前模块的目录路径
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 使用绝对路径指定 TXT 文件
const TXT_FILE = join(__dirname, 'xuanjian.txt');

// 从文件名提取书名（去掉扩展名）
const BOOK_NAME = parse(TXT_FILE).name;


const embeddings = new AlibabaTongyiEmbeddings({
  apiKey: process.env.TONGYI_API_KEY,
  modelName: "text-embedding-v3",
  cacheDirectory: "./models-cache",
  dimension: VECTOR_DIM,
  
});

// 初始化 Milvus 客户端
const client = new MilvusClient({
address: 'localhost:19530'
});

/**
 * 获取文本的向量嵌入
 */
async function getEmbedding(text) {
const result = await embeddings.embedQuery(text);
return result;
}

/**
 * 创建或获取集合
 */
async function ensureCollection(bookId) {
try {
    // 检查集合是否存在
    const hasCollection = await client.hasCollection({
      collection_name: COLLECTION_NAME
    });

    if (!hasCollection.value) {
      console.log('创建集合...');
      await client.createCollection({
        collection_name: COLLECTION_NAME,
        fields: [
          { name: 'id', data_type: DataType.VarChar, max_length: 100, is_primary_key: true },
          { name: 'book_id', data_type: DataType.VarChar, max_length: 100 },
          { name: 'book_name', data_type: DataType.VarChar, max_length: 200 },
          { name: 'chapter_num', data_type: DataType.Int32 },
          { name: 'index', data_type: DataType.Int32 },
          { name: 'content', data_type: DataType.VarChar, max_length: 10000 },
          { name: 'vector', data_type: DataType.FloatVector, dim: VECTOR_DIM }
        ]
      });
      console.log('✓ 集合创建成功');

      // 创建索引
      console.log('创建索引...');
      await client.createIndex({
        collection_name: COLLECTION_NAME,
        field_name: 'vector',
        index_type: IndexType.IVF_FLAT,
        metric_type: MetricType.COSINE,
        params: { nlist: 1024 }
      });
      console.log('✓ 索引创建成功');
    } 
      
    // 确保集合已加载
    try {
      await client.loadCollection({ collection_name: COLLECTION_NAME });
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
 * 将文档块批量插入到 Milvus（流式处理）
 */
async function insertChunksBatch(chunks, bookId, chapterNum) {
try {
    if (chunks.length === 0) {
      return 0;
    }

    // 为每个文档块生成向量并构建插入数据
    const insertData = await Promise.all(
      chunks.map(async (chunk, chunkIndex) => {
        const vector = await getEmbedding(chunk);
        // 手动生成 ID：book_id_chapterNum_index
        return {
          id: `${bookId}_${chapterNum}_${chunkIndex}`,
          book_id: bookId,
          book_name: BOOK_NAME,
          chapter_num: chapterNum,
          index: chunkIndex,
          content: chunk,
          vector: vector
        };
      })
    );

    // 批量插入到 Milvus
    const insertResult = await client.insert({
      collection_name: COLLECTION_NAME,
      data: insertData
    });

    return Number(insertResult.insert_cnt) || 0;
  } catch (error) {
    console.error(`插入章节 ${chapterNum} 的数据时出错:`, error.message);
    console.error('错误详情:', error);
    throw error;
  }
}

/**
 * 加载 TXT 文件并进行流式处理（边处理边插入）
 */
async function loadAndProcessTxtStreaming(bookId) {
try {
    console.log(`\n开始加载 TXT 文件: ${TXT_FILE}`);
    
    // 使用 fs.readFile 读取文件
    const fileContent = await fs.readFile(TXT_FILE, 'utf-8');
    console.log(`✓ 加载完成，文件大小: ${fileContent.length} 字符\n`);

    // 创建文本拆分器，拆分到 500 个字符
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: CHUNK_SIZE,
      chunkOverlap: 50, // 重叠 50 个字符，保持上下文连贯性
    });

    let totalInserted = 0;

    // 按章节分割文本（根据TXT文件的结构，章节以"第X章"开头）
    const chapters = splitTextIntoChapters(fileContent);
    
    console.log(`文档拆分为 ${chapters.length} 个章节`);
    
    // 遍历每个章节，进行二次拆分并立即插入
    for (let chapterIndex = 0; chapterIndex < chapters.length; chapterIndex++) {
      const chapterContent = chapters[chapterIndex];
      
      if (!chapterContent.trim()) {
        console.log(`  跳过空章节\n`);
        continue;
      }
      
      console.log(`处理第 ${chapterIndex + 1}/${chapters.length} 章...`);
      
      // 使用 splitter 进行二次拆分
      const chunks = await textSplitter.splitText(chapterContent);
      
      console.log(`  拆分为 ${chunks.length} 个片段`);
      
      if (chunks.length === 0) {
        console.log(`  跳过空章节\n`);
        continue;
      }

      console.log(`  生成向量并插入中...`);

      // 立即生成向量并插入该章节的所有片段
      const insertedCount = await insertChunksBatch(chunks, bookId, chapterIndex + 1);
      totalInserted += insertedCount;
      
      console.log(`  ✓ 已插入 ${insertedCount} 条记录（累计: ${totalInserted}）\n`);
    }

    console.log(`\n总共插入 ${totalInserted} 条记录\n`);
    return totalInserted;
  } catch (error) {
    console.error('加载 TXT 文件时出错:', error.message);
    throw error;
  }
}

/**
 * 将文本按章节分割
 */
function splitTextIntoChapters(text) {
  // 根据TXT文件的结构，章节以"第X章"或"第X节"开头
  const chapterRegex = /\n第[一二三四五六七八九十百千\d]+章|\n第[一二三四五六七八九十百千\d]+节/g;
  const matches = [...text.matchAll(chapterRegex)];
  
  // 如果没有找到章节标记，将整个文本作为一个章节返回
  if (matches.length === 0) {
    return [text];
  }
  
  const chapters = [];
  let lastIndex = 0;
  
  // 添加第一章之前的内容（如果有）
  if (matches[0].index > 0) {
    chapters.push(text.substring(0, matches[0].index));
    lastIndex = matches[0].index;
  }
  
  // 分割各个章节
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const nextMatch = matches[i + 1];
    
    const chapterStart = match.index;
    const chapterEnd = nextMatch ? nextMatch.index : text.length;
    
    const chapterContent = text.substring(chapterStart, chapterEnd);
    chapters.push(chapterContent);
  }
  
  return chapters;
}

/**
 * 主函数
 */
async function main() {
try {
    console.log('='.repeat(80));
    console.log('电子书处理程序');
    console.log('='.repeat(80));

    // 连接 Milvus
    console.log('\n连接 Milvus...');
    await client.connectPromise;
    console.log('✓ 已连接\n');

    // 设置 book_id
    const bookId = 1;

    // 确保集合存在
    await ensureCollection(bookId);

    // 加载和处理 TXT 文件（流式处理，边处理边插入）
    await loadAndProcessTxtStreaming(bookId);

    console.log('='.repeat(80));
    console.log('处理完成！');
    console.log('='.repeat(80));

  } catch (error) {
    console.error('\n错误:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}


main();