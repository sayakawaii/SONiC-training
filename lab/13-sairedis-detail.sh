grep -E "^2026-12-08\.04:57:(08|35|38)" /var/log/swss/sairedis.rec | grep -v '|g|' | sed 's/SAI_OBJECT_TYPE_//g'
echo "--- IPG now"; for o in oid:0x1a0000000004df oid:0x1a0000000004e0; do echo "-- $o"; redis-cli -n 1 hgetall "ASIC_STATE:SAI_OBJECT_TYPE_INGRESS_PRIORITY_GROUP:$o" | paste - -; done
