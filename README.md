# 🧪 종합 학습실 (study-lab) — 과학·국어·漢 독해 한자·도형 개념

모바일 퍼스트(360px 기준) 단일 페이지 웹앱. 홈을 열면 **개념·연습 공부** 카드(과학 개념 1회독 + 취약 보강 + 시즌 4~6 심화 110문항 + 국어 탈내신 교양 비문학·중등 문법·현대시·현대소설·고전·융합 96문항)가 바로 나온다.

- 🔬 **과학 · 개념 1회독 + 취약 보강 + 시즌 4~6 심화** — 단원별 핵심 개념 카드(SVG 도식 포함)를 읽고 확인 퀴즈(26단원 · 110문항): 중1 6단원 5문항씩 `SC101`~`SC130` + 2027-01-01 취약 보강 5단원 4문항씩 `SC201`~`SC220`(생물 분류 · 상태 변화 · 이온·화학 반응 · 소화·유전 · 계산·그래프 응용) + 2027-01-02 심화 15단원 4문항씩 `SC401`~`SC620`(시즌 4 물리 · 시즌 5 지구과학 · 시즌 6 화학·생명).
- 📖 **국어 · 탈내신 교양 비문학 + 중등 문법 + 현대시·소설·고전·융합** — 지문 24편(문단 번호·핵심어·하이라이트·메모, 시는 줄바꿈 그대로)을 읽고 객관식(내용 일치·추론·표현·표기) + 서술형(채점 기준 질문형 루브릭 3개 · AI 첨삭 · `💬 AI한테 바로 질문` · 자가 채점) — 시즌 1~6 각 4세트 16문항, 총 24세트 · 96문항(객관식 64 + 서술형 32).
- 🀄 **漢 독해 한자** — 중1 과학(37)·국어(21)·사회(22) 핵심 한자어 **80단어**. 쓰기·획순 없이 ‘글자 뜻 쪼개기(氣 기운 기 · 化 될 화) + 한 줄 의미 + 교과서 예시’로 읽고 `알겠음`/`★ 별표`만 체크(기기 간 동기화). 기존 62문항의 개념 카드·지문·해설에도 관련 한자어가 접이식/보조 줄로 붙는다.
- 🃏 **투바투 포카 조각 뽑기 · 포카 바인더(도감)** — 과학·국어 문제를 **처음 맞힐 때마다** 확률에 따라 포카 조각 1개(범규 40% N · 태현 25% N+ · 수빈 20% R · 연준 10% SR · 휴닝카이 5% SSR → 해당 멤버 시즌 1/2 선택). 바인더 총 10장(시즌 1 `Perfect Storm` + 시즌 2 `7TH YEAR`), 같은 카드 4조각 = 포카 1장 완성. 완성 카드의 여분 중복 4개 → **✨ 스페셜 홀로그램 업그레이드**, 전체 여분 중복 4개 → **🔁 원하는 멤버 1조각 교환**.

- 배포: **https://junhojay0102.github.io/study-lab/**
- 저장소: https://github.com/junhojay0102/study-lab
- 빌드 도구 없음 — 정적 HTML/CSS/JS. `main`과 `gh-pages` 브랜치가 같은 커밋, GitHub Pages는 `gh-pages` 루트에서 배포.

## 문항 구성

### 🔬 과학 · 개념 1회독 + 취약 보강 + 시즌 4~6 심화 — 26단원 · 110문항 (`SC101`~`SC620`)

단원마다 상단 **핵심 개념 카드**(요약 + 인라인 SVG 도식 + 헷갈리기 쉬운 포인트 1줄) → 아래 **확인 퀴즈**(중1 6단원은 5문항, 취약 보강 5단원은 4문항 — 4지선다 · 선택 즉시 채점 · 1단계 힌트 먼저 보기/전체 해설 토글 · 다시 풀기 · **AI에게 더 물어보기** — C15 공유 Gemini 키). 그래프 문항(`SC217`·`SC220`)은 국어 〈보기〉와 같은 `.box` 안에 인라인 SVG 그래프(`svg.q-fig`)를 그린다.

| 단원 | 코드 | 내용 |
|---|---|---|
| 1. 생물의 다양성 | `SC101`~`SC105` | 척추 vs 무척추동물(고래·박쥐·개구리 vs 지렁이), 5계 분류, 종의 개념 |
| 2. 물질의 상태 변화 | `SC106`~`SC110` | 고·액·기 입자 배열, 융해·기화(열 흡수) vs 응고·액화(열 방출), 물이 얼 때 부피 증가 |
| 3. 기체의 성질 | `SC111`~`SC115` | 기체 압력, 보일의 법칙(압력↔부피), 샤를의 법칙(온도↔부피) |
| 4. 여러 가지 힘 | `SC116`~`SC120` | 중력(무게 vs 질량), 탄성력, 마찰력, 부력, 합력·평형 |
| 5. 빛과 파동 | `SC121`~`SC125` | 빛의 반사·굴절, 볼록·오목 거울/렌즈, 파동과 소리의 3요소 |
| 6. 지권의 변화 & 광합성 기초 | `SC126`~`SC130` | 지각·맨틀·외핵·내핵, 화성암·퇴적암·변성암, 대륙 이동설·판 구조론, 광합성 |
| 7. 생물 분류 다시 잡기 (보강) | `SC201`~`SC204` | 겉씨/속씨식물(소나무·은행나무 vs 벚나무·장미), 척추동물 5무리(펭귄=조류·고래·박쥐=포유류), 절지동물 곤충(다리 6) vs 거미(8), 계통 분류 |
| 8. 물질의 상태 변화 다시 잡기 (보강) | `SC205`~`SC208` | 물→얼음 육각 배열·부피 약 9%↑·질량 그대로·밀도↓, 융해·기화·승화(흡수) vs 응고·액화·성에(방출), 보기 ㄱ~ㄹ, 종합 |
| 9. 원소·이온과 화학 반응 | `SC209`~`SC212` | 원소 vs 화합물, Na⁺/Mg²⁺ 양이온 · Cl⁻/O²⁻ 음이온(전자 잃음/얻음·윗첨자=전하), MgCl₂ 전하 균형, 질량 보존 계산(10g → 4.4g+5.6g), 2H₂+O₂→2H₂O |
| 10. 소화와 유전 기초 | `SC213`~`SC216` | 아밀레이스→말타아제(녹말→포도당), 담즙=유화(효소 X)·라이페이스, 유전자형/표현형/우성·열성, Rr×Rr → F2 800개 중 주름 200개 |
| 11. 계산·그래프 응용 (중2~3) | `SC217`~`SC220` | 속력-시간 그래프 넓이=이동 거리(48m), 직렬 4Ω+6Ω·10V → 1A, 돌 밀도 60g÷20mL=3g/mL, 전압-전류 그래프 기울기=저항(20Ω) → 12V·0.6A |
| 12. 힘의 합력·탄성력·마찰력 (시즌 4 · 물리) | `SC401`~`SC404` | 알짜힘(오른쪽 10N−왼쪽 4N=6N), 용수철 탄성력 F=kx(2N→4cm, 5N→10cm), 마찰력의 방향(운동 반대), 힘의 작용 box(`SC404` 인라인 SVG 도식) |
| 13. 부력과 압력 (시즌 4 · 물리) | `SC405`~`SC408` | 압력=힘÷넓이, 아르키메데스 원리(부력=밀어낸 액체의 무게 200mL→2N), 밀도에 따른 뜨고 가라앉음(0.8/1.2 vs 1g/mL), 물속 겉보기 무게 5N−2N=3N |
| 14. 운동 그래프 (시즌 4 · 물리) | `SC409`~`SC412` | 위치-시간 기울기=속력, 속력-시간 기울기=가속도·넓이=이동 거리(`SC409` 24m·`SC410` 2m/s 인라인 SVG 그래프 box), 평균 속력 300m÷30s=10m/s, 등속 직선 운동 그래프 |
| 15. 전기 회로 (시즌 4 · 물리) | `SC413`~`SC416` | V=I×R, 직렬 전류 같음·합성 저항 R₁+R₂(12V·2Ω+4Ω→2A, 10Ω+30Ω·20V→30Ω에 15V), 병렬 전압 같음·합성 저항↓(6V·3Ω∥6Ω→3A) — `SC413`·`SC414` 회로도 box |
| 16. 자기장과 전자기력 기초 (시즌 4 · 물리) | `SC417`~`SC420` | 자기장 방향(N→S), 직선 도선 주위 동심원 자기장, 전동기 원리(전자기력), 전류 방향을 바꾸면 힘의 방향도 반대 |
| 17. 지구 내부 구조·판 구조론·암석의 순환 (시즌 5 · 지구과학) | `SC501`~`SC504` | 지각·맨틀·외핵(액체, S파 통과 X)·내핵, 수렴 경계(해구·습곡 산맥·화산), 화성암→퇴적암→변성암 순환, 지진파 탐사 |
| 18. 기권의 층상 구조·기압·바람·날씨 (시즌 5 · 지구과학) | `SC505`~`SC508` | 대류권(날씨·수증기 대부분)·성층권(오존층·기온↑)·중간권·열권, 기압과 고도, 바람(고→저기압·등압선), 낮의 해륙풍(해풍) |
| 19. 해수의 수온·염분·해류 (시즌 5 · 지구과학) | `SC509`~`SC512` | 수온약층·심해 2~4℃, 염분(아열대↑·적도·극지↓), 난류/한류(멕시코 만류=난류), 한난류 어장, 해류와 기후(영국 서해안) |
| 20. 달의 위상·일식·월식 (시즌 5 · 지구과학) | `SC513`~`SC516` | 위상 변화(상대적 위치), 일식(삭, 달이 태양 가림), 월식(망, 지구 그림자·붉은 달의 까닭), 사리(삭·보름)와 조금 |
| 21. 태양계 행성·별자리·거리 (시즌 5 · 지구과학) | `SC517`~`SC520` | 지구형/목성형 행성, 연주시차(가까울수록 큼), 1광년=빛이 1년 가는 거리, 계절 별자리와 지구 공전 |
| 22. 질량 보존·일정 성분비·기체 반응 법칙 (시즌 6 · 화학) | `SC601`~`SC604` | 질량 보존(10g=5.6g+4.4g), 일정 성분비(물 H:O=1:8 → 36g), 기체 부피비 2:1:2(6L), 화학 반응식 계수 2H₂+O₂→2H₂O |
| 23. 흡열·발열과 에너지 전환 (시즌 6 · 화학) | `SC605`~`SC608` | 발열(연소·녹슴·손난로·호흡) vs 흡열(질산 암모늄·광합성), 에너지 전환·보존, 에너지 효율 20/100=20% |
| 24. 신경계·호르몬·항상성 (시즌 6 · 생명) | `SC609`~`SC612` | 무조건 반사(척수 중추), 호르몬의 특성(느리지만 오래), 체온 조절(땀·혈관 확장 vs 근육 떨림), 인슐린·글루카곤 |
| 25. 멘델 유전 (시즌 6 · 생명) | `SC613`~`SC616` | 우성·열성, 잡종 1대 Rr·둥근, Rr×Rr 교배표(표현형 3:1), 자손 800개 중 주름 200개, 분리의 법칙 |
| 26. 생태계·탄소 순환·온실 효과 (시즌 6 · 생명) | `SC617`~`SC620` | 생산자·소비자·분해자, 탄소 순환(광합성↔호흡·분해), 온실 효과의 이점과 지구 온난화, 줄이기 실천 |

### 📖 국어 · 탈내신 교양 비문학 + 중등 문법 + 현대시·소설·고전·융합 — 24세트 · 96문항 (`KR101`~`KR616`)

