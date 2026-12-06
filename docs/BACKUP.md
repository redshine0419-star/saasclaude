# 더클 백업 정책과 복구 절차

이 문서는 운영자(더클)가 보는 문서다. 2026-12 정함.

## 1. 정책 요약

| 대상 | 방법 | 주기 | 보관 | 어디에 |
| --- | --- | --- | --- | --- |
| DB 전체 (Neon) | Neon 시점 복구(PITR) | 계속 | 플랜의 복원 기간 (**7일 이상으로 설정**) | Neon |
| DB 전체 | `pg_dump` → age 암호화 | 매일 KST 02:00 | **30일** 뒤 자동 삭제 | Cloudflare R2 `db/` |
| 사진·파일 (Vercel Blob) | 전체 내려받기 → tar → age 암호화 | 매주 일요일 KST 03:00 | **30일** 뒤 자동 삭제 | Cloudflare R2 `blob/` |
| 학원 홈페이지 설정 | 변경 이력 (앱 기능) | 저장할 때마다 | 최근 20건 | DB |

- **목표**: 데이터 손실은 최대 하루(대부분은 PITR로 몇 분), 복구는 4시간 안.
- **암호화**: 백업 파일은 age 공개키로 암호화한 뒤에만 R2에 올린다. 복구용 **비밀키는 서비스·GitHub·Vercel 어디에도 두지 않고** 운영자가 따로 보관한다 (비밀번호 관리자 + 종이/USB 한 부). 비밀키를 잃어버리면 별도 백업은 풀 수 없다.
- **감시**: 백업 작업이 성공할 때마다 `/api/backup/heartbeat`로 알리고, 플랫폼 설정 › 백업 카드에 마지막 성공 시각이 보인다. DB 36시간·사진 8일 반 넘게 소식이 없으면 매일 KST 03:00 크론이 운영자에게 이메일·앱 알림을 보낸다 (하루 한 번).
- **개인정보**: 백업에는 상담·학생부 등 개인정보가 들어 있다. 학원 삭제·퇴원 파기로 지운 정보도 **최대 30일 동안 암호화된 백업에만 남았다가** 보관 기간이 끝나면 백업과 함께 지워진다. 백업은 복구 목적으로만 연다.
  - TODO(확인 필요): 개인정보처리방침 '파기' 항목에 아래 문구를 넣고 방침 버전을 올릴지 결정. 넣으면 `PRIVACY_VERSION`을 바꾸고 시행 7일 전 공지.
    > 장애 복구를 위해 데이터베이스와 파일을 암호화해 별도로 백업하며, 백업본은 30일 동안 보관한 뒤 자동으로 삭제합니다. 삭제된 개인정보는 이 기간 동안 백업본에만 남아 있다가 함께 삭제되며, 복구 외의 목적으로 이용하지 않습니다.
  - Cloudflare가 백업 보관을 맡게 되므로 처리 위탁(국외 이전 포함) 목록에 넣을지도 함께 확인한다. 백업은 암호화돼 Cloudflare가 내용을 볼 수 없지만, 방침에 적는 편이 안전하다.

## 2. 처음 설정 (한 번)

### 2-1. Neon 시점 복구
1. Neon 콘솔 › 프로젝트 › Settings에서 **복원 기간(history retention / restore window)을 7일 이상**으로 둔다. 무료 플랜은 기간이 아주 짧아 유료 플랜이 필요하다.
2. 백업용 접속 주소를 복사한다: Connection Details에서 **Pooled connection을 끈 주소**(호스트에 `-pooler`가 없는 것). pg_dump는 풀러 주소로 하면 실패할 수 있다.

