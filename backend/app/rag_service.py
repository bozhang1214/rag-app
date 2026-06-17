"""
RAG（检索增强生成）核心服务模块
流程：检索 → 构建 Prompt → 调用 LLM → 返回答案 + 来源
"""
import os
from typing import List, Dict, Any

from openai import OpenAI
from dotenv import load_dotenv

from app.database import search_similar, get_collection_count

load_dotenv()

DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
if not DEEPSEEK_API_KEY:
    raise ValueError("请在 .env 中设置 DEEPSEEK_API_KEY")

# ---------- 初始化 DeepSeek 客户端 ----------
client = OpenAI(
    api_key=DEEPSEEK_API_KEY,
    base_url="https://api.deepseek.com"
)

# ---------- Prompt 模板 ----------
SYSTEM_PROMPT = """你是一个专业的知识库问答助手。请根据以下上下文回答用户的问题。

规则：
1. 只根据提供的上下文回答问题，不要使用你自己的知识。
2. 如果上下文不包含相关信息，请回答："根据现有文档，无法回答该问题。"
3. 回答结尾必须列出引用的来源编号，格式如：`(来源: [1][2])`。
4. 保持回答简洁、准确。
"""


def build_prompt(question: str, contexts: List[Dict[str, Any]]) -> str:
    """构建包含上下文的完整 Prompt"""
    context_str = ""
    for i, ctx in enumerate(contexts, 1):
        source = ctx['metadata'].get('source', 'unknown')
        context_str += f"[{i}] (来自: {source})\n{ctx['content']}\n\n"

    return f"""{SYSTEM_PROMPT}

上下文：
{context_str}
用户问题：{question}
回答："""


def ask_question(question: str, top_k: int = 3) -> Dict[str, Any]:
    """
    RAG 问答主流程
    返回: { answer, sources, usage }
    """
    # 1. 检索相关文档块
    contexts = search_similar(question, top_k=top_k)

    # 2. 构建 Prompt
    prompt = build_prompt(question, contexts)

    # 3. 调用 DeepSeek API
    response = client.chat.completions.create(
        model="deepseek-v4-flash",
        messages=[
            {"role": "system", "content": "你是专业的知识库问答助手。"},
            {"role": "user", "content": prompt}
        ],
        temperature=0.3  # 降低随机性，提高准确性
    )

    answer = response.choices[0].message.content
    usage = {
        "prompt_tokens": response.usage.prompt_tokens,
        "completion_tokens": response.usage.completion_tokens,
        "total_tokens": response.usage.total_tokens
    }

    # 4. 格式化来源
    sources = [
        {
            "text": ctx['content'],
            "source": ctx['metadata'].get('source', 'unknown'),
            "score": round(ctx['score'], 4)
        }
        for ctx in contexts
    ]

    return {
        "answer": answer,
        "sources": sources,
        "usage": usage
    }


def get_stats() -> Dict[str, int]:
    """获取知识库统计信息"""
    return {"total_chunks": get_collection_count()}
