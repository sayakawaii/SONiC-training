echo "=== sairedis.rec around first E (lines 528-548)"
sed -n 528,548p /var/log/swss/sairedis.rec | cut -c1-260
echo "=== syncd processQuadEvent ERR samples"
grep "ERR #syncd" /var/log/syslog | grep -E "processQuadEvent|sendApiResponse|create:" | head -8 | cut -c1-300
echo "=== orchagent meta-ish errors"
grep -E "#orchagent" /var/log/syslog | grep -E "ERR|WARN" | grep -vE "handleSaiFailure|start:" | sed -E 's/.*#orchagent: :- ([A-Za-z_]+):.*/\1/' | sort | uniq -c | sort -rn | head
grep -E "#orchagent" /var/log/syslog | grep -iE "meta|reference|already exists|doesn't exist" | head -5 | cut -c1-250
echo "=== bulk C / S samples"
grep -m2 "|C|SAI_OBJECT_TYPE_ROUTE_ENTRY" /var/log/swss/sairedis.rec | cut -c1-330
grep -m2 "|S|" /var/log/swss/sairedis.rec | cut -c1-260
echo "=== B (bulk get) sample"
grep -m2 "|B|" /var/log/swss/sairedis.rec | cut -c1-260
echo "=== p sample"
grep "|p|" /var/log/swss/sairedis.rec | cut -c1-200 | sed -n 2,4p
echo "=== syncd recording?"
ls -la /var/log/swss/ /var/log/sairedis* 2>/dev/null
echo "=== HIDDEN/VIDTORID mapping example: CPU port"
CPUVID=$(redis-cli -n 1 hget RIDTOVID oid:0x100000000); echo "CPU RID oid:0x100000000 -> VID $CPUVID"
echo "=== route entry VID example"
redis-cli -n 1 hget VIDTORID oid:0x50000000005f7
redis-cli -n 1 hget VIDTORID oid:0x21000000000000
echo "=== APPLY_VIEW syslog in syncd"
grep "#syncd" /var/log/syslog | grep -E "APPLY_VIEW|very first|setting very first|onApplyView|apply" | head -5
echo "=== orchagent sairedis server cfg"
grep -E "#orchagent" /var/log/syslog | grep -iE "server|zmq" | head -6 | cut -c1-200
echo "=== syncd -l bulk support log"
grep "#syncd" /var/log/syslog | grep -iE "bulk" | grep -v bulkGet | head -3
echo "=== NOTIFICATIONS ntf sample count"
grep -c "|n|" /var/log/swss/sairedis.rec
