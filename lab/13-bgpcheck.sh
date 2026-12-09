echo "now $(date -u)"
grep -E "bgp|zebra" /var/log/syslog | grep -iE "10\.0\.2\.7|neighbor|ADJCHANGE|Down|hold" | tail -15 | cut -c1-220
grep -E "Ethernet12|Ethernet8 |oper" /var/log/syslog | tail -5 | cut -c1-200
vtysh -c 'show ip bgp neighbors 10.0.2.7' | grep -iE "Last reset|BGP state|Established|Foreign host|Local host|Notification" | head -8
