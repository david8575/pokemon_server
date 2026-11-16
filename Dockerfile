FROM python:3.10-slim

WORKDIR /srv

# 패키지 먼저 설치 (코드만 바뀌면 이 층은 캐시 재사용)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY scripts ./scripts
COPY data ./data

EXPOSE 8001
# 시작할 때마다 data/ 를 Fuseki에 적재(PUT이라 중복 없음)한 뒤 서버 실행
CMD ["sh", "-c", "python -m scripts.load_fuseki && uvicorn app.main:app --host 0.0.0.0 --port 8001"]