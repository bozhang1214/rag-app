"""
FastAPI 主应用
提供 RESTful API：问答、文档上传、文档管理
"""
import os
import tempfile
import shutil

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import TextLoader, PyPDFLoader

from app.database import add_documents, get_document_list, delete_document
from app.rag_service import ask_question, get_stats

# ---------- 数据模型 ----------
class AskRequest(BaseModel):
    question: str


class SourceItem(BaseModel):
    text: str
    source: str
    score: float


class AskResponse(BaseModel):
    answer: str
    sources: List[SourceItem]
    usage: dict


# ---------- FastAPI 应用 ----------
app = FastAPI(title="RAG 知识库问答 API", version="1.0.0")

# CORS 配置（开发环境允许所有来源，生产环境请限制）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- 文本分割器配置 ----------
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=50,
    separators=["\n\n", "\n", "。", "！", "？", "；", "，", " ", ""],
    length_function=len,
)


# ---------- API 端点 ----------
@app.post("/ask", response_model=AskResponse)
async def ask(request: AskRequest):
    """RAG 问答接口"""
    try:
        result = ask_question(request.question)
        return AskResponse(
            answer=result["answer"],
            sources=[SourceItem(**s) for s in result["sources"]],
            usage=result["usage"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """上传文档并索引到向量库"""
    filename = file.filename or "unknown"
    ext = os.path.splitext(filename)[1].lower()

    # 检查文件类型
    if ext not in ['.txt', '.md', '.pdf']:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的文件类型: {ext}，仅支持 .txt, .md, .pdf"
        )

    # 保存临时文件
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        # 根据文件类型选择加载器
        if ext == '.pdf':
            loader = PyPDFLoader(tmp_path)
        else:
            loader = TextLoader(tmp_path, encoding="utf-8")

        documents = loader.load()

        # 文本分块
        chunks = text_splitter.split_documents(documents)

        if not chunks:
            raise HTTPException(status_code=400, detail="无法从文档中提取内容")

        # 准备数据
        docs = [chunk.page_content for chunk in chunks]
        metadatas = [
            {
                "source": filename,
                "chunk_index": i,
                "uploaded_at": "now"
            }
            for i in range(len(chunks))
        ]

        # 添加到向量库
        add_documents(docs, metadatas)

        return {
            "success": True,
            "message": f"文档 '{filename}' 索引成功",
            "chunk_count": len(chunks),
            "total_chunks": get_stats()["total_chunks"]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        # 清理临时文件
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)


@app.get("/documents")
async def list_documents():
    """获取已索引文档列表"""
    return {"documents": get_document_list()}


@app.delete("/documents/{filename}")
async def delete_document_by_name(filename: str):
    """删除指定文档"""
    deleted_count = delete_document(filename)
    if deleted_count == 0:
        raise HTTPException(status_code=404, detail=f"文档 '{filename}' 不存在")
    return {
        "success": True,
        "message": f"已删除文档 '{filename}'，共 {deleted_count} 个块"
    }


@app.get("/stats")
async def get_stats_endpoint():
    """获取知识库统计信息"""
    return get_stats()


@app.get("/health")
async def health():
    """健康检查"""
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
