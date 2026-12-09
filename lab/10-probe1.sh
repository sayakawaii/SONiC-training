echo "=== versions ==="
cat /etc/sonic/sonic_version.yml 2>/dev/null | egrep "build_version|debian_version|asic_type|commit_id" 
dpkg -l 2>/dev/null | egrep "^ii +(swss|swss-dbg|libswsscommon|python3-swsscommon|libsairedis|libsaivs|libsaimetadata|syncd-vs|sonic-utilities)\b" | awk '{print $2, $3}'
echo "=== tools ==="
for t in swssloglevel saiplayer saidump gdb gdbserver redis-cli supervisorctl orchagent syncd; do printf "%-14s %s\n" $t "$(command -v $t || echo MISSING)"; done
echo "=== supervisorctl status (head) ==="
supervisorctl status 2>&1 | head -30
echo "=== orchagent / syncd cmdline ==="
for p in orchagent syncd; do pid=$(pgrep -x $p | head -1); echo "$p pid=$pid: $(tr '\0' ' ' < /proc/$pid/cmdline)"; done
echo "=== swssloglevel -p ==="
swssloglevel -p 2>&1 | head -40
echo "=== CONFIG_DB LOGGER keys ==="
redis-cli -n 4 keys 'LOGGER|*' | sort | head -40
echo "--- LOGGER|orchagent"; redis-cli -n 4 hgetall 'LOGGER|orchagent'
echo "--- LOGGER|SAI_API_PORT"; redis-cli -n 4 hgetall 'LOGGER|SAI_API_PORT'
echo "=== /var/log/swss ==="
ls -la /var/log/swss/ 2>&1 | head -20
echo "=== sairedis.rec head ==="
head -6 /var/log/swss/sairedis.rec
echo "=== sairedis.rec op histogram (field 2) ==="
awk -F'|' '{print $2}' /var/log/swss/sairedis.rec | sort | uniq -c | sort -rn | head -20
echo "=== sample lines per op ==="
for op in c s g G r n; do grep -m1 "^[^|]*|$op|" /var/log/swss/sairedis.rec | cut -c1-160; done
echo "=== core pattern / ulimit ==="
cat /proc/sys/kernel/core_pattern; ulimit -c
echo "=== saiplayer -h ==="
saiplayer -h 2>&1 | head -12
echo "=== syslog location ==="
ls -la /var/log/syslog* 2>&1 | head -5
grep -c "orchagent" /var/log/syslog 2>/dev/null
echo "=== BGP ==="
vtysh -c "show bgp summary" 2>/dev/null | egrep "^[0-9]|Neighbor"
