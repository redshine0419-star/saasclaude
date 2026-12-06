#!/usr/bin/env bash
# 백업 공통 도구 (docs/BACKUP.md) — GitHub Actions에서 source 해서 쓴다.
# 필요한 환경변수: R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET BACKUP_AGE_RECIPIENT
#                  BACKUP_HEARTBEAT_SECRET (선택: BACKUP_HEARTBEAT_URL, BACKUP_RETENTION_DAYS)
set -euo pipefail

export AWS_ACCESS_KEY_ID="${R2_ACCESS_KEY_ID:-}"
export AWS_SECRET_ACCESS_KEY="${R2_SECRET_ACCESS_KEY:-}"
export AWS_DEFAULT_REGION=auto
# R2는 최신 aws cli의 기본 체크섬 헤더를 모두 받지 않는다 — 필요할 때만 쓰게 한다
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
export AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
R2_ENDPOINT="https://${R2_ACCOUNT_ID:-missing}.r2.cloudflarestorage.com"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

require_env() {
  local missing=0
  for v in "$@"; do
    if [ -z "${!v:-}" ]; then echo "::error::GitHub 비밀값 $v 가 없습니다 (docs/BACKUP.md '처음 설정' 참고)"; missing=1; fi
  done
  [ "$missing" = 0 ]
}

# r2_put <로컬 파일> <R2 경로>
r2_put() {
  aws s3 cp "$1" "s3://${R2_BUCKET}/$2" --endpoint-url "$R2_ENDPOINT" --only-show-errors
}

# r2_prune <접두어> — 보관 기간이 지난 백업을 지운다 (R2 수명 주기 규칙이 없거나 늦을 때를 대비한 이중 안전장치)
r2_prune() {
  local cutoff
  cutoff="$(date -u -d "-${RETENTION_DAYS} days" +%Y-%m-%dT%H:%M:%SZ)"
  aws s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix "$1" --endpoint-url "$R2_ENDPOINT" \
    --query "Contents[?LastModified<'${cutoff}'].Key" --output text 2>/dev/null | tr '\t' '\n' | while read -r key; do
    if [ -n "$key" ] && [ "$key" != "None" ]; then
      aws s3 rm "s3://${R2_BUCKET}/${key}" --endpoint-url "$R2_ENDPOINT" --only-show-errors
      echo "보관 기간 지남 — 삭제: ${key}"
    fi
  done
}

# heartbeat <kind> <bytes> <object> — 더클에 성공을 알린다 (플랫폼 설정 › 백업)
heartbeat() {
  curl -fsS -X POST "${BACKUP_HEARTBEAT_URL:-https://growweb.me/api/backup/heartbeat}" \
    -H "Authorization: Bearer ${BACKUP_HEARTBEAT_SECRET}" -H 'Content-Type: application/json' \
    -d "{\"kind\":\"$1\",\"bytes\":$2,\"object\":\"$3\"}" >/dev/null
  echo "성공 알림 보냄 ($1)"
}
