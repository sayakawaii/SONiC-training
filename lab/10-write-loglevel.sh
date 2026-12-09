echo "=== BEFORE ==="
redis-cli -n 4 hgetall 'LOGGER|orchagent' | paste - - 
swssloglevel -p 2>/dev/null | egrep "^(orchagent|syncd|portsyncd) "
S0=$(stat -c %s /var/log/syslog)

echo "=== STEP1: swssloglevel -l INFO -c orchagent ==="
date '+%T'
swssloglevel -l INFO -c orchagent; echo rc=$?
redis-cli -n 4 hget 'LOGGER|orchagent' LOGLEVEL
sleep 20
S1=$(stat -c %s /var/log/syslog)
echo "--- orchagent lines in 20s at INFO, by level"
tail -c +$((S0+1)) /var/log/syslog | head -c $((S1-S0)) | grep " orchagent" | awk '{for(i=1;i<=NF;i++) if($i ~ /^(INFO|NOTICE|DEBUG|WARNING|ERR)$/){print $i; break}}' | sort | uniq -c
echo "--- sample"
tail -c +$((S0+1)) /var/log/syslog | head -c $((S1-S0)) | grep " orchagent" | grep -v "NOTICE" | head -6 | cut -c1-200

echo "=== STEP2: swssloglevel -l DEBUG -c orchagent (10s) ==="
date '+%T'
swssloglevel -l DEBUG -c orchagent; echo rc=$?
sleep 10
S2=$(stat -c %s /var/log/syslog)
echo "--- orchagent lines in 10s at DEBUG, by level"
tail -c +$((S1+1)) /var/log/syslog | head -c $((S2-S1)) | grep " orchagent" | awk '{for(i=1;i<=NF;i++) if($i ~ /^(INFO|NOTICE|DEBUG|WARNING|ERR)$/){print $i; break}}' | sort | uniq -c
echo "--- sample DEBUG"
tail -c +$((S1+1)) /var/log/syslog | head -c $((S2-S1)) | grep " orchagent" | grep "DEBUG" | head -8 | cut -c1-200
echo "--- top functions at DEBUG"
tail -c +$((S1+1)) /var/log/syslog | head -c $((S2-S1)) | grep " orchagent" | grep "DEBUG" | grep -o ':[-<>] [A-Za-z_:~0-9]*' | sort | uniq -c | sort -rn | head -8

echo "=== RESTORE: swssloglevel -l NOTICE -c orchagent ==="
date '+%T'
swssloglevel -l NOTICE -c orchagent; echo rc=$?
sleep 5
S3=$(stat -c %s /var/log/syslog)
sleep 10
S4=$(stat -c %s /var/log/syslog)
echo "--- orchagent non-NOTICE lines in 10s after restore"
tail -c +$((S3+1)) /var/log/syslog | head -c $((S4-S3)) | grep " orchagent" | egrep -c " (INFO|DEBUG) "
echo "=== VERIFY ==="
redis-cli -n 4 hgetall 'LOGGER|orchagent' | paste - -
swssloglevel -p 2>/dev/null | egrep "^(orchagent|syncd|portsyncd) "
vtysh -c "show bgp summary" 2>/dev/null | egrep "^[0-9]"
