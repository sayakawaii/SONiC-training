grep "SAI_API_HOSTIF, status: SAI_STATUS_FAILURE" /var/log/syslog | grep -E "^Dec  8 04:(4|5[0-7])" | cut -c1-170 | tail -6
grep -n "Encountered failure" -m3 /dev/null
