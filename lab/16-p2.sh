SR=/var/log/swss/sairedis.rec; SW=/var/log/swss/swss.rec
a=$(wc -l < $SR); b=$(wc -l < $SW); c=$(wc -l < /var/log/syslog)
echo "### $(hostname) $(date -u +%T) PHASE2 lowercase CONFIG key, uDT46, H.Encaps"
echo '$ redis-cli -n 4 del "SRV6_MY_SIDS|loc1|FCBB:BBBB:20::/48"'; redis-cli -n 4 del "SRV6_MY_SIDS|loc1|FCBB:BBBB:20::/48"
echo '$ redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|fcbb:bbbb:20::/48" action uN decap_dscp_mode pipe'; redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|fcbb:bbbb:20::/48" action uN decap_dscp_mode pipe
echo '$ redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|fcbb:bbbb:20:f1::/64" action uDT46 decap_vrf default decap_dscp_mode uniform'; redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|fcbb:bbbb:20:f1::/64" action uDT46 decap_vrf default decap_dscp_mode uniform
sleep 1
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'static-sids' -c 'no sid fcbb:bbbb:20::/48 locator loc1 behavior uN' 2>&1
sleep 1
echo "== vtysh re-add uN + add uDT46 $(date -u +%T)"
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'static-sids' -c 'sid fcbb:bbbb:20::/48 locator loc1 behavior uN' -c 'sid fcbb:bbbb:20:f1::/64 locator loc1 behavior uDT46 vrf default' 2>&1
sleep 4
vtysh -c 'show segment-routing srv6 sid'
echo "== kernel"; ip -6 route show table all | grep -i fcbb
echo "== H.Encaps via swssconfig $(date -u +%T)"
cat > /tmp/srv6_16.json <<'J'
[ { "SRV6_SID_LIST_TABLE:seg16": { "path": "fcbb:bbbb:30:fe00::" }, "OP": "SET" },
  { "ROUTE_TABLE:198.51.100.0/24": { "segment": "seg16", "seg_src": "fcbb:bbbb:20::" }, "OP": "SET" } ]
J
cat /tmp/srv6_16.json; swssconfig /tmp/srv6_16.json
sleep 3
echo "== APPL SRV6 + test route"; for k in $(redis-cli -n 0 keys 'SRV6*') 'ROUTE_TABLE:198.51.100.0/24'; do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
echo "== ASIC objects"; for p in MY_SID_ENTRY SRV6_SIDLIST 'SAI_OBJECT_TYPE_TUNNEL:' TUNNEL_TERM 198.51.100; do for k in $(redis-cli -n 1 keys "*$p*"); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done; done
echo "== NEXT_HOP of srv6 type"; for k in $(redis-cli -n 1 keys '*SAI_OBJECT_TYPE_NEXT_HOP:*'); do v=$(redis-cli -n 1 hget $k SAI_NEXT_HOP_ATTR_TYPE); [ "$v" = SAI_NEXT_HOP_TYPE_SRV6_SIDLIST ] && { echo $k; redis-cli -n 1 hgetall $k | paste - -; }; done
echo "== swss.rec new"; tail -n +$((b+1)) $SW | grep -v "PORT_TABLE\|COUNTER\|LAG\|BUFFER" | head -30
echo "== sairedis.rec new (non-get)"; tail -n +$((a+1)) $SR | grep -v "|g|\|FLEX_COUNTER\|^.*|q|" | cut -c1-330 | head -40
echo "== syslog new"; tail -n +$((c+1)) /var/log/syslog | grep -i "srv6\|mysid\|my_sid\|seg6\|orchagent.*ERR\|sidlist\|segment" | cut -c1-260 | head -30
