echo "#### 9. extra cleanup $(date)"
redis-cli -n 2 del RATES:GLOBAL
echo "RATES* count: $(redis-cli -n 2 keys "RATES*" | grep -c RATES)"
echo "COUNTERS:oid* count: $(redis-cli -n 2 keys "COUNTERS:oid*" | grep -c oid)"
echo "CONFIG_DB FLEX/DEBUG keys: [$(redis-cli -n 4 keys "FLEX_COUNTER_TABLE|*" ; redis-cli -n 4 keys "DEBUG_COUNTER*")]"
vtysh -c "show ip bgp summary" | grep -E "^10\."
