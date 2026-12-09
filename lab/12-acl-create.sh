echo "##### BASELINE $(date -u +%T)"
echo "=== CONFIG_DB ACL_* keys (before)"; redis-cli -n 4 keys 'ACL_*' | sort
echo "=== ASIC ACL objects (before)"; redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL*' | sort
echo "=== existing ACL_TABLE attrs"
for k in $(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL_TABLE:*'); do echo "-- $k"; redis-cli -n 1 hgetall $k; done
echo "=== Ethernet0 port oid + ACL attrs"
P0=$(redis-cli -n 2 hget COUNTERS_PORT_NAME_MAP Ethernet0); echo "Ethernet0 -> $P0"
redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$P0" | paste - - | grep -i acl
echo "=== FLEX_COUNTER ACL"; redis-cli -n 4 hgetall 'FLEX_COUNTER_TABLE|ACL'; redis-cli -n 5 keys '*ACL*' | head
echo "=== CRM acl"; redis-cli -n 2 keys 'CRM:ACL*' | head
echo "=== BGP"; vtysh -c 'show ip bgp summary' | grep -E '^10\.'

L0=$(wc -l < /var/log/swss/sairedis.rec); S0=$(wc -l < /var/log/swss/swss.rec); Y0=$(wc -l < /var/log/syslog)

echo; echo "##### STEP1 config acl add table $(date -u +%T)"
config acl add table LAB12_ACL L3 -p Ethernet0 -s ingress -d lab12-demo
sleep 2
redis-cli -n 4 hgetall 'ACL_TABLE|LAB12_ACL'
echo "--- STATE_DB"; redis-cli -n 6 hgetall 'ACL_TABLE_TABLE|LAB12_ACL'

echo; echo "##### STEP2 add rule (FORWARD icmp from 10.0.2.1) $(date -u +%T)"
redis-cli -n 4 hset 'ACL_RULE|LAB12_ACL|RULE_ICMP' PRIORITY 9000 PACKET_ACTION FORWARD SRC_IP 10.0.2.1/32 IP_PROTOCOL 1
sleep 2
redis-cli -n 6 hgetall 'ACL_RULE_TABLE|LAB12_ACL|RULE_ICMP'

echo; echo "##### STEP3 bad rule (SRC_IPV6 on L3 table) $(date -u +%T)"
redis-cli -n 4 hset 'ACL_RULE|LAB12_ACL|RULE_BAD' PRIORITY 8000 PACKET_ACTION DROP SRC_IPV6 2001:db8::1/128
sleep 2
redis-cli -n 6 hgetall 'ACL_RULE_TABLE|LAB12_ACL|RULE_BAD'

echo; echo "##### ASIC objects (after)"
redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL*' | sort
for t in ACL_TABLE_GROUP ACL_TABLE_GROUP_MEMBER ACL_ENTRY ACL_COUNTER; do
  for k in $(redis-cli -n 1 keys "ASIC_STATE:SAI_OBJECT_TYPE_${t}:*"); do echo "-- $k"; redis-cli -n 1 hgetall $k | paste - -; done
done
echo "--- Ethernet0 ACL attrs"; redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_PORT:$P0" | paste - - | grep -i acl
echo "--- new ACL_TABLE attrs"
for k in $(redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL_TABLE:*'); do echo "-- $k"; redis-cli -n 1 hgetall $k | paste - -; done

echo; echo "##### ping 10.0.2.1 x20, wait for counter poll $(date -u +%T)"
ping -c 20 -i 0.2 -q 10.0.2.1
sleep 12
echo "--- COUNTERS_DB"; redis-cli -n 2 hgetall ACL_COUNTER_RULE_MAP
for o in $(redis-cli -n 2 hvals ACL_COUNTER_RULE_MAP); do echo "-- COUNTERS:$o"; redis-cli -n 2 hgetall "COUNTERS:$o"; done
echo "--- FLEX_COUNTER_DB"; redis-cli -n 5 keys '*ACL*'
echo "--- aclshow"; aclshow -a -t LAB12_ACL
echo "--- acl-loader show table"; acl-loader show table LAB12_ACL
echo "--- acl-loader show rule"; acl-loader show rule LAB12_ACL

echo; echo "##### swss.rec new lines"; tail -n +$((S0+1)) /var/log/swss/swss.rec | grep -i acl
echo; echo "##### sairedis.rec new lines (create/remove/set)"; tail -n +$((L0+1)) /var/log/swss/sairedis.rec | grep -i acl | grep -vE '\|[gGqQ]\|' | cut -c1-400
echo; echo "##### syslog new lines"; tail -n +$((Y0+1)) /var/log/syslog | grep -i acl | cut -c1-300
echo "SAVED_L0=$L0 S0=$S0 Y0=$Y0"
