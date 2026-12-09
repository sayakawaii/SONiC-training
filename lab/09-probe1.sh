echo "=== date"; date
echo "=== hostname"; hostname
echo "=== FLEX_COUNTER_TABLE CONFIG_DB"
for k in $(redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*' | sort); do echo "-- $k"; redis-cli -n 4 hgetall "$k" | paste - -; done
echo "=== counterpoll show"
counterpoll show 2>&1
echo "=== FLEX_COUNTER_DB keys (db 5) group"
redis-cli -n 5 keys 'FLEX_COUNTER_GROUP_TABLE:*' | sort
for k in $(redis-cli -n 5 keys 'FLEX_COUNTER_GROUP_TABLE:*' | sort); do echo "-- $k"; redis-cli -n 5 hgetall "$k" | paste - - | cut -c1-200; done
echo "=== FLEX_COUNTER_DB key count by prefix"
redis-cli -n 5 keys '*' | awk -F: '{print $1}' | sort | uniq -c
echo "=== sample FLEX_COUNTER_TABLE PORT_STAT_COUNTER"
K=$(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:*' | head -1); echo $K; redis-cli -n 5 hgetall "$K" | cut -c1-300
echo "=== COUNTERS_DB key count by prefix"
redis-cli -n 2 keys '*' | awk -F: '{print $1}' | sort | uniq -c
echo "=== COUNTERS_PORT_NAME_MAP"
redis-cli -n 2 hgetall COUNTERS_PORT_NAME_MAP | paste - - | sort | head -40
echo "=== other name maps"
redis-cli -n 2 keys 'COUNTERS_*MAP*' | sort
for m in COUNTERS_QUEUE_NAME_MAP COUNTERS_PG_NAME_MAP COUNTERS_RIF_NAME_MAP COUNTERS_BUFFER_POOL_NAME_MAP COUNTERS_DEBUG_NAME_PORT_STAT_MAP COUNTERS_DEBUG_NAME_SWITCH_STAT_MAP; do echo "-- $m hlen=$(redis-cli -n 2 hlen $m)"; redis-cli -n 2 hgetall $m | paste - - | head -3; done
echo "=== Ethernet0 oid"
OID=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); echo $OID
echo "=== COUNTERS:$OID"
redis-cli -n 2 hgetall "COUNTERS:$OID" | paste - - | sort | head -60
echo "=== RATES:$OID"
redis-cli -n 2 hgetall "RATES:$OID" | paste - -
echo "=== RATES:$OID:PORT"
redis-cli -n 2 hgetall "RATES:$OID:PORT" | paste - -
echo "=== RATES keys sample"
redis-cli -n 2 keys 'RATES*' | head -5
echo "=== PORT_PHY / other"
redis-cli -n 2 keys 'COUNTERS:oid*' | wc -l
echo "=== show interfaces counters"
show interfaces counters 2>&1 | head -20
echo "=== portstat -a"
portstat 2>&1 | head -12
echo "=== lua scripts"
ls /usr/share/sonic/ 2>/dev/null
docker ps 2>/dev/null | head -2
ls /usr/share/swss/ 2>/dev/null | head -50
