## ADDED Requirements

### Requirement: Tab 切换功能
系统 SHALL 在页面上提供"AI 问答"和"病历生成"两个 Tab 标签，允许用户在两个功能之间切换。

#### Scenario: 默认显示 AI 问答 Tab
- **WHEN** 用户打开页面
- **THEN** 系统默认显示"AI 问答" Tab 内容

#### Scenario: 切换到病历生成 Tab
- **WHEN** 用户点击"病历生成" Tab
- **THEN** 系统显示病历生成界面，隐藏 AI 问答界面

#### Scenario: 切换回 AI 问答 Tab
- **WHEN** 用户在病历生成 Tab 点击"AI 问答" Tab
- **THEN** 系统显示 AI 问答界面，隐藏病历生成界面

### Requirement: 语音录入医患对话
系统 SHALL 在病历生成 Tab 中提供语音录入功能，允许用户通过录音输入医患对话内容。

#### Scenario: 开始录音
- **WHEN** 用户点击"语音录入"按钮
- **THEN** 系统开始录音，按钮文字变为"停止录音"

#### Scenario: 停止录音并识别
- **WHEN** 用户点击"停止录音"按钮
- **THEN** 系统停止录音，调用语音识别接口，将识别结果显示在文本框中

#### Scenario: 语音识别失败
- **WHEN** 语音识别接口返回错误
- **THEN** 系统显示错误提示信息

### Requirement: 文字输入医患对话
系统 SHALL 在病历生成 Tab 中提供文本输入框，允许用户手动输入或编辑医患对话内容。

#### Scenario: 手动输入对话
- **WHEN** 用户在文本框中输入内容
- **THEN** 系统保存输入内容

#### Scenario: 编辑语音识别结果
- **WHEN** 语音识别完成后用户修改文本框内容
- **THEN** 系统保存修改后的内容

### Requirement: 生成病历
系统 SHALL 提供生成病历按钮，调用后端接口生成结构化病历。

#### Scenario: 成功生成病历
- **WHEN** 用户点击"生成病历"按钮且文本框有内容
- **THEN** 系统调用 `/ai/chat/generate-record` 接口，展示返回的病历内容

#### Scenario: 空内容提示
- **WHEN** 用户点击"生成病历"按钮且文本框为空
- **THEN** 系统显示"请输入医患对话内容"提示

#### Scenario: 生成中状态
- **WHEN** 病历正在生成中
- **THEN** 系统显示加载状态，禁用生成按钮

#### Scenario: 生成失败
- **WHEN** 病历生成接口返回错误
- **THEN** 系统显示错误提示信息

### Requirement: 展示病历结果
系统 SHALL 以卡片形式展示病历的五个字段：主诉、现病史、既往史、个人史、家族史。

#### Scenario: 展示完整病历
- **WHEN** 病历生成成功且所有字段都有内容
- **THEN** 系统以五个独立卡片展示各字段内容

#### Scenario: 展示部分空字段
- **WHEN** 病历中某些字段为空
- **THEN** 系统在该字段卡片中显示"未提及"
