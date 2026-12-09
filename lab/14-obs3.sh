echo "### $(hostname) observe-type2 $(date +%T)"
vtysh -c 'show bgp l2vpn evpn route type macip'
vtysh -c 'show evpn mac vni 10100'
echo "== kernel fdb"; bridge fdb show dev vtep-100
echo "== APPL"; for k in $(redis-cli -n 0 keys 'VXLAN_FDB_TABLE*'); do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
grep -i 'VXLAN_FDB_TABLE' /var/log/swss/swss.rec | tail -2
echo "== ASIC FDB"; for k in $(redis-cli -n 1 keys '*FDB_ENTRY*'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
grep -i '00:AA:BB' /var/log/swss/sairedis.rec | tail -2 | cut -c1-400
echo "== STATE FDB"; redis-cli -n 6 keys 'FDB_TABLE*'