세트마다 **지문**(문단 번호 · 핵심어 `<mark>` · 문단 탭 하이라이트 · 문단별 ✏️ 메모 · 접기/펼치기) → **객관식**(시즌 1: 명제 O/X 판단·선지 근거 따지기 / 시즌 2: **문장 성분·접속/지시 표현의 논리적 역할** 1 + **내용 일치** 1 + **명제 O/X 또는 논리 적용** 1 / 시즌 3 문법 2세트: 문장 성분·품사/성분·어절·서술어 자릿수 객관식 4문항 — 즉시 채점, 1단계 힌트 먼저/해설 토글) → **서술형**(시즌 1·2: 세트당 1문항 / 시즌 3 비문학 2세트: 세트당 2문항(Gemini AI 첨삭 — 지문 속 구체적 근거·사례를 들었는지 채점. **Gemini 키가 있으면 AI 첨삭만 표시하고 자가 체크·모범 답안은 완전 숨김** + AI 첨삭 결과 카드 바로 아래 **`💬 AI한테 바로 질문`** 버튼: `.ask-modal` 을 재사용해 지문·문항·학생 답안·AI 첨삭 결과(등급/점수·기준별 ✓✗·피드백)를 문맥으로 안고 후속 질문에 답한다. 키가 없으면 질문형 채점 기준 자가 체크 + 접힌 `👀 모범 답안 보기` 토글로 폴백).

| 세트 | 코드 | 지문 |
|---|---|---|
| 1. 인문·철학 | `KR101`~`KR104` | 존 롤스 — 무지의 베일과 정의의 원칙 |
| 2. 과학사·과학철학 | `KR105`~`KR108` | 토마스 쿤 — 정상과학과 패러다임 전환 |
| 3. 경제·행동경제학 | `KR109`~`KR112` | 대니얼 카너먼 — 시스템 1·2와 인지 편향 |
| 4. 예술·미학 | `KR113`~`KR116` | 발터 벤야민 — 기술복제시대의 예술과 아우라 |
| 5. 인문·윤리 (시즌 2) | `KR201`~`KR204` | 공리주의 vs 칸트 의무론 — 트롤리 딜레마 (`KR201` 문장 성분 · `KR202` 일치 · `KR203` 명제 O/X · `KR204` 서술형) |
| 6. 사회·경제 (시즌 2) | `KR205`~`KR208` | 공유지의 비극과 오스트롬의 자치 규칙 (`KR205` 접속 표현의 논리적 역할 · `KR206` 일치 · `KR207` 논리 적용 · `KR208` 서술형) |
| 7. 과학·물리 (시즌 2) | `KR209`~`KR212` | 엔트로피 — 열역학 제2법칙과 변화의 방향 (`KR209` 문장 성분 · `KR210` 일치 · `KR211` 명제 O/X · `KR212` 서술형) |
| 8. 언어·기호 (시즌 2) | `KR213`~`KR216` | 소쉬르 — 기표와 기의, 그리고 차이 (`KR213` 지시 표현의 논리적 역할 · `KR214` 일치 · `KR215` 논리 적용 · `KR216` 서술형) |
| 9. 중등 문법 · 문장 성분 (시즌 3) | `KR301`~`KR304` | 문장 성분 7가지(주어·서술어·목적어·보어·관형어·부사어·독립어) — `KR301` 보기 판별 · `KR302` ‘도서관에서’=부사어와 같은 성분(‘아침에’) · `KR303` 정의(‘되다’ 앞=보어) · `KR304` 문장 분석 |
| 10. 중등 문법 · 품사·어절 (시즌 3) | `KR305`~`KR308` | 품사와 문장 성분의 구별(관형사 ‘새’ vs 명사 ‘새’, ‘도서관에서’) · 어절 세기(4어절) · 서술어 자릿수(한/두/세 자리, ‘주다’=세 자리·‘되다’=보어 두 자리) — 객관식 4문항 |
| 11. 과학 · 생물학사 (시즌 3) | `KR309`~`KR312` | 파스퇴르 백조목 플라스크(1861) — 자연발생설 반박 실험 설계·‘수년 지나도 혼탁 X’·기울이자 며칠 만에 혼탁 · 저온 살균(63℃·30분) vs 멸균 우유(135~150℃·몇 초) · `KR309` 문장 성분 · `KR310` 일치 · `KR311`·`KR312` 서술형 |
| 12. 인문 · 심리와 과학철학 (시즌 3) | `KR313`~`KR316` | 와슨의 2-4-6 과제(1960)와 확증 편향 · 포퍼의 검은 백조·반증 가능성 — `KR313` 지시 표현 · `KR314` 명제 O/X · `KR315`·`KR316` 서술형 |
| 13. 중등 문법 심화 · 음운 변동 (시즌 4) | `KR401`~`KR404` | 교체·탈락·첨가·축약 — 음절의 끝소리 규칙, 비음화, 유음화, 구개음화, 거센소리되기, ‘ㄴ’ 첨가, 자음군 단순화(객관식 4, `KR402` 보기 box) |
| 14. 중등 문법 심화 · 형태소와 단어 형성 (시즌 4) | `KR405`~`KR408` | 자립/의존·실질/형식 형태소, 어근·접사, 합성어 vs 파생어(맨손·헛걸음·군소리), 접두사·접미사(객관식 4) |
| 15. 추론 · 귀납·연역과 반례 (시즌 4) | `KR409`~`KR412` | 연역(삼단 논법·전제의 진리성·형식의 타당성)과 귀납(검은 백조·반증), 금속·구리 / 새·펭귄 예 — `KR409`·`KR410` 객관식 + `KR411`·`KR412` 서술형 |
| 16. 추론 · 상관관계와 인과관계 (시즌 4) | `KR413`~`KR416` | 아이스크림·익사 사고(공통 원인=더위), 제3의 변수·역인과·우연, 통제 실험·비교군, 커피·장수 연구 — 객관식 2 + 서술형 2 |
| 17. 현대시 · 윤동주 「서시」 (시즌 5) | `KR501`~`KR504` | 공유 저작물(1945년 별세) 전문 — 자기 성찰(‘한 점 부끄럼이 없기를’)과 다짐(‘주어진 길을 걸어가야겠다’), 바람·별의 연결, 제목 ‘서시’의 뜻 — 객관식 2 + 서술형 2 |
| 18. 현대시 · 김소월 「산유화」 (시즌 5) | `KR505`~`KR508` | 공유 저작물(1932년 별세) 전문 — ‘피네’·‘지네’ 대구 반복, ‘갈 봄 여름 없이’, ‘저만치 혼자서’·‘작은 새’, 정적인 산의 분위기 — 객관식 2 + 서술형 2 |
| 19. 현대소설 1 · 빌린 책과 모서리 (시즌 5) | `KR509`~`KR512` | 창작 소설 — 1인칭 주인공 시점, 얼룩을 숨긴 뒤의 두려움·회피·고백·‘어깨가 풀렸다’의 의미 — 객관식 2 + 서술형 2 |
| 20. 현대소설 2 · 아버지의 낡은 라디오 (시즌 5) | `KR513`~`KR516` | 창작 소설 — 3인칭 전지적 시점, 갈등의 원인과 해소, ‘네가 언제 말할까 기다렸지’와 라디오·노트의 기억 — 객관식 2 + 서술형 2 |
| 21. 고전시가 · 이방원 「하여가」와 정몽주 「단심가」 (시즌 6) | `KR601`~`KR604` | 원문+현대어 풀이 대조(이본 표기 차이 안내) — ‘드렁칡’·‘백골이 진토 되어’ 비유, ‘임’=임금(고려 왕조), ‘일편단심’, ‘가실 줄이 있으랴’의 의문 형식 — 객관식 2 + 서술형 2 |
| 22. 고전산문 · 《삼국사기》 주몽 설화 (시즌 6) | `KR605`~`KR608` | 한문 핵심 구절(‘始祖東明聖王 姓高氏 諱朱蒙’·‘善射爲朱蒙’)과 현대어 풀이 대조 — 유화·하백·해모수·금와왕, 알을 지키는 동물과 새, 백발백중 — 객관식 2 + 서술형 2 |
| 23. 경제 융합 · 수요·공급과 기회비용 (시즌 6) | `KR609`~`KR612` | 수요·공급 법칙, 균형 가격, 초과 수요·초과 공급, 가격의 신호 기능, 기회비용·매몰 비용·추가 이득과 추가 비용(영화 표 사례 box) — 객관식 2 + 서술형 2 |
| 24. 경제·법 융합 · 죄수의 딜레마 (시즌 6) | `KR613`~`KR616` | 죄수의 딜레마(1년·5년·10년 형량), 개인의 합리적 선택과 집단의 손해, 반복·평판·제3자·법과 제도, 온실가스 감축 협약 — 객관식 2 + 서술형 2 |

- **시즌 4·5·6**(2027-01-02 추가) — **국어 12세트 48문항**(`KR401`~`KR616`) + **과학 15단원 60문항**(`SC401`~`SC620`).
  - 국어 시즌 4: 중등 문법 심화 2세트(음운 변동 `KR401`~`KR404` · 형태소·단어 형성 `KR405`~`KR408`, 객관식 4씩) + 추론 비문학 2세트(귀납·연역·반례 `KR409`~`KR412` · 상관관계와 인과관계 `KR413`~`KR416`, 객관식 2 + 서술형 2). 시즌 5: 현대시 2세트(윤동주 「서시」 · 김소월 「산유화」 — 저작권 보호 기간이 끝난 공유 저작물) + 창작 현대소설 2세트(1인칭 주인공 시점 · 3인칭 전지적 시점). 시즌 6: 고전시가(「하여가」·「단심가」)·고전산문(주몽 설화) 현대어 대조 2세트 + 경제·법 융합 비문학 2세트(수요·공급·기회비용 · 죄수의 딜레마). 서술형 20문항 모두 질문형 루브릭 3개(`~했는가?`)·`keywords` 6+·`modelAnswer`·`hint`.
  - 과학 시즌 4(물리 `SC401`~`SC420`): 힘의 합력·탄성·마찰 / 부력·압력 / 운동 그래프 / 전기 회로(직렬·병렬·옴의 법칙) / 자기장·전자기력. 시즌 5(지구과학 `SC501`~`SC520`): 지구 내부·판·암석 순환 / 기권·기압·바람 / 해수 수온·염분·해류 / 달의 위상·일식·월식 / 태양계 행성·별자리·거리. 시즌 6(화학·생명 `SC601`~`SC620`): 질량 보존·성분비·기체 반응 / 흡열·발열·에너지 / 신경·호르몬·항상성 / 멘델 유전 / 생태계·탄소 순환·온실 효과. 단원마다 개념 포인트 5 + 인라인 SVG 도식, `SC404`·`SC409`·`SC410`·`SC413`·`SC414` 는 문항 `box` 안에 인라인 SVG 힘 도식·그래프·회로도(`svg.q-fig`).
  - **시즌 표시**: 과학 단원은 `season` 필드(기존 1~11단원은 없음 — `SC1xx`=시즌 1, `SC2xx`=시즌 2로 판정), 국어 세트는 `season` 1~6. 홈 카드·단원/세트 탭에 시즌 구분 라벨(`시즌 1 · 중1 개념`, `시즌 2 · 취약 보강`, `시즌 4 · 물리`, `시즌 5 · 지구과학`, `시즌 6 · 화학·생명` / 국어 `시즌 1`~`시즌 6`), 헤더 kicker에 현재 시즌 표시.
  - **시 지문 줄바꿈**: `.study-passage .para-text { white-space: pre-line; }` — 「서시」·「산유화」처럼 `\n`이 있는 문단은 줄을 그대로 살려 보여 준다(산문 문단은 영향 없음).
  - **동기화**: 새 코드도 기존 `study_lab_study_science_v1`/`study_lab_study_korean_v1`·`sync-data` `data/progress.json` 과 같은 코드 키 스키마(무수정)로 자동 병합·포카 1회 지급.
- **시즌 3**(2027-01-01, 레테 취약 유형 보강) — **문법 8문항**(`KR301`~`KR308`: 문장 성분 7가지, 품사↔성분 구별, ‘도서관에서’=부사어, 어절, 서술어 자릿수) + **근거·사례 서술형 독해 8문항**(`KR309`~`KR316` 2세트: 객관식 2 + 서술형 2 = 4문항, 그중 서술형 4문항 `KR311`·`KR312`·`KR315`·`KR316`은 지문 속 구체적 사례·실험·수치·원리 인과를 반드시 포함해야 만점 — 같은 `criteria` 3개 질문형 루브릭·`keywords`·`modelAnswer`·`hint`, 기존 AI 첨삭·`💬 AI한테 바로 질문`·자가 체크 그대로).
- **시즌 2 서술형**(`KR204`·`KR208`·`KR212`·`KR216`)은 두 개념을 비교하고 지문의 구체적인 근거 문장을 연결하는 **서술형 근거 강화** 문항 — `criteria` 는 모범 답안을 베끼지 않은 질문형 루브릭 3개(`~했는가?`), `keywords`·`modelAnswer`·`hint` 는 JS 내부에 유지(AI 채점 프롬프트·키 없을 때 폴백에만 사용, 키가 있으면 화면·DOM에서 숨김).
- **세트 탭·홈 카드**: 시즌 1/2/3 구분 라벨로 12세트를 묶어 보여 주고, 진행률은 데이터에서 자동 계산(`객관식 x/36 · 서술형 첨삭 y/12`). 홈 카드 배지·진행률 줄·`uq-head` 제목(`객관식 4문항` / `객관식 2문항 + 서술형 2문항`)은 세트의 문항 구성에서 자동으로 만들어진다. 기존 `KR101`~`KR116`·`KR201`~`KR216` 코드·정답·진도·포카 보상은 그대로다.
- **동기화**: 새 코드 `KR301`~`KR316`·`SC201`~`SC220`도 기존 `study_lab_study_science_v1`/`study_lab_study_korean_v1` 의 같은 필드(답·힌트·해설·서술형·채점·메모·핵심 표시 + 문항별 `*At` 타임스탬프)에 코드 키로 쌓여 `sync-data` 의 `data/progress.json` 과 별도 스키마 변경 없이 병합된다(`sync.js` 무수정). 포카 `awardedQuestions` 도 코드 키라 새 코드가 그대로 1회 지급 대상이 된다.
- **기존 동기화 문단**: `KR201`~`KR216` 도 `study_lab_study_korean_v1` 의 같은 7필드(`choice`·`hints`·`explains`·`essays`·`grades`·`memos`·`highlights`)에 키로 쌓여 `sync-data` 의 `data/progress.json` 과 별도 스키마 변경 없이 병합된다.

### 🃏 포카 조각 · 포카 바인더(도감) — `poca.js` (시즌 2 · 스페셜 홀로그램 · 중복 교환)

**총 10장 바인더** — 시즌 1 `Perfect Storm`(휴닝카이 핑머) 5장 + 시즌 2 `7TH YEAR`(가시덤불에 잠시 바람이 멈췄을 때) 5장. 멤버 확률은 두 시즌 공통.

| 멤버(등급) | 확률 | 시즌 1 카드 id · 이미지 (`images/poca/`) | 시즌 2 카드 id · 이미지 (`images/poca/`) |
|---|---|---|---|
| 범규 `N` | 40% | `beomgyu` · `beomgyu.webp` (549×863 · 46KB) | `s2_beomgyu` · `s2-beomgyu.webp` (509×800 · 66KB) |
| 태현 `N+` | 25% | `taehyun` · `taehyun.webp` (482×757 · 60KB) | `s2_taehyun` · `s2-taehyun.webp` (509×800 · 22KB) |
| 수빈 `R` | 20% | `soobin` · `soobin.webp` (560×880 · 37KB) | `s2_soobin` · `s2-soobin.webp` (509×800 · 9KB) |
| 연준 `SR` | 10% | `yeonjun` · `yeonjun.webp` (557×875 · 29KB) | `s2_yeonjun` · `s2-yeonjun.webp` (509×800 · 18KB) |
| 휴닝카이 `SSR` | 5% | `hueningkai` · `hueningkai.webp` (560×880 · 87KB) | `s2_hueningkai` · `s2-hueningkai.webp` (509×800 · 39KB) |

- **지급 규칙**: 과학 객관식(`sci-choose`)·국어 객관식(`kor-choose`)에서 정답 선택 즉시, 국어 서술형은 AI 첨삭(상 1점·중 0.5점) 또는 자가 채점 통과(체크 2개=0.5점·3개=1점) 시 확률 랜덤 조각 1개. **오답 차감 없음**, 문제 코드(`SC101`~`SC130`·`KR101`~`KR116`·`KR201`~`KR216`)당 **최초 통과 1회만** 지급(`awardedQuestions`), 다시 풀기·재첨삭해도 재지급 없음.
- **시즌 선택**: 멤버를 먼저 확률로 뽑은 뒤 그 멤버의 시즌 1/2 카드 중 하나를 고른다(`pickSeason`) — 한쪽 시즌만 미완성이면 그 시즌 70%·완성 쪽 30%, 둘 다 완성이거나 둘 다 미완성이면 50/50.
- **완성·여분 중복**: 같은 카드 4조각 = 포카 1장 완성. 완성 카드에 조각이 더 나오면 `dup`(여분 중복 조각) +1.
- **✨ 스페셜 홀로그램 업그레이드**: 완성 카드의 여분 중복 4개 → 확대 모달의 `✨ 스페셜 홀로그램 업그레이드 (중복 4조각)` 버튼 → 4개 차감, `special:true` 영구 적용. 무지개·골드 conic 테두리 + 광택 스윕 + 반짝이 + `★ SPECIAL` 배지(타일·확대 모달·팝업), 라이트/다크 대응, `prefers-reduced-motion`에서 애니메이션 정지.
- **🔁 중복 조각 교환**: 전체 여분 중복 합계가 4개 이상이면 바인더의 `🔁 중복 4조각 → 원하는 멤버 1조각 교환` 패널 → 10장 중 원하는 카드 1장 선택. 미완성 카드는 조각 +1(4/4가 되면 자동 완성), 완성 카드는 여분 중복 +1. 차감은 중복이 많은 카드부터. **교환 1회 후에도 교환 창은 그대로 열려** 상단 고정 바에 방금 받은 조각 결과(새로 완성되면 🎊, 2×2 프리뷰)·남은 여분/교환 가능 횟수·행별 효과가 즉시 갱신되어 연달아 교환할 수 있다. 0회가 되면 교환 버튼만 비활성(`여분 부족`) + `여분 중복을 모두 교환했어요` 안내 — 창은 `×` · `닫기` · 바깥 클릭으로 직접 닫으며, 닫으면 바인더 상단에 마지막 교환 결과 flash가 남는다.
- **연출**: 새 조각·완성·여분 중복 팝업(멤버·등급·확률·시즌 배지 S1/S2·2×2 타일 강조·중복/스페셜 안내·닫기/도감 보기 — `Esc`·배경 탭·`계속 풀기`로 닫기), 4조각 완성 축하 배지, 완성 카드 CSS 홀로그램 shimmer(SR은 보라·시안, SSR 휴닝카이는 핑크+골드+반짝임), 완성 카드 탭 → 확대 모달(닫으면 도감으로 복귀).
- **도감(바인더)**: 홈의 `포카 바인더` 진입 카드, 과학·국어 공부 화면 상단(진행률 줄) `🃏 도감` 버튼으로 열기. 시즌 탭 `전체 (10)` / `시즌 1 · Perfect Storm (5)` / `시즌 2 · 7TH YEAR (5)` + 완성·스페셜 배지, 카드마다 2×2 조각 마스크(모은 만큼 열리고 미획득은 블러+🔒), 진행도(`2/4 조각`·`완성! 4/4`·`여분 중복 +n`), 등급 배지, 확률, S1/S2 칩, 최근 뽑은 조각 8개. 보상 문항은 `국어·과학 x/98 · 영어 y개`로 분리 표시(`ENG_STREAK_*`·`ENG_RETRO_*` 키 제외 · 데이터 문항 수에서 자동 계산).
- **저장**: `localStorage` 키 `study_lab_poca_v1` — v2 `{ v:2, pieces:{cardId:0..4}, dup:{cardId:n}, special:{cardId:true}, awardedQuestions:{SC101:{member,card,season,at}}, completedCount, history:[...] }` (손상된 값은 빈 상태로 안전 복구). v1(`{v:1, pieces:{beomgyu:n}, ...}`)은 자동 마이그레이션 — 4조각 초과분은 `dup`으로 보존. omr `vocab.html`(함보카)과 같은 오리진에서 이 키를 공유한다.
- **외부 의존 없음**: 이미지는 저장소 내부 `images/poca/*.webp`(7:11 크롭, WebP 품질 84)만 사용 — 외부 CDN·외부 이미지 URL 없음(공신폰 `학습지원.apk` 도메인 차단 대응).

### 데이터 모듈 (학습지 PDF·answer-plz·OMR 연동용)

- `study-science.js` → `window.SCIENCE_STUDY` (`units[].concept`, `units[].questions[]`, 평탄화 `questions[]`) · `study-science.json` (11단원 50문항 — 중1 `SC101`~`SC130` + 취약 보강 `SC201`~`SC220`, `unitNo` 7~11)
- `study-korean.js` → `window.KOREAN_STUDY` (`sets[].passage.paragraphs[]`, `sets[].questions[]`, 평탄화 `questions[]`) · `study-korean.json` (12세트 48문항 — 시즌 1 `KR101`~`KR116` + 시즌 2 `KR201`~`KR216` + 시즌 3 `KR301`~`KR316`, 각 세트 `season: 1|2|3`)

```
// 문항 공통 필드 (객관식)
{ code:"SC101", unitNo:1, unitTitle:"생물의 다양성", topic, type:"choice", stem, options:[4], answer:<0-based>, hint, explanation }
// 과학 그래프·보기 문항은 box 추가(저작 HTML): { code:"SC217", ..., box:"<div class=\"box\"><b>〈그래프〉</b><svg class=\"q-fig\">…</svg></div>" }
// 국어 객관식은 box(〈보기〉 HTML) 추가, 서술형은 아래 필드
{ code:"KR104", setNo:1, setTitle, topic, type:"essay", stem, hint, criteria:[3], keywords:[...], modelAnswer }
```

- JSON은 JS 모듈에서 생성한 읽기 전용 사본이다(`study-science.js`·`study-korean.js`를 고친 뒤 다시 추출).
- **딥링크**: `?study=science|korean` · `?code=SC106` · `?code=KR113` · `#SC106`(해당 단원/세트를 열고 문항으로 스크롤+강조) · `?keys=1`(AI 키 패널 펼침) · `?mode=study`(호환용 — 항상 공부 홈). answer-plz·OMR의 `?code=KR104` 링크와 학습지 QR의 `?mode=study&study=science` 링크가 그대로 동작한다.
- 진행 상황(답·힌트·메모·첨삭 결과)은 `localStorage` 키 `study_lab_study_science_v1` / `study_lab_study_korean_v1`에 자동 저장된다.

## 기능

- **홈**: 헤더(한 줄 제목 `🧪 종합 학습실` · 테마 토글) → **포카 바인더 진입 카드** → 과학·국어·漢 독해 한자·도형 개념 공부 카드 4개(진행률 막대: 푼 문항/맞힌 문항, 객관식·서술형 첨삭, 알겠음/별표, 봤어요) → AI 서술형 채점 키 패널 → 저장 안내. 탭 전환 없이 공부 카드로 바로 진입한다. 단순 바로가기 링크 대신, 도형 페이지(`geom/`)의 1·2·3회독 오답이 `junhojay0102/omr`(1권 도형 OMR 체크판)와 같은 데이터(`omr` main `data/marks.json` wb1 · 공유 localStorage)로 양방향 동기화된다.
- **漢 독해 한자 화면**(`window.HANJA_STUDY` · `study_lab_hanja_v1`): 과목 탭(전체 80 · 🔬 과학 37 · 📖 국어 21 · 🌏 사회 22) + `★ 별표만 보기`, 카드마다 한자·훈음 칩·한 줄 의미·교과서 예시·`알겠음`/`★ 별표` 토글. 알겠음·별표는 항목별 타임스탬프 LWW(`{k:{v,t}, s:{v,t}}`)로 `sync.js`(`progress.json` 의 `hanja`)를 통해 동기화되고, 토글은 과목 계열(과학=`sci` · 국어/사회=`kor`) 공부 액션으로 엄격 타이머에 확정된다. 포카 조각 지급은 없다. 과학 개념 카드(`sciRefs`)·국어 지문(`korRefs`)에는 접이식 `🀄 독해 한자`, 문항 해설(`sciQRefs`·`korQRefs`)·서술형 힌트에는 해설 아래 한자 줄이 붙는다.
- **과학 풀이 화면**: 단원 탭 11개, 핵심 개념 카드(개념 포인트·SVG 도식·헷갈리기 쉬운 포인트), 확인 퀴즈 5문항(중1 6단원) 또는 4문항(취약 보강 5단원) — 즉시 채점, 정답/내 답 색 구분, 1단계 힌트 게이팅, 전체 해설, 다시 풀기, AI에게 더 물어보기 모달, 이전/다음 단원. `SC217`·`SC220` 그래프 문항은 〈그래프〉 box 안에 인라인 SVG 그래프.
- **국어 풀이 화면**: 세트 탭 12개(시즌 1/2/3 구분), 지문 `<details>`(문단 번호·핵심어 하이라이트·문단 탭 노란 표시·문단별 메모), 객관식(시즌 1·2 3문항 / 시즌 3 문법 4문항 / 시즌 3 비문학 2문항 — 즉시 채점·힌트·해설·다시 풀기), 서술형(시즌 1·2 1문항 / 시즌 3 비문학 2문항 —글자 수 표시, Gemini 키 있으면 AI 첨삭만 — 자가 체크·모범 답안 숨김 + AI 첨삭 결과 아래 `💬 AI한테 바로 질문`, 키 없으면 질문형 채점 기준 자가 체크 3개=1점·2개=0.5점 + 접힌 모범 답안 토글).
- **📐 도형 개념·문항 도형 60 ↔ OMR 체크판 양방향**(`geom/index.html` · `geom/geom-omr.js`): 단일 진실 원천은 `junhojay0102/omr` `gh-pages`(Pages 배포·데이터 브랜치) `data/marks.json` 의 `workbooks.wb1.{marks, markLww}`. 회독별 `{ v:0|1, t:ms }` 타임스탬프 LWW(해제 tombstone · 같은 t 켬 우선 · markLww 없는 옛 marks 는 `{v:1,t:0}` 시드)로 병합하고, 같은 오리진 공유 localStorage(`omr.v1.wb1.markLww`·`omr.v1.wb1.marks`·`omr.v1.wb1.updatedAt` · 토큰 `omr.v1.pat`)로 즉시 반영한다. `문항 도형 60` 탭: 필터 칩(전체 60 · 틀린 문제만 N · 1·2·3회독 오답 N) · 문항 카드마다 `1` `2` `3` 오답 토글 · `개념 cxxx · 태그 →` 바로가기. `개념 사전 25` 탭: 상단 `⚠️ 틀린 문제 많은 개념` 요약 + 카드별 `⚠️ 오답 N문항` 배지(cid 표시). 딥링크: `?card=c107` / `#c107`(개념 카드 열기·강조) · `?q=G-04`(= `?code=G-04` · `#G-04` — 문항 도형 탭에서 그 문항 카드 강조·스크롤 + `해설에서 넘어왔어요 · 해설 보기 →` 안내) · `?filter=wrong|1|2|3|all` · `?mode=figs`. 매핑 G-01~G-60 → c101~c308 60문항 전부(내접원 문항 G-10·G-17 → c101, G-39 → c201, G-32 → c106, G-59 → c301 등).
- **테마**: 기본은 OS 설정 자동(`prefers-color-scheme`). 홈의 `🌓 자동` 버튼으로 자동 → ☀️ 라이트 → 🌙 다크를 순환하며 `study_lab_theme`에 저장된다.
- **모든 데이터는 브라우저(localStorage)에만 저장** — 서버 없음.

## Gemini 키 — `c15-printer` 와 호환

국어 서술형 AI 첨삭·과학 ‘AI에게 더 물어보기’는 `c15-printer`와 **같은 키 저장소와 같은 암호 백업 형식**을 써.

| 항목 | 값 |
|---|---|
| localStorage 키 | `c15_gemini_key` (c15-printer와 공유) |
| 모델 설정 | `c15_gemini_model` (없으면 `gemini-3.5-flash-lite`, 실패 시 순서대로 폴백: `gemini-3.1-flash-lite` → `gemini-3.6-flash` → `gemini-flash-latest`) |
| API | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` · 헤더 `x-goog-api-key` · `responseMimeType: application/json` |
| 저장소 백업 | 루트의 `keys.enc.json` — c15-printer의 암호문과 동일한 파일(PBKDF2-HMAC-SHA256 600,000회 + AES-256-GCM). 앱이 `./keys.enc.json`을 자동 감지해 "비밀번호를 넣고 불러오기"를 띄운다. 직접 붙여넣기 복호화도 지원. |
| 코드 | `keys.js`(c15-printer의 `C15Keys` 그대로) · `gemini.js`(서술형 채점 프롬프트·파싱·오류 메시지) |

> 키는 이 브라우저의 localStorage에만 저장되고 화면에는 끝 4자리만 표시된다. 저장소의 `keys.enc.json`은 이미 암호화된 파일이며 비밀번호 없이는 복호화되지 않는다.

## 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 앱 껍데기 — 스크립트 9개(keys → 공부 데이터 → study-hanja → gemini → reward → poca → app → study → sync) + 테마 초기화 스니펫 · `#poca-root` |
| `style.css` | 모바일 퍼스트 스타일(360px 기준, 라이트/다크·테마 토글) + 공부 모드 스타일. 맨 위 `@font-face`로 셀프 호스팅 `Noto Sans KR`(가변 wght 100–900)을 선언하고 `body` font-family 최상단에 둔다 |
| `fonts/` | `NotoSansKR-Variable.woff2`(약 1.09MB, 한글 음절 전체 U+AC00–D7A3·로마자·문장부호 서브셋 가변 폰트) + `NotoSansCJKkr-Hanja-subset.woff2`(약 24KB, 漢 독해 한자 144자 전용 Noto Sans CJK KR Regular 서브셋 · `unicode-range: U+4E00-9FFF` · `Noto Sans KR Hanja`) + `OFL.txt`(SIL Open Font License 1.1). 외부 CDN이 막힌 공신폰에서도 저장소 내부에서 로드 |
| `app.js` | 홈(공부 카드·AI 키 패널·테마 토글), `keys.enc.json` 감지·복호화, 딥링크 진입, `window.StudyLab` 노출 |
| `study.js` | 개념·연습 공부 모드(과학 단원/국어 세트, 즉시 채점, 힌트/해설, 문단 메모·하이라이트, AI 질문 모달, 서술형 AI 첨삭·키 없을 때 자가 체크·모범 답안 토글) + 정답·통과 시 `Poca.award(code)` 호출 |
| `poca.js` | 🃏 투바투 포카 조각 뽑기·포카 바인더(도감) v2 — 시즌 1·2 10장, 멤버 확률 + 시즌 선택(`pickSeason`), 1회 지급(`award`), 여분 중복(`dup`)·스페셜 업그레이드(`upgradeSpecial`)·교환(`exchangeDup`), 조각 팝업·바인더·확대·교환 모달, `study_lab_poca_v1` 저장. 자체 완결(의존 없음) |
| `images/poca/` | 포카 이미지 10장(WebP · 7:11 · 품질 84) — 시즌 1 `beomgyu`·`taehyun`·`soobin`·`yeonjun`·`hueningkai` + 시즌 2 `s2-beomgyu`·`s2-taehyun`·`s2-soobin`·`s2-yeonjun`·`s2-hueningkai` |
| `study-science.js` / `study-science.json` | 공부 모드 과학 11단원 개념 카드(SVG 11종) + 확인 퀴즈 50문항(`SC101`~`SC130` 중1 6단원 + `SC201`~`SC220` 취약 보강 5단원 · `SC217`·`SC220` 인라인 SVG 그래프 box) |
| `study-korean.js` / `study-korean.json` | 공부 모드 국어 지문 12편(시즌 1 4 + 시즌 2 4 + 시즌 3 4) + 객관식 36 + 서술형 12문항(`KR101`~`KR116` · `KR201`~`KR216` · `KR301`~`KR316` — 시즌 3 = 중등 문법 2세트 + 비문학 2세트) |
| `study-hanja.js` | 🀄 漢 독해 한자 80단어(과학 37 · 국어 21 · 사회 22) — `terms[]`(`id`=한자 표기, `word`, `chars:[[한자, "훈 음"]]`, `mean`, `ex`, `subject`, `area`) + 62문항 연동 `sciRefs`·`sciQRefs`·`korRefs`·`korQRefs` |
| `gemini.js` | 서술형 채점·`AI에게 더 물어보기`·`💬 AI한테 바로 질문`(서술형 후속 질문 — 지문·문항·답안·첨삭 결과 문맥) REST 호출, JSON 파싱, 모델 폴백, 오류 메시지 |
| `keys.js` | `C15Keys` — 암호 백업(`keys.enc.json`) 형식 호환 |
| `keys.enc.json` | c15-printer와 공유하는 암호화 키 백업 |
| `qa/qa_study_360.py` | 공부 모드 360px QA — 홈·과학·국어·AI 모의 응답·딥링크·테마·키 패널·데스크톱 뷰포트 |
| `qa/qa_hanja_360.py` | 🀄 漢 독해 한자 360px QA — 캐시 버스터·80단어·홈 3카드·기존 62문항/포카 무손상·개념/지문/해설 한자 연동·과목 필터·알겠음/별표 토글(tombstone)·동기화(PUT/pull, 스텁)·엄격 타이머 확정·가로 넘침 0·오류 0 |
| `qa/qa_season3_360.py` | ✍️ 시즌 3 취약 유형 보강 QA — 과학 `SC201`~`SC220`·국어 `KR301`~`KR316` 데이터 무결성 · 홈 11단원/50문항·12세트/48문항 · 새 단원 4문항·SVG 도식·그래프 box(`SC217`·`SC220`) · 정답/포카·힌트 게이트·다시 풀기 · 문법 4객관식·비문학 2객+2서 · KR311 자가 채점 0.5점·포카 · 딥링크 `?code=SC217/KR315` · 모의 api PUT 동기화(SC201·KR301·KR311 + 기존 키 보존) |
| `qa/qa_kr2_360.py` | 📖 국어 시즌 2(`KR201`~`KR216`) + `💬 AI한테 바로 질문` QA — 8세트 렌더 · 시즌 1 진도 보존 · 새 객관식 포카 1회 · KR204 서술형(자가 채점·imefix·hidewithkey·AI 질문 문맥/모달/IME/하단 여백) · 데이터 무결성 |
| `qa/qa_font_360.py` | 셀프 호스팅 폰트 360px QA — 외부 CDN 차단 상태에서 `document.fonts` 로드(`Noto Sans KR` 100 900) · 400/700/900 체크 · 오류 0건 |
| `qa/qa_poca_360.py` | 🃏 포카 v2 360px QA — 빈 바인더 10장·시즌 탭 → 스페셜/업그레이드/교환 상태 바인더 → 스페셜 확대 모달(홀로그램 링·★ SPECIAL) → 업그레이드·교환 흐름 → 다크 모드 → S2 조각/완성/여분 중복 팝업 → omr 함보카 S2 팝업 → 콘솔 오류 0·외부 요청 0·360px 넘침 0 |
| `qa/qa_poca_scroll_360.py` | 🃏 모달 스크롤·당겨서 새로고침 대응 QA(360×800·390×844) — 바인더 열기 직후 문서 scrollTop>=2 · 헤더/×/시즌 탭 노출 · overscroll-behavior computed style · 맨 아래→맨 위에서 모달 scrollTop 0 & 문서 scrollTop 유지 · 맨 아래 닫기 버튼이 화면 아래끝에서 >=112px(오버레이 padding-bottom>=124px) 떴는지 · overscroll/배경 드래그 체이닝 없음 · 닫으면 원래 스크롤 복원 · AI 질문 모달 · 콘솔 오류 0 |
| `qa/qa_modal_clear_360.py` | 🩹 모든 모달·팝업 하단 여백 QA(360×800·390×844, `LIVE_URL` 라이브 지원) — 학습지원.apk 5탭 오버레이 시뮬(56dp 바탕·74dp 영역·해설 원) 위로 `.poca-award`(일반·완성)·`.poca-zoom`·`openConfirm`·`.poca-binder`·`.poca-exchange`·`.ask-modal`·`.psync-modal`·`.toast` 의 맨 아래 버튼이 완전히 보이고 실제 클릭되는지 · 오버레이 자체 스크롤 없음 · 콘솔 오류 0 · 가로 넘침 0 |
| `qa/test_poca_v2_logic.py` | 포카 v2 단위 로직(quickjs) — 시즌 1·2 추첨·확률 경계·시즌 70/30·50/50, v1 마이그레이션, 중복→스페셜 업그레이드/교환, 보상 카운터 분리, omr `VocabCore.Poca` 교차 호환 |
| `qa/test_poca_v2_study_hooks.py` | study.js ↔ Poca 통합 — 과학·국어 정답 지급, S2 조각·완성·여분 중복·재지급 차단 |
| `.nojekyll` | GitHub Pages Jekyll 비활성 |
| `sync.js` | ☁ GitHub 실시간 진척도 동기화 — 데이터 브랜치 `sync-data` 의 `data/progress.json` 을 Contents API 로 공개 읽기(`GET …?ref=sync-data`, 무인증 60회/시·토큰 시 5000회/시) + Contents API PUT(`branch: "sync-data"`, 토큰 `omr.v1.pat`, OMR·english 공통) · 포카·시간·국어/과학·함보카 FSRS·암기 리스트 별표(`listStars`) 병합 · 상태 칩/토큰 모달 · `english/sync.js` 와 동일 사본 |
| `data/progress.json` | 공유 진척도 파일 — `{ v:1, updated_at, poca, time, study_lab:{science,korean,updated_at}, vocab, listStars, hanja:{v,marks,updatedAt}, reward }` (데이터 브랜치 `sync-data` 가 원본, 토큰 있으면 자동 PUT) |
| `geom/geom-omr.js` | 📐 도형 60 ↔ OMR 양방향 코어(UMD) — G-01~G-60 → c101~c308 매핑·개념 태그, 회독 오답 LWW 정규화/병합/투영, 통계·필터, 약점 개념 집계, 딥링크 파싱 |
| `qa/qa_omr_geom_360.py` | 🔗 OMR ↔ geom 양방향 360px QA(스텁 API 격리 · 라이브 읽기 전용) — omr 토글→geom 틀린 문제만·약점 배지, geom 토글→omr 반영, 개념 칩 딥링크, 단순 바로가기 링크 제거, 콘솔 0·넘침 0 |
| `qa/sync.test.js` | `sync.js` 병합 로직 + geom-omr LWW/매핑 Node 단위 테스트 |
| `qa/qa_answer_geom_360.py` | 🔗 해설(answer-plz) → 종합 학습실 문항 바로가기 360px QA — geom `?q=G-04` 강조·스크롤·해설 되돌아가기 링크, 변형(`g04`·`?code=`·`#G-07`·`filter=wrong` 우선), answer-plz 버튼(G-xx·SCxxx·KRxxx) href, 1단계 힌트 보호 구조, 95문항 코드 정적 1:1 |
| `qa/qa_sync.py` | 360px + 동기화 QA (로컬 서버 + GitHub API 모의: 공개 pull · 토큰 auto-push · 409 재시도 · OMR 리다이렉트) |
| `qa/qa_stars_sync.py` | 📖 별표(`hamboka.list.stars`) 두 기기 동기화 QA — 추가→push→pull · 해제 tombstone · `resetProgress` 초기화 후 부활 없음 · 포카/시간/보상 무손상 · 오류 0 |

## ☁ 진척도 동기화 — `sync.js` · `data/progress.json`

- **데이터 브랜치 `sync-data`** — 진행 데이터 전용 고아(orphan) 브랜치(`data/progress.json` 만 포함). Pages 배포 브랜치 `gh-pages` 에는 sync 커밋이 더 이상 쌓이지 않아 Pages 빌드 취소(취소된 `pages build and deployment`)가 사라진다. `gh-pages` 의 `data/progress.json` 은 이관 시점 스냅샷으로 그대로 남겨 둔다(오라클 `/study/reward` 의 `github-check` 가 아직 `https://junhojay0102.github.io/study-lab/data/progress.json` 을 읽는다 — 새 데이터는 `sync-data` 에만 쌓인다).
- 읽기(토큰 불필요, 있으면 인증으로 5000회/시) — GitHub Contents API <https://api.github.com/repos/junhojay0102/study-lab/contents/data/progress.json?ref=sync-data> (응답 JSON `content` base64 디코딩 · `cache:'no-store'` · `Accept: application/vnd.github+json`). `api.github.com` 은 학습지원.apk `RESOURCE_HOSTS` 허용, `raw.githubusercontent.com` 은 차단이라 쓰지 않는다. 토큰이 401/403/404 면 토큰 없이 다시 읽는다. 페이지 로드·탭 복귀(`visibilitychange`) 때 읽어·병합한다.
- 쓰기(토큰 있을 때): GitHub Contents API `PUT /repos/junhojay0102/study-lab/contents/data/progress.json` (`branch: "sync-data"`) — 로컬 변경을 1초 폴링으로 감지 → 1.5초 디바운스 → 원격 `sha` 로 PUT. `409 Conflict` 면 원격을 다시 읽고 재병합해 1회 재시도.
- 공부 시간 타이머 틱 분리(2026-12-20): `study_lab_time_v1` 에서 `total_seconds`·`bucket_seconds`·`last_active`·`updated_at` 만 바뀐 경우(공부 중 타이머 틱)는 배지 `⏳ 저장 중`·1.5초 디바운스 타이머를 건드리지 않고 `timeFlushMs = 45000`(45초) 주기 플래시 하나에 묶어 조용히 PUT(이미 도는 타이머는 리셋 안 함). `reset_seq`·`spent_seq`·다른 키 변경은 중요 변경으로 `⏳ 저장 중` → 1.5초 뒤 PUT. `pull()` 병합 차이가 타이머 틱뿐이어도 배지 유지, `visibilitychange` hidden·`pagehide` 때 `dirty || timeDirty` 면 즉시 `pushNow()`.
- 요청 타임아웃·자동 재시도(2026-12-20): 모든 GitHub 요청(GET·PUT·토큰 확인)을 `fetchWithTimeout`(AbortController, `requestTimeoutMs = 15000`)으로 감싸 연결이 멈춰도 15초 뒤 `네트워크 응답 시간 초과 (15초) — 잠시 후 다시 시도해요` 로 끝낸다. `pushNow()` 의 `finally { S.pushing = false; }` 로 배지가 `⏳ 저장 중` 에 고정되지 않고 `⚠️ 동기화 오류` 로 전환되며, 시간 초과·네트워크 오류(5xx/429 포함)면 5초 → 10초 간격 자동 재시도(`scheduleRetry`, 오류 배지 유지)로 회복 뒤 `☁ 동기화됨` 으로 복구한다.
- 토큰 키: `localStorage` **`omr.v1.pat`** — OMR 체크판과 같은 키(같은 오리진)라 한 번 넣으면 OMR·study-lab·english(함보카) 세 앱이 함께 동기화된다. 오른쪽 아래 상태 칩(`☁ 동기화됨` / `⏳ 저장 중` / `👀 읽기 전용`)을 누르면 토큰 모달이 열린다.
- 병합 규칙: 포카=조각/여분 중복 최댓값·special OR·awardedQuestions/history 합집합 · 시간=`total_seconds` 최댓값 + 높은 `reset_seq` 우선 · 국어/과학=문항 합집합(충돌은 `updatedAt` 최신 쪽, 힌트/해설 OR) · 함보카 FSRS=카드 `last` 최신 쪽 우선 · 📖 별표(`listStars`, 로컬 키 `hamboka.list.stars`)=단어별 `{v:1|0, t}` 중 `t` 최신 우선(해제는 tombstone) + `vocab.resetAt`·`listStars.resetAt` 이하 별표는 버림(초기화 후 부활 없음) · `vocab.examDate`·`vocab.examTime`(시험일·시험 시간 `"HH:MM"` KST · 빈 값/없음=`00:00` 취급 호환)=`updatedAt` 최신 쪽·한쪽이 비면 있는 쪽 유지(빈 값이 덮어쓰지 않음) · 🀄 독해 한자(`hanja`, 로컬 키 `study_lab_hanja_v1`)=항목별 `{k:알겠음, s:별표}` 각각 `{v:1|0, t}` `t` 최신 우선(해제는 tombstone · 같은 t 면 켬 우선) · `vocab.activeSession`(함보카 ▶ 이어하기 진행 중 세션 스냅샷 `{updatedAt, data:null\|{mode,title,ids[],idx,correct,wrong,...}}`)=`updatedAt` LWW(완료/버리기는 `data:null` tombstone · `vocab.resetAt` 이하 제거 · 동률이면 data 우선→결정적). 진행도는 유실되지 않는다.
- 테스트: `node qa/sync.test.js` · `python3 qa/qa_sync.py` · `python3 qa/qa_stars_sync.py`

### 문항 추가·수정

`study-science.js` / `study-korean.js`의 문항 배열을 고치면 돼.

- 과학: `units[].concept`(개념 카드) + `units[].questions[]`(`code:"SC101"`, `topic`, `stem`, `options:[4]`, `answer:<0-based>`, `hint`, `explanation`)
- 국어 객관식: `... box(〈보기〉 HTML)`, `options:[4]`, `answer`, `hint`, `explanation`
- 국어 서술형: `type:"essay"`, `criteria:[3개]`, `keywords:[...]`, `modelAnswer`, `hint`
- 2027-01-01 시즌 3: 과학 `units` 에 `unitNo` 7~11·`id` `SC7`~`SC11`·`codeFrom`~`codeTo` `SC201`~`SC220`(단원당 4문항), 국어 `sets` 에 `season: 3`·`setNo` 9~12·`id` `KR9`~`KR12`·`KR301`~`KR316`(세트당 4문항 — 문법 세트는 객관식 4, 비문학 세트는 객관식 2 + 서술형 2). `study-science.json`·`study-korean.json` 은 JS 에서 다시 추출한다.

`stem`·`box`·개념 `diagram`은 저작 HTML(신뢰), 선택지·해설은 텍스트로 렌더링.

- 국어 서술형 채점: 상=1점·중=0.5점·하=0점.
- 문항 코드(`SC101`~`SC130`, `SC201`~`SC220`, `KR101`~`KR116`, `KR201`~`KR216`, `KR301`~`KR316`)는 종이 학습지·answer-plz·OMR·진행 동기화와 공유되므로 바꾸지 않는다. 시즌 3 비문학 세트는 `answer-plz` 종이 학습지에는 아직 없다(신규 코드 — `answer-plz` 저장소 무수정). 시즌 2 세트는 `season: 2` 를 붙이고 `setNo` 5~8·`id` `KR5`~`KR8`·`codeFrom`~`codeTo` `KR201`~`KR216` 을 쓴다.

## 로컬 실행

```bash
python3 -m http.server 8765   # 이 폴더에서
# http://127.0.0.1:8765/
```

`keys.enc.json`을 읽으려면 `file://` 대신 로컬 HTTP 서버로 열어야 한다.

## 배포

`main`과 `gh-pages` 브랜치에 같은 커밋을 올리고, GitHub Pages를 `gh-pages` 루트(legacy)로 설정한다.

```bash
git push origin main
git push origin main:gh-pages
gh api -X POST repos/junhojay0102/study-lab/pages \
  -f "source[branch]=gh-pages" -f "source[path]=/"
```

## 360px QA (Playwright)

### 📚 시즌 4·5·6 — 과학 `SC401`~`SC620`(물리·지구과학·화학·생명 15단원) · 국어 `KR401`~`KR616`(12세트) (2027-01-02)
- 요청: 국어·과학 각각 3개 시즌(시즌 4·5·6) 추가 — 국어 12세트 48문항(객관식 28 + 서술형 20), 과학 15단원 60문항(개념 카드 15 + 확인 퀴즈 60). 기존 시즌 1~3(과학 11단원 50문항 · 국어 12세트 48문항)과 `sync-data` `data/progress.json`·포카·타이머·AI 첨삭·`answer-plz`·`omr` 무수정.
- `study-science.js`: 단원 12~26 추가(시즌 4 `SC401`~`SC420` · 시즌 5 `SC501`~`SC520` · 시즌 6 `SC601`~`SC620`). 단원마다 개념 포인트 5 · 인라인 SVG 도식 · 주의 1줄 · 확인 퀴즈 4문항(힌트·해설·AI 질문). 그림 문항 5개(`SC404` 힘 도식 · `SC409` 속력-시간 · `SC410` 위치-시간 · `SC413` 직렬 회로 · `SC414` 병렬 회로)는 `box` 안 `svg.q-fig`.
- `study-korean.js`: `season: 4/5/6` 세트 13~24 — 13 음운 변동(`KR401`~`KR404`, 객관식 4) · 14 형태소·단어 형성(`KR405`~`KR408`, 객관식 4) · 15 귀납·연역·반례(`KR409`~`KR412`) · 16 상관관계·인과관계(`KR413`~`KR416`) · 17 윤동주 「서시」(`KR501`~`KR504`) · 18 김소월 「산유화」(`KR505`~`KR508`) · 19 빌린 책과 모서리(`KR509`~`KR512`) · 20 아버지의 낡은 라디오(`KR513`~`KR516`) · 21 하여가·단심가(`KR601`~`KR604`) · 22 주몽 설화(`KR605`~`KR608`) · 23 수요·공급·기회비용(`KR609`~`KR612`) · 24 죄수의 딜레마(`KR613`~`KR616`). 15~24는 객관식 2 + 서술형 2, `KR402`·`KR410`·`KR414`·`KR610` 은 〈보기〉 `box`.
- `study.js`: 과학 홈 카드·단원 탭에 시즌 구분 라벨(`시즌 1 · 중1 개념` … `시즌 6 · 화학·생명`) · 과학 헤더 kicker·국어 헤더 kicker에 현재 시즌 · 홈 카드 소개 문구 갱신 · 시즌 판정은 `u.season` 또는 `SC2xx` 코드(기존 데이터 무수정). `style.css`: 시 지문 줄바꿈(`white-space: pre-line`). `index.html`: 캐시 버스터 `style.css`·`study.js` `?v=20270102-season456`, `study-science.js?v=20270102-sc456`, `study-korean.js?v=20270102-kr456` · meta description. `study-science.json`·`study-korean.json` 재추출(JS 런타임과 동일). `sync.js`·`poca.js`·`app.js`·`gemini.js`·`study-hanja.js` 무수정.
- QA: `qa/qa_season456_360.py` 신규 — 로컬 339/0 PASS · 배포 후 라이브(gh-pages `123fc31`) 339/0 PASS(360×800, 콘솔 오류 0·가로 넘침 0·SVG 20종 렌더·시즌 6 딥링크·모의 동기화 포함) · 기대값 갱신 후 회귀 `qa_season3_360` 153/0 · `qa_study_360` 127/0 · `qa_kr2_360` 324/0 · `qa_hanja_360` 87/0 · `qa_geom_360` 74/0 · `qa_reset_360` 133/0 · `qa_imefix_360` 82/0 · `qa_selfcheck_360` 187/0.
- 배포: `main`·`gh-pages` 모두 `123fc31`(+이 README 기록 커밋), GitHub Pages 빌드 `built` 확인, 대표 스크린샷 `downloads/study-lab-season456-qa/` 4장.
- 동기화: 모의 api PUT 으로 `SC401`·`KR401`·`KR503` 추가 + 기존 `SC101`·`KR101`·`KR201`·`KR301` 보존·`poca.awardedQuestions` 기록을 확인. 실제 `sync-data` 무수정.

### ✍️ 시즌 3 취약 유형 보강 — 과학 `SC201`~`SC220` · 국어 `KR301`~`KR316` (2027-01-01)
- 요청: 2026-12-18 레테 취약 유형 보강 — 과학 20문항(생물 분류·상태 변화·이온·소화·유전 + 중2~3 계산·그래프 응용 4), 국어 16문항(중등 문법 8 + 근거·사례 필수 서술형 독해 8, 서술형 4문항은 지문 속 구체적 사례·실험·수치·원리 인과를 요구).
- `study-science.js`: 단원 7~11 추가 — 7 생물 분류 다시 잡기(`SC201`~`SC204`) · 8 물질의 상태 변화 다시 잡기(`SC205`~`SC208`, `SC206` 보기 box) · 9 원소·이온과 화학 반응(`SC209`~`SC212`) · 10 소화와 유전 기초(`SC213`~`SC216`) · 11 계산·그래프 응용(`SC217`~`SC220`, `SC217`·`SC220` 은 인라인 SVG 그래프 box). 단원마다 개념 포인트 5·SVG 도식·주의 1줄. `subtitle` 11단원 50문항 · `codeSystem` `SC101`~`SC220`.
- `study-korean.js`: `season: 3` 세트 9~12 — 9 문장 성분 7가지(`KR301`~`KR304`, 객관식 4) · 10 품사와 문장 성분·어절·서술어 자릿수(`KR305`~`KR308`, 객관식 4) · 11 파스퇴르 백조목 플라스크(`KR309`~`KR312`, 객관식 2 + 서술형 2) · 12 와슨 2-4-6 과제와 확증 편향·검은 백조(`KR313`~`KR316`, 객관식 2 + 서술형 2). `subtitle` 12세트 48문항 · `codeSystem.seasons` 시즌 3 추가.
- `study.js`: 홈 과학 카드 `과학 · 개념 1회독 + 취약 보강`·배지 `${sci.units.length}단원 · ${sci.questions.length}문항`(하드코딩 6단원·30문항 제거) · 국어 카드 문구 시즌 3 반영 · 과학 `확인 퀴즈 ${unit.questions.length}문항`·`/N 풀이` 동적 · 과학 문제 `q.box` 렌더(국어와 같이 문제 머리 아래·발문 위) · 국어 `uq-head` 제목·`aria-label` 세트 문항 구성에서 자동(`객관식 4문항` / `객관식 2문항 + 서술형 2문항` / 기존 `객관식 3문항 + 서술형 1문항`) · 과학 헤더 `중등 과학`.
- `style.css`: `.box .q-fig`(그래프 SVG 반응형 폭 300px) · `index.html`: 캐시 버스터 `style.css`·`study.js` `?v=20270101-season3`, `study-science.js?v=20270101-sc2`, `study-korean.js?v=20270101-kr3` · meta description 갱신. `study-science.json`·`study-korean.json` 재추출. `sync.js`·`poca.js`·`app.js`·`gemini.js`·`study-hanja.js`·`answer-plz` 무수정.
- QA: `qa/qa_season3_360.py` 신규(로컬 153/0 PASS) · `qa_study_360` 127/0 · `qa_kr2_360` 239/0 · `qa_hanja_360` 87/0 · `qa_geom_360` 74/0 · `qa_reset_360` 133/0 · `qa_imefix_360` 82/0 · `qa_selfcheck_360` 187/0 · `qa_hidewithkey_360` 346/0 · `qa_modal_clear_360` 186/0 · `qa_poca_scroll_360` 64/0 · `qa_omr_geom_360` 107/0 · `qa_answer_geom_360` 37/0 · `node qa/sync.test.js` 69 passed(1 failed: english vocab.html 버스터 — 별도 저장소) · `qa_poca_360` 2 failed(팝업 문구 12-26 이전 기대값 — 기존 실패) · `qa_stricttimer_360` 5 failed(영어 포함 옛 버스터 기대값 — 기존 실패).
- 동기화: `sync-data` 브랜치·`data/progress.json` 무수정(실사용 데이터). 새 코드는 같은 `study_lab.science`/`korean` 맵에 키로 쌓이고 모의 api PUT 으로 `SC201`·`KR301`·`KR311` + 기존 `SC101`·`KR101`·`KR201` 보존을 QA 로 확인.

### 🏷️ 포카 바인더 보상 카운터 '영어' 라벨·`ENG_RETRO` 집계 (2026-12-21)

- 요청(사용자 2026-12-21): "영어 보너스 말고 그냥 영어로 이름 변경하고 영어 6개 넣어줘".
- `poca.js`: `rewardCounts()` 의 영어 판별 정규식을 `/^ENG_(STREAK|RETRO)_\d+$/` 로 확장 — `ENG_RETRO_1`~`6`(영어 복습 보상 6개)까지 영어로 집계하고 `국어·과학`(SC·KR)과 분리. 바인더 보상 문항 표시 `영어 보너스 n개` → `영어 n개`(실제 화면 `국어·과학 16/62 · 영어 6개`), 홈 진입 카드 요약 `영어 +n` → `영어 n개`.
- `index.html`: 캐시 버스터 `poca.js?v=20261221-englabel`(나머지 `style.css`·`study-korean.js`·`gemini.js`·`app.js`·`study.js` `?v=20261220-kr2` · `sync.js?v=20261220-resume` 유지). `sync-data` 브랜치·`data/progress.json` 무수정. kr2(930bf13/ceef266)·imefix(0f81c1c/c392a2e)·hidewithkey(06618c8/c51931b)·selfcheckhide(99e938e)·modalclear(4b07ebb) 유지.
- `qa/qa_englabel_360.py` 추가(360×800, `api.github.com` 스텁, `awardedQuestions` = `KR101`~`KR116` + `ENG_RETRO_1`~`6`): 홈·바인더 `국어·과학 16/62 · 영어 6개` · `국어·과학 22`·`영어 보너스` 부재 · `rewardCounts()` 경계(ENG_STREAK/ENG_RETRO→영어, ENG_OTHER/SC→국어·과학) · 캐시 버스터·기존 수정 코드 보존 · 가로 넘침 0 · 콘솔 오류 0. `qa/test_poca_v2_logic.py`·`qa/qa_poca_360.py` 기대값 갱신.
- 검증: 로컬 25/25 PASS · 라이브(`https://junhojay0102.github.io/study-lab/`, 커밋 `20fb19e`, Pages `built`) 25/25 PASS. 스크린샷 `downloads/study-lab-englabel-qa/study-lab-englabel-binder-360.png`.

### 📖 국어 탈내신 비문학 시즌 2 (`KR201`~`KR216`) + 💬 AI한테 바로 질문 (2026-12-20)

- 요청(사용자 2026-12-20 23:46 KST): 시즌 1(`KR101`~`KR116`: 롤스·쿤·카너먼·벤야민)을 모두 푼 뒤 **`4세트 16제 + 서술형 근거 강화 (레테 약점 집중)`** 선택 → 23:48 KST 추가 요청 "그 서술형 첨삭에서 AI한테 바로 물어볼 수 있으면 좋겠어."
- **새 지문 4세트 × 4문항 = 16제(`KR201`~`KR216`)**, 시즌 1과 같은 깊이·분량(약 840~960자, 4문단)의 탈내신 교양 비문학:
  - 세트 5 `KR201`~`KR204` (인문·윤리) — 공리주의 vs 칸트 의무론(트롤리 딜레마) · `KR201` 문장 성분(밑줄 친 부분의 주어/목적어/부사어) · `KR202` 내용 일치 · `KR203` 명제 O/X · `KR204` 서술형
  - 세트 6 `KR205`~`KR208` (사회·경제) — 공유지의 비극(하딘)과 오스트롬의 자치 규칙 · `KR205` 접속 표현의 논리적 역할 · `KR206` 일치 · `KR207` 논리 적용 · `KR208` 서술형
  - 세트 7 `KR209`~`KR212` (과학·물리) — 엔트로피와 열역학 제2법칙(클라우지우스·볼츠만) · `KR209` 문장 성분 · `KR210` 일치 · `KR211` 명제 O/X · `KR212` 서술형
  - 세트 8 `KR213`~`KR216` (언어·기호) — 소쉬르의 기표와 기의·자의성·랑그/파롤·차이 · `KR213` 지시 표현의 논리적 역할 · `KR214` 일치 · `KR215` 논리 적용 · `KR216` 서술형
  - 객관식마다 정답 인덱스·1단계 `hint`·지문 근거를 짚은 상세 `explanation`; 서술형 4문항은 **두 개념 비교 + 지문 근거 문장 연결**을 요구하고 `criteria` 3개는 모범 답안을 베끼지 않은 질문형 루브릭(`~했는가?`), `keywords`·`modelAnswer`·`hint` 유지.
- **UI — 시즌 1 + 시즌 2 통합**:
  - `study-korean.js`: `sets` 에 세트 5~8(`season: 2`, `setNo` 5~8, `id` `KR5`~`KR8`) 추가 · `subtitle` "8세트 · 32문항 (객관식 24 + 서술형 8)" · `codeSystem.seasons`. 시즌 1 세트 객체·`KR101`~`KR116` 문항·정답은 한 글자도 바꾸지 않았다. `study-korean.json` 재생성(8세트 32문항).
  - `study.js`: 하드코딩 `12/4/16` 제거 → `korCounts()` 로 자동 계산(`객관식 x/24 · 서술형 첨삭 y/8`, 진행률 막대 `/32`). 홈 국어 카드 배지 `8세트 · 32문항` + `.sc-step-sep` 시즌 1/2 구분 라벨 · 국어 세트 탭 `.unit-tab-sep` 시즌 1/2 구분(8탭) + `data-i` 순서 유지. `open()`·`StudyMode.refreshData()` 가 최신 localStorage 를 읽어 홈에서 대기 중 동기화로 받은 시즌 1 진도도 카드에 반영.
  - `app.js`: AI 키 패널 문구의 서술형 문항 수를 데이터에서 계산(`국어 서술형 8문항`). `style.css`: `.sc-step-sep`·`.unit-tab-sep`·`.ai-followup`·`.ai-ask-btn`·`.ask-ctx-essay` 추가. `index.html`: meta description 갱신 + 캐시 버스터 `style.css`·`study-korean.js`·`gemini.js`·`app.js`·`study.js` `?v=20261220-kr2`(변경 없는 `poca.js?v=20261220-imefix`·`sync.js?v=20261220-resume` 유지).
  - **동기화**: `sync.js` 무변경 — `study_lab_study_korean_v1` 의 같은 7필드(`choice/hints/explains/essays/grades/memos/highlights`)에 `KR201`~`KR216` 키가 쌓여 `sync-data` `data/progress.json` 과 스키마 변경 없이 병합. `sync-data` 브랜치·`data/progress.json` 무수정. 포카 보상은 새 코드도 문항당 최초 1회 자동 지급(코드 목록 하드코딩 없음).
- **💬 AI한테 바로 질문**(국어 서술형 AI 첨삭 결과 아래 — `KR104`·`KR108`·`KR112`·`KR116` + `KR204`·`KR208`·`KR212`·`KR216`):
  - Gemini 키가 있고 AI 첨삭 결과(`g.source==="ai"`)가 있을 때 AI 첨삭 카드 바로 아래 `.ai-followup` 에 `💬 AI한테 바로 질문` 버튼. 키가 없거나 자가 채점이면 버튼 없음.
  - 기존 `.ask-modal` 을 `ST.ask.mode`(`sci` 기본 · `korean`)로 재사용. 모달 상단 `.ask-ctx-essay` 에 문항·세트·등급/점수·기준 ✓✗·피드백 요약, 추천 칩 3개(`왜 감점됐는지 알려 줘`·`어떻게 고치면 만점이야?`·`지문 근거 문장 찾아 줘`).
  - `gemini.js`: `buildEssayAskPrompt()`·`askEssayQuestion()` 추가(기존 `askQuestion` 은 공용 `askWithPrompt` 사용) — 요청 문맥에 **[지문]·[문항]·[채점 기준]·[학생 답안]·[AI 첨삭 결과](등급/점수·기준별 ✓/✗+note·피드백)·[학생 질문]** 포함, JSON `{answer}` 파싱·모델 폴백. 지시 무시·무관 질문 거절 가드 포함.
  - 보존: `--modal-bottom-clear`(4b07ebb) 오버레이 아래 여백 124px + `.ask-modal` 내부 스크롤 유지, `renderAskModal()` 가 같은 모달 재렌더 시 `scrollTop` 보존·답 도착 시 포커스 안 건드림. `imefix`(0f81c1c) 확장 — `#modal-root` 입력칸(`#ask-input`)도 조합 추적·`modalEditingEl()` 로 `isEditingOrComposing()` 에 포함해 모달에 한글을 치는 중 `progresssync:applied`·`storage` 가 와도 `#app` 을 갈아 끼우지 않는다(`focusout` 시 flush·미뤄 둔 새로고침). `hidewithkey`·`selfcheckhide` 그대로.
- `qa/qa_kr2_360.py` 추가(360×800 · `api.github.com` 스텁/상태 모의 · 모의 Gemini): G 데이터 무결성(32문항·코드 연속·세트별 문법/논리 1+일치 1+명제/적용 1+서술형 1·질문형 루브릭 3·힌트/모범답안/키워드) · A 홈·8세트 렌더 · B 시즌 1 진도 보존(12/24·4/8·KR101~116 정답/첨삭/메모/하이라이트 유지·새 세트 미응답) · C KR201 정답·포카 1회·재지급 없음 · KR202 오답 무지급 · B2 토큰 모의 `api.github.com` 원격 시즌 1 병합→KR201 PUT 스키마 보존 · D KR204 키 없음(자가 체크·모범 답안 기본 가림·토글·KR204 IME 타이핑 중 동기화에도 무손실·스크롤 유지·2개 0.5점 포카 1회) · E KR204 키 있음(자가체크/모범답안 부재·AI 첨삭·💬 버튼 위치·모달 문맥/칩·모달 안 한글 IME 무손실·스크롤 유지·요청 문맥 17항목·답변 표시·124px 하단 여백·`elementFromPoint` 버튼·Esc) · E2 KR104 동일 흐름 · F 8개 서술형 모두 버튼 1개(키+AI 첨삭 시) / KR204·208·212·216 키 없음 폴백 · 콘솔 오류 0·가로 넘침 0.
- 검증: 로컬 `qa/qa_kr2_360.py` 203/203 PASS · `qa/qa_study_360.py` 127/127 PASS · `qa/qa_hidewithkey_360.py` 346/346 PASS · `qa/qa_selfcheck_360.py` 187/187 PASS · `qa/qa_imefix_360.py` 82/82 PASS · `qa/qa_modal_clear_360.py` 186/186 PASS · `qa/qa_poca_scroll_360.py` 64/64 PASS. 라이브(배포 후 `LIVE_URL=https://junhojay0102.github.io/study-lab/`, 커밋 `930bf13`): `qa/qa_kr2_360.py` 203/203 PASS · `qa/qa_imefix_360.py` 82/82 PASS · `qa/qa_hidewithkey_360.py` 346/346 PASS · `qa/qa_selfcheck_360.py` 187/187 PASS · `qa/qa_modal_clear_360.py` 186/186 PASS. 스크린샷 `downloads/study-lab-kr2-qa/`(`local/`·`live/`).

### 🩹 국어 서술형 입력 씹힘·스크롤 튐 + 포카 바인더 스크롤 튐 수정 (2026-12-20)

- 증상(사용자 2026-12-20 23:18·23:30 KST): ① 국어 서술형 textarea(`KR104`·`KR108`·`KR112`·`KR116`)에 한글을 치다 보면 화면이 계속 위로 올라가고 입력이 씹힘. ② 포카 바인더를 내리다 보다가도 계속 맨 위로 올라감.
- 원인(재현 확인):
  1. `app.js` `progresssync:applied` 핸들러가 **바뀐 키와 상관없이** `StudyMode.reload()` 를 불러 `loadAll()` + `renderKoreanView()` (`#app.innerHTML = …`) 로 화면을 통째로 갈아 끼움 — 다른 탭의 5초 공부 타이머 틱(`study_lab_time_v1` `storage` 이벤트)·함보카 vocab·별표·영수증 동기화에도 매번 실행됐다. 입력 중이던 textarea 가 DOM 에서 사라져 조합 중 한글이 유실되고 포커스·캐럿이 풀리며, 접어 둔 지문 `<details class="study-passage" open>` 이 다시 펼쳐져 화면이 위로 튐.
  2. `StudyMode.reload()` 는 스크롤도 보존하지 않았고(예전 `renderKoreanView()` 직접 호출), `renderKoreanPreserve()` 역시 입력·조합 중에도 그대로 재렌더.
  3. AI 첨삭 완료(`gradeKoreanEssay` 비동기 완료 → `renderKoreanPreserve()`), 키 변경(`maybeRefreshKey`)도 같은 경로로 입력 중 textarea 를 갈아 끼울 수 있었음.
  4. `poca.js` `Poca.reload()` → `renderLayer()` 가 같은 내용이어도 `root.innerHTML` 을 매번 다시 써 `.modal.poca-binder` 의 `scrollTop` 이 0 으로 초기화 — `progresssync:applied` 마다 포카 바인더 스크롤이 맨 위로 튐.
  5. 입력 핸들러(`onDocInput`)가 글자마다 `localStorage` 를 동기 저장 → 1초 동기화 폴링·1.5초 디바운스 푸시가 계속 깨어남.
- 수정:
  - `study.js`: `EDIT { composing, pendingSync, softTimer, blurAt }` 입력 보호 상태 + `compositionstart/compositionend`(캡처)·`focusout` 추적.
    · 입력·조합 중에는 `StudyMode.reload()`·`renderKoreanPreserve()`·`renderSciencePreserve()`·`maybeRefreshKey()` 가 **DOM 을 건드리지 않고** `refreshStateKeepEditing()` 으로 메모리 상태만 최신화(입력 중인 textarea 값은 덮어쓰지 않음) + 진행률 막대·글자 수·포카 도감 배지만 제자리 갱신(`updateLiveBadges`).
    · 입력이 끝나면(`blur` + 400ms 이상 — 버튼 클릭이 화면 교체에 먹히지 않게) `scheduleSoftRefresh()` 가 한 번 조용히 재렌더(스크롤·지문/메모 `<details>` 열림 상태 보존).
    · `onDocInput` 은 글자 수 라벨(`#essay-count-*`)만 제자리 갱신하고 절대 렌더·`scrollTo`하지 않음. `localStorage` 저장은 300ms 묶음(`scheduleKorSave`, 조합 중이면 `compositionend`까지 미룸) + `compositionend`·`focusout`·`pagehide`·`visibilitychange(hidden)` 에서 즉시 플러시(`flushKorSave`).
    · 다른 컨트롤(힌트·첨삭 버튼·자가 체크)을 누를 때 서술형 입력칸에 남은 포커스를 먼저 해제해 재렌더가 미뤄지지 않게.
  - `app.js`: `progresssync:applied` 는 `detail.keys` 중 학습 화면 관련 키(`study_lab_study_korean_v1`·`study_lab_study_science_v1`·`study_lab_poca_v1`)만 반영. 타이머 틱(`study_lab_time_v1`)·vocab·별표·영수증만 바뀐 동기화로는 학습 화면·홈을 다시 그리지 않음. 홈에서도 키 입력·붙여넣기 칸에 포커스가 있으면 `renderHome()` 생략. `holdScroll()` 는 텍스트 입력칸에 포커스가 있으면 `window.scrollTo(0, 2)` 를 하지 않음.
  - `poca.js`: `renderLayer()` 가 같은 레이어·같은 내용이면 DOM 을 다시 만들지 않고, 내용이 바뀌어 다시 그릴 때도 같은 레이어면 `.modal`/`.modal-overlay` 의 `scrollTop` 을 보존(바인더→확대 보기 같은 레이어 전환은 기존처럼 맨 위부터).
  - 캐시 버스터: `app.js`·`study.js`·`poca.js` `?v=20261220-imefix` · `sync.js?v=20261220-resume` 유지(변경 없음) · `sync-data`/`data/progress.json` 무수정 · 06618c8·99e938e·4b07ebb 유지.
- `qa/qa_imefix_360.py` 추가(360×800 · `api.github.com` 스텁/모의 서버): A) 한글을 글자마다 `Input.imeSetComposition`→`Input.insertText`(조합)로 치며 `progresssync:applied`·`storage` 이벤트·`scrollBy` 를 섞어 발사 → textarea `sameNode`·포커스·캐럿·입력 100% 무손실·`scrollTo` 0회·스크롤 유지·접어 둔 지문 유지·글자 수 라벨·300ms 묶음 저장·문단 메모. B) 토큰 + 상태 모의 `api.github.com`: 입력 중 원격 변경 pull/push 중에도 DOM·포커스·입력·스크롤 유지, 입력분 PUT 포함, blur 뒤에만 진행률 반영. C) 키 있음 + 모의 Gemini: AI 첨삭 정상 동작 + 첨삭 응답이 타이핑 중 도착해도 무손실·blur 뒤 결과 표시. D) 회귀: 자가 체크·포카 팝업 1회·포카 도감 배지·바인더 모달/하단 여백·모범 답안 토글·새로고침 유지. E) 포카 바인더를 `scrollTop>200` 으로 내린 채 `progresssync:applied`·타이머 `storage` 반복 → `scrollTop` 유지, 포카 데이터 변경 재렌더도 `scrollTop` 유지.
- `qa/qa_study_360.py` 보정: `api.github.com` 스텁 추가(실제 사용자 진도로 테스트 상태가 오염되지 않게) · 서술형/메모 입력 저장 확인은 디바운스(300ms) 뒤 대기.
- 검증: 로컬 `qa/qa_imefix_360.py` 82/82 PASS · `qa/qa_study_360.py` 127/127 PASS · `qa/qa_hidewithkey_360.py` 346/346 PASS · `qa/qa_selfcheck_360.py` 187/187 PASS · `qa/qa_modal_clear_360.py` 186/186 PASS · `qa/qa_poca_scroll_360.py` 64/64 PASS. 라이브(배포 후 `LIVE_URL=https://junhojay0102.github.io/study-lab/`, 커밋 0f81c1c): `qa/qa_imefix_360.py` 82/82 · `qa/qa_hidewithkey_360.py` 346/346 · `qa/qa_selfcheck_360.py` 187/187 · `qa/qa_modal_clear_360.py` 186/186 PASS. 스크린샷 `downloads/study-lab-imefix-qa/`(`local/`·`live/`).

