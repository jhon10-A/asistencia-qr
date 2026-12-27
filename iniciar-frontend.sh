#!/bin/sh
cd "$(dirname "$0")/frontend" && { [ -d node_modules ] || npm install; } && npm start
