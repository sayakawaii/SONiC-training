echo "### $(hostname) phase3b $(date +%T)"
redis-cli -n 0 del 'FDB_TABLE:Vlan100:00:aa:bb:cc:dd:01'
cat > /tmp/fdb14.json <<'J'
[ { "FDB_TABLE:Vlan100:00:aa:bb:cc:dd:01": { "port": "Ethernet16", "type": "static" }, "OP": "SET" } ]
J
which swssconfig; swssconfig /tmp/fdb14.json; echo rc=$?
sleep 4
redis-cli -n 6 hgetall 'FDB_TABLE|Vlan100:00:aa:bb:cc:dd:01' | paste - -
bridge fdb show | grep -i 00:aa:bb
vtysh -c 'show evpn mac vni 10100'
grep -i '00:aa:bb' /var/log/swss/sairedis.rec | tail -3 | cut -c1-250
