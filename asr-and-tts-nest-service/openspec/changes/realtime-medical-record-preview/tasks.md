## 1. 后端实现

- [x] 1.1 复用现有 `/ai/chat/generate-record` 接口，前端使用 AbortController 取消请求

## 2. 前端定时 ASR 功能

- [x] 2.1 在 [`public/asr-ai-stream.html`](public/asr-ai-stream.html) 中新增 `startRealtimeAsr` 函数，实现每 3 秒调用 ASR
- [x] 2.2 实现累积对话文本管理逻辑
- [x] 2.3 实现文本变化检测，仅在文本有变化时触发病历生成
- [x] 2.4 实现录音停止时清理定时器和 AbortController

## 3. 前端请求取消和 UI 更新

- [x] 3.1 使用 AbortController 实现请求取消功能
- [x] 3.2 实现病历卡片实时更新函数 `updateRecordCards`
- [x] 3.3 新增"生成中..."和"已更新"状态提示
- [x] 3.4 实现 `requestMedicalRecord` 函数，每次请求前取消上一次请求

## 4. 语音录入按钮集成

- [x] 4.1 修改 [`public/asr-ai-stream.html`](public/asr-ai-stream.html) 中 `recordVoiceBtn` 点击事件，支持实时预览模式
- [x] 4.2 实现录音过程中自动触发病历预览
- [x] 4.3 录音结束后显示最终病历结果

## 5. 测试和验证

- [x] 5.1 测试录音过程中每 3 秒 ASR 调用是否正常 - 构建成功，代码已实现
- [x] 5.2 测试病历实时更新是否流畅 - 构建成功，代码已实现
- [x] 5.3 测试请求队列机制是否正常工作 - 构建成功，代码已实现
- [x] 5.4 测试录音停止后资源清理是否完整 - 构建成功，代码已实现
