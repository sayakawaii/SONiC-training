echo "=== date"; date -u
echo "=== DEVICE_METADATA"; redis-cli -n 4 hgetall 'DEVICE_METADATA|localhost' | paste - -
echo "=== CONFIG_DB QoS/buffer key counts"
for t in DSCP_TO_TC_MAP TC_TO_QUEUE_MAP TC_TO_PRIORITY_GROUP_MAP MAP_PFC_PRIORITY_TO_QUEUE PFC_PRIORITY_TO_PRIORITY_GROUP_MAP DOT1P_TO_TC_MAP PORT_QOS_MAP QUEUE SCHEDULER WRED_PROFILE BUFFER_POOL BUFFER_PROFILE BUFFER_PG BUFFER_QUEUE BUFFER_PORT_INGRESS_PROFILE_LIST BUFFER_PORT_EGRESS_PROFILE_LIST CABLE_LENGTH PFC_WD DEFAULT_LOSSLESS_BUFFER_PARAMETER LOSSLESS_TRAFFIC_PATTERN; do
  echo "$t $(redis-cli -n 4 keys "$t|*" | wc -l)"; done
echo "=== keys sample"
redis-cli -n 4 keys 'DSCP_TO_TC_MAP|*'; redis-cli -n 4 keys 'TC_TO_*|*'; redis-cli -n 4 keys 'MAP_PFC*|*'
redis-cli -n 4 keys 'SCHEDULER|*'; redis-cli -n 4 keys 'WRED_PROFILE|*'; redis-cli -n 4 keys 'BUFFER_POOL|*'; redis-cli -n 4 keys 'BUFFER_PROFILE|*'
redis-cli -n 4 keys 'PORT_QOS_MAP|*' | head -5
redis-cli -n 4 keys 'BUFFER_PG|*' | head -5; redis-cli -n 4 keys 'BUFFER_QUEUE|*' | head -5
redis-cli -n 4 keys 'QUEUE|*' | head -5
redis-cli -n 4 keys 'PFC_WD*'
redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*'
echo "=== APPL_DB"
redis-cli -n 0 keys '*BUFFER*' | head -20
redis-cli -n 0 keys '*QOS*' | head; redis-cli -n 0 keys '*DSCP*' | head
echo "=== ASIC_DB qos objects"
for t in QOS_MAP SCHEDULER SCHEDULER_GROUP WRED BUFFER_POOL BUFFER_PROFILE INGRESS_PRIORITY_GROUP QUEUE; do echo "$t $(redis-cli -n 1 keys "ASIC_STATE:SAI_OBJECT_TYPE_${t}:*" | wc -l)"; done
echo "=== STATE_DB buffer"
redis-cli -n 6 keys '*BUFFER*' | head -20
redis-cli -n 6 keys '*PFC*' | head
echo "=== Ethernet0 port attrs (qos)"
P0=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); echo "$P0"
redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$P0" | paste - - | grep -iE 'qos|pfc|prio'
echo "=== processes"; ps aux | grep -E 'buffermgr|pfcwd' | grep -v grep
echo "=== buffermgrd cmdline"; cat /proc/$(pgrep -f buffermgrd | head -1)/cmdline | tr '\0' ' '; echo
echo "=== /usr/share/sonic/hwsku"; ls /usr/share/sonic/hwsku/ 2>&1 | head -30
echo "=== pfcwd"; pfcwd show config 2>&1 | head; pfcwd show stats 2>&1 | head
echo "=== COUNTERS queue/pg map sizes"
redis-cli -n 2 hlen COUNTERS_QUEUE_NAME_MAP; redis-cli -n 2 hlen COUNTERS_PG_NAME_MAP
redis-cli -n 2 hget COUNTERS_QUEUE_NAME_MAP Ethernet0:3; redis-cli -n 2 hget COUNTERS_PG_NAME_MAP Ethernet0:3
echo "=== FLEX_COUNTER_DB groups"; redis-cli -n 5 keys 'FLEX_COUNTER_GROUP_TABLE*'
redis-cli -n 5 hgetall 'FLEX_COUNTER_GROUP_TABLE:PFC_WD' | paste - -
