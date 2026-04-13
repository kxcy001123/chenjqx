// 加载环境变量配置
import 'dotenv/config';
// 导入 OpenAI 聊天模型
import { ChatOpenAI } from '@langchain/openai';
// 导入 MCP 多服务器客户端
import { MultiServerMCPClient } from '@langchain/mcp-adapters';

// 导入提示模板相关类
import { ChatPromptTemplate, ChatMessagePromptTemplate, FewShotPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
// 导入字符串输出解析器
import { StringOutputParser } from '@langchain/core/output_parsers';
// 导入终端颜色库
import chalk from 'chalk';
// 导入消息类型
import { HumanMessage, ToolMessage } from '@langchain/core/messages';
// 导入提示模板相关类（重复导入，可能是为了确保可用性）
// 导入可运行链相关类
import { RunnableSequence, RunnableLambda, RunnableBranch, RunnablePassthrough } from '@langchain/core/runnables';


// 初始化 ChatOpenAI 模型实例
const model = new ChatOpenAI({
    // 指定要使用的模型名称，从环境变量中获取
    modelName: process.env.MODEL_NAME,
    // 设置 API 密钥，从环境变量中获取
    apiKey: process.env.OPENAI_API_KEY,
    // 设置温度参数为 0，使模型输出更加确定性
    temperature: 0,
    // 配置项
    configuration: {
        // 设置基础 URL，从环境变量中获取
        baseURL: process.env.OPENAI_BASE_URL
    }
});


// 创建 MCP 客户端实例，用于连接多个 MCP 服务器
const mcpClient = new MultiServerMCPClient({
    // 配置 MCP 服务器列表
    mcpServers: {
        "filesystem": {
            "command": "node",
            "args": [
                "node_modules/@modelcontextprotocol/server-filesystem/dist/index.js",
                ...(process.env.ALLOWED_PATHS.split(',') || '')
            ]
        },
        // 配置 Chrome 开发者工具 MCP 服务器
        "chrome-devtools": {
            // 启动命令
            "command": "node",
            // 命令参数
            "args": [
                "node_modules/chrome-devtools-mcp/build/src/index.js"
            ]
        },
    }
});

// 获取所有可用的工具
const tools = await mcpClient.getTools();
// 将工具绑定到模型上，使模型能够调用这些工具
const modelWithTools = model.bindTools(tools);

// 创建聊天提示模板
const prompt = ChatPromptTemplate.fromMessages([
    // 系统消息：定义 AI 助手的角色
    ["system", "你是一个可以调用 MCP 工具的智能助手。"],
    // 消息占位符：用于插入实际的对话消息
    new MessagesPlaceholder("messages"),
]);

// 构建 LLM 链：将提示模板与带工具的模型连接起来
const llmChain = prompt.pipe(modelWithTools);

// 1. 定义处理工具调用的逻辑 (封装为 Runnable)
const toolExecutor = new RunnableLambda({
    // 定义异步函数来执行工具调用
    func: async (input) => {
        // 从输入中解构出响应和工具列表
        const { response, tools } = input;
        // 存储工具调用结果的数组
        const toolResults = [];

        // 遍历所有的工具调用
        for (const toolCall of response.tool_calls ?? []) {
            // 查找匹配的工具
            const foundTool = tools.find(t => t.name === toolCall.name);
            // 如果未找到对应工具，则跳过
            if (!foundTool) continue;

            // 调用工具并获取结果
            const toolResult = await foundTool.invoke(toolCall.args);

            // 兼容不同返回格式的字符串化
            const contentStr = typeof toolResult === 'string'
                ? toolResult
                : (toolResult?.text || JSON.stringify(toolResult));

            // 将工具调用结果包装成 ToolMessage 并添加到结果数组中
            toolResults.push(new ToolMessage({
                content: contentStr,
                tool_call_id: toolCall.id,
            }));
        }

        // 返回工具调用结果
        return toolResults;
    }
});

// 2. 对结果的处理
const agentStepChain = RunnableSequence.from([
    // step1: 将 LLM 输出挂到 state.response 上
    RunnablePassthrough.assign({
        // 将 LLM 链的输出赋值给 response 字段
        response: llmChain,
    }),
    // step2: 使用 RunnableBranch 根据是否有 tool_calls 走不同分支
    RunnableBranch.from([
        // 分支1：没有 tool_calls，认为本轮已经完成
        [
            // 条件判断：如果没有工具调用或工具调用数组为空
            (state) =>
                !state.response?.tool_calls ||
                state.response.tool_calls.length === 0,
            // 创建一个 RunnableLambda 来处理无工具调用的情况
            new RunnableLambda({
                func: async (state) => {
                    // 从状态中解构消息和响应
                    const { messages, response } = state;
                    // 创建新的消息数组，包含原有消息和响应
                    const newMessages = [...messages, response];
                    // 返回更新后的状态
                    return {
                        ...state,
                        messages: newMessages,
                        done: true,  // 标记为已完成
                        final: response.content,  // 设置最终响应内容
                    };
                },
            }),
        ],
        // 默认分支：有 tool_calls，调用工具并把 ToolMessage 写回 messages
        RunnableSequence.from([
            new RunnableLambda({
                func: async (state) => {
                    // 从状态中解构消息和响应
                    const { messages, response } = state;
                    // 创建新的消息数组，包含原有消息和响应
                    const newMessages = [...messages, response];

                    // 打印检测到的工具调用数量
                    console.log(
                        chalk.bgBlue(
                            `🔍 检测到 ${response.tool_calls.length} 个工具调用`
                        )
                    );
                    // 打印具体的工具调用名称
                    console.log(
                        chalk.bgBlue(
                            `🔍 工具调用: ${response.tool_calls
                                .map((t) => t.name)
                                .join(', ')}`
                        )
                    );

                    // 返回更新后的状态
                    return {
                        ...state,
                        messages: newMessages,
                    };
                },
            }),
            // 调用工具执行器，得到 toolMessages
            RunnablePassthrough.assign({
                // 将工具执行器的输出赋值给 toolMessages 字段
                toolMessages: toolExecutor,
            }),
            new RunnableLambda({
                func: async (state) => {
                    // 从状态中解构消息和工具消息
                    const { messages, toolMessages } = state;
                    // 返回更新后的状态，将工具消息添加到消息数组中
                    return {
                        ...state,
                        messages: [...messages, ...(toolMessages ?? [])],
                        done: false,  // 标记为未完成，需要继续迭代
                    };
                },
            }),
        ]),
    ]),
]);

// 定义运行代理函数，用于执行带有工具调用的 AI 代理
async function runAgentWithTools(query, maxIterations = 30) {
    // 初始化状态对象
    let state = {
        // 用户查询消息
        messages: [new HumanMessage(query)],
        // 是否完成标志
        done: false,
        // 最终结果
        final: null,
        // 可用工具列表
        tools,
    };

    // 迭代执行，最多执行 maxIterations 次
    for (let i = 0; i < maxIterations; i++) {
        // 打印正在等待 AI 思考的提示信息
        console.log(chalk.bgGreen(`⏳ 正在等待 AI 思考...`));

        // 每一轮都通过一个完整的 Runnable chain（LLM + 工具调用处理）
        state = await agentStepChain.invoke(state);

        // 如果已完成，则打印最终结果并返回
        if (state.done) {
            console.log(`\n✨ AI 最终回复:\n${state.final}\n`);
            return state.final;
        }
    }

    // 如果达到最大迭代次数仍未完成，则返回最后一条消息的内容
    return state.messages[state.messages.length - 1].content;
}

// 执行代理函数，查询北京南站附近的酒店信息
await runAgentWithTools("创建一个react todo应用");

// 关闭 MCP 客户端连接（注释掉，暂不执行）
// await mcpClient.close();

