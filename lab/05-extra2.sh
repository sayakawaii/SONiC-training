echo "=== COUNTERS_PORT_NAME_MAP"; redis-cli -n 2 hlen COUNTERS_PORT_NAME_MAP; redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0; redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet24
echo "=== FLEX_COUNTER keys in FLEX_COUNTER_DB(5)"; redis-cli -n 5 keys '*PORT_STAT*' | head
echo "=== CONFIG FLEX_COUNTER_TABLE"; redis-cli -n 4 keys 'FLEX_COUNTER_TABLE*'
echo "=== ip -d link Ethernet0"; ip -d link show Ethernet0 | head -3
echo "=== ip -d link Ethernet24"; ip -d link show Ethernet24 | head -3
echo "=== STATE PORT_TABLE|Ethernet24"; redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet24' | paste - - | tr '\n' ' '; echo
echo "=== HOSTIF count"; redis-cli -n 1 keys '*OBJECT_TYPE_HOSTIF:*' | wc -l
echo "=== APPL PORT_TABLE:Ethernet24"; redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet24' | paste - - | tr '\n' ' '; echo
echo "=== show int status head"; show interfaces status 2>&1 | head -10
