echo "### $(hostname) $(date -u +%T) DASH read-only probe"
echo "DEVICE_METADATA switch_type=[$(redis-cli -n 4 hget 'DEVICE_METADATA|localhost' switch_type)] subtype=[$(redis-cli -n 4 hget 'DEVICE_METADATA|localhost' subtype)]"
echo "DASH keys APPL: $(redis-cli -n 0 keys 'DASH*' | wc -l)"
grep -o '"DPU_APPL_DB"' /var/run/redis/sonic-db/database_config.json 2>/dev/null || echo "(no DPU_APPL_DB in database_config.json)"
ps -eo args | grep orchagent | grep -v grep
grep -i "DpuOrchDaemon\|OrchDaemon init" /var/log/syslog* 2>/dev/null | head -2 || true
ls -la /usr/bin/syncd_dash 2>/dev/null | awk '{print $9, $5}'
