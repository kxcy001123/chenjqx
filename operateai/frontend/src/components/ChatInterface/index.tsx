import React, { useEffect, useRef } from 'react';
import { Bubble, Sender } from '@ant-design/x';
import { Avatar } from 'antd';
import type { BubbleListProps, SenderProps } from '@ant-design/x';
import type { Message } from './types';
import MarkdownRenderer from '../MarkdownRenderer';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, onSendMessage }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 转换消息格式以适配 AntDX Bubble 组件
  const bubbleItems: BubbleListProps['items'] = messages.map(message => {
    // 处理流式内容更新，确保内容正确显示
    const content = typeof message.content === 'string' ? message.content : JSON.stringify(message.content);
    
    return {
      key: message.id,
      content: <MarkdownRenderer content={content} />,
      placement: message.sender === 'user' ? 'end' : 'start',
      avatar: (
        <Avatar
          src={message.sender === 'user'
            ? 'https://api.dicebear.com/7.x/miniavs/svg?seed=1'
            : 'https://api.dicebear.com/7.x/miniavs/svg?seed=2'}
          alt={message.sender === 'user' ? 'User' : 'Assistant'}
        />
      ),
      role: message.sender === 'user' ? 'user' : 'ai',
    };
  });

  // 滚动到最新消息
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 处理消息发送
  const handleSend: SenderProps['onSubmit'] = async (value) => {
    if (value.trim()) {
      onSendMessage(value);
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', height: '100%' }}>
        <Bubble.List items={bubbleItems} />
      </div>
      <div style={{ padding: '16px', borderTop: '1px solid #f0f0f0' }}>
        <Sender onSubmit={handleSend} />
      </div>
    </div>
  );
};

export default ChatInterface;