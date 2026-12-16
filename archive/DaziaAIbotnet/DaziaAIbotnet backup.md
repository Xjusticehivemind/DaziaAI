cd ~/skynetmtrix-n8n && \
docker exec daziaai-postgres pg_dump -U n8n -F c -d dazia_memory > latest_postgres_backup.dump && \
cd ~ && \
tar -czvf n8n_full_backup_$(date +%F).tar.gz skynetmtrix-n8n/
