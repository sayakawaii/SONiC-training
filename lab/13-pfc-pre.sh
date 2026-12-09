P=Ethernet16
PO=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP $P); echo "port oid $PO"
redis-cli -n 4 hgetall "PORT|$P" | paste - - | grep -E "speed|admin|alias"
redis-cli -n 0 hget "PORT_TABLE:$P" oper_status
echo "cable: $(redis-cli -n 4 hget 'CABLE_LENGTH|AZURE' $P)"
redis-cli -n 4 keys "BUFFER_PG|$P|*"; redis-cli -n 4 keys "PORT_QOS_MAP|*"; redis-cli -n 4 keys 'PFC_WD*'
grep -E "^ *100000" /usr/share/sonic/hwsku/pg_profile_lookup.ini
echo "--- ASIC port attrs"; redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$PO" | paste - - | grep -E "PRIORITY_FLOW|QOS_|INGRESS_ACL|ADMIN" | cut -c1-120
echo "--- queues of port"
QL=$(redis-cli -n 1 hget "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$PO" SAI_PORT_ATTR_QOS_QUEUE_LIST); echo "QOS_QUEUE_LIST attr: ${QL:0:80}"
for k in $(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_QUEUE:*'); do v=$(redis-cli -n 1 hget $k SAI_QUEUE_ATTR_PORT); [ "$v" = "$PO" ] && echo "${k#ASIC_STATE:SAI_OBJECT_TYPE_QUEUE:} idx=$(redis-cli -n 1 hget $k SAI_QUEUE_ATTR_INDEX) type=$(redis-cli -n 1 hget $k SAI_QUEUE_ATTR_TYPE) prof=$(redis-cli -n 1 hget $k SAI_QUEUE_ATTR_BUFFER_PROFILE_ID)"; done | sort -t= -k2 -n | head -12
echo "--- COUNTERS maps"
redis-cli -n 2 hlen COUNTERS_QUEUE_NAME_MAP; redis-cli -n 2 hlen COUNTERS_QUEUE_INDEX_MAP; redis-cli -n 2 hlen COUNTERS_QUEUE_PORT_MAP; redis-cli -n 2 hlen COUNTERS_QUEUE_TYPE_MAP
redis-cli -n 2 hgetall COUNTERS_QUEUE_NAME_MAP | paste - - | grep "^$P:"
echo "--- FLEX_COUNTER_DB"
redis-cli -n 5 keys 'FLEX_COUNTER_GROUP_TABLE:*'
redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PFC_WD*' | wc -l
redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:*' | cut -d: -f2 | sort | uniq -c
redis-cli -n 5 hgetall 'FLEX_COUNTER_GROUP_TABLE:PFC_WD' | paste - - | cut -c1-100
echo "--- STATE/APPL pfcwd"; redis-cli -n 6 keys '*PFC*'; redis-cli -n 0 keys '*PFC_WD*'
echo "--- COUNTERS port PFC stats"; redis-cli -n 2 hgetall "COUNTERS:$PO" | paste - - | grep -E "PFC_3" 
redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|QUEUE' | paste - -; redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*'
ps -o pid,lstart,cmd -C orchagent | cut -c1-120; ps -o pid,lstart,cmd -C buffermgrd | cut -c1-80
