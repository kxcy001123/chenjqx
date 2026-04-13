## Why

当前后端代码使用了混合的文件扩展名（如 `.js` 和 `.mjs`），这可能导致模块导入问题和维护困难。为了统一技术栈并提高代码一致性，需要将所有后端代码迁移到使用 `.mjs` 扩展名的 ES 模块。

## What Changes

- 将现有的 `.js` 文件重命名为 `.mjs`
- 更新所有相关的导入语句以符合 ES 模块语法
- 修改构建和运行脚本以支持新的模块系统

## Capabilities

### New Capabilities
- `backend-migration`: 迁移后端代码到 ES 模块系统

### Modified Capabilities
- 无

## Impact

- 影响所有后端代码文件及其相关依赖
- 需要更新 package.json 中的启动脚本
- 可能需要调整测试配置和构建工具设置