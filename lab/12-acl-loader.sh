echo "##### acl-loader demo $(date -u +%T)"
L0=$(wc -l < /var/log/swss/sairedis.rec)
config acl add table LAB12_LDR L3 -p Ethernet16 -s ingress -d lab12-loader
cat > /tmp/lab12.json <<'EOF'
{
  "acl": {
    "acl-sets": {
      "acl-set": {
        "LAB12_LDR": {
          "acl-entries": {
            "acl-entry": {
              "1": {
                "config": { "sequence-id": 1 },
                "actions": { "config": { "forwarding-action": "ACCEPT" } },
                "ip": { "config": { "protocol": "IP_TCP", "source-ip-address": "10.99.0.0/24" } },
                "transport": { "config": { "destination-port": "179" } }
              }
            }
          }
        }
      }
    }
  }
}
EOF
cat /tmp/lab12.json
acl-loader update full --table_name LAB12_LDR /tmp/lab12.json
sleep 3
echo "--- CONFIG_DB rules"; for k in $(redis-cli -n 4 keys 'ACL_RULE|LAB12_LDR|*' | sort); do echo "-- $k"; redis-cli -n 4 hgetall "$k" | paste - -; done
echo "--- acl-loader show rule"; acl-loader show rule LAB12_LDR
echo "--- STATE_DB"; redis-cli -n 6 keys 'ACL_*TABLE|LAB12*' | sort
echo "--- sairedis"; tail -n +$((L0+1)) /var/log/swss/sairedis.rec | grep -E '\|c\|SAI_OBJECT_TYPE_ACL_ENTRY' | cut -c1-420
echo "--- CRM ACL used (INGRESS:PORT)"; redis-cli -n 2 hgetall 'CRM:ACL_STATS:INGRESS:PORT'
