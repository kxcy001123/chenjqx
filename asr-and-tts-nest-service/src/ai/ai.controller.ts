import { Controller, Get, Query, Sse } from '@nestjs/common';
import { AiService } from './ai.service';
import { from, map, Observable } from 'rxjs';
import { EventEmitter2 } from '@nestjs/event-emitter'
import { AI_TTS_STREAM_EVENT, type AiTtsStreamEvent } from 'src/common/stream-events';

@Controller('ai')
export class AiController {
    constructor(private readonly aiService: AiService, private readonly eventEmitter: EventEmitter2) {};

    @Sse('chat/stream')
    chatStream(@Query('query') query: string, @Query('ttsSessionId') ttsSessionId?: string): Observable<{data: string}>{
        
        const sessionId = ttsSessionId?.trim();
        if(sessionId){
            const startEvent: AiTtsStreamEvent = {
                type: 'start',
                sessionId,
                query
            };
            this.eventEmitter.emit(AI_TTS_STREAM_EVENT, startEvent)
        }
        
        return from(this.aiService.streamChain(query, sessionId)).pipe(
            map((chunk)=>{
                return {
                    data: chunk
                }
            })
        )
    }
    @Get('chat/generate-record')
    async chat(@Query('query') query: string){
        let response = await this.aiService.generateRecord(query);
        return response;
    }
}
