// Advisory-only community risk signals. Never certifies or blocks an ad.
export const VERSION = '0.5.0';
const rules = [
 ['KTI-C001', /카카오톡|카톡|오픈채팅|open\.kakao\.com/i, /가입|입장|참여|초대|모집|join/i],
 ['KTI-C002', /텔레그램|telegram|t\.me/i, /가입|입장|참여|초대|모집|join/i],
 ['KTI-C003', /주식|투자|종목|코인|stock|investment/i, /리딩방|추천방|VIP|정보방|signal group/i],
 ['KTI-C005', /수익|원금|수익률|return|profit/i, /보장|확정|guaranteed/i],
 ['KTI-C006', /VIP|무료/i, /투자방|리딩방|종목방|투자 정보방/i]
];
export function assessCommunity({text='',url=''}={}) {
 if(typeof text!=='string'||typeof url!=='string'||text.length>20000||url.length>2048) throw new TypeError('invalid input');
 const normalized=text.normalize('NFKC').replace(/\s+/g,' ');
 const matches=rules.filter(([,a,b])=>a.test(normalized)&&b.test(normalized)).map(([code])=>code);
 try {const u=new URL(url);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&['open.kakao.com','t.me','telegram.me'].includes(u.hostname)&&u.pathname!=='/') matches.push('KTI-C-LINK');}catch{}
 return {version:VERSION, advisory_signal:matches.length?'YELLOW':'GRAY', reason_codes:matches, provenance:'unverified_heuristic', public_signal_changed:false};
}
