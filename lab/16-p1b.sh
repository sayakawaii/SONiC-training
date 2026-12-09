SR=/var/log/swss/sairedis.rec; SW=/var/log/swss/swss.rec
a=$(wc -l < $SR); b=$(wc -l < $SW); c=$(wc -l < /var/log/syslog)
echo "### $(hostname) $(date -u +%T) PHASE1b add dummy sr0, re-add SID"
ip link show sr0 2>&1 | head -1
echo '$ ip link add sr0 type dummy && ip link set sr0 up'; ip link add sr0 type dummy && ip link set sr0 up
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'static-sids' -c 'no sid fcbb:bbbb:20::/48 locator loc1 behavior uN' 2>&1
sleep 1
echo "== re-add $(date -u +%T)"
vtysh -c 'conf t' -c 'segment-routing' -c 'srv6' -c 'static-sids' -c 'sid fcbb:bbbb:20::/48 locator loc1 behavior uN' 2>&1
sleep 4
echo "== show ipv6 route fcbb:bbbb:20::/48"; vtysh -c 'show ipv6 route fcbb:bbbb:20::/48'
echo "== kernel"; ip -6 route show table all | grep -i fcbb
echo "== APPL SRV6"; for k in $(redis-cli -n 0 keys 'SRV6*'); do echo "$k"; redis-cli -n 0 hgetall "$k" | paste - -; done
echo "== ASIC MY_SID/TUNNEL"; for k in $(redis-cli -n 1 keys '*MY_SID_ENTRY*') $(redis-cli -n 1 keys '*SAI_OBJECT_TYPE_TUNNEL*'); do echo "$k"; redis-cli -n 1 hgetall "$k" | paste - -; done
echo "== swss.rec new"; tail -n +$((b+1)) $SW | grep -v "PORT_TABLE\|COUNTER\|LAG\|BUFFER" | head -30
echo "== sairedis.rec new (non-get)"; tail -n +$((a+1)) $SR | grep -v "|g|\|FLEX_COUNTER\|^.*|q|" | cut -c1-300 | head -30
echo "== syslog new"; tail -n +$((c+1)) /var/log/syslog | grep -i "srv6\|mysid\|my_sid\|seg6\|fpmsyncd\|orchagent.*ERR\|staticd\|zebra" | cut -c1-260 | head -30
