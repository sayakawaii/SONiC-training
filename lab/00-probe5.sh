echo "=== CONFIG_DB_INITIALIZED"; redis-cli -n 4 get CONFIG_DB_INITIALIZED
echo "=== syslog by program"; awk "{print \$5}" /var/log/syslog | sed "s/\[.*//;s/:$//" | sort | uniq -c | sort -rn | head -12
echo "=== top WARNING msg"; grep -m3 " WARNING " /var/log/syslog | cut -c1-200
echo "=== recent syslog lines"; tail -4 /var/log/syslog | cut -c1-200
