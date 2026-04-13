import 'dotenv/config';

import { RunnableWithMessageHistory } from '@langchain/core/runnables';

import { InMemoryChatMessageHistory } from '@langchain/core/chat_history';


import { ChatOpenAI } from '@langchain/openai';

import { ChatPromptTemplate, ChatMessagePromptTemplate, FewShotPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';

const model = new ChatOpenAI({
    modelName: process.env.MODEL_NAME,
    apiKey: process.env.OPENAI_API_KEY,
    temperature: 0,
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL
    }
});


const prompt = ChatPromptTemplate.fromMessages([
    ['system', "你是一个简洁、有帮助的中文助手，会用 1-2 句话回答用户问题，重点给出明确、有用的信息。"],
    new MessagesPlaceholder('history'),
    ['human', '{question}']
]);

const chain1 = prompt.pipe(model).pipe(new StringOutputParser());



const messagesHistories = new Map();

const getMessageHistory = (id) => {
    if (!messagesHistories.has(id)) {
        messagesHistories.set(id, new InMemoryChatMessageHistory());
    };

    return messagesHistories.get(id);
};


const chain = new RunnableWithMessageHistory({
    runnable: chain1,
    getMessageHistory: (id) => getMessageHistory(id),
    inputMessagesKey: 'question',
    historyMessagesKey: 'history',
});



// 第一次对话
console.log('---- 第一次对话 -----');

try {
    const result1 = await chain.invoke({
        question: '我是chenjq， 我是一个前端开发工程师，现在正在学习ai开发',
    }, {
        configurable: {
            sessionId: 'user-123'
        }
    })
    console.log('我是chenjq， 我是一个前端开发工程师，现在正在学习ai开发');
    console.log('回答:', result1);
    console.log();

   
    console.log();

    console.log('--- 第二次对话（询问之前的信息） ---');
    const result2 = await chain.invoke(
        {
            question: "我刚才说我谁？",
        },
        {
            configurable: {
                sessionId: "user-123",
            },
        }
    );

    console.log('问题: 我刚才说我谁？');
    console.log('回答:', result2);
    console.log();

 

    console.log('--- 第三次对话（继续询问） ---');
    const result3 = await chain.invoke(
        {
            question: "我正在干吗？",
        },
        {
            configurable: {
                sessionId: "user-123",
            },
        }
    );
    console.log('问题: 我正在干吗？');
    console.log('回答:', result3);
    console.log();
    
    
} catch (error) {
    console.log('error', error)
}

