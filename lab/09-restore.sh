echo "##### 7. RESTORE  $(date)"
counterpoll port disable
redis-cli -n 4 del 'FLEX_COUNTER_TABLE|PORT'
redis-cli -n 2 del RATES:PORT
for k in $(redis-cli -n 2 keys 'RATES:oid*'); do redis-cli -n 2 del $k >/dev/null; done
for k in $(redis-cli -n 2 keys 'COUNTERS:oid*'); do redis-cli -n 2 del $k >/dev/null; done
sleep 2
echo "##### 8. VERIFY"
echo "CONFIG_DB FLEX_COUNTER_TABLE keys: [$(redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*' | tr '\n' ' ')]"
echo "CONFIG_DB DEBUG_COUNTER keys: [$(redis-cli -n 4 keys 'DEBUG_COUNTER*' | tr '\n' ' ')]"
echo "FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER:"; redis-cli -n 5 hgetall FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER | paste - - | cut -c1-120
echo "COUNTERS:oid* count: $(redis-cli -n 2 keys 'COUNTERS:oid*' | grep -c oid)"
echo "RATES* count: $(redis-cli -n 2 keys 'RATES*' | grep -c RATES)"
sleep 3
echo "COUNTERS:oid* count after 3s (no re-poll): $(redis-cli -n 2 keys 'COUNTERS:oid*' | grep -c oid)"
echo "FLEX_COUNTER_TABLE (db5) count: $(redis-cli -n 5 keys 'FLEX_COUNTER_TABLE:*' | grep -c FLEX)"
counterpoll show
portstat 2>&1 | head -5
vtysh -c 'show ip bgp summary' | tail -7
