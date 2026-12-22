@echo off
rem Project Plaza bridge (pairs this machine with the Vercel backend).
rem Required: python installed, HICORD_BACKEND_URL and HICORD_BRIDGE_PAIR_CODE set.
cd /d "%~dp0"
python "bridge\hicord_bridge.py" --backend "%HICORD_BACKEND_URL%" --code "%HICORD_BRIDGE_PAIR_CODE%"
pause
