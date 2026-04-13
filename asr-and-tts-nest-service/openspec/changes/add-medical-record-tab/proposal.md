## Why

当前系统已有 AI 问答功能（语音/文字输入，流式回复），但缺少病历生成能力。医生在诊疗过程中需要将医患对话转化为结构化病历，手动编写效率低下。通过复用现有的语音识别和 AI 能力，可以快速生成规范化的病历记录，提升医生工作效率。

## What Changes

- 在 `public/asr-ai-stream.html` 页面增加 Tab 切换功能，分为"AI 问答"和"病历生成"两个标签页
- 病历生成 Tab 支持语音录入医患对话内容，复用现有的 `/speech/asr` 接口
- 调用 `/ai/chat/generate-record` 接口生成结构化病历
- 展示病历结果，包含：主诉、现病史、既往史、个人史、家族史五个字段

## Capabilities

### New Capabilities

- `medical-record-generation`: 病历生成功能，支持语音录入医患对话并生成结构化病历

### Modified Capabilities

- 无（这是新增功能，不修改现有能力的需求）

## Impact

- **前端**: 修改 `public/asr-ai-stream.html`，增加 Tab 切换和病历生成功能
- **后端**: 无需修改，复用现有 `/speech/asr` 和 `/ai/chat/generate-record` 接口
- **依赖**: 无新增依赖
