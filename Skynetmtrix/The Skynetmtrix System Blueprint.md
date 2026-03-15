# SkynetMtrix System Blueprint

## Hardware Architecture
* **Asus Laptop (Host):** Serves as the primary server hosting the Docker environments. It runs the core automation engine (n8n) and the pgvector-enabled PostgreSQL database (`dazia_memory`), processing intensive data loads and handling AI/RAG queries.
* **ThinkPad (Client/Vault):** Acts as the primary client interacting with the system. It is where you likely interact with the n8n web interface or manage your Obsidian vault files that are continuously synced or accessed by the Host.

## Docker Stack Configuration

### `docker-compose.yml`
```yaml
version: '3.8'

services:
  postgres:
    image: pgvector/pgvector:pg16
    container_name: daziaai-postgres
    restart: always
    environment:
      - POSTGRES_USER=[HIDDEN]
      - POSTGRES_PASSWORD=[HIDDEN]
      - POSTGRES_DB=dazia_memory
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - n8n-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U [HIDDEN] -d dazia_memory"]
      interval: 10s
      timeout: 5s
      retries: 5
    ports:
      - "5432:5432"

  n8n:
    image: n8nio/n8n:latest
    container_name: daziaai-n8n
    restart: always
    ports:
      - "5678:5678"
    environment:
      # Basic n8n Configuration
      - N8N_HOST=n8n.daziaai.com
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://n8n.daziaai.com/
      - GENERIC_TIMEZONE=America/New_York
      
      # ===== CRITICAL: PostgreSQL Database Connection =====
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=dazia_memory
      - DB_POSTGRESDB_USER=[HIDDEN]
      - DB_POSTGRESDB_PASSWORD=[HIDDEN]
      # ===================================================
      
      # Execution Configuration
      - N8N_RESTRICT_FILE_ACCESS_TO=/home/node/obsidian;/home/node/.n8n-files;/home/node/.n8n
      - EXECUTIONS_MODE=regular
      - EXECUTIONS_TIMEOUT=300
      - EXECUTIONS_TIMEOUT_MAX=600
      - N8N_EXECUTE_COMMAND_ENABLED=true
      
    volumes:
      - ./n8n-data:/home/node/.n8n
      - "/home/skynetmtrix/Obsidian Vault:/home/node/obsidian"
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - n8n-network

volumes:
  n8n_data:
  postgres_data:

networks:
  n8n-network:
    driver: bridge
Ran command: `docker exec daziaai-postgres psql -U n8n -d dazia_memory -c "\d obsidian_notes"`

Here is the detailed Markdown documentation for your SkynetMtrix homelab setup, ready to be copied into your Obsidian vault:

```markdown
# SkynetMtrix System Blueprint

## Hardware Architecture
* **Asus Laptop (Host):** Serves as the primary server hosting the Docker environments. It runs the core automation engine (n8n) and the pgvector-enabled PostgreSQL database (`dazia_memory`), processing intensive data loads and handling AI/RAG queries.
* **ThinkPad (Client/Vault):** Acts as the primary client interacting with the system. It is where you likely interact with the n8n web interface or manage your Obsidian vault files that are continuously synced or accessed by the Host.

## Docker Stack Configuration

### `docker-compose.yml`
```yaml
version: '3.8'

services:
  postgres:
    image: pgvector/pgvector:pg16
    container_name: daziaai-postgres
    restart: always
    environment:
      - POSTGRES_USER=[HIDDEN]
      - POSTGRES_PASSWORD=[HIDDEN]
      - POSTGRES_DB=dazia_memory
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - n8n-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U [HIDDEN] -d dazia_memory"]
      interval: 10s
      timeout: 5s
      retries: 5
    ports:
      - "5432:5432"

  n8n:
    image: n8nio/n8n:latest
    container_name: daziaai-n8n
    restart: always
    ports:
      - "5678:5678"
    environment:
      # Basic n8n Configuration
      - N8N_HOST=n8n.daziaai.com
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://n8n.daziaai.com/
      - GENERIC_TIMEZONE=America/New_York
      
      # ===== CRITICAL: PostgreSQL Database Connection =====
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=dazia_memory
      - DB_POSTGRESDB_USER=[HIDDEN]
      - DB_POSTGRESDB_PASSWORD=[HIDDEN]
      # ===================================================
      
      # Execution Configuration
      - N8N_RESTRICT_FILE_ACCESS_TO=/home/node/obsidian;/home/node/.n8n-files;/home/node/.n8n
      - EXECUTIONS_MODE=regular
      - EXECUTIONS_TIMEOUT=300
      - EXECUTIONS_TIMEOUT_MAX=600
      - N8N_EXECUTE_COMMAND_ENABLED=true
      
    volumes:
      - ./n8n-data:/home/node/.n8n
      - "/home/skynetmtrix/Obsidian Vault:/home/node/obsidian"
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - n8n-network

volumes:
  n8n_data:
  postgres_data:

networks:
  n8n-network:
    driver: bridge
```

### Volume Mappings
*   **Postgres Data:**
    *   **Host:** Docker managed volume `postgres_data`
    *   **Container:** `/var/lib/postgresql/data`
*   **n8n System Data:**
    *   **Host:** `./n8n-data` (Relative to `/home/skynetmtrix/skynetmtrix-n8n/`)
    *   **Container:** `/home/node/.n8n`
*   **Obsidian Vault Access:**
    *   **Host:** `/home/skynetmtrix/Obsidian Vault`
    *   **Container:** `/home/node/obsidian`

## Network & Ports
All inter-container communication takes place securely over the isolated `n8n-network` bridge network.

| Service | Internal/Container Port | External/Host Port | Protocol / Purpose |
| :--- | :--- | :--- | :--- |
| **n8n Workflow Engine** | `5678` | `5678` | HTTP/HTTPS (Web UI & Webhooks) |
| **PostgreSQL Database** | `5432` | `5432` | TCP (Database connections) |

## RAG Workflow Details

### Database Structure: `obsidian_notes` Table
This table is utilized by the RAG workflow to parse unstructured note details and vectorize similarities matching the pgvector extension.
*   **`id`** (`uuid`): Primary key. Automatically generates default IDs via `gen_random_uuid()`.
*   **`text`** (`text`): Contains the textual chunk content of the Obsidian note.
*   **`metadata`** (`jsonb`): Stores structured metadata regarding the chunk (tags, source path, original filename, etc.).
*   **`embedding`** (`vector`): Extracted mathematical embedding representation populated by your specified LLM model.

### Obsidian Access Path for n8n
Because of the Docker bind mount mapping, n8n has secure directory-level access to process, read, and write content from nodes relying on local files.

To reference any markdown files located in your Obsidian vault inside of an n8n node, use the container path:
👉 **`/home/node/obsidian`**

*(For example, reading from a specific `Research` directory requires querying `/home/node/obsidian/Research/` inside your n8n workflows).*
```