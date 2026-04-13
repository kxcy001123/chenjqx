## Why

当前聊天接口的大模型返回是同步阻塞式的，用户需要等待完整响应生成后才能看到结果。这种模式在响应较长时会带来较差的用户体验。通过实现流式输出，可以让用户逐步看到模型生成的内容，提升交互体验。

## What Changes

- 修改后端大模型调用方式，支持HTTP流式数据传输
- 更新前端聊天界面，实时显示流式接收的内容
- 调整API接口以支持HTTP流式响应

## Capabilities

### New Capabilities
- `http-streaming`: 实现基于HTTP的流式数据传输机制
- `incremental-render`: 在前端逐块渲染接收到的文本内容

### Modified Capabilities
- `chat-interface`: 更新现有聊天接口规范以支持流式响应

## Impact

- 后端：需要修改LangChain集成和Express路由处理逻辑
- 前端：更新聊天组件和服务层以处理流式数据
- API：变更现有的POST /api/chat接口行为