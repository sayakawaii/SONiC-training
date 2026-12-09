echo "=== date"; date
echo "=== ps"
ps -eo pid,args | grep -E "/usr/bin/(syncd|orchagent)" | grep -v grep
SP=$(pgrep -x syncd); OP=$(pgrep -x orchagent)
echo "=== syncd threads ($SP)"; for t in /proc/$SP/task/*; do cat $t/comm; done | sort | uniq -c
echo "=== orchagent threads ($OP)"; for t in /proc/$OP/task/*; do cat $t/comm; done | sort | uniq -c
echo "=== sai.profile"; cat /usr/share/sonic/hwsku/sai.profile
echo "=== context_config"; ls /usr/share/sonic/hwsku/ 2>/dev/null; find / -name "context_config.json" -not -path "*/proc/*" 2>/dev/null | head
echo "=== ASIC_DB key count"; redis-cli -n 1 dbsize
echo "=== ASIC_STATE by object type"
redis-cli -n 1 --scan --pattern 'ASIC_STATE:*' | cut -d: -f2 | sort | uniq -c | sort -rn
echo "=== non-ASIC_STATE keys"
redis-cli -n 1 --scan | grep -v '^ASIC_STATE:' | sort | head -30
echo "=== TEMP keys"; redis-cli -n 1 --scan --pattern 'TEMP_*' | wc -l
echo "=== VIDCOUNTER"; redis-cli -n 1 get VIDCOUNTER
echo "=== VIDTORID size / RIDTOVID size"; redis-cli -n 1 hlen VIDTORID; redis-cli -n 1 hlen RIDTOVID
echo "=== VIDTORID sample"; redis-cli -n 1 hscan VIDTORID 0 COUNT 8 | head -20
echo "=== switch object"
SW=$(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_SWITCH:*'); echo $SW; redis-cli -n 1 hgetall "$SW" | paste - - | head -30
echo "=== RIDTOVID for switch vid"; redis-cli -n 1 hget VIDTORID "$(echo $SW | cut -d: -f3-)"
echo "=== HIDDEN"; redis-cli -n 1 hgetall HIDDEN | paste - - | head
echo "=== COLDVIDS count"; redis-cli -n 1 hlen COLDVIDS
redis-cli -n 1 hgetall COLDVIDS | paste - - | awk '{print $2}' | sort | uniq -c | sort -rn | head -15
echo "=== LANES count"; redis-cli -n 1 hlen LANES
echo "=== sample ROUTE_ENTRY"; K=$(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_ROUTE_ENTRY:*192.168.1.0*'); echo "$K"; redis-cli -n 1 hgetall "$K" | paste - -
echo "=== sample NHG"; for k in $(redis-cli -n 1 --scan --pattern 'ASIC_STATE:SAI_OBJECT_TYPE_NEXT_HOP_GROUP:*'); do echo $k; redis-cli -n 1 hgetall $k | paste - -; done
echo "=== sairedis.rec head"
head -40 /var/log/swss/sairedis.rec | cut -c1-230
echo "=== sairedis.rec op letter counts"
cut -d'|' -f2 /var/log/swss/sairedis.rec | sort | uniq -c | sort -rn
echo "=== sairedis.rec notify / view lines"
grep -nE "\|a\||\|A\||INIT_VIEW|APPLY_VIEW" /var/log/swss/sairedis.rec | head -10
echo "=== sairedis.rec E lines"; grep -n "|E|" /var/log/swss/sairedis.rec | head -10
echo "=== sairedis.rec n lines"; grep "|n|" /var/log/swss/sairedis.rec | cut -c1-200 | head -6
echo "=== sairedis.rec G lines sample"; grep "|G|" /var/log/swss/sairedis.rec | cut -c1-200 | head -6
echo "=== sairedis.rec first switch create"; grep -m3 "SAI_OBJECT_TYPE_SWITCH" /var/log/swss/sairedis.rec | cut -c1-400
echo "=== rotated rec files"; ls -la /var/log/swss/
echo "=== syslog syncd startup"
grep -E "#syncd" /var/log/syslog | grep -iE "very first run|INIT_VIEW|APPLY_VIEW|discover|main loop|listening|creating switch|sync mode|TEMP VIEW|apply|ASIC operations|COLD VIDS|bulk|acting|context" | head -40
echo "=== syslog orchagent sairedis init"
grep -E "#orchagent" /var/log/syslog | grep -iE "acting as|init client|sync|INIT_VIEW|APPLY_VIEW|notify|context|zmq|create switch|response timeout" | head -30
echo "=== syslog syncd ERR count by func"
grep -E "ERR #syncd" /var/log/syslog | sed -E 's/.*#syncd: :- ([A-Za-z_]+):.*/\1/' | sort | uniq -c | sort -rn | head
grep -E "ERR #syncd" /var/log/syslog | head -8 | cut -c1-250
echo "=== GETRESPONSE / NOTIFICATIONS channels"
redis-cli -n 1 pubsub channels
echo "=== LOGGER syncd"; redis-cli -n 4 hgetall 'LOGGER|syncd'
