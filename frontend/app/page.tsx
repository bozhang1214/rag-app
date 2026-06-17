import Link from 'next/link';

export default function Home() {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">
        📚 知识库问答系统 (RAG)
      </h1>
      <p className="text-gray-600 dark:text-gray-300 mb-8">
        上传您的文档，然后基于文档内容提问。系统会从文档中检索相关信息并生成答案。
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        {/* 文档管理卡片 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
            📄 文档管理
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
            支持上传 TXT、MD、PDF 文件，自动分块并建立向量索引。
          </p>
          <Link
            href="/documents"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            管理文档 →
          </Link>
        </div>

        {/* 问答卡片 */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
            💬 智能问答
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
            基于已索引的文档，提问并获得带引用来源的智能回答。
          </p>
          <Link
            href="/ask"
            className="inline-block bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
          >
            开始提问 →
          </Link>
        </div>
      </div>
    </div>
  );
}
