'use client';

import { useEffect, useState } from 'react';

const API_BASE = '';

interface Document {
  filename: string;
  chunk_count: number;
  uploaded_at: string;
}

export default function Documents() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // 加载文档列表
  const fetchDocuments = async () => {
    try {
      const res = await fetch(`/api/documents`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('获取文档列表失败', err);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // 上传文档
  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage({ type: 'error', text: '请先选择文件' });
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setUploading(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: `✅ ${data.message} (${data.chunk_count} 个块)` });
        setSelectedFile(null);
        fetchDocuments(); // 刷新列表
      } else {
        setMessage({ type: 'error', text: `❌ ${data.detail || '上传失败'}` });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: `❌ 上传失败: ${err.message}` });
    } finally {
      setUploading(false);
    }
  };

  // 删除文档
  const handleDelete = async (filename: string) => {
    if (!confirm(`确定要删除 "${filename}" 吗？`)) return;

    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setMessage({ type: 'success', text: `✅ 已删除 "${filename}"` });
        fetchDocuments();
      } else {
        const data = await res.json();
        setMessage({ type: 'error', text: `❌ ${data.detail || '删除失败'}` });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: `❌ 删除失败: ${err.message}` });
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">📄 文档管理</h1>

      {/* 上传区域 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700 mb-6">
        <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">上传文档</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          支持 TXT、MD、PDF 格式，文件将自动分块并建立向量索引。
        </p>

        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="file"
            accept=".txt,.md,.pdf"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-300"
          />
          <button
            onClick={handleUpload}
            disabled={uploading || !selectedFile}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {uploading ? '上传中...' : '上传并索引'}
          </button>
          {selectedFile && (
            <span className="text-sm text-gray-600 dark:text-gray-400">
              已选: {selectedFile.name}
            </span>
          )}
        </div>

        {/* 消息提示 */}
        {message && (
          <div className={`mt-3 p-3 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300'
              : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300'
          }`}>
            {message.text}
          </div>
        )}
      </div>

      {/* 文档列表 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">已索引文档</h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">{documents.length} 个文档</span>
        </div>

        {documents.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-400">
            暂无文档，请上传
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {documents.map((doc) => (
              <div key={doc.filename} className="px-6 py-4 flex justify-between items-center">
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">{doc.filename}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {doc.chunk_count} 个块
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(doc.filename)}
                  className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium"
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
