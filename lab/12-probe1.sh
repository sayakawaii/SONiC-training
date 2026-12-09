echo "=== date"; date
echo "=== bgp summary"; vtysh -c 'show ip bgp summary' | tail -n 12
echo "=== interfaces"; redis-cli -n 0 keys 'PORT_TABLE:Ethernet*' | sort
for p in Ethernet0 Ethernet4 Ethernet8 Ethernet12 Ethernet16 Ethernet20; do echo "$p $(redis-cli -n 0 hmget PORT_TABLE:$p admin_status oper_status | tr '\n' ' ')"; done
echo "=== CONFIG_DB ACL keys"; redis-cli -n 4 keys 'ACL_*' | sort
echo "=== ACL_TABLE_TYPE"; redis-cli -n 4 keys 'ACL_TABLE_TYPE*'
echo "=== STATE_DB ACL"; redis-cli -n 6 keys '*ACL*' | sort | head -50
echo "=== APPL_DB ACL"; redis-cli -n 0 keys '*ACL*' | sort | head
echo "=== ASIC ACL objs"; redis-cli -n 1 keys 'ASIC_STATE:SAI_OBJECT_TYPE_ACL*' | sort | head -50
echo "=== ACL capability"; redis-cli -n 6 keys '*CAPAB*'
redis-cli -n 6 hgetall 'ACL_STAGE_CAPABILITY_TABLE|INGRESS'
redis-cli -n 6 hgetall 'SWITCH_CAPABILITY|switch' | head -60
echo "=== show acl table"; show acl table 2>&1 | head -20
echo "=== show acl rule"; show acl rule 2>&1 | head -20
echo "=== aclshow"; aclshow -a 2>&1 | head -20
echo "=== iptables"; iptables -S 2>&1 | head -40
echo "=== caclmgrd"; ps aux | grep -i cacl | grep -v grep; supervisorctl status 2>&1 | head -40
echo "=== DEVICE_METADATA"; redis-cli -n 4 hgetall 'DEVICE_METADATA|localhost'
