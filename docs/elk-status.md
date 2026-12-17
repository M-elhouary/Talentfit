# TalentFit ELK

Only three services stay running. Logstash collects application logs over Docker syslog and reads Nginx, PostgreSQL and Redis logs from shared volumes. Elasticsearch stores them in daily indices. Kibana displays them in **TalentFit Log Overview**.

For a team walkthrough, see [How TalentFit logs reach Kibana](../infrastructure/elk-stack/logstash/README.md).

## Start

Configure the ELK section of the root `.env` using [.env.example](../.env.example). For a new deployment, generate each password and encryption key separately with `openssl rand -hex 32`. Keep these values across restarts and restrict access with `chmod 600 .env`.

When upgrading, copy the existing assignments from `infrastructure/elk-stack/.runtime/writer.env` and `kibana.env` into the matching fields in `.env`. Keep the original Kibana keys so encrypted saved objects remain readable. Run `make prod-up` for the complete stack or `make prod-elk-up` for ELK alone.

Use the full start command when application containers still use the old logging driver. ELK-only commands leave them unchanged.

Open [Kibana](http://localhost:5601) and sign in with your Elasticsearch account. In Discover, select **Talentfit Logs**. Elasticsearch is available at [localhost:9200](http://localhost:9200). Both use HTTP on loopback. Keep access private because HTTP carries credentials unencrypted.

The AI gateway uses local Docker logging. Run `docker logs ai_gateway` to inspect it. Logstash drops gateway events. The bundled Kibana dashboards and data view exclude historical gateway indices without deleting them.

Startup preserves existing dashboards. To update an existing installation, export any customizations first. In Kibana under **Stack Management → Saved Objects**, import `infrastructure/elk-stack/kibana/talentfit-log-overview.ndjson` followed by `talentfit-debug.ndjson` with overwrite enabled.

## Startup scripts

- `setup.py` prepares empty database log volumes, installs the shared index template and configures the Logstash and Kibana accounts.
- `kibana-setup.sh` imports the log overview if missing.

The health checks let Compose wait for startup. No ELK exporter or Prometheus network is required. Use `make prod-elk-ps` and `make prod-elk-logs` to troubleshoot.

By default the stack does not schedule snapshots, rotate source files or expire new indices. Storage grows until you manage it separately. Existing data and policies on previously deployed clusters are left intact. UDP delivery can lose events while Logstash is unavailable.

## Optional snapshot and lifecycle policies

Both startup commands build Elasticsearch from
`infrastructure/docker/elasticsearch/dockerfile`. The ELK Compose file mounts
the persistent `es_snapshots` volume at `/mnt/snapshot`. Local snapshots share
the host failure risk. Removing project volumes also removes these snapshots.

Review existing policy users before running the following command from
the repository root.

```sh
docker compose --project-directory "$PWD" --env-file .env -p talentfit_prod \
  -f infrastructure/elk-stack/compose.elk.yml \
  run --rm --no-deps elasticsearch-setup python -B /scripts/setup.py --install-policies
```

This replaces the `talentfit` repository registration, the `talentfit-daily` snapshot schedule
and the `talentfit-logs` lifecycle policy.
Snapshots run daily at 02:00 UTC with 30-day retention and 7 to 30 copies.
The lifecycle policy deletes managed indices after 30 days and a successful
snapshot. Installation leaves the shared index template unchanged and does
not attach the policy to any indices.
