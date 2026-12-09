echo "### $(hostname) phase3 $(date +%T)"
redis-cli -n 0 hmget PORT_TABLE:Ethernet16 admin_status oper_status
redis-cli -n 0 hset 'FDB_TABLE:Vlan100:00:aa:bb:cc:dd:01' port Ethernet16 type static
sleep 4
redis-cli -n 6 hgetall 'FDB_TABLE|Vlan100:00:aa:bb:cc:dd:01' | paste - -
bridge fdb show | grep -i 00:aa:bb
vtysh -c 'show evpn mac vni 10100'
