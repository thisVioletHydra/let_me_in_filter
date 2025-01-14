#!/bin/bash

bun screening || { echo "bun screening failed."; exit 1; }

# Set timeout for the next command
timeout 600s bun filter || { echo "bun filter failed."; exit 1; }

# Set timeout for the next command
timeout 60s bun result || { echo "bun result failed."; exit 1; }

# Commit changes
git add .
git commit -m "automatic script run $(date)"
git push