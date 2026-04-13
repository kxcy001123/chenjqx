## Why

当前前端应用在展示问答结果和知识库内容时，仅以纯文本形式呈现，无法很好地展现结构化信息。为了提升用户体验，特别是对于包含代码片段、列表、标题等富文本内容的知识文档，我们需要支持 Markdown 渲染功能。

## What Changes

- 引入一个成熟的 Markdown 渲染库（如 `react-markdown`）到前端项目中
- 更新聊天界面组件，使其能够正确解析并渲染包含 Markdown 语法的内容
- 确保渲染后的 Markdown 内容样式与现有 UI 风格保持一致

## Capabilities

### New Capabilities
- `markdown-render`: 实现前端对 Markdown 格式文本的解析与渲染能力

### Modified Capabilities
- 无

## Impact

- 前端代码：需要修改聊天界面组件以集成 Markdown 渲染功能
- 依赖项：将新增 Markdown 渲染相关的第三方库
- 样式：可能需要调整部分 CSS 样式以适配渲染后的内容