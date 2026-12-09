echo "=== date"; date
echo "=== processes"
ps -eo pid,args | grep -E "orchagent|syncd|snmp|telemetry|gnmi|counter" | grep -v grep | cut -c1-200
echo "=== supervisorctl status"
supervisorctl status 2>&1 | head -40
echo "=== DEBUG_COUNTER_CAPABILITIES (STATE_DB)"
for k in $(redis-cli -n 6 keys 'DEBUG_COUNTER_CAPABILITIES|*' | sort); do echo "-- $k"; redis-cli -n 6 hgetall "$k" | paste - - | cut -c1-400; done
echo "=== CONFIG_DB DEBUG_COUNTER"
redis-cli -n 4 keys 'DEBUG_COUNTER*'
echo "=== show dropcounters capabilities"
show dropcounters capabilities 2>&1 | head -40
echo "=== show dropcounters configuration"
show dropcounters configuration 2>&1 | head
echo "=== CRM Config"
redis-cli -n 4 hgetall 'CRM|Config' | paste - -
echo "=== CRM COUNTERS_DB keys"
redis-cli -n 2 keys 'CRM*' | sort
redis-cli -n 2 hgetall 'CRM:STATS' | paste - - | head -40
echo "=== crm show summary/resources"
crm show summary 2>&1
crm show resources all 2>&1 | head -50
echo "=== loglevels"
for k in $(redis-cli -n 4 keys 'LOGGER|*' | sort); do echo "$k $(redis-cli -n 4 hget $k LOGLEVEL)"; done
echo "=== swssloglevel -p"
swssloglevel -p 2>&1 | head -30
echo "=== sairedis.rec flex lines"
grep -c "FLEX_COUNTER" /var/log/swss/sairedis.rec
grep "FLEX_COUNTER" /var/log/swss/sairedis.rec | head -5 | cut -c1-300
echo "=== COUNTERS:oid key"
redis-cli -n 2 keys 'COUNTERS:oid*'
echo "=== COUNTERS_QUEUE_NAME_MAP sample + queue counters"
Q=$(redis-cli -n 2 hget COUNTERS_QUEUE_NAME_MAP Ethernet0:3); echo $Q; redis-cli -n 2 hgetall "COUNTERS:$Q" | paste - -
echo "=== COUNTERS_LAG_NAME_MAP"
redis-cli -n 2 hgetall COUNTERS_LAG_NAME_MAP | paste - -
echo "=== RATES:PORT"
redis-cli -n 2 hgetall RATES:PORT
echo "=== BGP"
vtysh -c 'show ip bgp summary' 2>&1 | tail -12
echo "=== DB list"
cat /var/run/redis/sonic-db/database_config.json 2>/dev/null | grep -A3 '"COUNTERS_DB"\|"FLEX_COUNTER_DB"\|"STATE_DB"' | head -20
