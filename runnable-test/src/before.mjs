import 'dotenv/config';


import { ChatOpenAI } from '@langchain/openai';
import { StructuredOutputParser } from '@langchain/core/output_parsers'

import { PromptTemplate } from '@langchain/core/prompts';

import { z } from"zod";

const model = new ChatOpenAI({
  model: process.env.MODEL_NAME,
  temperature: 0,
  apiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL
  }
})


// 定义输出结构 schema
const schema = z.object({
    translation: z.string().describe("翻译后的英文文本"),
    keywords: z.array(z.string()).length(3).describe("3个关键词")
});


const outputParser = StructuredOutputParser.fromZodSchema(schema);

const promptTemplate = PromptTemplate.fromTemplate(`将以下文本，翻译成英文，并总结出3个关键字。\n\n文本：{text}\n\n{format_instructions}`)


const input = {
  text: 'LangChain是一个强大的AI应用开发框架，我正在学习它',
  format_instructions: outputParser.getFormatInstructions()
}

const formattedPrompt = await promptTemplate.format(input);

const stream = await model.stream(formattedPrompt);
console.log('stream', stream)
let fullContent = ''

for await (const chunk of stream){
  fullContent += chunk.content;
  process.stdout.write(chunk.content);
}

const result = await outputParser.invoke(fullContent)
console.log('response', result)
