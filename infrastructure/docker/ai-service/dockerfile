FROM python:3.12-slim

WORKDIR /apps

COPY apps/ai-service/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY apps/ai-service/app ./app
COPY apps/ai-service/documents ./documents

EXPOSE 8000

CMD ["python", "-m", "app.main"]
