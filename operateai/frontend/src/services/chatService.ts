// chatService.ts
import axios from 'axios';

/**
 * 流式处理聊天响应
 * @param question 用户问题
 * @param onChunkReceived 回调函数，每次接收到数据块时调用
 * @param onError 错误处理回调
 * @param onCompletion 完成回调
 * @returns 用于取消请求的函数
 */
export async function streamChatResponse(
  question: string,
  onChunkReceived: (chunk: string) => void,
  onError: (error: any) => void,
  onCompletion?: () => void
): Promise<() => void> {
  const controller = new AbortController();
  const signal = controller.signal;

  try {
    const fetchResponse = await fetch('/api/qna', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
      signal,
    });

    if (!fetchResponse.body) {
      throw new Error('ReadableStream not supported in this browser.');
    }

    const reader = fetchResponse.body.getReader();
    const decoder = new TextDecoder('utf-8');

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        onChunkReceived(chunk);
      }
      
      // 完成回调
      onCompletion?.();
    } catch (error: any) {
      // 检查是否是用户中断错误
      if (error.name === 'AbortError') {
        console.log('Stream reading aborted');
      } else {
        throw error;
      }
    } finally {
      reader.releaseLock();
    }
  } catch (error: any) {
    // 检查是否是用户中断错误
    if (error.name !== 'AbortError') {
      onError(error);
    }
  }
  
  // 返回取消函数
  return () => controller.abort();
}