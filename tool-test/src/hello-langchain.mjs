
import dotenv from 'dotenv';
import { ChatOpenAI } from '@langchain/openai';

dotenv.config();

const model = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  modelName: process.env.MODEL_NAME || 'aliyun-qwen3-30b-a3b-instruct',
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL || 'http://10.20.21.243:4000/v1'
  }
})


try {
  const response = await model.invoke("介绍下自己")
  console.log(response)
} catch (error) {
  console.log(error)

}