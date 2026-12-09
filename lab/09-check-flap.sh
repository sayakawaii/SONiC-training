echo "=== $(hostname) $(date)"
grep -E "Dec  8 04:(3[89]|4[0-2])" /var/log/syslog | grep -iE "admin|oper state|shutdown|startup|config|Ethernet0 " | cut -c1-200 | head -30
