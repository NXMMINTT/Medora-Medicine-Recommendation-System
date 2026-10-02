#!/bin/sh
# Azure App Service startup command: set "Startup Command" to `sh startup.sh`
cd backend && python -m uvicorn medora.api:app --host 0.0.0.0 --port "${PORT:-8000}"
