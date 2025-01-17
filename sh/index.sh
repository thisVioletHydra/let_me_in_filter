#!/bin/bash
# cd ~/Documents/github/pathOfexile/let_me_in_filter/
cd /var/nodeScripts/exeleScreen/let_me_in_filter/

bun screening || { echo "bun screening failed."; exit 1; }

wait
# Set timeout for the next command
bun filter || { echo "bun filter failed."; exit 1; }

wait
# Set timeout for the next command
bun generate-exchange || { echo "bun result failed."; exit 1; }
wait
# Commit changes
# git add .
# git commit -m "automatic script run $(date)"
# git push