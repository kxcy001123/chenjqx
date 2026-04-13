import 'dotenv/config';


import { ChatOpenAI } from '@langchain/openai';
import { StructuredOutputParser } from '@langchain/core/output_parsers'

import { PromptTemplate } from '@langchain/core/prompts';

import { z } from "zod";

import { RunnableSequence } from '@langchain/core/runnables';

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

const chain = RunnableSequence.from([
    promptTemplate,
    model,
    outputParser
]);

const input = {
    text: 'LangChain是一个强大的AI应用开发框架，我正在学习它',
    format_instructions: outputParser.getFormatInstructions(),
};


const result = await chain.invoke(input);
console.log('response', result);
// 移除outputParser的流式处理，因为结构化输出解析器不支持真正的流式处理
// 改为只对模型输出进行流式处理，然后手动解析最终结果
const modelStream = await promptTemplate.pipe(model).stream(input);

console.log('Streaming raw model output:');
let fullModelOutput = '';
for await (const chunk of modelStream) {
    // 模型输出的chunk可能是AIMessageChunk对象或其他类型
    let content = chunk.content;

    fullModelOutput += content;
    process.stdout.write(content);
}

// 对完整输出进行解析
try {
    const parsedResult = await outputParser.parse(fullModelOutput);
    console.log('\n\nParsed result:', parsedResult);
} catch (error) {
    console.error('\n\nFailed to parse result:', error);
    console.log('Raw output was:', fullModelOutput);
}

