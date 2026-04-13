// 集成 LangChain 进行提示词工程

import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";

// 初始化语言模型
const llm = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY,
  temperature: 0.7,
  modelName: process.env.MODEL_NAME
});

/**
 * 使用 LangChain 生成回答
 * @param {string} question 用户问题
 * @param {Array<Object>} knowledgeBase 相关知识库内容
 * @returns {Promise<string>} 返回生成的回答
 */
async function generateAnswer(question, knowledgeBase) {
  try {
    // 构建提示词模板
    const template = `
      你是一个专业的运维交付助手。请根据以下知识库内容回答用户的问题。
      
      知识库内容:
      {context}
      
      用户问题: {question}
      
      请提供准确、简洁的回答，并在适当的地方附上参考文档链接。
      如果知识库中没有相关信息，请回答"暂无相关运维交付知识，请补充关键词或联系管理员"。
    `;
    
    const prompt = new PromptTemplate({
      template: template,
      inputVariables: ['context', 'question']
    });
    console.log('knowledgeBase', knowledgeBase)
    // 准备上下文
    const context = knowledgeBase.map(item => item.content).join('\n\n');
    
    // 格式化提示词
    const formattedPrompt = await prompt.format({
      context: context,
      question: question
    });
    console.log('formattedPrompt', formattedPrompt)
    // 生成回答（流式）
    const stream = await llm.stream(formattedPrompt);
    
    return stream;
  } catch (error) {
    console.error('Error generating answer with LangChain:', error);
    throw error;
  }
}

export { generateAnswer };