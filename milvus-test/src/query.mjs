import 'dotenv/config';

import { MilvusClient, MetricType } from '@zilliz/milvus2-sdk-node';
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";

const COLLECTION_NAME = 'ai_diary';
const VECTOR_DIM = 1024;

const embeddings = new AlibabaTongyiEmbeddings({
  apiKey: process.env.TONGYI_API_KEY,
  modelName: "text-embedding-v3",
  cacheDirectory: "./models-cache",
  dimension: VECTOR_DIM,
});

const client = new MilvusClient({
    address: 'localhost:19530'
})

async function getEmbedding(text){
    const result = embeddings.embedQuery(text);
    return result;
}

async function main() {
    try {
        console.log('开始链接milvus...');
        await client.connectPromise;
        console.log('milvus链接成功');
        // 向量搜索
        const query = `我想看关于户外活动的日记`;
        const queryVector = await getEmbedding(query);

        const searchResult = await client.search({
            collection_name: COLLECTION_NAME,
            vector: queryVector,
            limit: 2,
            metric_type: MetricType.COSINE,
            output_fields: ['id', 'content', 'date', 'mood', 'tags']
        });

        console.log(searchResult);
        // 处理搜索结果
        
  

    } catch (error) {
        console.error('操作失败:', error);
    }
}

main()