### ▶️ sync.js `vocab.activeSession` 병합 추가 — 함보카 이어하기 세션 동기화 (2026-12-20)

- `english` 함보카 ▶ 이어하기 기능의 진행 중 학습 세션 스냅샷(`omr_vocab_v1.activeSession`)을 `sync.js` Core 가 보존·병합하도록 `defaultVocab`·`normalizeVocab`·`localIsEmpty`·`normalizeActiveSession`·`mergeActiveSession` 추가(english 사본과 Core 동일 · 칩 CSS 만 기존 차이 유지).
- LWW `updatedAt` · 완료/버리기는 `data:null` + 새 `updatedAt` tombstone 이라 다른 기기의 옛 세션이 되살아나지 않음 · `vocab.resetAt` 이하 세션 제거 · 다른 필드(FSRS 카드·별표·시험일/시간·포카·공부 시간) 무손상 · `pollOnce` 는 `K.vocab` 안이라 그대로 감시.
- `study-lab` UI 변경 없음 · `sync-data`/`data/progress.json` 무직접수정 · 캐시 버스터 `sync.js?v=20261220-resume` · `qa/sync.test.js` activeSession 6개 추가(35/35 PASS).

### 🙈 Gemini 키 있을 때 국어 서술형 자가 체크·모범 답안 완전 숨김 (2026-12-20)

