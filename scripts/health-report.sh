#!/bin/bash
# 서버 상태를 읽기 전용으로 수집해 출력한다. LLM 점검의 입력으로 쓴다.
# 사용: ssh damipapa 'bash -s' < scripts/health-report.sh
# ponytail: 수집만 하고 판단은 하지 않는다. 임계값 알람이 필요해지면 Lightsail 알람을 쓴다.
APP_DIR="$HOME/damipapa-blog"
sec() { echo; echo "## $1"; }

sec "system"; uptime; free -m | sed -n 1,3p; df -h / | tail -1

sec "pm2"
pm2 jlist 2>/dev/null | node -e '
  const l = JSON.parse(require("fs").readFileSync(0, "utf8"));
  for (const p of l) console.log(p.name, p.pm2_env.status, "restarts=" + p.pm2_env.restart_time,
    "mem=" + Math.round(p.monit.memory / 1048576) + "MB", "up_since=" + new Date(p.pm2_env.pm_uptime).toISOString());'

sec "http"
curl -s -o /dev/null -w "app(3001): %{http_code} %{time_total}s\n" --max-time 10 http://localhost:3001
curl -s -o /dev/null -w "public: %{http_code} %{time_total}s\n" --max-time 10 https://damipapa.com

sec "tls"
echo | openssl s_client -connect damipapa.com:443 -servername damipapa.com 2>/dev/null | openssl x509 -noout -enddate

# 같은 메시지는 묶어서 건수만 센다 (스캐너가 유발하는 반복 에러가 대부분이라 원문 나열은 소음)
sec "app errors (last 500 lines, grouped)"
tail -n 500 "$APP_DIR/logs/err.log" 2>/dev/null | sed -E 's/,"timestamp":"[^"]*"//' | cut -c1-200 | sort | uniq -c | sort -rn | head -10
echo "last error at: $(tail -n 1 "$APP_DIR/logs/err.log" 2>/dev/null | grep -o '"timestamp":"[^"]*"')"
echo "log dir size: $(du -sh "$APP_DIR/logs" 2>/dev/null | cut -f1)"
sec "nginx errors (last 15)"; sudo -n tail -n 15 /var/log/nginx/error.log 2>/dev/null

# 2025-12 크립토마이너 사고 재발 감시용
sec "top cpu"; ps -eo pcpu,pmem,user,etime,comm --sort=-pcpu | head -6
sec "listening ports"; sudo -n ss -tlnpH 2>/dev/null | awk '{print $4, $6}' | sort -u
sec "persistence"
echo "authorized_keys: $(wc -l < ~/.ssh/authorized_keys) keys"
echo "crontab:"; crontab -l 2>/dev/null
echo "files changed in uploads (24h): $(find "$APP_DIR/public/uploads" -type f -mtime -1 2>/dev/null | wc -l)"
echo "executables in uploads: $(find "$APP_DIR/public/uploads" -type f -perm /111 2>/dev/null | wc -l)"

sec "ssh"
echo "failed logins (24h): $(sudo -n journalctl -u sshd --since '24 hours ago' 2>/dev/null | grep -c 'Failed\|Invalid user')"
echo "accepted logins (24h):"; sudo -n journalctl -u sshd --since '24 hours ago' 2>/dev/null | grep Accepted | awk '{print $9, $11}' | sort | uniq -c

sec "patches"
echo "kernel: $(uname -r)  node: $(node -v)"
echo "pending security updates: $(sudo -n dnf -q updateinfo list --security 2>/dev/null | wc -l)"
# AL2023은 릴리스 버전이 고정이라 위 숫자가 0이어도 새 릴리스가 있을 수 있다
echo "newer OS releases: $(sudo -n dnf check-release-update 2>&1 | grep -c '^  Version')"
sudo -n dnf needs-restarting -r 2>/dev/null | tail -1

sec "deploy"; cd "$APP_DIR" && git log --oneline -1 && git status --short | head -5
