FROM python:3.11-slim

WORKDIR /workspace

# 安装系统依赖（sqlite3 是 ChromaDB 所需）
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ sqlite3 libsqlite3-dev curl \
    && rm -rf /var/lib/apt/lists/*

# 使用清华镜像加速 pip
RUN pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 默认启动命令（docker-compose 会覆盖）
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
