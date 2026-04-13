// 文本转向量功能实现
// 使用 text-embedding-v3 模型将文本转换为向量


// 假设有一个文本嵌入服务的 API 端点
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";

const VECTOR_DIM = 1024;

const embeddings = new AlibabaTongyiEmbeddings({
  apiKey: process.env.TONGYI_API_KEY,
  modelName: "text-embedding-v3",
  cacheDirectory: "./models-cache",
  dimension: VECTOR_DIM,
});


/**
 * 将文本转换为向量
 * @param {string} text 输入文本
 * @returns {Promise<Array<number>>} 返回向量数组
 */
async function textToVector(text) {
  try {
    const result = embeddings.embedQuery(text);
    return result;
    
  } catch (error) {
    console.error('Error converting text to vector:', error);
    throw error;
  }
}

export { textToVector }