## ADDED Requirements

### Requirement: 定时 ASR 识别
系统 SHALL 在录音过程中每 3 秒自动调用一次 ASR 服务进行语音识别。

#### Scenario: 录音开始后定时触发 ASR
- **WHEN** 用户在病历 Tab 点击"语音录入"开始录音
- **THEN** 系统每 3 秒自动获取当前录音数据并调用 ASR 服务进行识别

#### Scenario: 录音停止后终止定时 ASR
- **WHEN** 用户点击"停止录音"按钮
- **THEN** 系统立即停止定时 ASR 调用

### Requirement: 增量文本累积
系统 SHALL 将每次 ASR 识别的结果累积到对话文本中。

#### Scenario: ASR 结果累积
- **WHEN** ASR 服务返回识别文本
- **THEN** 系统将识别文本追加到累积对话文本末尾

#### Scenario: 空识别结果处理
- **WHEN** ASR 服务返回空文本
- **THEN** 系统不更新累积对话文本，继续下一次 ASR 调用

### Requirement: 文本变化检测
系统 SHALL 仅在累积对话文本有变化时才触发病历生成。

#### Scenario: 文本有变化时触发生成
- **WHEN** 新的 ASR 识别结果导致累积对话文本发生变化
- **THEN** 系统触发病历生成流程

#### Scenario: 文本无变化时跳过生成
- **WHEN** ASR 识别结果与上次相同，累积对话文本无变化
- **THEN** 系统跳过本次病历生成，等待下一次 ASR 调用

### Requirement: ASR 识别状态提示
系统 SHALL 向用户显示当前 ASR 识别状态。

#### Scenario: 显示识别中状态
- **WHEN** ASR 请求正在进行
- **THEN** 前端显示"语音识别中..."状态提示

#### Scenario: 显示识别完成状态
- **WHEN** ASR 请求完成并返回结果
- **THEN** 前端更新状态提示并显示当前累积的对话文本
