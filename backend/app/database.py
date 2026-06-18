"""
ChromaDB 向量数据库操作模块
负责：文档向量化、存储、检索、删除
"""
import os
import uuid
from typing import List, Dict, Any, Optional

import chromadb
from sentence_transformers import SentenceTransformer

# ---------- 配置 ----------
CHROMA_DB_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "chroma_db")
COLLECTION_NAME = "knowledge_base"

# ---------- 全局单例 ----------
_chroma_client = None
_collection = None
_embedding_model = None


def get_embedding_model():
    """获取 SentenceTransformer 模型（单例，避免重复加载）"""
    global _embedding_model
    if _embedding_model is None:
        # BAAI/bge-small-zh-v1.5：轻量级中文 Embedding 模型，约 400MB
        _embedding_model = SentenceTransformer('BAAI/bge-small-zh-v1.5')
    return _embedding_model


def get_chroma_client():
    """获取 ChromaDB 持久化客户端（单例）"""
    global _chroma_client
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(path=CHROMA_DB_DIR)
    return _chroma_client


def get_collection():
    """获取或创建 Collection（类似数据库中的表）"""
    global _collection
    if _collection is None:
        client = get_chroma_client()
        try:
            _collection = client.get_collection(COLLECTION_NAME)
        except:
            _collection = client.create_collection(COLLECTION_NAME)
    return _collection


def generate_embeddings(texts: List[str]) -> List[List[float]]:
    """将文本列表转换为向量列表"""
    model = get_embedding_model()
    # normalize_embeddings=True 使向量归一化，提高检索精度
    embeddings = model.encode(texts, normalize_embeddings=True)
    return embeddings.tolist()


def add_documents(
    documents: List[str],
    metadatas: List[Dict[str, Any]],
    ids: Optional[List[str]] = None
) -> List[str]:
    """
    添加文档到向量库
    - documents: 文档内容列表（已分块）
    - metadatas: 元数据列表（如来源文件名、块索引等）
    - ids: 可选，自定义 ID，不传则自动生成
    返回添加的文档 ID 列表
    """
    if not documents:
        return []

    if ids is None:
        ids = [str(uuid.uuid4()) for _ in documents]

    embeddings = generate_embeddings(documents)
    collection = get_collection()

    collection.add(
        ids=ids,
        documents=documents,
        metadatas=metadatas,
        embeddings=embeddings
    )
    return ids


def search_similar(query: str, top_k: int = 3) -> List[Dict[str, Any]]:
    """
    检索与查询最相似的文档块
    - query: 用户问题
    - top_k: 返回最相似的 k 个结果
    返回列表，每项包含 content, metadata, score
    """
    collection = get_collection()
    query_embedding = generate_embeddings([query])[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas", "distances"]
    )

    items = []
    if results['documents'] and results['documents'][0]:
        for i, doc in enumerate(results['documents'][0]):
            items.append({
                "content": doc,
                "metadata": results['metadatas'][0][i] if results['metadatas'] else {},
                "score": 1 - results['distances'][0][i] if results['distances'] else 0.0,
            })
    return items


def get_document_list() -> List[Dict[str, Any]]:
    """获取所有已索引文档的列表（按文件名去重）"""
    collection = get_collection()
    results = collection.get(include=["metadatas"])

    seen = {}
    for meta in results['metadatas']:
        filename = meta.get('source', 'unknown')
        if filename not in seen:
            seen[filename] = {
                "filename": filename,
                "chunk_count": 0,
                "uploaded_at": meta.get('uploaded_at', ''),
            }
        seen[filename]["chunk_count"] += 1

    return list(seen.values())


def delete_document(filename: str) -> int:
    """删除指定文档的所有向量块，返回删除的块数量"""
    collection = get_collection()
    results = collection.get(where={"source": filename}, include=["metadatas"])

    if results['ids']:
        collection.delete(ids=results['ids'])
        return len(results['ids'])
    return 0


def get_collection_count() -> int:
    """获取向量库中的文档块总数"""
    collection = get_collection()
    return collection.count()
