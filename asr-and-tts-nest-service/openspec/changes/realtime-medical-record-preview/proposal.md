## Why

当前病历生成功能需要用户完成录音后才能看到病历结果，用户无法在录音过程中实时预览病历内容。这导致用户需要等待整个录音结束才能判断内容是否完整，如果发现问题需要重新录音，体验不够流畅。

实时病历预览功能可以让用户在录音过程中每隔 3 秒看到病历的中间结果，帮助用户及时了解病历生成进度，并在发现问题时可以立即补充或调整对话内容。

## What Changes

- 新增录音过程中定时 ASR 识别功能（每 3 秒调用一次）
- 新增基于部分对话内容的实时病历生成功能
- 新增前端实时展示病历中间结果的 UI 更新机制
- 新增 SSE 接口用于推送实时病历更新

## Capabilities

### New Capabilities

- `realtime-asr-preview`: 录音过程中定时调用 ASR 进行实时语音识别，支持增量文本累积
- `realtime-medical-record`: 基于实时 ASR 结果增量生成病历中间结果，通过 SSE 推送给前端

### Modified Capabilities

- `medical-record-generation`: 现有病历生成功能需要支持增量输入和实时输出

## Impact

- **前端**: [`public/asr-ai-stream.html`](public/asr-ai-stream.html) 需要新增实时病历预览 UI 和定时 ASR 调用逻辑
- **后端**: [`src/ai/ai.controller.ts`](src/ai/ai.controller.ts) 需要新增 SSE 接口用于实时病历推送
- **后端**: [`src/ai/ai.service.ts`](src/ai/ai.service.ts) 需要支持增量病历生成逻辑
- **API**: 新增 `/ai/chat/realtime-record` SSE 接口
