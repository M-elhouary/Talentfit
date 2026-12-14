# TalentFit ELK

Only three services stay running. Logstash collects application logs over Docker syslog and reads Nginx, PostgreSQL and Redis logs from shared volumes. Elasticsearch stores them in daily indices. Kibana displays them in **TalentFit Log Overview**.

For a team walkthrough, see [How TalentFit logs reach Kibana](../infrastructure/elk-stack/logstash/README.md).

## Start

Set STACK_VERSION, ELASTIC_PASSWORD and KIBANA_PASSWORD in the root `.env`. Run `make prod-up` for the complete stack or `make prod-elk-up` for ELK alone.

Use the full start command when application containers still use the old logging driver. ELK-only commands leave them unchanged.

Open [Kibana](http://localhost:5601) and sign in with your Elasticsearch account. In Discover, select `logstash-*`. Elasticsearch is available at [localhost:9200](http://localhost:9200). Both use HTTP on loopback. Keep access private because HTTP carries credentials unencrypted.

## Startup scripts

- `prepare.sh` validates the template and creates missing local credentials.
- `setup.py` prepares empty database log volumes, installs the shared index template and configures the Logstash and Kibana accounts.
- `kibana-setup.sh` imports the log overview if missing.

The health checks let Compose wait for startup. No ELK exporter or Prometheus network is required. Use `make prod-elk-ps` and `make prod-elk-logs` to troubleshoot.

The stack does not schedule snapshots, rotate source files or expire new indices. Storage grows until you manage it separately. Existing data and policies on previously deployed clusters are left intact. UDP delivery can lose events while Logstash is unavailable.
