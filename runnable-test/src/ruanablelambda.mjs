import 'dotenv/config';


import { ChatOpenAI } from '@langchain/openai';
import { StructuredOutputParser } from '@langchain/core/output_parsers'

import { PromptTemplate } from '@langchain/core/prompts';

import { z } from "zod";

import { RunnableSequence, RunnableLambda } from '@langchain/core/runnables';

const model = new ChatOpenAI({
    model: process.env.MODEL_NAME,
    temperature: 0,
    apiKey: process.env.OPENAI_API_KEY,
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL
    }
})


const schema = z.object({
    translation: z.string().describe("翻译后的英文文本"),
    keywords: z.array(z.string()).length(3).describe("3个关键词")
});

const outputParser = StructuredOutputParser.fromZodSchema(schema);

const promptTemplate = PromptTemplate.fromTemplate(
    '将以下文本翻译成英文，然后总结为3个关键词。\n\n文本：{text}\n\n{format_instructions}'
);


const input = {
    text: 'LangChain是一个强大的AI应用开发框架，我正在学习它',
    format_instructions: outputParser.getFormatInstructions(),
};



// 创建一个RunnableLambda来处理流中的每个块
// 注意：在RunnableLambda中，我们需要正确处理传入的数据
const streamProcessor = RunnableLambda.from(async (input) => {
  console.log('Processing in RunnableLambda, received chunk:', input);
  // 直接返回原生chunk（模型返回的{content: "..."}格式）
  return input;
});


// 先获取完整的链
const chain = promptTemplate.pipe(model).pipe(streamProcessor);

// 然后使用流式处理
const stream = await chain.stream(input);

console.log('Streaming response:');
let fullContent = '';
for await (const chunk of stream) {
    fullContent += chunk.content;
    process.stdout.write(chunk.content);
}

// 解析最终结果
try {
    const parsedResult = await outputParser.parse(fullContent);
    console.log('\n\nParsed result:', parsedResult);
} catch (error) {
    console.error('\n\nFailed to parse result:', error);
    console.log('Raw output was:', fullContent);
}