# OperateAI 项目

这是一个基于 Milvus 向量数据库的运维交付知识库问答系统。

## 技术栈

### 后端
- Node.js
- Express.js
- Milvus (向量存储与检索)
- LangChain (提示词工程)

### 前端
- React (18+)
- TypeScript
- Ant Design X (antdx)
- Axios

### 部署
- Docker (Milvus + 应用服务)
- Nginx (反向代理)

## 目录结构

```
operateai/
├── backend/          # 后端项目
├── frontend/         # 前端项目
├── docker-compose.yml # Docker 编排文件
├── nginx.conf        # Nginx 配置文件
└── README.md         # 项目说明文件
```

## 快速开始

1. 安装依赖 (使用 pnpm):
   ```bash
   cd backend && pnpm install
   cd ../frontend && pnpm install
   ```

2. 启动 Milvus 数据库:
   ```bash
   docker-compose up -d milvus etcd minio
   ```

3. 启动后端服务:
   ```bash
   cd backend && pnpm run dev
   ```
   

4. 启动前端服务:
   ```bash
   cd frontend && pnpm start
   ```
   

5. 访问应用:
   - 前端: http://localhost
   - 后端 API: http://localhost/api

## 配置说明

- Milvus 数据库运行在 `19530` 端口
- 后端服务运行在 `3000` 端口
- 前端服务运行在 `80` 端口
- Nginx 反向代理将 `/api/` 路径转发到后端服务