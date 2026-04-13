// 基础问答接口实现

import { textToVector } from './embedding.mjs';
import { searchVectors } from './milvus.mjs';
import { generateAnswer } from './langchain.mjs';

/**
 * 处理问答请求
 * @param {string} question 用户问题
 * @returns {Promise<Object>} 返回答案和相关信息
 */
async function answerQuestion(question) {
  try {
    // 将问题转换为向量
    const questionVector = await textToVector(question);
    
    // 在 Milvus 中搜索相似向量
    const searchResults = await searchVectors(questionVector, 5);
    // 使用 LangChain 生成回答（流式）
    const stream = await generateAnswer(question, searchResults);
    
    return {
      question: question,
      answer: stream,
      references: searchResults.map(result => ({
        text: result.text,
        score: result.score
      }))
    };
  } catch (error) {
    console.error('Error answering question:', error);
    throw error;
  }
}

export { answerQuestion };