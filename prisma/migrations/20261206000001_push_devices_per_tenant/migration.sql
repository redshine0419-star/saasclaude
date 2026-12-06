-- 같은 기기(브라우저 구독)로 여러 학원의 알림을 받을 수 있게 한다.
-- 예전에는 endpoint가 전체에서 하나뿐이라, 다른 학원에서 알림을 켜면 앞 학원의 기기가 그쪽으로 옮겨 가 꺼졌다.
-- 여러 번 실행해도 안전하다.
DROP INDEX IF EXISTS "push_devices_endpoint_key";
CREATE UNIQUE INDEX IF NOT EXISTS "push_devices_tenantId_endpoint_key" ON "push_devices"("tenantId", "endpoint");
CREATE INDEX IF NOT EXISTS "push_devices_endpoint_idx" ON "push_devices"("endpoint");
