d() { echo "-- $1 [db$2]"; redis-cli -n $2 hgetall "$1" | paste - - ; }
echo "##### CONFIG_DB maps"
d 'DSCP_TO_TC_MAP|AZURE' 4 | head -70
d 'TC_TO_QUEUE_MAP|AZURE' 4
d 'TC_TO_PRIORITY_GROUP_MAP|AZURE' 4
d 'MAP_PFC_PRIORITY_TO_QUEUE|AZURE' 4
d 'PFC_PRIORITY_TO_PRIORITY_GROUP_MAP|AZURE' 4
redis-cli -n 4 keys 'PFC_PRIORITY_TO_PRIORITY_GROUP_MAP|*'; redis-cli -n 4 keys 'DOT1P_TO_TC_MAP|*'
d 'PORT_QOS_MAP|global' 4
redis-cli -n 4 keys 'QUEUE|*'; for k in $(redis-cli -n 4 keys 'QUEUE|*'); do d "$k" 4; done
d 'SCHEDULER|scheduler.0' 4; d 'SCHEDULER|scheduler.1' 4
d 'WRED_PROFILE|AZURE_LOSSLESS' 4
echo "##### CONFIG_DB buffers"
for k in $(redis-cli -n 4 keys 'BUFFER_POOL|*' | sort); do d "$k" 4; done
for k in $(redis-cli -n 4 keys 'BUFFER_PROFILE|*' | sort); do d "$k" 4; done
d 'BUFFER_PG|Ethernet0|0' 4
d 'BUFFER_QUEUE|Ethernet0|0-2' 4; d 'BUFFER_QUEUE|Ethernet0|3-4' 4; d 'BUFFER_QUEUE|Ethernet0|5-6' 4
redis-cli -n 4 keys 'BUFFER_PORT_*'; for k in $(redis-cli -n 4 keys 'BUFFER_PORT_*'); do d "$k" 4; done
redis-cli -n 4 keys 'CABLE_LENGTH|*'; d 'CABLE_LENGTH|AZURE' 4 | head -8
redis-cli -n 4 keys 'DEFAULT_LOSSLESS*'; for k in $(redis-cli -n 4 keys 'DEFAULT_LOSSLESS*'); do d "$k" 4; done
for k in $(redis-cli -n 4 keys 'LOSSLESS_TRAFFIC*'); do d "$k" 4; done
for k in $(redis-cli -n 4 keys 'PFC_WD*'); do d "$k" 4; done
d 'PORT|Ethernet0' 4
echo "##### APPL_DB"
redis-cli -n 0 keys 'BUFFER_POOL_TABLE*'; redis-cli -n 0 keys 'BUFFER_PROFILE_TABLE*'
d 'BUFFER_PROFILE_TABLE:ingress_lossy_profile' 0
d 'BUFFER_PG_TABLE:Ethernet0:0' 0
d 'BUFFER_QUEUE_TABLE:Ethernet0:3-4' 0
redis-cli -n 0 keys '*MAP*' | head
echo "##### ASIC_DB"
for t in QOS_MAP SCHEDULER WRED BUFFER_POOL BUFFER_PROFILE; do for k in $(redis-cli -n 1 keys "ASIC_STATE:SAI_OBJECT_TYPE_${t}:*"); do echo "-- $k"; redis-cli -n 1 hgetall $k | paste - - | cut -c1-200; done; done
echo "--- one IPG of Ethernet0 / one queue"
P0=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0)
redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP:*' | head -3
for k in $(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP:*'); do v=$(redis-cli -n 1 hget $k SAI_INGRESS_PRIORITY_GROUP_ATTR_PORT); if [ "$v" = "$P0" ]; then echo "-- $k"; redis-cli -n 1 hgetall $k | paste - -; fi; done
echo "##### STATE_DB"
d 'BUFFER_MAX_PARAM_TABLE|Ethernet0' 6
redis-cli -n 6 keys '*BUFFER*' | sed 's/|.*//' | sort | uniq -c
redis-cli -n 6 keys '*QOS*' | head; redis-cli -n 6 keys 'PFC*' | head
echo "##### COUNTERS"
redis-cli -n 2 hgetall COUNTERS_QUEUE_NAME_MAP | paste - - | head -5
redis-cli -n 2 keys 'COUNTERS_PG*' | head; redis-cli -n 2 keys 'COUNTERS_QUEUE*' | head
redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PFC_WD*' | head -5
redis-cli -n 5 hgetall 'FLEX_COUNTER_GROUP_TABLE:QUEUE_STAT_COUNTER' | paste - - | cut -c1-150
redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|QUEUE' | paste - -; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|PFCWD' | paste - -; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|PG_WATERMARK' | paste - -
echo "##### buffermgrd lookup file"; cat /usr/share/sonic/hwsku/pg_profile_lookup.ini
