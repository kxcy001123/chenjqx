import React, { useState } from 'react';
import type { UploadProps } from 'antd';
import { Input, Button, Card, List, Typography, Upload, message, Spin, Collapse, Tabs } from 'antd';
import { UploadOutlined, QuestionCircleOutlined, MessageOutlined } from '@ant-design/icons';
import axios from 'axios';
import ChatInterface from './components/ChatInterface';
import { useChatStore } from './store/chatStore';
import { streamChatResponse } from './services/chatService';
import type { Message } from './components/ChatInterface/types';

const { TextArea } = Input;
const { Title, Paragraph } = Typography;
const { Panel } = Collapse;
const { TabPane } = Tabs;

const App: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [references, setReferences] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { messages, addMessage } = useChatStore();

  const handleAsk = async () => {
    if (!question.trim()) return;
    
    setLoading(true);
    try {
      // 添加用户消息到聊天记录
      addMessage({
        content: question,
        sender: 'user',
      });

      const response = await axios.post('/api/qna', { question });
      setAnswer(response.data.answer);
      setReferences(response.data.references || []);
      
      // 添加系统回复到聊天记录
      addMessage({
        content: response.data.answer,
        sender: 'system',
      });
    } catch (error) {
      console.error('Error asking question:', error);
      setAnswer('Sorry, there was an error processing your question.');
      
      // 添加错误消息到聊天记录
      addMessage({
        content: 'Sorry, there was an error processing your question.',
        sender: 'system',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChatSend = async (content: string) => {
    // 添加用户消息到聊天记录
    addMessage({
      content,
      sender: 'user',
    });

    try {
      // 创建临时消息ID用于更新
      const tempMessageId = Math.random().toString(36).substr(2, 9);
      addMessage({
        id: tempMessageId,
        content: '',
        sender: 'system',
      });

      let accumulatedContent = '';
      let cancelStream: (() => void) | null = null;
      
      // 使用流式处理
      cancelStream = await streamChatResponse(
        content,
        (chunk: string) => {
          accumulatedContent += chunk;

          // 更新消息内容
          useChatStore.setState((state) => ({
            messages: state.messages.map((msg) => {
              return msg.id === tempMessageId ? { ...msg, content: accumulatedContent } : msg;
            }),
          }));
        },
        (error: any) => {
          console.error('Error streaming message:', error);
          // 更新错误消息
          useChatStore.setState((state) => ({
            messages: state.messages.map((msg) =>
              msg.id === tempMessageId
                ? { ...msg, content: 'Sorry, there was an error processing your message.' }
                : msg
            ),
          }));
        },
        () => {
          // 完成回调
          console.log('Stream completed');
        }
      );
      
      // 可以在这里保存cancelStream函数，用于后续可能的中断操作
      // 例如：将cancelStream保存到状态中，当用户点击"停止"按钮时调用它
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleUpload: UploadProps['beforeUpload'] = async (file: File) => {
    setUploading(true);
    try {
      // 创建 FormData 对象用于文件上传
      const formData = new FormData();
      formData.append('file', file);
      
      // 发送文件上传请求
      await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      message.success('文件上传成功');
    } catch (error) {
      console.error('Error uploading file:', error);
      message.error('文件上传失败');
    } finally {
      setUploading(false);
    }
    
    return false; // 阻止自动上传
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <Title level={2}>数智医院运维交付知识库问答系统</Title>
      
      <Tabs defaultActiveKey="1">
        <TabPane tab={<span><QuestionCircleOutlined />问答</span>} key="1">
          <Card title="知识库文档上传" style={{ marginBottom: '20px' }}>
            <Spin spinning={uploading}>
              <Upload 
                beforeUpload={handleUpload}
                maxCount={1}
                accept=".txt,.md,.pdf"
              >
                <Button icon={<UploadOutlined />}>选择文件</Button>
              </Upload>
            </Spin>
          </Card>
          
          <Card title="提问" style={{ marginBottom: '20px' }}>
            <TextArea
              rows={4}
              placeholder="请输入您的运维相关问题..."
              value={question}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setQuestion(e.target.value)}
            />
            <Button 
              type="primary" 
              onClick={handleAsk} 
              loading={loading}
              style={{ marginTop: '10px' }}
            >
              提交问题
            </Button>
          </Card>

          {answer && (
            <Card 
              title={
                <span>
                  <QuestionCircleOutlined style={{ marginRight: '8px' }} />
                  回答
                </span>
              } 
              style={{ marginBottom: '20px' }}
            >
              <Paragraph>{answer}</Paragraph>
            </Card>
          )}

          {references.length > 0 && (
            <Card title="参考文档" style={{ marginBottom: '20px' }}>
              <Collapse>
                {references.map((item: any, index: number) => (
                  <Panel 
                    header={`参考文档 ${index + 1} (匹配度: ${item.score.toFixed(4)})`} 
                    key={index}
                  >
                    <div>{item.text}</div>
                  </Panel>
                ))}
              </Collapse>
            </Card>
          )}
        </TabPane>
        
        <TabPane tab={<span><MessageOutlined />聊天</span>} key="2">
          <div style={{ height: '600px' }}>
            <ChatInterface 
              messages={messages} 
              onSendMessage={handleChatSend} 
            />
          </div>
        </TabPane>
      </Tabs>
    </div>
  );
};

export default App;