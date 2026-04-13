import 'dotenv/config';

import { MultiServerMCPClient } from '@langchain/mcp-adapters';

import { ChatOpenAI } from '@langchain/openai';

import chalk from 'chalk';
import { HumanMessage, SystemMessage, ToolMessage } from '@langchain/core/messages';

import { readFileTool, writeFileTool, listDirectoryTool, executeCommandTool } from './all-tools.mjs'

const model = new ChatOpenAI({
  model: process.env.MODEL_NAME,
  apiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL,
  }
});

const mcpClient = new MultiServerMCPClient({
  mcpServers: {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        ...(process.env.ALLOWED_PATHS.split(',') || '')
      ]
    },
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp@latest",
        "--isolated=true"
      ]
    }
  }
})

const tools = await mcpClient.getTools();
const modelWithTools = model.bindTools([...tools, readFileTool, writeFileTool, listDirectoryTool, executeCommandTool]);

const res = await mcpClient.listResources();
let resourceContent = '';
for (const [serverName, resources] of Object.entries(res)) {
  for (const resource of resources) {
    const content = await mcpClient.readResource(serverName, resource.uri);
    resourceContent += content[0].text
  }
}



async function runAgentWithTools(query, maxIterations = 30) {
  const messages = [
    new SystemMessage(`你是一个测试专家，可以按照网页功能`),
    new HumanMessage(query)
  ];

  for (let i = 0; i <= maxIterations; i++) {
    console.log(chalk.bgGreen('⏳ 正在等待AI思考...'));
    const response = await modelWithTools.invoke(messages);
    messages.push(response);

    if (!response.tool_calls?.length) {
      console.log(chalk.green(`\n AI最终回复： ${response.content}`));
      return response.content;
    }

    console.log(chalk.bgBlue(`🔍 工具调用: ${response.tool_calls.map(t => t.name).join(', ')}`));
    for (const toolCall of response.tool_calls) {
      const foundTool = tools.find(t => t.name === toolCall.name);
      if (foundTool) {
        const toolResult = await foundTool.invoke(toolCall.args);
        let contentStr = '';
        if (typeof toolResult === 'string') {
          contentStr = toolResult;
        } else if (typeof toolResult === 'object') {
          contentStr = toolResult.text;
        }
        messages.push(new ToolMessage({
          content: contentStr,
          tool_call_id: toolCall.id
        }))

      }
    }




  }

  return messages[messages.length - 1].content;
}

// await runAgentWithTools('查询002的信息')
await runAgentWithTools(`- 测试https://intelligentreport.shukun.net/hospital/medicalrecord/login/?referrer=https%3A%2F%2Fintelligentreport.shukun.net%2Finspector%2Fintelligence%2F这个网站功能,
  ### 测试步骤 
  - 使用用户wangwei2,以及其对应的密码来登录
  - 登录成功后跳转至https://intelligentreport.shukun.net/inspector/intelligence/
  - 等待主检列表显示
  - 搜索体检号：2602130059
  - 点击主检列表的这一条信息
  - 查看主检详情
  - 点击'AI结论词'，查看结果
  - 点击'AI合并'，查看结果
  - 点击'AI质控'，查看结果

  - 通过后，测试完成
  - 将测试结果输出到test-results.json中`)


await mcpClient.close();