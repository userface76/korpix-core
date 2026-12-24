export const RULE_VERSION="0.1.0";
export const RULES=Object.freeze([
 {code:"KTI-R001",weight:10,groups:[/현금|cash|돈|원|₩/iu,/보상|지급|적립|reward|earn/iu]},
 {code:"KTI-R002",weight:10,groups:[/카카오페이|네이버페이|계좌|카드|payment|wallet/iu,/연결|등록|연동|link|connect/iu]},
 {code:"KTI-R003",weight:25,groups:[/100\s*원|무료\s*체험|trial/iu,/9[,.]?900\s*원|고액|자동\s*청구|charged/iu,/이후|다음\s*날|후에|after|then/iu]},
 {code:"KTI-R004",weight:15,groups:[/정기\s*결제|자동\s*결제|자동\s*갱신|subscription|recurring/iu]},
 {code:"KTI-R005",weight:25,groups:[/출금|withdraw/iu,/불가|제한|실패|거절|blocked|failed|denied/iu]},
 {code:"KTI-R006",weight:30,groups:[/출금|withdraw/iu,/추가\s*결제|수수료\s*납부|입금\s*해야|pay\s*(?:a\s*)?fee|additional\s*payment/iu]}
]);
