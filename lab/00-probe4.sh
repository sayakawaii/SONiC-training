echo "=== boot: supervisord spawned (Nov 30)"; grep -E 'Nov 30 03:3[2-4].*(spawned:|entered RUNNING)' /var/log/syslog | grep spawned | awk '{print $3, $0}' | sed -E 's/^([^ ]+) .*spawned: (.*)/\1 spawned \2/' | head -40
echo "=== boot: first orchagent / syncd lines"; grep -m3 -E 'Nov 30 03:3[2-4].*#orchagent.*(Starting|Get switch|Create a switch|init)' /var/log/syslog
grep -m3 -E 'Nov 30 03:3[2-4].*#syncd.*(main|create switch|Start)' /var/log/syslog
echo "=== boot: config load"; grep -m5 -E 'Nov 30 03:3[2-4].*(configdb-load|CONFIG_DB_INITIALIZED|config load)' /var/log/syslog
echo "=== PortInitDone"; redis-cli -n 0 hgetall PORT_TABLE:PortInitDone; redis-cli -n 0 hgetall PORT_TABLE:PortConfigDone
echo "=== CONFIG_DB_INITIALIZED"; redis-cli -n 4 hgetall CONFIG_DB_INITIALIZED
echo "=== FEATURE|swss"; redis-cli -n 4 hgetall 'FEATURE|swss'
echo "=== WARM_RESTART_TABLE|orchagent"; redis-cli -n 6 hgetall 'WARM_RESTART_TABLE|orchagent'
echo "=== LOGGER keys sample"; redis-cli -n 4 keys 'LOGGER|*' | sort | head -12
echo "=== configdb-load.sh"; cat /usr/bin/configdb-load.sh
echo "=== ROUTE_TABLE sample"; redis-cli -n 0 hgetall 'ROUTE_TABLE:192.168.2.0/24'
echo "=== log sizes"; ls -la /var/log/frr /var/log/supervisor /var/log/sai_failure_dump; wc -l /var/log/swss/swss.rec /var/log/swss/sairedis.rec
echo "=== syslog line count / programs"; wc -l /var/log/syslog; awk '{print $5}' /var/log/syslog | sed 's/\[.*//;s/:$//' | sort | uniq -c | sort -rn | head -12
