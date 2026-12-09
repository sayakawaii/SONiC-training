echo "##### RESTORE $(date -u +%T)"
L0=$(wc -l < /var/log/swss/sairedis.rec); Y0=$(wc -l < /var/log/syslog)
redis-cli -n 4 del 'ACL_RULE|LAB12_ACL|RULE_ICMP' 'ACL_RULE|LAB12_ACL|RULE_BAD'
sleep 2
config acl remove table LAB12_ACL
config acl remove table LAB12_LDR
sleep 3
rm -f /tmp/lab12.json /tmp/lab12b.json
echo "--- sairedis (remove/set)"; tail -n +$((L0+1)) /var/log/swss/sairedis.rec | grep -i acl | grep -vE '\|[gGqQp]\|' | cut -c1-200
echo "--- syslog"; tail -n +$((Y0+1)) /var/log/syslog | grep -i acl | cut -c1-220
echo "##### VERIFY"
echo "=== CONFIG_DB ACL_* keys"; redis-cli -n 4 keys 'ACL_*' | sort
echo "=== STATE_DB ACL table/rule keys"; redis-cli -n 6 keys 'ACL_TABLE_TABLE*'; redis-cli -n 6 keys 'ACL_RULE_TABLE*'
echo "=== ASIC ACL objects"; redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL*' | sort
P0=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0)
echo "=== Ethernet0 ACL attrs"; redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$P0" | paste - - | grep -i acl
echo "=== COUNTERS ACL map"; redis-cli -n 2 hgetall ACL_COUNTER_RULE_MAP
echo "=== FLEX ACL"; redis-cli -n 5 keys '*ACL*'
echo "=== BGP"; vtysh -c 'show ip bgp summary' | grep -E '^10\.'
for p in Ethernet0 Ethernet4 Ethernet8 Ethernet12; do echo "$p $(redis-cli -n 0 hmget PORT_TABLE:$p admin_status oper_status | tr '\n' ' ')"; done
