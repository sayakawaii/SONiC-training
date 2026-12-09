echo "=== last orchagent lines in syslog ==="
grep "orchagent" /var/log/syslog | tail -5 | cut -c1-220
echo "=== lines between 04:57:59 and 04:58:30 mentioning orchagent ==="
grep -E "^.{0,40}04:5(7:5[5-9]|8:[0-3][0-9])" /var/log/syslog | grep -c orchagent
grep -E "^.{0,40}04:5(7:5[5-9]|8:[0-3][0-9])" /var/log/syslog | grep orchagent | head -5 | cut -c1-220
echo "=== total lines in that window ==="
grep -cE "^.{0,40}04:5(7:5[5-9]|8:[0-3][0-9])" /var/log/syslog
grep -E "^.{0,40}04:5(7:5[5-9]|8:[0-3][0-9])" /var/log/syslog | awk '{print $4, $5}' | cut -d'[' -f1 | sort | uniq -c | sort -rn | head -8
echo "=== rsyslog filters ==="
ls /etc/rsyslog.d/ 2>&1
grep -v "^#" /etc/rsyslog.conf | grep -v "^$" | head -40
grep -h -v "^#" /etc/rsyslog.d/*.conf 2>/dev/null | grep -v "^$" | head -30
echo "=== last orchagent DEBUG/INFO ever ==="
grep -E "orchagent.*(#|\b)(DEBUG|INFO)\b" /var/log/syslog | tail -3 | cut -c1-200
