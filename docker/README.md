# Aspen Discovery - Docker

## Quick Start

```bash
curl -O https://raw.githubusercontent.com/Aspen-Discovery/aspen-discovery/26.07.00/docker/docker-compose.yml
curl -O https://raw.githubusercontent.com/Aspen-Discovery/aspen-discovery/26.07.00/docker/files/env/default.env
cp default.env .env
```

Edit `.env` to set your site name, URL, and admin password, then start:

```bash
docker compose up -d
```

Wait for initialization to complete:
```bash
docker compose logs -f backend
# Look for: "Starting PHP-FPM in foreground mode..."
```

Access Aspen at http://localhost:85 (default credentials: `aspen_admin` / `secretPass123`)

## Environment Variables

### Site Settings

| Variable | Default | Description |
|----------|---------|-------------|
| `SITE_NAME` | `aspen` | Site identifier |
| `URL` | `http://localhost:85` | Public URL |
| `TITLE` | `Aspen Discovery` | Library title |
| `LIBRARY` | `Test Library` | Library name |
| `TZ` | `America/Argentina/Cordoba` | Container and PHP timezone |
| `ASPEN_ADMIN_PASSWORD` | `secretPass123` | Admin password — **change before going live** |
| `ASPEN_HOME` | `./aspen` | Directory where instance files are stored (conf, data, logs) |
| `ASPEN_ADMIN_PASSWORD` | `secretPass123` | Admin password |
| `SUPPORTING_COMPANY` | `ByWater Solutions` | Support company name |

### Database

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_HOST` | `db` | MariaDB hostname |
| `DATABASE_PORT` | `3306` | MariaDB port |
| `DATABASE_NAME` | `aspen` | Database name |
| `DATABASE_USER` | `aspenusr` | Database user |
| `DATABASE_PASSWORD` | `aspenpasswd` | Database password |
| `DATABASE_ROOT_PASSWORD` | `password` | MariaDB root password |
| `DATABASE_SSL_MODE` | `DISABLED` | When `DISABLED`, the mariadb CLI client connects with `--skip-ssl` (needed since mariadb-client 11.x defaults to requiring TLS). Set to `REQUIRED` only when the db service has TLS configured, e.g. via a compose overlay adding certs. |

### Services

| Variable | Default | Description |
|----------|---------|-------------|
| `SOLR_HOST` | `solr` | Solr hostname |
| `SOLR_PORT` | `8983` | Solr port |
| `PHP_FPM_HOST` | `backend` | PHP-FPM hostname |
| `PHP_FPM_PORT` | `9000` | PHP-FPM port |

### Docker Images

| Variable | Default | Description |
|----------|---------|-------------|
| `BACKEND_IMAGE_TAG` | `aspendiscovery/aspen:latest` | Backend image |
| `SOLR_IMAGE_TAG` | `aspendiscovery/solr:latest` | Solr image |
| `MARIADB_IMAGE` | `mariadb:10.5` | MariaDB image |

## Updating Configuration

Environment variables are synced to configuration files on every container start. To apply changes:

1. Edit your `.env` file
2. Recreate containers:
   ```bash
   docker compose up -d --force-recreate
   ```

**Supported variables for runtime updates:**
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD`
- `TZ`, `URL`, `TITLE`, `LIBRARY`
- `SOLR_HOST`, `SOLR_PORT`

**Note:** Changing database credentials requires the MariaDB user to already exist. MariaDB only creates users on first initialization.

## Scheduled Jobs

The cron container rebuilds `conf/crontab` (inside `ASPEN_HOME`) from the image on every start, so
don't edit it directly. To add site-specific jobs, put them in `conf/crontab_local`; it is appended to
the generated crontab. If a start replaces a crontab that differs from the image's version, the
previous file is kept as `conf/crontab.bak`.

## Services & Ports

| Service | Port | Description |
|---------|------|-------------|
| apache | 85 | Web interface |
| solr | 8983 | Search engine admin |
| backend | - | PHP-FPM (internal) |
| cron | - | Background tasks (internal) |
| db | 3306 | MariaDB (internal) |

## Common Commands

```bash
# View logs
docker compose logs -f backend

# Shell access
docker compose exec backend bash

# Stop services
docker compose down

# Apply configuration changes
docker compose up -d --force-recreate

# Full reset (delete all data)
docker compose down -v
rm -rf data/
```
