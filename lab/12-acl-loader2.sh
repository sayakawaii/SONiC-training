echo "##### acl-loader retry without transport $(date -u +%T)"
L0=$(wc -l < /var/log/swss/sairedis.rec)
cat > /tmp/lab12b.json <<'EOF'
{"acl": {"acl-sets": {"acl-set": {"LAB12_LDR": {"acl-entries": {"acl-entry": {
  "1": {"config": {"sequence-id": 1},
        "actions": {"config": {"forwarding-action": "ACCEPT"}},
        "ip": {"config": {"protocol": "IP_TCP", "source-ip-address": "10.99.0.0/24"}}}
}}}}}}}
EOF
acl-loader update full --table_name LAB12_LDR /tmp/lab12b.json 2>&1 | tail -n 3
echo "rc=$?"
sleep 3
echo "--- CONFIG_DB rules"; for k in $(redis-cli -n 4 keys 'ACL_RULE|LAB12_LDR|*' | sort); do echo "-- $k"; redis-cli -n 4 hgetall "$k" | paste - -; done
echo "--- acl-loader show rule"; acl-loader show rule LAB12_LDR
echo "--- sairedis"; tail -n +$((L0+1)) /var/log/swss/sairedis.rec | grep -E '\|c\|SAI_OBJECT_TYPE_ACL_ENTRY' | cut -c1-420
echo "--- python"; python3 --version; pip3 show pyangbind 2>/dev/null | head -2