- 결정(사용자 2026-12-20 22:37 KST): "아니, 그 키가 있는 경우에는 자가 체크랑 모범 답안을 없애 줘."
- 키 감지: 기존 `geminiKey()` 헬퍼(`!!geminiKey()` · `c15_gemini_key`). **키가 있으면** 국어 서술형(KR104·KR108·KR112·KR116)에서 `자가 체크`(체크박스·루브릭 목록·안내)와 `👀 모범 답안 보기` 버튼·모범 답안 본문·핵심 키워드 칩을 **렌더링 자체를 하지 않음**(화면·DOM 모두 부재, AI 첨삭 전·후·오류 시 모두). 표시는 답안 textarea · AI 첨삭 버튼(`🔄 AI 다시 첨삭`) · AI 피드백/점수/기준 ✓ · `1단계 힌트` · `답안·채점 지우기`뿐. AI 오류 시에도 자가 체크 폴백 없이 재시도 안내만.
- **키가 없으면** 99e938e 폴백 그대로: 질문형 자가 체크 3개(3개=1점·2개=0.5점) + 접힌 `👀 모범 답안 보기` 토글(조건부 렌더).
- AI 채점 프롬프트(`gemini.js buildPrompt`)는 `criteria`·`modelAnswer` 등 JS 내부 데이터를 그대로 사용 — UI만 숨기는 변경, 점수·포카 로직 무변경.
- 키 실시간 반영: `StudyMode.refreshKey()`(app.js 키 저장·삭제·암호문 불러오기 훅) + `storage` 이벤트(다른 탭) + `focus`/`visibilitychange`(탭 복귀 시 키 변경 감지) → 열려 있는 국어 화면 즉시 재렌더. 키가 있는 동안 `ST.korModelOpen` 초기화(키를 지울 때 모범 답안이 자동으로 펼쳐지지 않게).
- 문구: 키 있을 때 홈 국어 카드 안내·키 패널 설명·서술형 가이드에서도 `자가 체크`·`모범 답안` 문구 제거.
- `sync.js`·`sync-data`·`data/progress.json` 무변경 · `sync.js?v=20261220-examtime` 유지 · 99e938e·4b07ebb 유지. 캐시 버스터 `app.js`·`study.js` `?v=20261220-hidewithkey`.
- `qa/qa_hidewithkey_360.py` 추가(360×800, `api.github.com` 스텁 · Gemini 모의): 키 있음 — 4세트 AI 첨삭 전·후 자가 체크·모범 답안 화면·DOM 부재, AI 첨삭 피드백·점수·기준 ✓3·포카 1회·재첨삭 무재지급·프롬프트 `criteria` 포함·답안 지우기; 키 없음 — 자가 체크 2개(0.5점·포카 1회)·모범 답안 토글 보기/가리기; AI 오류 시 폴백 없음; 홈 키 패널 저장/삭제·`StorageEvent`·`focus` 실시간 반영; 콘솔 오류 0·가로 넘침 0.
- 검증: 로컬 346/346 PASS · 라이브(배포 후 `LIVE_URL=https://junhojay0102.github.io/study-lab/`) 346/346 PASS · `qa/qa_selfcheck_360.py` 로컬 187/187·라이브 187/187 PASS · `qa/qa_study_360.py` 127/127 PASS(api 스텁) · `qa/test_poca_v2_study_hooks.py` 18/18 PASS. 스크린샷 `downloads/study-lab-hidewithkey-qa/`.

