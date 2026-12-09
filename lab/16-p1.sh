SR=/var/log/swss/sairedis.rec; SW=/var/log/swss/swss.rec
a=$(wc -l < $SR); b=$(wc -l < $SW); c=$(wc -l < /var/log/syslog)
echo "### $(hostname) $(date -u +%T) PHASE1 SRv6 locator + uN SID"
echo '$ redis-cli -n 4 hset "SRV6_MY_LOCATORS|loc1" prefix FCBB:BBBB:20:: block_len 32 node_len 16 func_len 16 arg_len 0'
redis-cli -n 4 hset "SRV6_MY_LOCATORS|loc1" prefix FCBB:BBBB:20:: block_len 32 node_len 16 func_len 16 arg_len 0
echo '$ redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|FCBB:BBBB:20::/48" action uN decap_dscp_mode pipe'
redis-cli -n 4 hset "SRV6_MY_SIDS|loc1|FCBB:BBBB:20::/48" action uN decap_dscp_mode pipe
sleep 2
echo "== FRR after CONFIG_DB only (no bgpcfgd in this image):"; vtysh -c 'show segment-routing srv6 locator'
echo "== vtysh config $(date -u +%T)"
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'locators' -c 'locator loc1' -c 'prefix fcbb:bbbb:20::/48 block-len 32 node-len 16 func-bits 16' -c 'behavior usid' -c 'exit' -c 'exit' -c 'static-sids' -c 'sid fcbb:bbbb:20::/48 locator loc1 behavior uN' 2>&1
sleep 4
echo "== show segment-routing srv6 locator"; vtysh -c 'show segment-routing srv6 locator'
echo "== running-config srv6"; vtysh -c 'show running-config' | sed -n '/^segment-routing/,/^exit$/p'
echo "== show ipv6 route fcbb:bbbb:20::/48"; vtysh -c 'show ipv6 route fcbb:bbbb:20::/48'
echo "== kernel"; ip -6 route show table all | grep -i fcbb
echo "== APPL SRV6"; for k in $(redis-cli -n 0 keys 'SRV6*'); do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
echo "== ASIC MY_SID/TUNNEL"; for k in $(redis-cli -n 1 keys '*MY_SID_ENTRY*') $(redis-cli -n 1 keys '*SAI_OBJECT_TYPE_TUNNEL*'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
echo "== swss.rec new"; tail -n +$((b+1)) $SW | grep -v "PORT_TABLE\|COUNTER\|LAG\|BUFFER" | head -30
echo "== sairedis.rec new (non-get)"; tail -n +$((a+1)) $SR | grep -v "|g|\|FLEX_COUNTER\|^.*|q|" | cut -c1-260 | head -30
echo "== syslog new srv6/orchagent/fpmsyncd/zebra"; tail -n +$((c+1)) /var/log/syslog | grep -i "srv6\|mysid\|my_sid\|seg6\|fpmsyncd\|orchagent.*ERR" | cut -c1-260 | head -30
