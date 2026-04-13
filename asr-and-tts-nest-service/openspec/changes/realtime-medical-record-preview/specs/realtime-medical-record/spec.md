## ADDED Requirements

### Requirement: SSE 实时病历推送
系统 SHALL 通过 SSE 接口推送实时病历更新到前端。

#### Scenario: 建立 SSE 连接
- **WHEN** 前端调用 `/ai/chat/realtime-record` SSE 接口
- **THEN** 系统建立 SSE 连接并保持连接状态

#### Scenario: 推送病历更新
- **WHEN** 病历生成完成
- **THEN** 系统通过 SSE 连接推送病历 JSON 数据到前端

#### Scenario: SSE 连接关闭
- **WHEN** 用户停止录音或关闭页面
- **THEN** 系统关闭 SSE 连接并释放资源

### Requirement: 请求队列管理
系统 SHALL 使用队列机制管理病历生成请求，确保请求顺序执行。

#### Scenario: 请求排队等待
- **WHEN** 上一次病历生成请求仍在处理中
- **THEN** 新请求进入队列等待，直到上一次请求完成

#### Scenario: 请求顺序执行
- **WHEN** 队列中有多个等待的请求
- **THEN** 系统按顺序依次处理每个请求

#### Scenario: 请求完成通知
- **WHEN** 病历生成请求完成
- **THEN** 系统更新 `isGenerating` 状态并处理队列中的下一个请求

### Requirement: 实时病历 UI 更新
系统 SHALL 在前端实时展示病历中间结果。

#### Scenario: 病历卡片实时更新
- **WHEN** 前端收到 SSE 推送的病历数据
- **THEN** 前端更新病历卡片显示最新内容

#### Scenario: 显示生成中状态
- **WHEN** 病历生成请求正在进行
- **THEN** 前端显示"正在生成病历..."状态提示

#### Scenario: 显示生成完成状态
- **WHEN** 病历生成请求完成并返回结果
- **THEN** 前端更新病历卡片并显示"病历已更新"提示

### Requirement: 病历数据格式
系统 SHALL 使用标准 JSON 格式返回病历数据。

#### Scenario: 返回完整病历结构
- **WHEN** 病历生成完成
- **THEN** 系统返回包含以下字段的 JSON 对象：
  - `chief_complaint`: 主诉
  - `present_disease_history`: 现病史
  - `past_disease_history`: 既往史
  - `personal_history`: 个人史
  - `family_history`: 家族史

#### Scenario: 空字段处理
- **WHEN** 某个病历字段无内容
- **THEN** 系统返回"未提及"作为该字段的值

### Requirement: 录音结束最终确认
系统 SHALL 在录音结束时提供最终病历确认。

#### Scenario: 录音结束显示最终结果
- **WHEN** 用户停止录音
- **THEN** 系统等待当前进行中的病历生成完成，并显示最终结果

#### Scenario: 最终结果可编辑
- **WHEN** 录音结束并显示最终病历结果
- **THEN** 用户可以编辑对话文本并重新生成病历