### 🙈 국어 서술형 자가 체크 — 모범 답안 기본 가림 + 채점 기준 질문형 루브릭 (2026-12-20)

- 증상: 국어 서술형 자가 체크 영역을 열면 모범 답안 내용이 문장째 드러나 보였음 — `criteria` 3문장이 모범 답안을 거의 그대로 옮긴 서술형 문장(`~설명했다`)이었고 자가 체크는 글을 쓰기 전부터 항상 표시됨. `📝 모범 답안 · 핵심 키워드 보기` `<details>` 는 접혀 있었지만 본문·키워드는 DOM에 그대로 있었음.
- 수정(`study.js` · `study-korean.js` · `style.css`):
  - 서술형 모범 답안을 `<details>` 대신 **`👀 모범 답안 보기` / `🙈 모범 답안 가리기` 토글 버튼**(`.model-toggle` · `aria-expanded` · `aria-controls`)으로 전환. 기본은 닫힘 + **조건부 렌더** — 닫혀 있을 때 모범 답안 본문·핵심 키워드 칩이 화면에도, DOM에도 없음.
  - 펼침 상태는 휘발성(`ST.korModelOpen`) — localStorage·`sync-data`에 저장하지 않고, 공부 모드에 새로 들어오거나 새로고침하면 다시 숨김. 자가 체크 체크박스 변경 등으로 재렌더돼도 펼쳐 둔 상태는 유지.
  - `study-korean.js` 서술형 4문항(KR104·KR108·KR112·KR116) `criteria`를 모범 답안 문장을 베끼지 않은 **질문형 루브릭**(`~했는가?`)으로 다듬음 — 자가 체크·AI 첨삭(모의 Gemini) 채점 기준으로 그대로 사용, 점수·포카 로직 무변경.
  - 안내 문구(키 없음 안내·글자 수 가이드·홈 카드)를 버튼 토글에 맞게 갱신.
  - `sync.js`·`sync-data`·`data/progress.json` 무변경, `sync.js?v=20261220-examtime` 유지. 4b07ebb 모달 하단 여백 CSS 유지. 캐시 버스터 `style.css`·`study.js`·`study-korean.js` `?v=20261220-selfcheckhide`(`study-korean.js` 쿼리스트링 신규).
