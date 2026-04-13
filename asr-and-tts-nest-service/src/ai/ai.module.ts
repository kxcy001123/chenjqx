import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

import { ConfigService } from'@nestjs/config';
import { ChatOpenAI } from'@langchain/openai';

@Module({
  controllers: [AiController],
  providers: [AiService, {
    provide: 'CHAT_MODEL',
    useFactory(configService: ConfigService) {
      const apiKey = configService.get<string>('OPENAI_API_KEY');
      const MODEL_NAME = configService.get<string>('MODEL_NAME');
      const baseURL = configService.get<string>('OPENAI_BASE_URL');

      return new ChatOpenAI({
        model: MODEL_NAME,
        apiKey,
        configuration: {
          baseURL
        }
      });
    },
    inject: [ConfigService]
  }]
})
export class AiModule {}
