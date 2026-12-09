set -u
ts(){ date '+%H:%M:%S.%N' | cut -c1-12; }
REC=/var/log/swss/sairedis.rec
echo "##### 0. ORIGINAL STATE  $(date)"
echo "CONFIG_DB FLEX_COUNTER_TABLE keys: [$(redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*' | tr '\n' ' ')]"
echo "CONFIG_DB DEBUG_COUNTER keys: [$(redis-cli -n 4 keys 'DEBUG_COUNTER*' | tr '\n' ' ')]"
echo "FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER:"; redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER | paste - -
echo "COUNTERS:oid* count: $(redis-cli -n 2 keys 'COUNTERS:oid*' | grep -c oid)"
echo "RATES* count: $(redis-cli -n 2 keys 'RATES*' | grep -c RATES)"
echo "FLEX_COUNTER_TABLE (db5) count: $(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:*' | grep -c FLEX)"
L0=$(wc -l < $REC); S0=$(wc -l < /var/log/syslog)

echo; echo "##### 1. counterpoll port enable  $(ts)"
counterpoll port enable
sleep 3
counterpoll show
echo "CONFIG_DB:"; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|PORT' | paste - -
echo "FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER:"; redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER | paste - -
echo "FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:* count: $(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:*' | grep -c FLEX)"
K=$(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:PORT_STAT_COUNTER:oid:0x1000000000003'); echo "-- $K"; redis-cli -n 5 hgetall "$K" | paste - - | cut -c1-230
echo "COUNTERS:oid* count: $(redis-cli -n 2 keys 'COUNTERS:oid*' | grep -c oid)"
echo "fields in COUNTERS:oid:0x1000000000003: $(redis-cli -n 2 hlen COUNTERS:oid:0x1000000000003)"
echo "-- selected Ethernet0 counters"
for f in SAI_PORT_STAT_IF_IN_OCTETS SAI_PORT_STAT_IF_IN_UCAST_PKTS SAI_PORT_STAT_IF_IN_NON_UCAST_PKTS SAI_PORT_STAT_IF_OUT_OCTETS SAI_PORT_STAT_IF_OUT_UCAST_PKTS SAI_PORT_STAT_IF_IN_ERRORS SAI_PORT_STAT_IF_IN_DISCARDS SAI_PORT_STAT_ETHER_IN_PKTS_64_OCTETS; do echo "$f $(redis-cli -n 2 hget COUNTERS:oid:0x1000000000003 $f)"; done
echo "-- linux eth for Ethernet0: kernel Ethernet0 stats"; cat /sys/class/net/Ethernet0/statistics/rx_bytes /sys/class/net/Ethernet0/statistics/rx_packets 2>&1
echo "-- RATES:oid:0x1000000000003"; redis-cli -n 2 hgetall RATES:oid:0x1000000000003 | paste - -
echo "-- RATES:oid:0x1000000000003:PORT"; redis-cli -n 2 hgetall RATES:oid:0x1000000000003:PORT | paste - -
echo "-- sairedis.rec new p| lines"; tail -n +$((L0+1)) $REC | grep '|p|' | cut -c1-260 | head -8
echo "-- new p| line count: $(tail -n +$((L0+1)) $REC | grep -c '|p|')"
echo "-- portstat"; portstat 2>&1 | head -8

echo; echo "##### 2. config rate smoothing-interval 5 port  $(ts)"
config rate smoothing-interval 5 port
redis-cli -n 2 hgetall RATES:PORT | paste - -
sleep 4
echo "-- RATES:oid:0x1000000000003"; redis-cli -n 2 hgetall RATES:oid:0x1000000000003 | paste - - | grep -v FEC
echo "-- RATES:oid:0x1000000000003:PORT"; redis-cli -n 2 hgetall RATES:oid:0x1000000000003:PORT | paste - -
echo "-- portstat"; portstat 2>&1 | head -8
echo "-- portstat -R (rates)"; portstat -R 2>&1 | head -8

echo; echo "##### 3. counterpoll port interval 5000  $(ts)"
counterpoll port interval 5000
sleep 2
redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER | paste - -
A=$(redis-cli -n 2 hget COUNTERS:oid:0x1000000000003 SAI_PORT_STAT_IF_IN_UCAST_PKTS)
for i in 1 2 3 4 5 6 7; do sleep 1; echo "$(ts) IN_UCAST=$(redis-cli -n 2 hget COUNTERS:oid:0x1000000000003 SAI_PORT_STAT_IF_IN_UCAST_PKTS) kernel_rx=$(cat /sys/class/net/Ethernet0/statistics/rx_packets)"; done
counterpoll port interval 1000
sleep 1
echo "restored interval:"; redis-cli -n 5 hget FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER POLL_INTERVAL
tail -n +$((L0+1)) $REC | grep '|p|PORT_STAT_COUNTER' | cut -c1-200

echo; echo "##### 4. debug counter install  $(ts)"
L1=$(wc -l < $REC)
dropconfig -c install -n DEBUG_0 -t PORT_INGRESS_DROPS -r '[L3_ANY]' -d 'training test'
sleep 3
echo "-- CONFIG_DB"; for k in $(redis-cli -n 4 keys 'DEBUG_COUNTER*'); do echo "$k => $(redis-cli -n 4 hgetall "$k" | tr '\n' ' ')"; done
echo "-- COUNTERS_DEBUG_NAME_PORT_STAT_MAP"; redis-cli -n 2 hgetall COUNTERS_DEBUG_NAME_PORT_STAT_MAP | paste - -
echo "-- ASIC_DB debug counter"; for k in $(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_DEBUG_COUNTER:*'); do echo $k; redis-cli -n 1 hgetall $k | paste - -; done
echo "-- sairedis new lines (non-p)"; tail -n +$((L1+1)) $REC | grep -v '|p|' | grep -i 'debug' | cut -c1-220 | head -5
echo "-- sairedis new p lines"; tail -n +$((L1+1)) $REC | grep '|p|' | cut -c1-200 | head -3; echo "count $(tail -n +$((L1+1)) $REC | grep -c '|p|')"
echo "-- Ethernet0 debug field"; redis-cli -n 2 hgetall COUNTERS:oid:0x1000000000003 | paste - - | grep -i drop_reason
echo "-- dropstat"; dropstat -c show 2>&1 | head -8
echo "-- show dropcounters configuration"; show dropcounters configuration 2>&1 | grep -v sudo

echo; echo "##### 5. debug counter uninstall  $(ts)"
dropconfig -c uninstall -n DEBUG_0
sleep 3
echo "CONFIG_DB DEBUG_COUNTER keys: [$(redis-cli -n 4 keys 'DEBUG_COUNTER*' | tr '\n' ' ')]"
echo "ASIC_DB DEBUG_COUNTER: [$(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_DEBUG_COUNTER:*' | tr '\n' ' ')]"
echo "COUNTERS_DEBUG_NAME_PORT_STAT_MAP hlen: $(redis-cli -n 2 hlen COUNTERS_DEBUG_NAME_PORT_STAT_MAP)"
echo "-- syslog new lines (debug/drop counter)"; tail -n +$((S0+1)) /var/log/syslog | grep -iE 'drop counter|debugcounter|DEBUG_0' | cut -c1-220 | head -8

echo; echo "##### 6. counterpoll port disable -> stale values  $(ts)"
counterpoll port disable
sleep 2
redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER | paste - -
for i in 1 2 3; do echo "$(ts) IN_UCAST=$(redis-cli -n 2 hget COUNTERS:oid:0x1000000000003 SAI_PORT_STAT_IF_IN_UCAST_PKTS) kernel_rx=$(cat /sys/class/net/Ethernet0/statistics/rx_packets)"; sleep 2; done
echo "-- portstat after disable"; portstat 2>&1 | head -6
echo "-- syslog new lines total: $(tail -n +$((S0+1)) /var/log/syslog | wc -l)"
tail -n +$((S0+1)) /var/log/syslog | grep -iE 'orchagent|syncd' | cut -c1-220 | head -20
