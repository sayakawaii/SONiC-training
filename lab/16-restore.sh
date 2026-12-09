SR=/var/log/swss/sairedis.rec; a=$(wc -l < $SR)
echo "### $(hostname) $(date -u +%T) RESTORE (reverse order)"
cat > /tmp/srv6_16_del.json <<'J'
[ { "ROUTE_TABLE:198.51.100.0/24": {}, "OP": "DEL" } ]
J
cat > /tmp/srv6_16_del2.json <<'J'
[ { "SRV6_SID_LIST_TABLE:seg16": {}, "OP": "DEL" } ]
J
echo '$ swssconfig (DEL ROUTE_TABLE:198.51.100.0/24)'; swssconfig /tmp/srv6_16_del.json; sleep 2
echo '$ swssconfig (DEL SRV6_SID_LIST_TABLE:seg16)'; swssconfig /tmp/srv6_16_del2.json; sleep 2
rm -f /tmp/srv6_16.json /tmp/srv6_16_del.json /tmp/srv6_16_del2.json
echo '$ vtysh: no static-sids / no locator / no segment-routing'
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'static-sids' -c 'no sid fcbb:bbbb:20:f1::/64 locator loc1 behavior uDT46 vrf default' -c 'no sid fcbb:bbbb:20::/48 locator loc1 behavior uN' 2>&1
sleep 2
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'locators' -c 'no locator loc1' 2>&1
vtysh -c 'conf t' -c 'no segment-routing' 2>&1
sleep 2
echo '$ redis-cli -n 4 del SRV6_MY_SIDS x2, SRV6_MY_LOCATORS|loc1'
redis-cli -n 4 del "SRV6_MY_SIDS|loc1|fcbb:bbbb:20::/48" "SRV6_MY_SIDS|loc1|fcbb:bbbb:20:f1::/64" "SRV6_MY_LOCATORS|loc1"
echo '$ ip link del sr0'; ip link del sr0
sleep 3
echo "== verify"
echo "CONFIG SRV6: [$(redis-cli -n 4 keys 'SRV6*')]  APPL SRV6: [$(redis-cli -n 0 keys 'SRV6*')]  APPL 198.51.100: [$(redis-cli -n 0 keys '*198.51.100*')]"
echo "ASIC MY_SID/SIDLIST/TUNNEL/TERM: [$(redis-cli -n 1 keys '*MY_SID*') $(redis-cli -n 1 keys '*SRV6*') $(redis-cli -n 1 keys '*SAI_OBJECT_TYPE_TUNNEL*') $(redis-cli -n 1 keys '*198.51.100*')]"
vtysh -c 'show segment-routing srv6 locator'; vtysh -c 'show running-config' | grep -c segment-routing
ip link show sr0 2>&1 | head -1; ip -6 route show table all | grep -ci fcbb
echo "== sairedis.rec restore ops"; tail -n +$((a+1)) $SR | grep -v "|g|\|FLEX_COUNTER\|^.*|q|" | cut -c1-200
