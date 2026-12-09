P=Ethernet16
PO=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP $P)
PROF=pg_lossless_100000_5m_profile
SR=/var/log/swss/sairedis.rec; SW=/var/log/swss/swss.rec
d() { echo "-- $1 [db$2]"; redis-cli -n $2 hgetall "$1" | paste - - ; }
mark() { SRM=$(wc -l < $SR); SWM=$(wc -l < $SW); SLM=$(wc -l < /var/log/syslog); }
since() { echo "--- swss.rec"; tail -n +$((SWM+1)) $SW | cut -c1-200
          echo "--- sairedis.rec"; tail -n +$((SRM+1)) $SR | grep -v '|g|\|G|' | cut -c1-200
          echo "--- syslog"; tail -n +$((SLM+1)) /var/log/syslog | grep -E "orchagent|buffermgrd|syncd" | grep -v HOSTIF | cut -c1-220; }
asicport() { redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$PO" | paste - - | grep -E "PRIORITY_FLOW|QOS_" ; }
wdq() { for k in $(redis-cli -n 2 --scan --pattern 'COUNTERS:oid:0x15*'); do [ "$(redis-cli -n 2 hexists $k PFC_WD_ACTION)" = 1 ] && echo $k; done; }

echo "##### $(date -u) BASELINE"
redis-cli -n 4 keys '*' | sort > /tmp/lab13p_cfg_before.txt; wc -l < /tmp/lab13p_cfg_before.txt
echo "cable=$(redis-cli -n 4 hget 'CABLE_LENGTH|AZURE' $P)"; redis-cli -n 4 keys "BUFFER_PG|$P|*"; redis-cli -n 4 exists "PORT_QOS_MAP|$P" "PFC_WD|$P" "BUFFER_PROFILE|$PROF"
echo "port attrs:"; asicport; echo "(end)"
for t in BUFFER_PROFILE BUFFER_POOL; do echo "$t $(redis-cli -n 1 keys "ASIC_STATE:SAI_OBJECT_TYPE_$t:*" | wc -l)"; done
echo "wd queues: $(wdq | wc -l)"; redis-cli -n 6 keys '*PFC_WD*'; redis-cli -n 0 keys '*PFC_WD*'
vtysh -c 'show ip bgp summary' | grep -E '^10\.'

echo "##### $(date -u) STEP1 CABLE_LENGTH|AZURE $P 5m"
mark; redis-cli -n 4 hset 'CABLE_LENGTH|AZURE' $P 5m; sleep 3; since

echo "##### $(date -u) STEP2 PORT_QOS_MAP|$P pfc_enable 3,4 pfcwd_sw_enable 3,4"
mark; redis-cli -n 4 hset "PORT_QOS_MAP|$P" pfc_enable 3,4 pfcwd_sw_enable 3,4; sleep 5; since
d "BUFFER_PROFILE|$PROF" 4; d "BUFFER_PG|$P|3-4" 4
d "BUFFER_PROFILE_TABLE:$PROF" 0; d "BUFFER_PG_TABLE:$P:3-4" 0
echo "port attrs:"; asicport
NP=$(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_BUFFER_PROFILE:*' | while read k; do [ "$(redis-cli -n 1 hget $k SAI_BUFFER_PROFILE_ATTR_XOFF_TH)" != "" ] && echo $k; done)
echo "new lossless profile in ASIC: $NP"; [ -n "$NP" ] && redis-cli -n 1 hgetall $NP | paste - -
for k in $(tail -n +$((SRM+1)) $SR | grep -o 'SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP:oid:0x[0-9a-f]*' | sort -u); do echo "-- $k"; redis-cli -n 1 hgetall "ASIC_STATE:$k" | paste - -; done

echo "##### $(date -u) STEP3 PFC_WD|$P action alert detection 200 restoration 200"
mark; redis-cli -n 4 hset "PFC_WD|$P" action alert detection_time 200 restoration_time 200; sleep 4; since
WQ=$(wdq | sort); echo "registered queues:"; echo "$WQ"
for k in $WQ; do echo "-- $k"; redis-cli -n 2 hgetall $k | paste - - | sort; done
echo "--- STATE_DB / APPL_DB"; for k in $(redis-cli -n 6 keys '*PFC_WD*'); do d "$k" 6; done; redis-cli -n 0 keys '*PFC_WD*'
echo "--- FLEX_COUNTER_DB PFC_WD"; for k in $(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PFC_WD:*'); do echo "-- $k"; redis-cli -n 5 hgetall $k | paste - - | cut -c1-200; done
echo "--- port PFC counters"; redis-cli -n 2 hgetall "COUNTERS:$PO" | paste - - | grep -E "PFC_[34]_RX" | sort
echo "--- queue index map has these queues?"; for k in $WQ; do echo "${k#COUNTERS:} idx=$(redis-cli -n 2 hget COUNTERS_QUEUE_INDEX_MAP ${k#COUNTERS:}) port=$(redis-cli -n 2 hget COUNTERS_QUEUE_PORT_MAP ${k#COUNTERS:})"; done
echo "--- pfcwd show config"; pfcwd show config 2>&1 | head -12
echo "--- pfcwd show stats"; pfcwd show stats 2>&1 | head -12

Q3=$(echo "$WQ" | head -1)
echo "##### $(date -u) STEP4 DEBUG_STORM enabled on ${Q3#COUNTERS:}"
mark; redis-cli -n 2 hset $Q3 DEBUG_STORM enabled; sleep 4
redis-cli -n 2 hgetall $Q3 | paste - - | grep -E "PFC_WD_STATUS|DEBUG|DETECTION_TIME_LEFT|DEADLOCK"
redis-cli -n 0 keys '*INSTORM*'; since
redis-cli -n 2 hdel $Q3 DEBUG_STORM; sleep 2

echo "##### $(date -u) RESTORE"
mark
redis-cli -n 4 del "PFC_WD|$P"; sleep 3
redis-cli -n 4 hset 'CABLE_LENGTH|AZURE' $P 0m; sleep 2
redis-cli -n 4 hset "PORT_QOS_MAP|$P" NULL NULL; redis-cli -n 4 hdel "PORT_QOS_MAP|$P" pfc_enable pfcwd_sw_enable; sleep 3
redis-cli -n 4 del "PORT_QOS_MAP|$P"; sleep 3
redis-cli -n 4 del "BUFFER_PG|$P|3-4"; sleep 3
redis-cli -n 4 del "BUFFER_PROFILE|$PROF"; sleep 4
since

echo "##### $(date -u) VERIFY"
redis-cli -n 4 keys '*' | sort > /tmp/lab13p_cfg_after.txt
diff /tmp/lab13p_cfg_before.txt /tmp/lab13p_cfg_after.txt && echo "CONFIG_DB key set identical ($(wc -l < /tmp/lab13p_cfg_after.txt) keys)"
echo "cable=$(redis-cli -n 4 hget 'CABLE_LENGTH|AZURE' $P)"; redis-cli -n 4 keys "BUFFER_PG|$P|*"
redis-cli -n 0 exists "BUFFER_PG_TABLE:$P:3-4" "BUFFER_PROFILE_TABLE:$PROF"
echo "port attrs:"; asicport; echo "(end)"
for t in BUFFER_PROFILE BUFFER_POOL; do echo "$t $(redis-cli -n 1 keys "ASIC_STATE:SAI_OBJECT_TYPE_$t:*" | wc -l)"; done
echo "wd queues: $(wdq | wc -l)"; for k in $WQ; do echo "-- $k"; redis-cli -n 2 hgetall $k | paste - - | sort; done
redis-cli -n 6 keys '*PFC_WD*'; redis-cli -n 0 keys '*PFC_WD*'; redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PFC_WD:*'
vtysh -c 'show ip bgp summary' | grep -E '^10\.'
