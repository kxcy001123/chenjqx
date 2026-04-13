import { Injectable, Inject } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai'

import { PromptTemplate, ChatPromptTemplate } from '@langchain/core/prompts'
import { SystemMessage, HumanMessage } from '@langchain/core/messages'

import { StringOutputParser, StructuredOutputParser } from '@langchain/core/output_parsers'
import type { Runnable } from '@langchain/core/runnables'
import { EventEmitter2 } from '@nestjs/event-emitter';
import { z } from 'zod';
import { type AiTtsStreamEvent, AI_TTS_STREAM_EVENT } from '../common/stream-events';

@Injectable()
export class AiService {
    private readonly chain: Runnable;
    private readonly model: ChatOpenAI;
    private readonly medicalSystemPrompt = `
你是全科医生助理，负责根据医患对话来提取患者的主诉、现病史、既往史、个人史、家族史、其他信息。

【总体要求】
其他信息主要包括患者心理活动、查体信息、诊断思路、诊疗计划、医嘱等不应该被记录到现病史、既往史、个人史、家族史中的信息。
没有被问到的病史不要以"未提及XXX"或者"XXX未提及"的形式记录。
患者对某项内容作出肯定或否定陈述，则如实记录，不要遗漏，未被问及或未作答的内容一律不得记录。
所有的内容要符合医学的书写规范，不可以使用口语化的描述，比如拉肚子应该用腹泻表达，其它的类似情况同理。
不可以编造信息，只能基于对话内容进行提取，患者不存在的症状或者表述，禁止记录。
病例信息应该被正确归属到现病史、既往史、个人史、家族史中，同样的语料信息不要被重复归属到多个字段。

【主诉内容要求】
主诉：患者本次就诊最主要的症状或不适，必须简洁、符合医学用语规范，仅包含主要症状，不包括伴随症状。
采用「身体详细位置+症状/变化+持续时间」的格式表述，最多不超过3个症状。
若患者未明确描述具体持续时间，则不添加时间。
模糊时间如最近、近期等不写入主诉。
所有内容须严格基于患者原话，不得推断。

【现病史内容要求】
现病史：患者本次发病过程的客观描述，包括起病时间、主要症状、伴随症状、检查与治疗。
禁止包含既往史、个人史、家族史内容。
禁止口语化，禁止推断。
未提及内容不写。

【既往史内容要求】
既往史：包括慢性病史、手术史、外伤史、传染病史、输血史、过敏史等。
只记录医生问到且患者回答的内容。
若无任何相关信息，统一写“未提及”。

【个人史内容要求】
个人史：居留地、吸烟、饮酒、婚育、职业、毒物接触史、冶游史等。
若无任何相关信息，统一写“未提及”。

【家族史内容要求】
家族史：仅记录患者明确提及的家属患病情况。
若无任何相关信息，统一写“未提及”。

【其他信息内容要求】
其他信息：心理活动、查体、诊断思路、诊疗计划、医嘱等。
若无任何相关信息，统一写“未提及”。
`
    constructor(@Inject('CHAT_MODEL') model: ChatOpenAI, private readonly eventEmitter: EventEmitter2){
        const prompt = PromptTemplate.fromTemplate('请回答一下问题：\n\n{query}');
        this.model = model;
        this.chain = prompt.pipe(model).pipe(new StringOutputParser())
    }

    async *streamChain(query: string, ttsSessionId?: string): AsyncGenerator<string>{
        console.log('[AI Service] 发送给大模型的消息:', { query });
        const stream = await this.chain.stream({query});
        for await (const chunk of stream){
            if(ttsSessionId){
                const event: AiTtsStreamEvent = {
                    type: 'chunk',
                    sessionId: ttsSessionId,
                    chunk
                }
                this.eventEmitter.emit(AI_TTS_STREAM_EVENT, event)
            }
            yield chunk;
        }
    }

    async generateRecord(query: string){

        const parser = StructuredOutputParser.fromZodSchema(z.object({
            chief_complaint: z.string().describe('主诉'),
            present_disease_history: z.string().describe('现病史'),
            past_disease_history: z.string().describe('既往史'),
            personal_history: z.string().describe('个人史'),
            family_history: z.string().describe('家族史')
        }));

        const formatInstructions = parser.getFormatInstructions();
        const prompt = ChatPromptTemplate.fromMessages([
            ['system', this.medicalSystemPrompt],
            ['human', `医患对话内容：{dialogue}

{format_instructions}`]
        ]);

        const chain = prompt.pipe(this.model).pipe(parser);
        const result = await chain.invoke({dialogue: query, format_instructions: formatInstructions});

        return result;
    }

}
