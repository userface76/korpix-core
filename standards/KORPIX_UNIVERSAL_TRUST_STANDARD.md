# KORPIX Universal Trust Standard v0.1
범용 디지털 신뢰 규격 — 2026-12-19 / Draft / 비공인 제안 규격

## 1. 목적
KORPIX ONE의 광고, 상품, 판매자, 웹, 앱, AI 에이전트 및 실행 단말이 공통 신뢰 정보를 교환하도록 한다. 첫 적용 대상은 광고(Ad Certification 2.1)이다. 기존 Core의 행동 정책 및 감사 규격을 대체하지 않는다.

## 2. 규범
MUST는 필수, SHOULD는 권고, MAY는 선택이다. 인증은 특정 대상·버전·범위·시점·정책에 대한 검증 결과이지 절대적 안전 보증이 아니다. 미확인은 위험 확정과 구별한다. 인증 비용과 판정은 독립적이어야 한다.

## 3. KPS 규격 체계
| ID | 규격 | v0.1 필수 요구 |
|---|---|---|
| KPS-001 | Identity | 소유자, 운영자, 발급자, 대상 ID 구분; 신원 증거 수준 명시 |
| KPS-002 | Object | 유형, ID, 버전, 콘텐츠 해시 및 대상 범위 고정 |
| KPS-003 | Verification | 검사 방법, 증거 참조, 검사 시각, 결과 및 한계 기록 |
| KPS-004 | Trust | 검증 상태와 위험 상태를 별도 관리 |
| KPS-005 | Policy | 정책 ID·버전, 필수 조건, 거부 조건, 심사 근거 |
| KPS-006 | Passport | 서명된 인증서, 유효기간, 발급자, 상태 조회 |
| KPS-007 | Signal | 색상과 텍스트, 검증 범위 및 상세 조회 |
| KPS-008 | Bridge | 인증된 쓰기 API, 공개 최소 상태 조회, 버전 호환 |
| KPS-009 | Audit | 발급·심사·폐기 이벤트, 무결성 검증 및 접근 통제 |
| KPS-010 | Governance | 독립 심사, 이의 신청, 정책 공개, 이해충돌 관리 |

## 4. 공통 데이터 모델
Subject: id, type, version, owner_id, digest, scope.
Evidence: id, method, checked_at, result, source_ref, limitations.
Decision: policy_id, policy_version, outcome, reason_codes, evidence_refs, decided_at.
Passport: id, issuer, subject, decision_ref, issued_at, expires_at, status_uri, key_id, signature.
Status: lifecycle, risk, checked_at, reason_codes.
식별자는 불변이어야 하며 콘텐츠 변경 시 새 버전을 생성한다. 공개 응답에는 개인정보 및 비공개 증거를 포함하지 않는다.

## 5. 상태 및 신호
Lifecycle: pending, active, suspended, expired, revoked, rejected.
Risk: none_detected, suspected, confirmed, unknown.
| 신호 | 조건 |
|---|---|
| RED | 현재 대상에 대해 위험이 확인됨 |
| GREEN | active, 서명 유효, 대상 일치, 유효기간 내, 최신 상태 확인, 필수 검사 통과 및 위험 미발견 |
| YELLOW | 의심 위험 또는 추가 심사 필요, 일시 중단 |
| GRAY | 미인증, 만료, 비위험 사유 폐기, 서명 불일치, 대상 불일치 또는 조회 불가 |
위험 확정은 우선하되 현재 대상과 증거가 일치해야 한다. 상태 조회 실패 시 GREEN을 유지하지 않는다. 색상만으로 의미를 전달하지 않는다. 폐기는 자동으로 위험 확정을 의미하지 않는다.

## 6. 검증 및 인증 흐름
등록 → 신원·소유권 확인 → 대상 버전 고정 → 증거 수집 → 필수 조건 평가 → 위험 평가 → 필요시 인간 심사 → 인증서 서명 → 상태 공개 → 재검증/정지/폐기.
필수 조건 실패는 점수로 상쇄할 수 없다. AI 분석은 보조 증거이며 자체적으로 신원이나 안전을 증명하지 않는다.

