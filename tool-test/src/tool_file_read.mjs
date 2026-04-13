import 'dotenv/config'
import { ChatOpenAI } from '@langchain/openai';
import { tool } from '@langchain/core/tools';

import { HumanMessage, SystemMessage, ToolMessage } from '@langchain/core/messages';

import fs from 'node:fs/promises';
import { z } from 'zod';
import chalk from 'chalk';

// 添加日志函数，用于记录发送给模型的消息
function logMessages(messages, title) {
    console.log(chalk.yellow(`\n[${title}]`));
    messages.forEach((msg, index) => {
        console.log(chalk.gray(`消息 ${index + 1}:`));
        if (msg._getType() === 'system') {
            console.log(chalk.cyan('类型: 系统消息'));
            console.log(chalk.cyan('内容:'), msg.content);
        } else if (msg._getType() === 'human') {
            console.log(chalk.blue('类型: 用户消息'));
            console.log(chalk.blue('内容:'), msg.content);
        } else if (msg._getType() === 'ai') {
            console.log(chalk.green('类型: AI回复'));
            console.log(chalk.green('内容:'), msg.content);
            if (msg.tool_calls && msg.tool_calls.length > 0) {
                console.log(chalk.green('工具调用:'), JSON.stringify(msg.tool_calls, null, 2));
            }
        } else if (msg._getType() === 'tool') {
            console.log(chalk.magenta('类型: 工具消息'));
            console.log(chalk.magenta('内容:'), msg.content);
        }
        console.log(); // 添加空行分隔
    });
}

const model = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    modelName: process.env.MODEL_NAME,
    temperature: 0,
    configuration: {
        baseURL: process.env.OPENAI_BASE_URL,
    }
})

const readFIleTool = tool( async({filePath})=>{
    const content = await fs.readFile(filePath, 'utf-8');
    console.log(chalk.blue('[工具调用] ') + chalk.green(`read_file(${filePath})`) + chalk.yellow(` - 成功读取 ${content.length} 字节`));
    return `文件内容\n${content}`
}, {
    name: 'read_file',
    description: '用此工具读取文件内容，当用户要求读取文件、查看代码、分析文件内容时，调用此工具，输入文件路径(可以是相对路径或绝对路径)',
    schema: z.object({
        filePath: z.string().describe('要读取的文件路径')
    })
});

const tools = [readFIleTool];

const modelWithTools = model.bindTools(tools);

const messages = [
    new SystemMessage(`你是一个代码助手，可以使用工具读取文件并解释代码。
        
        工作流程：
        1. 用户要求读取文件时，立即使用 read_file 工具
        2. 等待工具返回文件内容
        3. 基于文件内容进行分析和解释

        可用工具：
        - read_file: 读取文件内容并返回
    `),
    new HumanMessage('请读取 src/tool_file_read.mjs 文件的内容。并解释代码')
]

// 记录初始消息
logMessages(messages, '初始消息');

try {
    let response = await modelWithTools.invoke(messages);
    console.log(chalk.yellow('\n[模型首次响应]'));
    console.log(response);

    messages.push(response);


    while (response.tool_calls && response.tool_calls.length > 0){
        console.log(chalk.blue(`\n[检测到]${response.tool_calls.length}个工具调用`))
        // 执行所有工具调用
        const toolResults = await Promise.all(
            response.tool_calls.map(async (toolCall)=>{
                const tool = tools.find(t=>t.name === toolCall.name);
                if(!tool){
                    return new Error(`未找到工具 ${toolCall.name}`);
                }
                console.log(`[执行工具] ${tool.name}(${JSON.stringify(toolCall.args)})`)

                try {
                    const result = await tool.invoke(toolCall.args);
                    return result;
                } catch (error) {
                    return `错误：${error.message}`
                }
            })
        );

        // 将工具结果添加到消息历史
        response.tool_calls.forEach((toolCall, index)=>{
            messages.push(
                new ToolMessage({
                    content: toolResults[index],
                    tool_call_id: toolCall.id,
                })
            )
        });

        // 在每次迭代前记录即将发送给模型的消息
        logMessages(messages, '发送给模型的消息 (迭代)');
        response = await modelWithTools.invoke(messages);
        messages.push(response);
    }

    console.log(chalk.green('\n[结束] 所有工具调用完成'));
    console.log(response.content);


} catch (error) {
    console.error(error);
}