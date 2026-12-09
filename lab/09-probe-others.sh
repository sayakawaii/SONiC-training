echo "=== $(hostname) FLEX_COUNTER_TABLE"; redis-cli -n 4 keys 'FLEX_COUNTER_TABLE|*' | sort | tr '\n' ' '; echo
echo "PORT_STAT group: $(redis-cli -n 5 hget FLEX_COUNTER_GROUP_TABLE:PORT_STAT_COUNTER FLEX_COUNTER_STATUS)"
echo "COUNTERS:oid keys: $(redis-cli -n 2 keys 'COUNTERS:oid*' | wc -l)"