## 7. 서명 및 보안
MVP는 검증된 라이브러리의 Ed25519 JWS 사용을 제안한다. 발급자 공개키를 신뢰 목록과 연결하고 키 교체 및 폐기를 지원한다. 해시만으로 서명을 대체하지 않는다. 서버가 권한과 인증 상태를 판정한다. 비밀키는 클라이언트에 노출하지 않는다. URL 검사기는 사설망 접근, 리디렉션 및 DNS 재해석 위험을 통제해야 한다. 감사 해시 체인은 변조 탐지 수단이지 불변성 보증이 아니다.

## 8. Bridge API 초안
POST /v1/subjects — 등록 (인증 필요)
POST /v1/verifications — 심사 요청 (소유자 권한)
POST /v1/passports — 발급 (심사 권한)
GET /v1/passports/{id}/status — 공개 최소 상태
POST /v1/passports/{id}/verify — 대상 해시·범위 일치 검증
POST /v1/passports/{id}/revoke — 폐기 (관리 권한)
GET /v1/issuers/{id}/keys — 공개키 조회
쓰기 요청은 권한 검사 및 감사 기록 필수. 상태 응답에 checked_at 및 재조회 기한을 포함한다. SDK는 실제 표시 콘텐츠와 목적지의 일치 여부를 확인해야 한다.

## 9. 광고 프로파일 AD-001
대상: 광고 문구, 이미지 및 정규화된 목적지 URL을 포함한 광고 버전.
필수: 광고주 신원 증거, 도메인 통제 또는 광고 권한 증거, 콘텐츠·목적지 검사, 정책 통과.
위험: 사칭, 피싱, 악성 목적지, 기만적 주장. 확인되지 않은 사실은 추가 심사로 분류한다.
광고 변경 시 기존 인증 범위에서 제외한다. 목적지 리디렉션 변경 및 신고는 재검증 사유다.
Pi 로그인은 계정 인증으로만 취급하며 별도 사업자 또는 KYC 검증을 자동으로 의미하지 않는다.

## 10. 기존 Core 연결
기존 ActionRequest(action_type,payload,user_id,terminal_id)와 /evaluate, /execute, /submit 흐름을 어댑터로 재사용하는 방향이다. 기존 AUTO_APPROVE, USER_CONFIRM, ADMIN_APPROVE, DENY는 행동 승인 결과이며 인증 신호와 직접 동일시하지 않는다. 인증 발급 전 별도의 증거·서명·대상 검증을 수행한다. 실제 API 및 ActionRecord 스키마 호환성은 구현 테스트가 필요하다.

## 11. MVP 적합성 시험
- 정상 샘플: 필수 검증 통과 후 서명된 인증서 발급 및 외부 앱 GREEN.
- 미확인 신원: GREEN 금지.
- 확인된 위험: RED 및 발급 거부.
- 콘텐츠 변경: 기존 인증서 재사용 시 GREEN 금지.
- 서명 위조·만료·상태 서버 장애: GREEN 금지.
- 위험 사유 폐기: 상태 갱신 후 외부 앱 RED.
- 비위험 사유 폐기: GRAY.
- 권한 없는 발급·폐기: 거부 및 감사 기록.
테스트 데이터는 합성 샘플로 표시하며 실제 안전 인증으로 홍보하지 않는다.

## 12. 호환성 및 운영
W3C VC, DID, IETF JWS/JWT, OAuth/OIDC, MCP 및 A2A와의 매핑을 후속 검토한다. 현재 해당 규격 준수 또는 국제 표준 지위를 주장하지 않는다. 공개 규격과 참조 SDK, 유료 심사·모니터링·기업 API의 분리를 제안한다. 정책 변경 이력과 이의 신청 절차를 공개하고 심사 결과 구매를 금지한다.

## 13. 다음 산출물
KORPIX ONE 2.1 PRD → AD-001 상세 정책 → JSON Schema 및 테스트 벡터 → UI/UX → DB/RLS → Core 어댑터 → Trust Signal SDK → Pi MVP.
본 문서는 설계 초안이며 구현, 법률 검토, 외부 표준 비교 및 Pi 해커톤 규정 확인은 미완료다.
