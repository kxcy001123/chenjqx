## Context

当前前端应用使用纯文本方式展示问答结果和知识库内容，缺乏对结构化信息的良好支持。为提升用户体验，特别是对于包含代码片段、列表、标题等富文本内容的知识文档，需要引入 Markdown 渲染功能。

现有的技术栈包括 React (18+) 和 TypeScript，以及 Ant Design X (antdx) 作为 UI 组件库。选择合适的 Markdown 渲染库是实现这一功能的关键步骤。

## Goals / Non-Goals

**Goals:**
- 在前端应用中集成 Markdown 渲染功能
- 确保渲染后的 Markdown 内容样式与现有 UI 风格保持一致
- 支持常见的 Markdown 语法，如标题、列表、代码块等

**Non-Goals:**
- 不涉及后端逻辑的修改
- 不改变现有的 API 接口设计
- 不添加自定义的 Markdown 扩展语法

## Decisions

1. **选择 Markdown 渲染库**：
   - 考虑到项目已使用 React 框架，决定采用 `react-markdown` 库来处理 Markdown 渲染。
   - 该库具有良好的社区支持和活跃的维护记录，并且可以很好地与 React 生态系统集成。
   - 另外，为了提供更好的代码块高亮效果，还将引入 `react-syntax-highlighter` 库。

2. **组件集成方案**：
   - 将在聊天界面组件中直接使用 `react-markdown` 来渲染消息内容。
   - 对于代码块，利用 `react-syntax-highlighter` 提供语法高亮功能。
   - 根据 Ant Design X 的设计风格定制 Markdown 元素的样式，确保整体视觉一致性。

3. **安全性考量**：
   - 使用 `react-markdown` 默认的安全特性，它会自动过滤掉潜在危险的 HTML 标签。
   - 如果未来有特殊需求必须允许某些内联 HTML，则会在严格控制下进行，并通过额外的安全检查。

## Risks / Trade-offs

- [风险] 新增第三方库可能会增加打包体积。
  - [缓解措施] 通过 Tree Shaking 和按需加载优化 bundle 大小。
  
- [权衡] 引入新的依赖项增加了项目的复杂性。
  - [缓解措施] 选择成熟稳定的库，并编写清晰的文档说明其用途及配置方法。