- `qa/qa_selfcheck_360.py` 추가(360×800): 기본 숨김(화면·DOM)·토글 보기/가리기 왕복·새로고침 후 기본 숨김·자가 체크 2개(0.5점·포카 1회)/3개(1점)·1단계 힌트·해설 게이팅·다시 풀기·답안 지우기·모의 Gemini AI 첨삭 회귀·`api.github.com` 스텁(200).
- 검증: 로컬 204/204 PASS · `qa/qa_study_360.py` 127/127 PASS(api 스텁) · `qa/test_poca_v2_study_hooks.py` 18/18 PASS. 스크린샷 `downloads/study-lab-selfcheck-qa/`.

### 📱 Android WebView 당겨서 새로고침(SwipeRefreshLayout) 대응 — 모달 내부 스크롤 (2026-12-20)

- 증상: 포카 바인더 모달 안을 위로 올리려고 아래로 쓸어내리면 모달이 스크롤되는 대신 **당겨서 새로고침**으로 페이지가 다시 로드됨.
- 원인: 학습지원.apk(그리고 일반적인 `SwipeRefreshLayout`+`WebView` 조합)은 `WebView.canScrollVertically(-1)` 이 `false`(= 문서 root scroller 가 맨 위)일 때 드래그를 가로채 `webView.reload()` 를 부른다. 이 값은 **문서 스크롤만** 보고 내부 `overflow-y:auto` 컨테이너는 못 본다 — 모달은 내부 div만 스크롤돼 문서 scrollTop 이 0 그대로라 항상 가로채졌다. CSS `overscroll-behavior` 는 네이티브 `SwipeRefreshLayout` 의 가로채기를 막지 못한다(Chromium 자체 오버스크롤만 제어).
- 수정(웹만으로 해결, APK 변경 불필요):
  - 모달(바인더·교환·확대·조각 팝업·AI 질문)이 열려 있는 동안 문서를 **2px 내려 둔 채 유지** → `canScrollVertically(-1)=true` → 새로고침 가로채기 없음. `window.StudyLab.holdScroll(token)`/`releaseScroll(token)`(app.js · 참조 카운트식, 닫으면 원래 scrollY 복원), 문서가 짧으면 `html.modal-scroll-hold body { min-height: 100dvh + 8px }` 로 8px 여지 확보.
  - `html, body` · 모달 스크롤러(`.poca-binder`, `.poca-exchange`, `.ask-modal`)에 `overscroll-behavior-y: none`, `.modal-overlay` 에 `contain` + `overflow-y: auto` → 모달 경계·배경 드래그가 문서로 번지거나 문서 scrollTop 을 0 으로 떨어뜨리지 않음.
  - `.modal-overlay` 는 `align-items: flex-start` + `.modal { margin-top: auto }` 로 하단 정렬을 유지하면서 내용이 화면보다 길면 오버레이가 스크롤돼 맨 위까지 닿는다.
  - 캐시 버스터: `style.css` `?v=20261220-modalclear` · `poca.js`·`app.js`·`study.js` `?v=20261220-scrollhold`.
- 남는 한계(웹으로 못 막음): 모달이 아닌 일반 페이지에서 문서가 진짜 맨 위(scrollY=0)일 때의 당겨서 새로고침은 앱 고유 기능 그대로. 다른 탭(C15·OMR·해설·영어)의 내부 스크롤 영역은 각 앱에서 같은 처리가 필요하며, 웹만으로 전 구간을 확실히 막으려면 APK `SwipeRefreshLayout.setOnChildScrollUpCallback` + JS 브리지가 필요하다.

### 📐 모든 모달·팝업 하단 여백 — `.poca-award`·`.poca-zoom`·`openConfirm`·`.psync-modal` 포함 (2026-12-20)

- 추가 제보: 과학·국어 정답 뒤 뜨는 **`🎉 새 포카 조각!` (`.poca-award`)** 팝업의 맨 아래 초록 버튼(`계속 풀기`)이 학습지원.apk 하단 5탭 바(56dp 바탕 + 가운데 솟은 해설 원 74dp)에 완전히 가려짐. 57780aa 는 스크롤 카드 3종(`.poca-binder`·`.poca-exchange`·`.ask-modal`)만 처리했고 짧은 팝업·확인창·동기화 설정창은 남아 있었다.
- 수정: `--modal-bottom-clear = calc(124px + env(safe-area-inset-bottom))` 를 카드 내부 padding 대신 **모든 `.modal-overlay`(및 `.poca-overlay`)의 아래쪽 padding** 으로 통일 — 하단 정렬(`margin-top:auto`) 카드(`openConfirm`·바인더·교환·AI 질문)는 물론 가운데 정렬(`align-items:center`) 카드(`.poca-award`·`.poca-zoom`)까지 카드 전체가 탭 바 위로 올라온다(실측 카드 하단 = 화면 아래끝에서 126px, 버튼 아래끝 ≈ 140px).
- 카드가 길면 `max-height: calc(100dvh - var(--modal-bottom-clear) - 14px)` + 내부 `overflow-y:auto` 로 카드 안에서 스크롤 — 360×800 짧은 화면·키보드 올라온 때도 맨 위·맨 아래 버튼 모두 닿는다.
- `.psync-modal`(☁ 진척도 동기화 설정, sync.js 주입)은 `style.css` 에서 `.psync-modal.open { padding-bottom: var(--modal-bottom-clear) }` · `.psync-card` `max-height` 로 덮었다(sync.js 무수정). `.toast` 는 `bottom: 86px` (≥74px) 그대로.
- `qa/qa_poca_scroll_360.py`: 오버레이 `padding-bottom>=124px` · 카드 하단이 `innerH-124` 위인지로 갱신.

### 🩹 요청 타임아웃·자동 재시도 — `⏳ 저장 중` 영구 고정 수정 (2026-12-20)

- 증상: 함보카로 카드를 풀던 중(14/50, Wi-Fi 연결) 배지가 **`⏳ 저장 중`** 에 영구히 고정. `sync-data` 커밋이 `12:40:25Z`~`12:41:04Z` 7개 뒤 3분 넘게 끊김.
- 원인: `apiGet`·`apiPut` 이 `fetch()` 를 **타임아웃 없이** 호출 — Wi-Fi 가 흔들리거나 연결이 멈추면 fetch 가 영원히 pending 으로 남아 `S.pushing` 이 풀리지 않았다. 이후 1초 폴링이 카드 변경을 감지할 때마다 `schedulePush()` → `⏳ 저장 중` + 타이머 재예약을 반복해 배지가 저장 중에 붙박임(재시도 PUT 은 `S.pushing` 가드에 막혀 나가지 못함).
- 수정(`sync.js`, english 사본 동일):
  - `fetchWithTimeout(url, options, timeoutMs)` — AbortController 로 15초(`CFG.requestTimeoutMs`) 제한, 응답 본문(`res.text()`)까지 같은 타이머로 끊는다. 시간 초과 `네트워크 응답 시간 초과 (15초) — 잠시 후 다시 시도해요`, 단절 `네트워크 연결 오류 — 인터넷 연결을 확인해 주세요`.
  - `apiGet`·`apiPut`·`saveToken` 확인 요청 모두 `fetchWithTimeout` 사용. `finally { S.pushing = false; }`·`finally { S.pulling = false; }` 로 어떤 오류에도 대기 플래그는 항상 해제.
  - 시간 초과·네트워크 오류(5xx·429 포함)면 `scheduleRetry()` — `⚠️ 동기화 오류` 배지는 유지한 채 5초 → 10초 간격으로 조용히 재시도(`pushNow({background:true})` 또는 `pull()`), 성공하면 `☁ 동기화됨` 으로 복구하고 밀린 변경을 함께 저장. `pull()` 실패도 같은 재시도로 회복.
  - `getStatus()` 에 `pushing`·`pulling`·`retrying` 추가(기존 필드 유지). `timeFlushMs: 45000`·`sync-data`·`data/progress.json` 형식은 그대로.
  - 캐시 버스터 `sync.js?v=20261220-timeoutfix`.
- 검증: 360×800 로컬/라이브(API 모의 200/409/무한 대기, `sync-data` 무수정) — 정상 저장 ⏳→PUT 1회→☁ · K.time 1초 틱 ×5 ⏳ 0회·PUT 0회 · 응답 없는 GET/PUT 저장은 ~15.1초 뒤 `S.pushing=false`·`⚠️ 동기화 오류` → 회복 뒤 ~5초 자동 재시도로 `☁ 동기화됨`·변경분 저장 · 응답 없는 `pull()` 도 ~15초 뒤 `S.pulling=false`·오류 → 자동 재시도로 복귀 · 빠른 변경 4회(2초 간격)+느린 PUT(3초) PUT 2~3회·정착 후 추가 PUT 0회 · 콘솔 오류 0. 스크린샷 `downloads/sync-timeoutfix-qa/`.

### 🩹 공부 타이머 틱 분리 — `⏳ 저장 중` 붙박이 해결 (2026-12-20)

- 증상: 함보카 공부 중 배지가 계속 **`⏳ 저장 중`** 에 멈춰 있었음("지금 계속 저장 중").
- 원인: 1초 폴링이 `sync.js` 스냅샷과 `study_lab_time_v1`(매 틱 `total_seconds`·`bucket_seconds`·`last_active`·`updated_at` 갱신)을 비교해 매번 `schedulePush()` → `setStatus("saving")` + 1.5초 디바운스 리셋을 반복 → PUT 이 나가지 못하고 배지가 저장 중에 붙박임(`sync-data` 커밋이 2초 간격으로 쌓임).
- 수정(`sync.js` · english 사본 동일): 타이머 틱만 다른 변경은 `⏳ 저장 중` 없이 45초 주기 플래시(`timeFlushMs: 45000`, 이미 도는 타이머는 리셋 안 함)로 조용히 푸시. `reset_seq`/`spent_seq`·다른 키 변경은 기존처럼 즉시 `⏳ 저장 중` → 1.5초 디바운스 PUT. `pull()` 시간 틱 차이뿐이면 배지 유지, `visibilitychange` hidden·`pagehide` 시 `dirty || timeDirty` 면 즉시 `pushNow()`, `pushNow()` 성공 시 `dirty=false`·`timeDirty=false`(PUT 도중 중요 변경만 재예약), `getStatus()` 에 `dirty`·`timeDirty` 추가. `.psync-chip` 위치/스타일은 그대로. 캐시 버스터 `sync.js?v=20261220-timefix`.
- 검증: 360×800 로컬/라이브(API 모의 200, `sync-data` 무수정) — 틱 8회 배지 `☁ 동기화됨` 유지·PUT 0회 · 45초 플러시 첫 틱 +45.9초 · 중요 변경(답안) ⏳→PUT 1회→☁ · reset_seq 증가 1.9초 PUT · pull 시간 틱 차이 PUT 0회 · hidden/pagehide 즉시 푸시 · 콘솔 오류 0. 스크린샷 `downloads/sync-timefix-qa/`.

### ☁ 동기화 상태 칩 위치·크기 수정 (2026-12-20)

- 증상: `STUDY MODE · 과학 개념 1회독` 화면에서 오른쪽에 떠 있던 **`⏳ 저장 중` / `☁ 동기화됨` 배지**(`sync.js` `.psync-chip`)가 본문 설명(`척추동물`·`무척추동물`) 위로 올라와 글자를 덮음("동기화됨이 위로 올라온 문제" 제보).
- 원인: `.psync-chip { position: fixed; right: 10px; bottom: calc(74px + env(safe-area-inset-bottom)); padding: 6px 10px; font: 800 11px }` — 탭 바가 웹뷰 바닥을 덮는다고 보고 `bottom` 을 74px 로 크게 잡았는데, 실제로는 (v1.4.x 레이아웃은 웹뷰가 이미 탭 영역 위에서 끝나고, v1.5.0+ 오버레이 레이아웃도 웹뷰 바닥을 20dp 만 덮어서) 배지가 본문 한가운데쯤 떴다.
- 수정(`sync.js` 인젝 스타일만, 동기화 로직·`sync-data` 무관):
  - 배지를 **오른쪽 아래 모서리, 탭 바 바로 위**로 낼리고 더 작게: `right: 8px`, `bottom: calc(10px + env(safe-area-inset-bottom))`, `padding: 3px 8px`, `font-size: 10px`, `gap: 3px`, `opacity: .86`.
  - 학습지원 앱(UA 에 `StudySupport/`)은 `html.psync-in-app .psync-chip` → `bottom: 36px + safe-area` (오버레이 탭 바가 덮는 20dp + 모서리 곡선 위로).
  - `#app.study { padding-bottom: 64px + safe-area }` — 마지막 내용이 배지 밑에 깔리지 않게.
  - 캐시 버스터: `style.css` `?v=20261220-chipfix` · `sync.js` `?v=20261220-chipfix`.
- 참고: `english` 저장소의 `sync.js` 에도 같은 `.psync-chip` 스타일이 복사본으로 들어 있음(이번 수정은 study-lab 범위).

- `qa/qa_exchangestay_360.py` — 포카 교환 창 유지 QA(360×800, 로컬/라이브): 여분 12개로 연속 3회 교환(창 유지 · 결과 배너 🎊/조각 +1 · 남은 여분/교환 가능 횟수/행 효과 즉시 갱신 · 스크롤 위치 보존) · 0회 도달 시 창 유지 + 버튼 10개 비활성 + `여분 중복을 모두 교환했어요` + 클릭 상태 불변 · 5탭 오버레이(74px) 위 닫기 버튼·클릭 성공 · `×`/`닫기`/바깥 클릭으로 닫힘 + 바인더 flash · 캐시 버스터·modalclear/imefix/hypbonus 보존 · 콘솔 오류 0 · 가로 넘침 0.
- `qa/qa_englabel_360.py` — 포카 바인더 보상 카운터 '영어' 라벨·`ENG_RETRO` 집계 QA(360×800, 로컬/라이브): `KR101`~`KR116` + `ENG_RETRO_1`~`6` 시드 → 바인더 `국어·과학 16/62 · 영어 6개` · `영어 보너스`/`국어·과학 22` 부재 · `rewardCounts()` 경계 · 캐시 버스터(`poca.js?v=20261221-exchangestay`·`sync.js` 최신 버스터 유지)·기존 수정 코드 보존 · 가로 넘침 0 · 콘솔 오류 0.
- `qa/qa_hidewithkey_360.py` — Gemini 키 있을 때 국어 서술형 자가 체크·모범 답안 완전 숨김 QA(360×800, 로컬/라이브): 키 있음(4세트 AI 첨삭 전·후 자가 체크·모범 답안 화면·DOM 부재 · AI 첨삭·프롬프트 criteria·포카 1회·재첨삭 무재지급·답안 지우기) · 키 없음(자가 체크·모범 답안 토글 폴백) · AI 오류 시 폴백 없음 · 홈 키 패널 저장/삭제·StorageEvent·focus 실시간 반영 · 콘솔 오류 0 · 가로 넘침 0.
- `qa/qa_kr2_360.py` — 📖 국어 탈내신 비문학 시즌 2(`KR201`~`KR216`) + `💬 AI한테 바로 질문` QA(360×800, 로컬/라이브, `api.github.com` 스텁·상태 모의 · 모의 Gemini): 8세트 32문항 렌더 · 홈 카드 8세트·32문항·시즌 1/2 구분 · 시즌 1 진도·포카 보존 · KR201 객관식 포카 1회·재지급 없음 · KR204 서술형 자가 채점(질문형 루브릭·모범 답안 기본 가림·IME 무손실) · AI 첨삭 결과 아래 `💬 AI한테 바로 질문` → `.ask-modal` 문맥(지문·문항·답안·첨삭 결과) · 모달 안 한글 IME·스크롤 유지 · 124px 하단 여백 · 모의 요청 문맥 검증 · 8개 서술형 버튼(키 있음)/폴백(키 없음) · 콘솔 오류 0 · 가로 넘침 0.
- `qa/qa_study_360.py` — 공부 모드 QA: 홈(탭 없이 공부 카드 2개·진행률) → 과학 6단원(개념 카드·SVG·확인 5문항·힌트 게이팅·즉시 채점·다시 풀기·AI 질문 모달) → 국어 4세트(문단 번호·핵심어·하이라이트·메모·명제 O/X·서술형 자가 체크·모의 Gemini 응답으로 AI 첨삭/AI 질문 검증) → 새로고침 유지 → 테마 토글(자동/라이트/다크) → 키 패널(`keys.enc.json` 감지·틀린 비밀번호·붙여넣기 복호화·삭제) → 딥링크(`?code=SC101`, `?code=KR101`, `?study=`, `#`) → 데스크톱 뷰포트 → 360px 가로 넘침 0건. 정답 클릭 뒤에는 포카 조각 팝업을 `dismiss_poca()`로 닫는다.
- `qa/qa_poca_360.py` — 포카 v2 QA: 홈 한 줄 제목·진입 카드 → 빈 바인더(10카드·40잠금·시즌 탭) → 시즌 2 탭 → 스페셜(타일·확대 모달 홀로그램 링·★ SPECIAL) → 업그레이드(중복 4) → 중복 4조각 교환 모달 → 다크 모드 → 과학 정답 S2 조각/완성/여분 중복 팝업 → prefers-reduced-motion → omr/vocab.html S2 팝업(같은 오리진 공유, `QA_SERVE_ROOT`로 study-lab·omr 형제 폴더 서빙).
- `qa/qa_poca_scroll_360.py` — 모달 스크롤·당겨서 새로고침 대응 QA(360×800 · 390×844): 바인더 열기 직후 문서 scrollTop>=2(hold) · 모달 scrollTop 0 · 헤더·×·시즌 탭 노출/터치 · overscroll-behavior-y computed style · 오버레이 padding-bottom>=124px · 맨 아래에서 닫기 버튼이 화면 아래끝에서 >=112px(탭 바·솟은 해설 원에 안 가려짐) · 맨 아래→맨 위 휠 스크롤에서 모달 scrollTop 0 & 문서 scrollTop 유지 · 모달 맨 위 overscroll·배경 드래그 체이닝 없음 · 닫기 후 scrollTop 복원 · 스크롤된 공부 화면에서 열기/닫기 · AI 질문 모달 · 콘솔 오류 0 · 가로 넘침 0.
- `qa/qa_modal_clear_360.py` — 모든 모달·팝업 하단 여백 QA(360×800 · 390×844, 로컬/라이브): `StudySupport/` UA·5탭 오버레이 시뮬 → `.poca-binder`(열림·맨 아래)·`.poca-zoom`·`.poca-award`(일반·완성)·`.poca-exchange`(열림·맨 아래)·openConfirm(키 교체 확인창)·`.ask-modal`·`.psync-modal`·`.toast` 카드 전체가 `innerH-74` 위 · 맨 아래 버튼 `elementFromPoint`가 버튼 · 실제 클릭 닫힘 · 오버레이 자체 스크롤 없음 · 오버레이 padding-bottom>=124px · 콘솔 오류 0 · 가로 넘침 0(186체크).
- `qa/test_poca_v2_logic.py` — 단위 로직(quickjs, Node 불필요) 110체크: 카탈로그·확률 경계·시즌 70/30·50/50·v1 마이그레이션·중복/업그레이드/교환·보상 카운터 분리·바인더/확대/교환/팝업 HTML·omr `VocabCore.Poca` 교차 호환.
- `qa/test_poca_v2_study_hooks.py` — study.js 통합 18체크: 과학·국어 정답 지급·재지급 차단·S2/여분 중복 팝업.

