'use client';

import { useEffect, useRef, useState } from 'react';

const API_BASE = '';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: { text: string; source: string; score: number }[];
  tokens?: number;
}

export default function Ask() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 自动滚动到最新消息
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || loading) return;

    // 添加用户消息
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || '请求失败');
      }

      const data = await res.json();

      // 添加 AI 回复
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        sources: data.sources,
        tokens: data.usage?.total_tokens,
      }]);
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ 错误：${err.message}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">💬 知识库问答</h1>

      {/* 消息列表 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-4 h-[400px] overflow-y-auto mb-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 dark:text-gray-500 mt-32">
            输入问题开始问答 🤗
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* 引用来源 */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 text-xs opacity-75">
                    📖 来源: {msg.sources.map(s => s.source).join(', ')}
                  </div>
                )}

                {/* Token 消耗 */}
                {msg.tokens && (
                  <div className="mt-1 text-xs opacity-50">
                    消耗 {msg.tokens} tokens
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {/* 加载状态 */}
        {loading && (
          <div className="flex justify-start mb-4">
            <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl px-4 py-3 text-gray-500 dark:text-gray-400">
              🤔 思考中...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="flex gap-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入您的问题..."
          rows={2}
          className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition self-end h-[52px]"
        >
          发送
        </button>
      </div>
    </div>
  );
}
