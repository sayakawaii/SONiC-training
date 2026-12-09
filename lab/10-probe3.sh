W1='^Dec  8 04:5(7:59|8:0[0-9]|8:1[0-8])'
W2='^Dec  8 04:58:(19|2[0-8])'
W3='^Dec  8 04:58:(3[5-9]|4[0-4])'
echo "=== window INFO (04:57:59-04:58:18) orchagent by level ==="
grep -E "$W1" /var/log/syslog | grep "#orchagent:" | awk '{print $5}' | sort | uniq -c
echo "--- INFO samples"
grep -E "$W1" /var/log/syslog | grep "INFO #orchagent:" | head -4 | cut -c1-200
echo "=== window DEBUG (04:58:19-04:58:28) orchagent by level ==="
grep -E "$W2" /var/log/syslog | grep "#orchagent:" | awk '{print $5}' | sort | uniq -c
echo "--- DEBUG samples"
grep -E "$W2" /var/log/syslog | grep "DEBUG #orchagent:" | sed -n '1,10p' | cut -c1-200
echo "--- DEBUG top functions"
grep -E "$W2" /var/log/syslog | grep "DEBUG #orchagent:" | awk '{print $7, $8}' | sort | uniq -c | sort -rn | head -10
echo "=== after restore (04:58:35-04:58:44) orchagent by level ==="
grep -E "$W3" /var/log/syslog | grep "#orchagent:" | awk '{print $5}' | sort | uniq -c
echo "=== HOSTIF ERR: first occurrence and rate ==="
grep -m1 "SAI_API_HOSTIF, status: SAI_STATUS_FAILURE" /var/log/syslog | cut -c1-200
grep -c "SAI_API_HOSTIF, status: SAI_STATUS_FAILURE" /var/log/syslog
grep "SAI_API_HOSTIF, status: SAI_STATUS_FAILURE" /var/log/syslog | awk '{print $3}' | cut -c1-5 | uniq -c | tail -5
echo "--- lines right before first HOSTIF failure"
L=$(grep -n -m1 "SAI_API_HOSTIF, status: SAI_STATUS_FAILURE" /var/log/syslog | cut -d: -f1)
sed -n "$((L-8)),$((L+2))p" /var/log/syslog | cut -c1-220
echo "--- sairedis.rec create hostif failures"
grep -c "SAI_OBJECT_TYPE_HOSTIF" /var/log/swss/sairedis.rec
grep "SAI_OBJECT_TYPE_HOSTIF" /var/log/swss/sairedis.rec | tail -3 | cut -c1-220
grep "|E|" /var/log/swss/sairedis.rec | tail -3 | cut -c1-200
echo "--- 0x10000004 set source"
grep -E "$W1" /var/log/syslog | grep "INFO #orchagent:" | awk '{print $7}' | sort | uniq -c
