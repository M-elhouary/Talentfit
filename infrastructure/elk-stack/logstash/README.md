# How TalentFit logs reach Kibana

> Docker sends our four application logs to Logstash. Logstash also reads the Nginx, PostgreSQL and Redis log files. It identifies the service, extracts useful fields and removes the raw message. Elasticsearch stores the result in a daily index for that service. We use Kibana to search those indices.

## Follow one request

Suppose a user asks the AI gateway a question. Docker labels the gateway's log with `tf-prod-ai-gateway`. The application log might look like this.

```json
{"method":"POST","route":"/v1/ask","status_code":200,"latency_ms":125,"grounded":true}
```

| Step | What happens to this event |
|---|---|
| 1. [Input](pipeline/01-input.conf) | Logstash receives the Docker message on UDP port 5514 and tags it as an application log. |
| 2. [Filter](pipeline/02-filter.conf) | It reads `prod` and `ai-gateway` from the Docker tag, checks the environment and copies selected JSON fields. It removes the raw message before storage. |
| 3. [Output](pipeline/03-output.conf) | It sends the event to Elasticsearch. For an event dated 14 December 2026 UTC, the index is `logstash-ai-gateway-2026.12.14`. |

In Kibana, open **Discover**, select **logstash-*** and search for the gateway requests.

```kql
service: "ai-gateway" and route: "/v1/ask"
```

Add the columns `status_code`, `latency_ms` and `grounded`. The example shows a successful request that took 125 ms and used retrieved material.

## Where logs come from

| Source | How Logstash reads it | Fields to look at |
|---|---|---|
| Backend, frontend, AI service, AI gateway | Docker syslog on UDP 5514 | service, status_code, request_id when available |
| Nginx access | access_nginx.log | method, path, status |
| Nginx errors | error_nginx.log | log_level |
| PostgreSQL | /var/log/postgresql/*.log | postgres_level, postgres_process_id |
| Redis | /var/log/redis/*.log | redis_level, redis_role |

## Reading the configuration

[The pipeline list](config/pipelines.yml) loads the three numbered files as one pipeline named `talentfit`. Each event follows one matching branch in the filter.

- **dissect** splits the fixed Docker header into fields. The environment must match and the service must be one of the four application names.
- **json** reads structured app logs. The short Ruby block selects allowed fields and gives different spellings the same name. For example, `statusCode` becomes `status_code`.
- **grok** extracts fields from text logs using patterns. **date** sets the event time. **mutate** removes fields we do not store.
- **sincedb_path** records where each file reader stopped. Logstash resumes from that position after a restart.

To troubleshoot missing events, start with the time range in Discover, then check `make prod-elk-logs`. A tag such as `postgres_grok_failure` means the message arrived but its format did not match the filter.

All sources now share one pipeline. A configuration error can affect every source. Deploy the pipeline files, pipeline list and Compose health check together.