```bash
CHROME_PATH=... QA_OUT=downloads/study-lab-qa python3 qa/qa_study_360.py
```

### 🎓 포카 바인더 '영어' 카운터 — HYP 영어 100점 보상(`HYP_100_…`) 포함 (2026-12-21)

- `poca.js` `rewardCounts()`: `/^(ENG_(STREAK|RETRO)_\d+|HYP_100_)/` — english 함보카의 HYP 영어 100점 보상 조각(`HYP_100_{date}_{examId}_P1/_P2`)도 '영어' 보너스로 집계(국어·과학과 분리, `영어 보너스` 표기 없음).
- 캐시 버스터 `poca.js?v=20261221-hypbonus` (`sync.js?v=20261220-resume` 등 기존 유지 · `sync-data` 무수정 — 서버 데이터 형식 변화 없음).
- 검증(라이브 360×800 Playwright **14/14 PASS** · 실제 sync-data 스냅샷 모의 · sha 무수정 확인): 기준선 `국어·과학 16/62 · 영어 6개` → HYP 2조각 반영 `영어 8개`(홈 진입 카드·바인더 `.pr-bonus`·`Poca.rewardCounts` main 16/bonus 8/total 24) · 경계(`ENG_STREAK_7`·`HYP_100_` 슬롯 없는 키 → bonus 9, `HYP_OTHER_1`·`SC101` → main) · 최근 뽑은 조각 HYP 2개 렌더링 · 열린 바인더에서 새 HYP 조각 + `Poca.reload()` → 즉시 `영어 9개` · 콘솔 오류 0 · 가로 넘침 0. 스크린샷 `downloads/hyp-roulette-qa/live-10-studylab-binder-hyp-english8.png` · `live-11-studylab-binder-hyp-english9.png`.

### 🔁 포카 중복 교환 창 자동 닫힘 해제 — 연속 교환 (2026-12-21)

- 요청: "여분 중복 교환할 때, 한 번에 많이 할 수도 있으니 바로 나가지지 않게 해줘".
- 수정(`poca.js`): `doExchange()` 가 교환 후 `layer = "binder"` 로 되돌리던 흐름을 **교환 창(`layer = "exchange"`) 유지**로 변경 — 같은 레이어라 `captureLayerScroll`/`restoreLayerScroll` 로 스크롤 위치도 보존된다. `exResult` 에 방금 교환 결과를 담아 창을 직접 닫을 때까지 유지.
- 교환 창(`exchangeModalHTML`): 상단 고정 바(`.poca-ex-top`, `position:sticky`)에 ① 방금 받은 조각 결과 배너(2×2 카드 프리뷰 + `🎊 방금 교환 — 포카 완성!` / `🔁 방금 교환 — 조각 +1` / `여분 중복 +1`) ② `여분 중복 N개 · 지금 M회 교환 가능` ③ 방금 교환한 행 강조(`is-last`)와 행별 효과(`p/4 → p+1/4`, 완성 행 `완성 · 여분 중복 → +1`) 즉시 반영. 결과 자리(`is-idle`)는 항상 같은 높이라 첫 교환에도 버튼 위치가 튀지 않는다.
- 0회 도달: 교환 버튼 10개 `disabled` + `aria-disabled="true"` + `여분 부족`(`is-locked`), `여분 중복을 모두 교환했어요` 안내 표시. 창은 `×` · `닫기` · 바깥(backdrop) 클릭으로 직접 닫으며, 닫으면 바인더 상단에 마지막 교환 결과 flash가 남는다.
- 확대 모달의 `🔁 중복 4조각으로 이 카드 1조각 교환` 으로 교환한 경우에도 결과 배너와 함께 교환 창으로 이어서 계속 교환할 수 있다.
- `style.css`: `.poca-ex-top`·`.poca-ex-counts`·`.poca-ex-result`(is-complete/is-dup/is-idle)·`.poca-ex-res-art`·`.poca-ex-empty`·`.poca-ex-row.is-locked/is-last` 추가, `prefers-reduced-motion`에 `.poca-ex-result` 포함.
- 캐시 버스터: `poca.js?v=20261221-exchangestay` · `style.css?v=20261221-exchangestay` (`sync.js?v=20261220-resume` 등 기존 유지 · `sync-data`/`data/progress.json` 무수정 · 데이터 형식 변화 없음 · `sync.js` 캐시 버스터는 동시 작업 커밋 `128da3d`의 `20261221-bucketfix` 유지).
- 테스트 갱신: `qa/test_poca_v2_logic.py` 교환 흐름을 창 유지 기준으로 갱신 + dup 12 연속 3회(🎊 완성 → 8개·2회 → 4개·1회 → 0개·0회·비활성) 체크 추가(104 PASS). `qa/qa_poca_360.py` 교환 단계 갱신 + api.github.com QA 스텁 추가(100/100 PASS). `qa/qa_englabel_360.py` 새 캐시 버스터·hypbonus 정규식 반영(25/25 PASS).
- 검증(라이브 360×800 Playwright `qa/qa_exchangestay_360.py` **58/58 PASS** · `qa/qa_poca_scroll_360.py` 64/64 · `qa/qa_modal_clear_360.py` 186/186 · `sync-data` sha `f1d2f12d` 무수정): dup 12 시드에서 연속 3회 교환 — 1회 수빈 S2 3/4→4/4 완성 🎊 배너·`여분 8개 · 2회`·스크롤 339→339 유지 → 2회 범규 1/4·`4개 · 1회` → 3회 태현 1/4·`0개 · 0회`·`여분 중복을 모두 교환했어요`·버튼 10개 disabled(클릭 상태 불변) · 창 계속 유지 → `닫기`/`×`/바인더 바깥 클릭으로 정상 닫힘 + flash · 5탭 오버레이(74px) 위 닫기 버튼 터치 성공(bottom=660 ≤ 726) · 콘솔 오류 0 · 가로 넘침 0. 스크린샷 `downloads/study-lab-exchangestay-qa/live-01-exchange-open-360.png` ~ `live-07-binder-after-close-360.png`(로컬 `local-*`).

### 🩹 포카 중복 교환 '여분 부족' 깜빡임 근본 수정 + 교환 시스템 감사·롤백 (2026-12-21)

- 제보: 교환 창에서 **"중간에 여분 부족이 떴다가 바뀌어"** (교환 직후 `교환 가능 0회`·`여분 부족`이 뜬 뒤 동기화가 오면 다시 `지금 1회 교환 가능`으로 되돌아감).
- **근본 원인**: `sync.js` `mergePoca()`가 여분 중복(`dup`)을 카드별 **최댓값**으로만 병합 → 교환·스페셜 업그레이드로 `dup`가 4개 줄어든 로컬 값을 1초 폴링/1.5초 디바운스 PUT의 병합(`mergeDocs(readLocal(), remote)`)이 옛 큰 값으로 **되살림**. 로컬 Playwright + 상태유지 GitHub API 스텁으로 `dup 7 → 연준 교환 → 3(0회/여분 부족) → 4.6초 뒤 7(지금 1회 교환 가능)` 재현.
- **실제 `sync-data` 피해**: 30번째 적립 직후(pieces 23 + dup 7 = 30조각) 가능한 교환은 **1회**뿐인데, 위 버그로 `dup`가 매 커밋 7개 그대로 복원되어 19:00~19:15 **무자격 교환 15건**이 history에 기록됨(총 16건). `pieces` 합 36 + `dup` 7 = 43조각, 완성 9/10장 → 정상 수지(30 − 3×1 = 27조각 = pieces 24 + dup 3, 완성 4장)로 복구.
- **수정 (`study-lab`·`english` 공통 스키마)**:
  - `poca.js`·`english/vocab.js`·`english/hyp-roulette.js`: 카드별 **`dupSeq`**(dup 변경 번호 — 적립 +1·교환/업그레이드 −4 모두 +1) 추가, `rev`(롤백 세대, 높은 쪽이 정본) 보존. 교환 history에 `deducted` 기록.
  - `sync.js`(양쪽 Core 동일): `mergePoca` — `dup`는 `dupSeq` 높은 쪽 채택(같으면 최댓값), `rev`가 다르면 높은 쪽의 pieces·dup·dupSeq·special·history를 정본으로 채택(`awardedQuestions`만 합집합). 옛 데이터 `dupSeq:0`·`rev:0`.
  - `poca.js` `Poca.reload()`: localStorage poca 원문이 그대로면 재렌더 생략 — 공부 시간 틱 등 다른 키의 `progresssync:applied`로 교환 창 DOM이 다시 그려지지 않음.
  - 캐시 버스터: `poca.js?v=20261221-rollbackrev` · `sync.js?v=20261221-rollbackrev` · `style.css?v=20261221-exchangestay2` (`english` vocab.js·sync.js·hyp-roulette.js=`20261221-rollbackrev`).
- **데이터 롤백** (`sync-data` blob `b5b98cf0d93bbc1de0f628ec15de94b982a5c4e6`, 커밋 `8bb7431a`→`0c1d5738`; 원본 백업 `/workspace/tmp/poca_rollback_backup.json`):
  - `poca`: `rev:1` · `pieces` {beomgyu 4, taehyun 4, soobin 2, yeonjun 0, hueningkai 3, s2_beomgyu 4, s2_taehyun 4, s2_soobin 2, s2_yeonjun 1, s2_hueningkai 0}(합 24) · `dup` {s2_beomgyu 1, s2_taehyun 2}(합 3) · `dupSeq` {beomgyu 4, s2_beomgyu 3, s2_taehyun 2} · `completedCount:4` · `history` 31건(적립 30 + 정당 교환 1건 `hueningkai 2→3`) · `awardedQuestions` 30건 그대로 · `special:{}` · `time`·`vocab`·`listStars`·`study_lab` 1바이트도 변경 없음.
  - `reward` 미러를 오라클 새 정식 영수증(`seq 20`, `kind: rollback`, `rcpt_042cc9f78bd24e62`)으로 갱신. 오라클 `reward_data.json`은 백업(`reward_data.json.bak-dup-rollback-20261221-192918`) 후 `completed_cards:4`·`tickets_earned:0`·`tickets_balance:0`·`hyp_claims_count:8`·`total/bucket 6352`·`ledger seq 20`(서명 검증 true)로 롤백, 스모크 `tamper_count:0`·`alerts_active:0`·`excess:[]`·`pending_count:0`.
- **검증**: `qa/sync.test.js` 39/39(dupSeq 3 + rev 1 추가) · `qa/test_poca_v2_logic.py` 126/126 · 라이브 360×800 `qa/qa_exchangeflicker_360.py` **60/60 PASS**(MutationObserver 타임라인: `지금 1회 교환 가능 → 교환 가능 0회/여분 부족`, 0회 도달 뒤 교환 가능 복귀 **0회** · dup 12→8→4→0 단조 · 동기화 후 스텁 원격 dup 3 유지 · 옛 기기 seq0 데이터 pull에도 0회 유지 · 새 적립은 반영 · rev 정리본이 부푼 옛 기기 조각을 정리) · 라이브 회귀 `qa_exchangestay_360.py` 58/58 · `qa_englabel_360.py` 25/25 · `qa_modal_clear_360.py` 186/186. 스크린샷 `downloads/study-lab-exchangeflicker-qa/live-*.png`.

### 🩹 '다시 풀기'·'핵심 표시 취소'가 서버 동기화로 되살아나던 버그 근본 수정 — 문항별 타임스탬프 tombstone (2026-12-21)

- 제보: **"다시 풀기 누르고 저장하던 도중에 자꾸 서버 동기화가 돼서 다시 풀 수가 없다"** · **"핵심 표시를 누르다가 취소했는데, 자꾸 동기화돼서 자꾸 누른 것도 바뀌어"** · **"서술형도 그렇고 다 그렇다"**.
- **근본 원인**: `sync.js` `mergeSci`/`mergeKor` 가 답안·힌트·해설·서술형·채점을 **합집합**으로 병합(`mergeValueMaps` — 없는 쪽은 있는 쪽을 채택, `mergeFlagMaps` — OR, 지문 핵심 표시 `mergeArrayMaps` — 배열 합집합, `memos` — 빈 문자열은 없는 값 취급)해서 **삭제·취소를 표현할 방법이 없었다**. 다시 풀기(`study.js` `sci-reset`/`kor-reset`/`kor-essay-reset`)·핵심 표시 취소(`para-toggle`)·힌트/해설 숨기기·메모 지우기 직후 로컬 localStorage 가 지워져도 1초 폴링 → 1.5초 디바운스 PUT 의 `mergeDocs(readLocal(), remote)`(또는 `pull()`·다른 탭 storage·`pushNow()` 도중 레이스)이 옛 원격 값을 병합 결과에 되살리고 `applyMerged` → `progresssync:applied` → `StudyMode.reload()` 로 화면에 다시 표시·서버에 재기록했다.
- **수정 (`study-lab`·`english` 공통 · `sync.js` 바이트 동일)**:
  - `study_lab` 문항별 타임스탬프 맵: science `answerAt`·`hintAt`·`explainAt`, korean `choiceAt`·`hintAt`·`explainAt`·`essayAt`·`gradeAt`, 지문 문단별 `highlightAt`·`memoAt`(`setId:para`). **값이 있어도 없어도(다시 풀기/취소 tombstone) 시각이 더 새 쪽이 이기고**, 값이 없는 쪽은 tombstone 시각만 남겨 옛 값이 부활하지 않는다(`mergeTimedMap`·`mergeHighlightMaps`·`mergeMemoMaps`). 타임스탬프가 없는 옛 데이터(`at=0`)끼리는 기존 규칙(합집합 · 충돌 시 `updatedAt` 최신 쪽 · 힌트/해설 OR) 그대로 — 실제 `sync-data` 옛 값과 호환.
  - `study.js`: 다시 풀기(`sci-reset`·`kor-reset`) · 서술형 답안·채점 지우기(`kor-essay-reset`) · 힌트/해설 숨기기 · 핵심 표시 ON/OFF(`para-toggle`) · 메모 입력/지움 · 자가 체크(`kor-self`) · AI 첨삭 저장 시 `nextAt()`(단조 증가)으로 문항별 시각 기록. 입력 중 동기화가 와도 입력 중인 서술형·메모를 새 시각으로 유지. **포카 `awardedQuestions`/조각/history 는 변하지 않음(다시 풀기 중복 지급 없음)**.
  - `sync.js` 동기화 칩 위치는 CSS 변수 `--psync-in-app-bottom`(기본 36px · `english/vocab.css` `html.in-app` 82px) → 두 저장소 `sync.js` **바이트 동일**(`english` 커밋 `dcb1b46`).
  - 캐시 버스터: `study.js?v=20261221-resetsync` · `sync.js?v=20261221-resetsync` (`english` `sync.js`·`vocab.css` 동일). `sync-data`/`data/progress.json` 무수정(sha `46bfc2c37e89…` 유지).
  - 함께 점검: `listStars`(별표)는 기존 단어별 `{v,t}` tombstone LWW 유지(단위 테스트로 재확인), `vocab.activeSession` tombstone 유지 — `study-lab` 의 삭제·취소 가능한 값은 모두 tombstone 으로 처리됨.
