import { create } from 'zustand';
import { Message } from '../components/ChatInterface/types';

interface ChatState {
  messages: Message[];
  addMessage: (message: Omit<Message, 'id' | 'timestamp'> | Message) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  addMessage: (message) => set((state) => {
    // 如果消息已经包含id和timestamp，则直接使用
    const newMessage = 'id' in message 
      ? message
      : {
          ...message,
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date(),
        };
        console.log('添加消息，ID:', newMessage.id);
    return {
      messages: [
        ...state.messages,
        newMessage,
      ],
    };
  }),
  clearMessages: () => set({ messages: [] }),
}));