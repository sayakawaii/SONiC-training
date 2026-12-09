snap BEFORE-ALL
echo "=== which teamd/teamdctl/config"; which teamd teamdctl config show 2>&1
echo "=== STATE PORT_TABLE|Ethernet24"; redis-cli -n 6 hgetall 'PORT_TABLE|Ethernet24'
echo "=== APPL PORT_TABLE:Ethernet24"; redis-cli -n 0 hgetall 'PORT_TABLE:Ethernet24'
echo "=== CONFIG PORT|Ethernet24 / Ethernet20"; redis-cli -n 4 hgetall 'PORT|Ethernet24'; echo ---; redis-cli -n 4 hgetall 'PORT|Ethernet20'
echo "=== ASIC HOSTIF count + names"; for k in $(redis-cli -n 1 keys '*OBJECT_TYPE_HOSTIF:*'); do redis-cli -n 1 hget $k SAI_HOSTIF_ATTR_NAME; done | sort -V | tr '\n' ' '; echo
echo "=== ASIC PORT count"; redis-cli -n 1 keys '*OBJECT_TYPE_PORT:*' | wc -l
echo "=== COUNTERS_PORT_NAME_MAP Ethernet0/24"; redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0; redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet24
echo "=== FLEX_COUNTER_TABLE keys sample"; redis-cli -n 5 keys '*PORT_STAT*' | head -3; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|PORT'
echo "=== Ethernet0 ASIC port attrs"; oid=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$oid"
echo "=== syslog portsyncd/PortInitDone at boot"; grep -E 'PortConfigDone|PortInitDone|Get port with lanes|Initialized port Ethernet0$|Create host interface for port Ethernet(0|24) ' /var/log/syslog* 2>/dev/null | head -20
echo "=== syslog first portsorch lines"; grep -E 'orchagent.*(initializePorts|Get [0-9]+ ports|addPortBulk|initPortsBulk)' /var/log/syslog* 2>/dev/null | head -10
echo "=== syslog HOSTIF ERR count"; grep -c 'SAI_API_HOSTIF' /var/log/syslog
echo "=== swss.rec head"; head -40 /var/log/swss/swss.rec
echo "=== swss.rec PORT_TABLE lines (first 10)"; grep -m10 'PORT_TABLE' /var/log/swss/swss.rec
echo "=== ip -d link Ethernet0"; ip -d link show Ethernet0
echo "=== mtu Ethernet20 kernel"; ip link show Ethernet20
echo "=== show int status (head)"; show interfaces status 2>&1 | head -12
echo "=== LOGLEVEL orchagent/portmgrd/vlanmgrd/intfmgrd/teammgrd"; for d in orchagent portmgrd vlanmgrd intfmgrd teammgrd portsyncd teamsyncd; do echo "$d $(redis-cli -n 4 hget "LOGGER|$d" LOGLEVEL)"; done
