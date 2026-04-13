// Milvus 向量存储与检索功能实现

import { MilvusClient, DataType, MetricType, IndexType } from '@zilliz/milvus2-sdk-node';
import dotenv from 'dotenv';

// 配置 dotenv
dotenv.config();

// Milvus 配置
const MILVUS_ADDRESS = process.env.MILVUS_HOST || 'localhost';
const MILVUS_PORT = process.env.MILVUS_PORT || '19530';
const COLLECTION_NAME = process.env.MILVUS_COLLECTION || 'business_ops_docs';

// 初始化 Milvus 客户端
const milvusClient = new MilvusClient(`${MILVUS_ADDRESS}:${MILVUS_PORT}`);

/**
 * 创建集合
 * @returns {Promise<void>}
 */
async function createCollection() {
  try {
    // 检查集合是否存在
    const hasCollection = await milvusClient.hasCollection({
      collection_name: COLLECTION_NAME
    });

    if (!hasCollection.value) {
      // 创建集合
      await milvusClient.createCollection({
        collection_name: COLLECTION_NAME,
        fields: [
          { name: 'id', data_type: DataType.VarChar, max_length: 100, is_primary_key: true },
          { name: 'doc_id', data_type: DataType.VarChar, max_length: 100 },
          { name: 'doc_name', data_type: DataType.VarChar, max_length: 200 },
          { name: 'doc_type', data_type: DataType.VarChar, max_length: 50 },
          { name: 'chunk_index', data_type: DataType.Int32 },
          { name: 'content', data_type: DataType.VarChar, max_length: 10000 },
          { name: 'vector', data_type: DataType.FloatVector, dim: 1024 }
        ]
      });
      
      // 创建索引
      await milvusClient.createIndex({
        collection_name: COLLECTION_NAME,
        field_name: 'vector',
        index_type: IndexType.IVF_FLAT,
        metric_type: MetricType.COSINE,
        params: { nlist: 1024 }
      });
      
      // 加载集合
      await milvusClient.loadCollection({ collection_name: COLLECTION_NAME });
      
      console.log(`Collection ${COLLECTION_NAME} created successfully`);
    } else {
      console.log(`Collection ${COLLECTION_NAME} already exists`);
      
      // 确保集合已加载
      try {
        await milvusClient.loadCollection({ collection_name: COLLECTION_NAME });
        console.log('Collection loaded successfully');
      } catch (error) {
        console.log('Collection is already loaded');
      }
    }
  } catch (error) {
    console.error('Error creating collection:', error);
    throw error;
  }
}

/**
 * 插入向量数据
 * @param {Array<Object>} chunks 文档块数组
 * @param {string} docId 文档ID
 * @param {string} docName 文档名称
 * @param {string} docType 文档类型
 * @returns {Promise<number>} 插入的记录数
 */
async function insertVectors(chunks, docId, docName, docType) {
  try {
    if (chunks.length === 0) {
      return 0;
    }

    // 为每个文档块生成向量并构建插入数据
    const insertData = await Promise.all(
      chunks.map(async (chunk, chunkIndex) => {
        // 假设 getEmbedding 是一个可用的函数来生成向量
        // 在实际应用中，这里应该调用相应的嵌入模型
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
      })
    );

    // 批量插入到 Milvus
    const insertResult = await milvusClient.insert({
      collection_name: COLLECTION_NAME,
      data: insertData
    });

    // 刷新集合以使数据可搜索
    await milvusClient.flush({
      collection_names: [COLLECTION_NAME]
    });
    
    return Number(insertResult.insert_cnt) || 0;
  } catch (error) {
    console.error('Error inserting vectors:', error);
    throw error;
  }
}

// 模拟嵌入函数 - 在实际应用中需要替换为真实的嵌入模型
async function getEmbedding(text) {
  // 这里应该调用实际的嵌入模型
  // 暂时返回一个固定长度的随机向量作为示例
  const vector = [];
  for (let i = 0; i < 1024; i++) {
    vector.push(Math.random());
  }
  return vector;
}

/**
 * 搜索相似向量
 * @param {Array<number>} queryVector 查询向量
 * @param {number} topK 返回的最相似结果数量
 * @returns {Promise<Array>} 返回相似结果
 */
async function searchVectors(queryVector, topK = 5) {
  try {
    const searchResult = await milvusClient.search({
      collection_name: COLLECTION_NAME,
      data: [queryVector],
      search_params: {
        anns_field: "vector",
        topk: topK,
        metric_type: "COSINE",
        params: JSON.stringify({ nprobe: 16 })
      },
      output_fields: ["id", "doc_id", "doc_name", "doc_type", "chunk_index", "content"]
    });
    
    return searchResult.results;
  } catch (error) {
    console.error('Error searching vectors:', error);
    throw error;
  }
}

export { createCollection, insertVectors, searchVectors };