### 2-2. 암호화 키 만들기 (운영자 PC에서)
```bash
# macOS: brew install age   /  Windows: winget install FiloSottile.age
age-keygen -o thecle-backup-key.txt
# 출력의 "Public key: age1..." 가 공개키. 파일 전체(AGE-SECRET-KEY-...)가 비밀키
```
- 공개키(`age1...`)만 GitHub 비밀값에 넣는다.
- `thecle-backup-key.txt`는 비밀번호 관리자에 넣고 한 부 더 오프라인으로 보관한다. **절대 저장소·채팅·메일에 붙여 넣지 않는다.**

### 2-3. Cloudflare R2
1. Cloudflare 가입 › R2 › 버킷 만들기: 이름 예 `thecle-backup`, 위치는 자동(또는 아시아 태평양).
2. 버킷 › Settings › **Object lifecycle rules** › 규칙 추가: 접두어 없음(전체), **30일 뒤 삭제**. (작업에도 30일 지난 파일을 지우는 단계가 있지만, 규칙을 같이 두는 것이 안전하다)
3. R2 › Manage API tokens › 토큰 만들기: 권한 **Object Read & Write**, 적용 범위 **이 버킷만**. Access Key ID·Secret Access Key와 계정 ID(Account ID)를 적어 둔다.

### 2-4. Vercel Blob 읽기 토큰
- Vercel › Storage › Blob 저장소 › `.env.local` 탭의 `BLOB_READ_WRITE_TOKEN` 값을 복사한다. (Blob에는 읽기 전용 토큰이 없어 이 값을 쓴다. 작업은 목록·내려받기만 한다)

### 2-5. 비밀값 넣기
GitHub 저장소 › Settings › Secrets and variables › Actions › **New repository secret**:

