import "dotenv/config";
import { MilvusClient, DataType, MetricType, IndexType } from '@zilliz/milvus2-sdk-node';

import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";

import chalk from 'chalk';

const COLLECTION_NAME = 'ai_diary';
const VECTOR_DIM = 1024;

const embeddings = new AlibabaTongyiEmbeddings({
    apiKey: process.env.TONGYI_API_KEY,
    modelName: "text-embedding-v3",
    cacheDirectory: "./models-cache",
    dimension: VECTOR_DIM,

});

const client = new MilvusClient({
    address: 'localhost:19530',
});


async function getEmbedding(text) {
    const result = await embeddings.embedQuery(text);
    return result;
}

async function main() {
    try {
        await client.connectPromise;
        const updateId = 'diary_001';
        const updatedContent = {
            id: updateId,
            content: '今天下了一整天的雨，心情很糟糕。工作上遇到了很多困难，感觉压力很大。一个人在家，感觉特别孤独。',
            date: '2026-01-11',
            mood: 'sad',
            tags: ['生活', '散步', '朋友']
        };

        const vector = await getEmbedding(updatedContent.content);
        const updateData = { ...updatedContent, vector };

        const result = await client.upsert({
            collection_name: COLLECTION_NAME,
            data: [updateData]
        })

        console.log('result', result)

    } catch (error) {

    }
}

main()