- **테스트**: `qa/sync.test.js` **47/47 PASS** — 다시 풀기 science/korean(시즌1·2) · 서술형·채점 · 힌트/해설 숨기기 · 핵심 표시 ON→OFF→구 서버 ON pull · 메모 지움 · 구 서버 문서 강제 pull 통합 · **과학 30 + 국어 객관식 24 + 서술형 8 전 문항 코드 개별 tombstone 스윕** · `sync.js` 바이트 동일.
- **Playwright 360×800 `qa/qa_reset_360.py` 신규**(상태유지 GitHub API 스텁 · 실제 `sync-data` 무수정 · 로컬 **132/132 PASS** · 라이브 **132/132 PASS** · 커밋 `3ee6cd1` · Pages `built`):
  - 과학 SC101 다시 풀기 → 폴링·디바운스 PUT → 화면·로컬·원격 리셋 유지(되살아남 0회, MutationObserver 타임라인) → **구 서버 옛 정답·힌트·해설 강제 pull** → 여전히 미응답 → 새 답 재선택 → 로컬·원격 반영 · 포카 중복 지급 0.
  - **저장하던 도중 레이스**: `ProgressSync.pushNow()` 시작 직후 같은 틱에 SC102 다시 풀기 → 최종 리셋 유지 · 서버 리셋.
  - 국어 시즌1 KR101 다시 풀기 · KR104 서술형 `답안·채점 지우기` → **구 서버 옛 서술형 답안·AI 첨삭 강제 pull** → 빈 입력칸·채점 없음 유지 → 새 서술형 답안 입력·동기화. **자가 체크 2개(0.5점)→1개(0점) → 구 서버 옛 AI 첨삭(0.5) pull → 자가 0점 유지**. 시즌2 KR201·KR204 동일.
  - **핵심 표시 ON → 취소(OFF) → 구 서버 ON 응답 강제 pull → OFF 유지**(문단 1 ON 유지) → 다른 문단 1 취소·0 다시 켜기 `[0]` → 구 서버 `[0,1]` pull에도 `[0]` — 스텁 원격 반영.
  - 힌트 숨기기 · 메모 지움(빈 문자열) → 구 서버 옛 값 강제 pull → 지운 상태 유지.
  - **국어 8세트 32문항 전 문항 스윕**(객관식 24 `다시 풀기` + 서술형 8 `답안·채점 지우기` = KR104·108·112·116·204·208·212·216) → 구 서버 legacy 강제 pull → `choice`·`essays`·`grades` 전부 비음 유지 · 원격 정리.
  - **다른 기기**(legacy 로컬로 시작한 두 번째 컨텍스트) pull → 리셋·OFF 전파 · 문단 0 ON·1 OFF 화면 확인 · 콘솔/페이지 오류 0 · 가로 넘침 0.
  - 스크린샷: `downloads/study-lab-resetsync-qa/local-01…18*.png` · `downloads/study-lab-resetsync-qa/live-01…18*.png`(특히 `local-03-science-after-stale-pull-still-reset-360.png` · `local-10-korean-kr104-stale-pull-still-cleared-360.png` · `local-16-highlight-stale-on-pull-still-off-360.png` · `live-16-…` · `local-17b-korean-all32-reset-stale-pull-360.png`).
- **회귀**(로컬 360×800): `qa_study_360` 127/127 · `qa_imefix_360` 82/82 · `qa_selfcheck_360` 187/187 · `qa_modal_clear_360` 186/186 · `qa_hidewithkey_360` 346/346 · `qa_kr2_360` 203/203(스키마 단언에 타임스탬프 7필드 추가) · `qa_exchangeflicker_360` 60/60(캐시 버스터 갱신). `qa_englabel_360`·`qa_exchangestay_360` 도 `study.js` 새 버스터 문자열만 갱신.
- 라이브 `sync.js` 칩 위치 확인(StudySupport UA): study-lab `36px` · english `82px` · 두 사이트 `sync.js?v=20261221-resetsync` 바이트 동일.

### 🔒 어머님 투명 검증 공부 타이머 — 무입력 90초 컷 + 진짜 풀이 액션 필수 (2026-12-21)

- 요청: 사용자가 어머님께서 투명하게 신뢰할 수 있도록 공부 시간 타이머 검증을 강화 — 확정안 **`🔥 [추천] 무입력 90초 컷 + 진짜 풀이 액션 필수 + 부모님 화면에 '푼 개수' 동시 표시`**.
- **핵심 검증 로직 (`reward.js` · `study.js` · `english/vocab.js` 공통 코어 `createStrictTimerCore`)**:
  - 무입력 컷 `IDLE_CAP_MS = 90 * 1000` (기존 5분 → 90초). 화면이 보이고 무입력 90초 이내일 때 흐르는 시간은 **pending 버퍼에만** 모으고, 실제 풀이 액션 `noteStudyAction(kind, meta)` 이 있을 때만 `total_seconds`·`bucket_seconds` 로 확정 커밋한다. 단순 터치·스크롤(`markActive`·`last_active`)만으로는 **0초도 적립되지 않는다**.
  - 버퍼 상한: 기본(과학·국어 객관식·영어) **180초**, 국어 비문학 지문/서술형 화면(`#app.kor` → `isKoreanContext`) **240초**. 상한 초과 방치 시간과 `visibilitychange hidden`·`pagehide`·90초 유휴 만료 시 미확정 버퍼는 전량 폐기하고 `proof.discarded_seconds`·`discarded_events` 에 기록.
  - 실제 풀이 액션 훅(`study.js`): 과학 답 선택·힌트 열기·해설 열기 / 국어 답 선택·힌트·해설·서술형 실제 텍스트 변경(포커스만 X · 연속 타이핑은 15초에 1회 카운터 +1, 5초마다 버퍼만 커밋)·AI 첨삭 요청·자가체크 체크·핵심 표시 토글·메모 실제 텍스트 변경. `english/vocab.js`: 플래시카드 `flashGrade`·4지선다/빈칸 선택·빈칸/받아쓰기 제출(`finishAnswer`)·모의시험 응답(`examNext`) 채점 시 `vocab_actions` +1.
  - `study_lab_time_v1` 하위 호환 선택 필드 추가: `proof = { sci_actions, kor_actions, vocab_actions, discarded_seconds, discarded_events, last_action_at, idle_cap_s:90, version:2 }` — 기존 `total_seconds`·`bucket_seconds`·`reset_seq`·`spent_seq` 100% 보존, legacy 데이터(proof 없음)는 0 기본값으로 호환.
- **동기화 (`sync.js` — `study-lab`·`english` 바이트 동일)**: `normalizeProof`·`mergeTime` 에서 각 카운터 `Math.max` 병합, `localIsEmpty`·`timeTickOnly`·`dataNoTimeTicks` 에 proof 반영(액션·방치 기록 변경 = 중요 변경 → 1.5초 디바운스 PUT). `english/vocab.js` 의 `progresssync:applied` 에서 `TimeReward.reload()` 로 병합된 시간·proof 반영. `sync-data`/`data/progress.json` 은 테스트에서 건드리지 않음(모의 API 스텁).
- **UI 투명성**: 포카 바인더의 상영관 블록에 `.pt-proof` 요약 — `🔒 실제 인정 N분 · 푼 문항 X · 단어 채점 Y · 방치 차단 Z분` + `무입력 90초 컷 · 진짜 풀이 액션 필수 (검증 v2)`. `style.css` 추가.
- **부모님 화면 `/study/admin`**: 오라클 `study-gate/app.py` 백업(`app.py.bak-stricttimer-20261221-142456`) 후 **`⏱ 공부 시간 검증 (어머니 투명 확인)`** 카드 추가 — `sync-data` `data/progress.json` 의 `time.proof` 로 ① 총 인정 공부 시간·현재 저금통 시간 ② 규칙 배지(무입력 90초 컷·진짜 풀이 액션 필수) ③ 실제 풀이 증거(과학·국어 액션 수, 함보카 단어 채점 수) ④ 방치 차단 기록(X분 Y회) + 평균 페이스(인정 1시간당 액션 수) ⑤ **v2 적용 전 누적 기록을 정직하게 구분**(`poca.awardedQuestions`·과학/국어 저장 답안·`vocab.stats`). `PASSWORD_MIN = 4` 유지, RSA 영수증·상영관·HYP·PWA 라우트 무수정. `py_compile` OK · `systemctl restart study-gate` → active · `/study/admin` 200 · 기존 `reward_data.json` 원장·`data.json` sha·비밀번호 해시 무손상 확인. 최신 실제 sync-data 는 아직 v2 적용 전(`total 2시간 0분`·legacy 기준)으로 표시됨.
- **캐시 버스터**: `reward.js`·`study.js`·`sync.js`·`style.css` = `20261221-stricttimer` (`english` `vocab.js`·`sync.js` 동일).
- **단위 테스트**: `node qa/sync.test.js` **56/56 PASS** — ① 90초 방치 0초·폐기 ② 50초마다 단순 터치 5회 → 0초·폐기 ③ 60초 고민 후 과학·국어·함보카 액션 → 60초 확정·카운터 +1 ④ 500초 방치 후 상한 180/240초만 인정·초과 폐기 ⑤ 숨김 시 폐기·legacy 호환·`count:false` ⑥ english `VocabCore.StrictTimer` 동일 동작 ⑦ `mergeTime` proof `Math.max`·legacy·round-trip ⑧ `sync.js` 바이트 동일·배선·캐시 버스터.
- **Playwright 360×800 QA** (`qa/qa_stricttimer_360.py`, Playwright Clock 으로 시간 제어 · `api.github.com`·oracle 모의 스텁 · 실제 `sync-data` 무수정): 로컬 **87/87 PASS** · 라이브 **87/87 PASS** (커밋 `8279566`/`a323f7e`, Pages `built`). 90초 방치 확정 0·`discarded 90초` / 단순 터치 5회 확정 0·`discarded 70초`·pending 180초 상한 / 60초 고민 후 과학 답 선택 `+60초`·`sci_actions=1` / 국어 500초 방치 후 `delta=240초`·`discarded=260초` / 과학 500초 방치 후 `delta=180초`·`discarded=320초` / 숨김 시 `discarded=40초`·복귀 후 30초 고민→30초 확정 / 서술형 포커스만 0초·텍스트 입력 30초 확정·힌트 +20초 / 함보카 플래시카드 60초 확정·4지선다 180초 상한 / 스텁 PUT 에 proof 반영 / 바인더 요약 `🔒 실제 인정 11분 · 푼 문항 1 · 단어 채점 0 · 방치 차단 0초` / 콘솔·페이지 오류 0 · 가로 넘침 0. 스크린샷 `downloads/study-lab-stricttimer-qa/local-study-lab-binder-proof-360.png` · `local-study-lab-korean-cap240-after-answer-360.png` 등(`local-*`·`live-*`·`*-summary.json`).

### 🔗 해설(answer-plz) → 종합 학습실 문항 바로가기 (`geom/?q=G-04`) (2026-12-23)

- 요청(2026-12-23 23:22): "해설에서 바로 그 종합 학습실 문제 바로 이어질 수 있는 연결 링크 있으면 좋을 듯."
- **`geom/geom-omr.js`**: `normalizeCode(raw)` 추가(`G-04`·`g04`·`G4`·`g-4` → `G-04`, 모르는 코드는 `null`), `parseDeepLink` 가 `?q=`·`?code=`·`#G-04` 를 `{ code }` 로 읽는다(기존 `?card=c107`·`#c107`·`?filter=`·`?mode=` 그대로).
- **`geom/index.html`**: `focusCode(code, opts)` — 문항 도형 탭으로 전환 · 그 문항이 필터로 가려져 있으면 `전체 60` 으로 풀어 보여 줌 · `.figitem.is-target` 파란 테두리 강조 + 해당 카드 맨 위로 스크롤(`scroll-margin-top:64px`) · 카드 상단에 `📖 해설에서 넘어왔어요 · G-04` + `해설 보기 →`(`https://junhojay0102.github.io/answer-plz/?q=G-04`, 앱 안에서는 해설 탭으로 자동 전환) 안내. `hashchange` 로 `#G-04` 도 같은 동작. `geom-omr.js?v=20261223-q`.
- **`answer-plz`(별도 저장소)**: `wb1_solutions.json` 60문항 전부에 `studyUrl: https://junhojay0102.github.io/study-lab/geom/?q=G-xx` · `studyLabel: 📐 종합 학습실에서 도형 G-xx 보기` · `studyNote`, `sc_solutions.json` 30문항 전부에 `studyUrl: …/study-lab/?code=SCxxx`(종합 학습실 과학 탭 기존 `?code=` 딥링크), `kr_solutions.json` 16문항 전부에 `…/study-lab/?code=KRxxx`(서술형 4문항 KR104·108·112·116 은 기존 AI 첨삭 링크·문구 유지). 해설 화면 CTA 카드에 기존 `#btnStudy` 버튼(`target=_blank rel=noopener`)으로 표시된다.
- **QA**: `qa/qa_answer_geom_360.py` 로컬 **37/37 PASS** · 기존 회귀 `qa_omr_geom_360.py` 107/107 · `qa_geom_360.py` 74/74. 스크린샷 `downloads/answer-study-link-qa/local-geom-g04.png` · `local-geom-g07-hash.png` · `local-answer-g04-studybtn.png` · `local-answer-sc101-studybtn.png` (라이브 검증은 `live-*`).


### 🃏 포카 조각 팝업 문구 모순 수정 — 미완성(1/4~3/4)에 여분 중복 안내 제거 (2026-12-26)

- 증상: `poca.js` `awardHTML()` 의 미완성 분기가 `다음 조각까지 N개 · 완성 카드에서 여분 중복 조각 +1! 4개 모으면 스페셜 업그레이드 or 교환` 으로 여분 중복 안내를 붙여, `3/4`(미완성) 새 조각 팝업인데 `완성 카드에서 여분 중복 조각 +1!` 문구가 함께 떴다(함보카 `vocab.js` 와 같은 문구).
- 수정: 미완성 → `다음 조각까지 N개 · 4조각 모으면 포카 1장 완성!` · 완성 → `완성 카드로 도감 등록! 이 카드 조각이 더 나오면 여분 중복 +1 · 4개 모으면 스페셜 업그레이드 or 교환`(완성 시 dup 은 지급되지 않음) · 여분 중복 → dupHint(1~3개 / 4개 이상 / 이미 스페셜인 카드 구분) 하나로 통일해 sub·banner 에 사용.
- `style.css` 의 2×2 타일(`.poca-art`, 7/11 = 0.636 · 50% 절대 배치)은 이상 없어 무수정.
- 캐시 버스터 `index.html` `poca.js?v=20261226-pocafix`. 검증: `work/pocafix-qa/qa.py` (`Poca.showAward` 5케이스 — 1/4·3/4·4/4 완성·여분 중복 +1/4개) 로컬·라이브 PASS.


### 🃏 포카 시즌 3·4 (STAR 2019 · LULLABY) — 4시즌 20장 · 시청권 최대 4장 (2027-01-02)

- 사용자 승인: 미리보기 10장 `"오 너므 좋다 배포 ㄱㄱㄱ"` · 룰렛 확장 `"어 같이 확정해줘"` · 시청권 상한 **`B. 20장 · 시청권 최대 4장 (5장 = 1장 유지)`** 확정(2027-01-02).
- 이미지 10장: `downloads/poca_s3_s4/s3_*.webp`·`s4_*.webp` → `images/poca/s3-*.webp`·`s4-*.webp` (509×800 WEBP q86 · manifest 바이트 일치 · 시즌 3 `STAR 2019` CROWN 그린 ver. 5장 · 시즌 4 `LULLABY` TEMPTATION Lullaby 4장 + 연준 NO LABELS 새깅룩).
- **`poca.js`**: `SEASONS` 4시즌(`s3 STAR 2019` · `s4 LULLABY`) · `cardOf` `seasonById` 일반화 · `pickSeason`/`seasonProb` = **미완성 weight 10(1.0) · 완성 weight 3(0.3)** → 누적 가중치 경계 `floor(cum*100/total)` 정수 눈금(오라클 `hyp_score_sync.py` 와 동일 계산 · 전부 미완성·전부 완성이면 25%씩 · 3미완성 1완성 = 30/30/30/10) · 탭 `전체 (20)` + 시즌 1~4 각 `(5)` · 탭 클릭 `seasonById(s)` · kicker `시즌 1 ~ 시즌 4` · 규칙 문구 · history 시즌 칩 · 업그레이드 flash 시즌 일반화 · `seasonBias` 제거(`seasonWeights`·`seasonProb` 노출).
- **`style.css`**: `.poca-season-chip.s3`(민트-그린) · `.s4`(딥퍼플-핑크) · 탭 2열(`전체` full-width + 시즌 2×2).
- **`sync.js`**(english 바이트 동일): `POCA_CARD_IDS` **20장**(s3_* · s4_* 10개 추가) — 기존 시즌 1·2 완성 10장 · dup · dupSeq · special · awardedQuestions · history 100% 보존, 새 카드는 0에서 병합(실제 `sync-data` 스냅샷 병합 시뮬로 확인).
- **`reward.js`**: `CARDS_TOTAL 10 → 20` (5장 = 시청권 1장 유지 · 최대 4장). 캐시 버스터 `poca.js`·`reward.js`·`style.css`·`sync.js`·`geom` = `20270102-poca34`.
- **오라클**(백업 `app.py.bak-20270102-poca4` · `hyp_score_sync.py.bak-20270102-poca4` · `tests/test_hyp_score_sync.py.bak-20270102-poca4` · `reward_data.json.bak-20270102-poca4`): `hyp_score_sync.py` 4시즌 20장 ID · `season_weights`/`season_bounds`/`season_probs`/`draw_piece` 20장 추첨 · `__version__ 2027.01.02.1` / `app.py` `REWARD_CARDS_TOTAL 10 → 20`(`REWARD_MAX_TICKETS = 4`) · `public_reward_state.max_tickets` 추가 · 최대 20장→4장 문구 동적화 · claim 409 `%d/%d장` → `study-gate` 재시작 `active` · `/study/health` 200(`ledger seq 36 · verified true · tickets_balance 1`) · `/study/reward/` 200(`cards_total 20 · max_tickets 4 · completed_cards 10 · tickets_balance 1`) · `/cdb/` 200 · `/afk/state` 403(기존 PIN 보호) · **`reward_data.json` 보상 데이터 무변경**(completed_cards 10 · redemption_seq 1 · ledger seq 36 · hyp_awards 4건 claim 동일 · 정기 `github-check` 타임스탬프만 갱신).
- **검증**: `qa/test_poca_v2_logic.py` **141/141 PASS** · `qa/sync.test.js` 포카 20장 병합 테스트 추가 · 오라클 단위 + 패치 통합 테스트 **11/11 OK** · Playwright 360×800 `qa/qa_poca_s34_360.py` 로컬 **62/62** · 라이브 **62/62 PASS**(study-lab `4a47fdc` · english `59811a4` · Pages `built` · 콘솔 오류 0 · 가로 넘침 0 · 포카 이미지 20장 HTTP 200/디코드 · 새 10장 509×800 · 전체 (20)·시즌 3·4 탭 전환 · HYP 룰렛 20칸(18°) → s3_yeonjun 결과 `S3 · 시즌 3 · STAR 2019` · 시청권 20장 완성 → 4장).
- 스크린샷: `downloads/poca-s3-s4-deploy-qa/` (`01_studylab_binder_all_20.png` · `02_studylab_binder_s3_tab.png` · `03_studylab_binder_s4_tab.png` · `06_english_hyp_roulette_20.png` · `07_english_hyp_result_s3.png`).
- 바로 가기: https://junhojay0102.github.io/study-lab/ · https://junhojay0102.github.io/english/vocab.html · http://151.145.74.100:5000/study/reward/