| 이름 | 값 |
| --- | --- |
| `BACKUP_DATABASE_URL` | 2-1의 풀러 없는 Neon 주소 |
| `BACKUP_AGE_RECIPIENT` | 2-2의 공개키 `age1...` |
| `BACKUP_HEARTBEAT_SECRET` | 아무 긴 임의 문자열 (예: 비밀번호 관리자에서 40자 생성) |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` | 2-3 값 |
| `BACKUP_BLOB_TOKEN` | 2-4 값 |

Vercel › 프로젝트 › Settings › Environment Variables (Production): `BACKUP_HEARTBEAT_SECRET` = 위와 **같은 값** → 다시 배포.

(선택) 미리보기 등 다른 주소로 알리려면 GitHub › Variables에 `BACKUP_HEARTBEAT_URL`.

### 2-6. 첫 실행
GitHub › Actions › "백업 · DB (매일)" › Run workflow, "백업 · 사진·파일 (매주)" › Run workflow. 둘 다 초록색이 되고 플랫폼 설정 › 백업이 '정상'이면 끝. 그 다음 **3-2 복구 연습을 한 번** 해 본다.

## 3. 복구

### 3-1. 어떤 방법을 쓰나
| 상황 | 방법 |
| --- | --- |
| 잘못된 배포 (코드 문제) | Vercel › Deployments › 이전 배포 **Promote** (DB는 그대로) |
| 방금(7일 안) DB를 잘못 지우거나 고침 — 서비스 전체 | Neon 시점 복구 (3-2) |
| 학원 한 곳의 데이터만 되살림 | 백업을 임시 DB에 풀고 그 학원 줄만 옮김 (3-4) |
| Neon 계정·프로젝트 자체 문제, 7일 넘은 일 | R2 백업으로 새 DB 복구 (3-3) |
| 사진·파일 삭제 | R2 사진 백업에서 다시 올림 (3-5) |

### 3-2. Neon 시점 복구
1. Neon 콘솔 › Branches › 운영 브랜치 › **Restore** (또는 그 시점으로 새 브랜치 만들기).
2. 새 브랜치로 먼저 확인할 때는 그 브랜치 주소로 로컬에서 앱을 띄워 본 뒤, 문제가 없으면 운영 브랜치를 그 시점으로 복원한다.
3. 복원 뒤 Vercel 다시 배포는 필요 없다 (주소가 같으면).

### 3-3. R2 백업으로 전체 복구
```bash
# 1) 운영자 PC에서 백업 받기 (Cloudflare 대시보드 › R2 › 버킷 › db/날짜/ 파일 다운로드도 됨)
# 2) 풀기
age -d -i thecle-backup-key.txt -o db.dump thecle-db-YYYYMMDDTHHMMSSZ.dump.age
# 3) 빈 DB(Neon 새 프로젝트·브랜치)에 넣기 — pg_restore는 서버보다 같거나 새 버전
pg_restore --no-owner --no-privileges -d "<새 DB 주소>" db.dump
# 4) 확인: 학원 수·상담 수를 예전과 비교
psql "<새 DB 주소>" -c 'select count(*) from tenants' -c 'select count(*) from leads'
```
5. Vercel 환경변수 `DATABASE_URL`을 새 DB로 바꾸고 다시 배포. `_prisma_migrations` 표도 함께 복구되므로 마이그레이션은 그대로 이어진다.
6. 풀어 둔 `db.dump`는 다 쓰면 지운다 (`rm -P` / `shred -u`).

### 3-4. 학원 한 곳만 복구
원장이 상담·학생부를 실수로 지웠고 Neon 시점 복구로 전체를 되돌리기는 곤란할 때.
1. 3-3처럼 백업(또는 Neon 시점 브랜치)을 **임시 DB**에 푼다. 운영 DB에 바로 풀지 않는다.
2. 학원 id 확인: `select id from tenants where slug='<slug>'`.
3. 필요한 표만 그 학원 줄을 뽑는다. 예: 학생부
   ```bash
   psql "<임시 DB>" -c "\copy (select * from students where \"tenantId\"='<id>') to students.csv csv header"
   ```
4. 운영 DB에 이미 있는 줄과 겹치지 않는지 확인한 뒤(같은 id면 건너뜀), 부모 표부터 넣는다 (예: students → student_notes·scores 순서).
   ```bash
   psql "<운영 DB>" -c "\copy students from students.csv csv header"
   ```
5. 원장에게 복구 범위(어느 시점 기준인지)를 알리고, 뽑은 CSV는 지운다.

### 3-5. 사진·파일 복구
```bash
age -d -i thecle-backup-key.txt thecle-blob-YYYYMMDDTHHMMSSZ.tar.age | tar -xf -
# blob/manifest.json: 원래 주소(url)·경로(pathname) 목록, blob/files/<pathname>: 파일
```
- 같은 Blob 저장소에 **같은 pathname**으로 다시 올리면 주소가 같아져 DB를 고치지 않아도 된다 (`put(pathname, file, { access: 'public', addRandomSuffix: false, allowOverwrite: true })`).
- 다른 저장소로 옮기는 경우에는 DB 안의 옛 주소를 새 주소로 바꾸는 작업이 따로 필요하다.

## 4. 점검

- **매일**: 할 일 없음 (멈추면 알림이 온다).
- **분기 1회 복구 연습** (기록을 아래에 남긴다)
  - [ ] R2에서 가장 최근 DB 백업을 받아 비밀키로 풀린다
  - [ ] 임시 DB(로컬 또는 Neon 임시 브랜치)에 `pg_restore`가 오류 없이 끝난다
  - [ ] 학원 수·상담 수가 운영과 비슷하다
  - [ ] 사진 백업 하나를 풀어 사진이 열린다
  - [ ] Neon 복원 기간이 7일 이상으로 설정돼 있다
  - [ ] 다 쓴 복구 파일과 임시 DB를 지웠다
- **사람이 바뀔 때**: 비밀키를 가진 사람이 그만두면 키를 새로 만들고 `BACKUP_AGE_RECIPIENT`를 바꾼다. 옛 키로 암호화된 백업은 30일 뒤 사라진다.

| 날짜 | 한 사람 | 결과 |
| --- | --- | --- |
| | | |
