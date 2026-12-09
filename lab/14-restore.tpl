echo "### $(hostname) restore $(date +%T)"
S0=$(wc -l < /var/log/swss/sairedis.rec); W0=$(wc -l < /var/log/swss/swss.rec)
set -x
if [ "$(hostname)" = spine3 ]; then
  config vrf del_vrf_vni_map Vrf-evpn; sleep 1; config vrf del Vrf-evpn; sleep 1
  config vxlan map del vtep 999 10999; sleep 1; config vlan del 999
  config vxlan map del vtep 200 10200; sleep 1; config vlan del 200
fi
if [ "$(hostname)" = spine4 ]; then
  echo '[ { "FDB_TABLE:Vlan100:00:aa:bb:cc:dd:01": {}, "OP": "DEL" } ]' > /tmp/fdb14d.json; swssconfig /tmp/fdb14d.json; sleep 2
  config vlan member del 100 Ethernet16; rm -f /tmp/fdb14.json /tmp/fdb14d.json
fi
vtysh -c 'conf t' -c 'router bgp 65100' -c 'no neighbor @PEER@' -c 'address-family l2vpn evpn' -c 'no advertise-all-vni' -c 'exit-address-family'
sleep 2
config vxlan map del vtep 100 10100; sleep 2
config vxlan evpn_nvo del nvo; sleep 1
config vxlan del vtep; sleep 1
config vlan del 100
set +x
sleep 3
echo "== swss.rec teardown"; tail -n +$((W0+1)) /var/log/swss/swss.rec | grep -iE 'VXLAN|VRF|FDB' | cut -c1-160
echo "== sairedis teardown"; tail -n +$((S0+1)) /var/log/swss/sairedis.rec | grep -vE '\|[gGqQp]\|' | grep -E '\|[rcs]\|' | grep -iE 'TUNNEL|BRIDGE_PORT|VLAN|FDB|VIRTUAL_ROUTER' | cut -c1-140
