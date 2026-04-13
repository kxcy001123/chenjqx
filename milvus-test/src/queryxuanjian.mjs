import 'dotenv/config';

import { MilvusClient, MetricType } from '@zilliz/milvus2-sdk-node';
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import chalk from 'chalk';

import {SystemMessage, HumanMessage} from '@langchain/core/messages'
import { ChatOpenAI } from '@langchain/openai'

const COLLECTION_NAME = 'book_chapters';
const VECTOR_DIM = 1024;

const model = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  modelName: process.env.MODEL_NAME || 'aliyun-qwen3-30b-a3b-instruct',
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL || 'http://10.20.21.243:4000/v1'
  },
  temperature: 1.0
})

const embeddings = new AlibabaTongyiEmbeddings({
  apiKey: process.env.TONGYI_API_KEY,
  modelName: "text-embedding-v3",
  cacheDirectory: "./models-cache",
  dimension: VECTOR_DIM,
});

const client = new MilvusClient({
    address: 'localhost:19530'
})

async function getEmbedding(text){
    const result = embeddings.embedQuery(text);
    return result;
}

const retrieveRelevantDiaries = async (query, k) => {
  try {
    const queryVector = await getEmbedding(query);

    const searchResult = await client.search({
      vector: queryVector,
      collection_name: COLLECTION_NAME,
      metric_type: MetricType.COSINE,
      limit: k,
      output_fields: ['id', 'book_id', 'book_name', 'chapter_num', 'content']
    });

    return searchResult.results;
  } catch (error) {
    console.log('检索出错:', error);
  }

}
async function answerWithRag(question, k) {
  try {
    const retrievedDiaries = await retrieveRelevantDiaries(question, k);

    const context = retrievedDiaries.map((novel, i) => {
      return ` ${i + 1}: 内容: ${novel.content}`;
    });
    const prompt = `请根据以下小说内容回答问题: ${question}\n\n${context.join('\n')}`;

    const message = [
      new SystemMessage(`你是一个专业的小说助手。基于小说内容回答问题，用准确、详细的语言。



回答要求：
1. 如果片段中有相关信息，请结合小说内容给出详细、准确的回答
2. 可以综合多个片段的内容，提供完整的答案
3. 如果片段中没有相关信息，请如实告知用户
4. 回答要准确，符合小说的情节和人物设定
5. 可以引用原文内容来支持你的回答

AI 助手的回答:`),
      new HumanMessage(prompt)
    ]

    const response = await model.invoke(message);
    console.log(chalk.bgBlue('response', response.content))

    return response.content;
  } catch (error) {
    console.log('回答错误', error)
  }

}

async function main() {
    try {
        console.log('开始链接milvus...');
        await client.connectPromise;
        console.log('milvus链接成功');
        // 向量搜索
        await answerWithRag('预测下李通崖的结局', 2)

  

    } catch (error) {
        console.error('操作失败:', error);
    }
}

main()