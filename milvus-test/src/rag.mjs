import 'dotenv/config';
import { MilvusClient, MetricType } from '@zilliz/milvus2-sdk-node';
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { SystemMessage, HumanMessage } from '@langchain/core/messages'
import { ChatOpenAI } from '@langchain/openai';
import chalk from 'chalk';

const COLLECTION_NAME = 'ai_diary';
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
})

const getEmbedding = async (text) => {
  const result = embeddings.embedQuery(text);
  return result;
}

const client = new MilvusClient({
  address: 'localhost:19530'
});


const retrieveRelevantDiaries = async (query, k) => {
  try {
    const queryVector = await getEmbedding(query);

    const searchResult = await client.search({
      vector: queryVector,
      collection_name: COLLECTION_NAME,
      metric_type: MetricType.COSINE,
      limit: k,
      output_fields: ['id', 'content', 'date', 'mood', 'tags']
    });

    return searchResult.results;
  } catch (error) {
    console.log('检索出错:', error);
  }

}


async function answerWithRag(question, k) {
  try {
    const retrievedDiaries = await retrieveRelevantDiaries(question, k);

    const context = retrievedDiaries.map((diary, i) => {
      return `日记 ${i + 1}: 内容: ${diary.content}, 日期: ${diary.date}, 心情: ${diary.mood}, 标签: ${diary.tags}`;
    });
    const prompt = `请根据以下日记内容回答问题: ${question}\n\n${context.join('\n')}`;
    console.log('prompt', prompt)

    const message = [
      new SystemMessage('你是一个俏皮的 AI 日记助手'),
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
    await client.connectPromise;
    console.log('连接milvus成功')
    await answerWithRag('我最近做了什么让我感到快乐的事情？', 2)
  } catch (error) {
     console.error('错误:', error.message);
  }
}
main()