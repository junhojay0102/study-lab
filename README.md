# 🧪 study-lab · 국어·과학 학습실 (계단식 레테 + 개념·연습 공부)

모바일 퍼스트(360px 기준) 단일 페이지 웹앱. 홈 상단 탭으로 두 모드를 오간다.

- **📝 레벨테스트** — 쉬운 문항에서 어려운 문항으로 한 칸씩 올라가며 **어디서부터 빈틈이 생기는지**를 정밀 진단하는 계단식 진단 테스트(과학 15문항 + 국어 14문항).
- **📖 개념·연습 공부** — 휴대폰에서 개념 카드를 보고 바로 푸는 공부 모드(과학 중1 개념 1회독 6단원 30문항 + 국어 탈내신 교양 비문학 4세트 16문항).

- 배포: **https://junhojay0102.github.io/study-lab/**
- 저장소: https://github.com/junhojay0102/study-lab
- 빌드 도구 없음 — 정적 HTML/CSS/JS. `main`과 `gh-pages` 브랜치가 같은 커밋, GitHub Pages는 `gh-pages` 루트에서 배포.

## 문항 구성

### 🔬 과학 계단식 레테 — 15문항 (5단계 × 3문항)

| 단계 | 범위 | 문항 |
|---|---|---|
| 1단계 | 초6 기본 — 일상 과학 원리·기초 개념 | S1 용해와 용액 · S2 빛의 굴절(SVG 도식) · S3 생물 분류 |
| 2단계 | 중1 — 상태 변화·힘의 평형·식물/광합성 | S4 물질의 상태 변화 · S5 힘의 평형(작용·반작용) · S6 식물과 광합성 |
| 3단계 | 중2 — 전기·원소/이온·소화/순환 | S7 전기 회로와 옴의 법칙(SVG 회로도) · S8 원소·이온·화합물 · S9 소화와 순환 |
| 4단계 | 중3 — 운동/에너지·질량 보존·유전 | S10 운동과 에너지(역학적 에너지 보존) · S11 화학 반응과 질량 보존 · S12 유전 기초(멘델) |
| 5단계 | 중등 심화 / 통합과학 맛보기 | S13 속력-시간 그래프 해석(SVG 그래프) · S14 표 해석과 질량비(표) · S15 생태계의 에너지 흐름 |

### 📖 국어 계단식 레테 — 14문항 (4단계)

| 단계 | 범위 | 문항 |
|---|---|---|
| 1단계 | 초6~중1 — 어휘·문맥·문장 호응 | K1 핵심 어휘 · K2 문맥 파악 · K3 문장 호응 |
| 2단계 | 중등 필수 문법 | K4 품사 · K5 문장 성분 · K6 음운 변동 |
| 3단계 | 문학 감상 | K7 시의 표현법 · K8 화자와 태도 · K9 소설의 시점·심경 |
| 4단계 | 중3~고1 비문학 독해 + 서술형 | K10 중심 화제 · K11 세부 내용 일치 · K12 관점 적용(객관식 3) + **K13·K14 서술형 근거 쓰기 2문항** (공통 지문 「기억은 저장된 영상이 아니다」) |

## 📖 개념·연습 공부 모드 (`study.js`)

### 🔬 과학 · 중1 개념 1회독 — 6단원 · 30문항 (`SC101`~`SC130`)

단원마다 상단 **핵심 개념 카드**(요약 + 인라인 SVG 도식 + 헷갈리기 쉬운 포인트 1줄) → 아래 **확인 퀴즈 5문항**(4지선다 · 선택 즉시 채점 · 1단계 힌트 먼저 보기/전체 해설 토글 · 다시 풀기 · **AI에게 더 물어보기** — C15 공유 Gemini 키).

| 단원 | 코드 | 내용 |
|---|---|---|
| 1. 생물의 다양성 | `SC101`~`SC105` | 척추 vs 무척추동물(고래·박쥐·개구리 vs 지렁이), 5계 분류, 종의 개념 |
| 2. 물질의 상태 변화 | `SC106`~`SC110` | 고·액·기 입자 배열, 융해·기화(열 흡수) vs 응고·액화(열 방출), 물이 얼 때 부피 증가 |
| 3. 기체의 성질 | `SC111`~`SC115` | 기체 압력, 보일의 법칙(압력↔부피), 샤를의 법칙(온도↔부피) |
| 4. 여러 가지 힘 | `SC116`~`SC120` | 중력(무게 vs 질량), 탄성력, 마찰력, 부력, 합력·평형 |
| 5. 빛과 파동 | `SC121`~`SC125` | 빛의 반사·굴절, 볼록·오목 거울/렌즈, 파동과 소리의 3요소 |
| 6. 지권의 변화 & 광합성 기초 | `SC126`~`SC130` | 지각·맨틀·외핵·내핵, 화성암·퇴적암·변성암, 대륙 이동설·판 구조론, 광합성 |

### 📖 국어 · 탈내신 교양 비문학 & 서술형 — 4세트 · 16문항 (`KR101`~`KR116`)

세트마다 **지문**(문단 번호 · 핵심어 `<mark>` · 문단 탭 하이라이트 · 문단별 ✏️ 메모 · 접기/펼치기) → **객관식 3문항**(명제 O/X 판단·선지 근거 따지기, 즉시 채점, 1단계 힌트 먼저/해설 토글) → **서술형 1문항**(Gemini AI 첨삭 — 지문 속 구체적 근거·사례를 들었는지 채점, 키가 없거나 오류면 모범 답안·채점 기준 자가 체크로 폴백).

| 세트 | 코드 | 지문 |
|---|---|---|
| 1. 인문·철학 | `KR101`~`KR104` | 존 롤스 — 무지의 베일과 정의의 원칙 |
| 2. 과학사·과학철학 | `KR105`~`KR108` | 토마스 쿤 — 정상과학과 패러다임 전환 |
| 3. 경제·행동경제학 | `KR109`~`KR112` | 대니얼 카너먼 — 시스템 1·2와 인지 편향 |
| 4. 예술·미학 | `KR113`~`KR116` | 발터 벤야민 — 기술복제시대의 예술과 아우라 |

### 공부 모드 데이터 모듈 (학습지 PDF·answer-plz·OMR 연동용)

- `study-science.js` → `window.SCIENCE_STUDY` (`units[].concept`, `units[].questions[]`, 평탄화 `questions[]`) · `study-science.json`
- `study-korean.js` → `window.KOREAN_STUDY` (`sets[].passage.paragraphs[]`, `sets[].questions[]`, 평탄화 `questions[]`) · `study-korean.json`

```
// 문항 공통 필드 (객관식)
{ code:"SC101", unitNo:1, unitTitle:"생물의 다양성", topic, type:"choice", stem, options:[4], answer:<0-based>, hint, explanation }
// 국어 객관식은 box(〈보기〉 HTML) 추가, 서술형은 아래 필드
{ code:"KR104", setNo:1, setTitle, topic, type:"essay", stem, hint, criteria:[3], keywords:[...], modelAnswer }
```

- JSON은 JS 모듈에서 생성한 읽기 전용 사본이다(`study-science.js`·`study-korean.js`를 고친 뒤 다시 추출).
- **딥링크**: `?mode=study`(공부 탭으로 시작) · `?study=science|korean` · `?code=SC106` · `?code=KR113` · `#SC106`(해당 단원/세트를 열고 문항으로 스크롤+강조).
- 진행 상황(답·힌트·메모·첨삭 결과)은 `localStorage` 키 `study_lab_study_science_v1` / `study_lab_study_korean_v1`에 자동 저장된다.

## 기능

- **홈**: 상단 2탭 `📝 레벨테스트` / `📖 개념·연습 공부`. 레벨테스트 탭은 `🔬 과학 레테` / `📖 국어 레테` 카드 선택, 최근 결과(브라우저 localStorage), AI 채점 키 패널. 공부 탭은 과학·국어 공부 카드와 진행률(푼 문항/맞힌 문항) 표시.
- **풀이 화면**: 진행률 바 + 단계 사다리(5·4칸), 단계 배지(`3단계 · 중2`), 주제 칩, 지문(`<details>` 접기/펼치기 — 4단계 첫 문항과 서술형은 기본 펼침), 인라인 SVG 도식·그래프, 자료 표, 선지 선택 또는 서술형 입력, 이전/다음 이동, 문항 목록(그리드) 모달, 나가기 확인.
- **채점**: 객관식 즉시 자동 채점. 서술형 2문항은
  - Gemini 키가 있으면 **AI 첨삭** (채점 기준별 충족 여부·근거 + 2~3문장 피드백),
  - 키가 없거나 API 오류면 **모범 답안 + 핵심 키워드 + 채점 기준 자가 체크**(3개=1점, 2개=0.5점)로 폴백.
- **결과 화면**
  - 총점(서술형 0.5점 단위) + 도달 단계 배지
  - **단계별 정답률 막대그래프**(단계별 점수·%)
  - **한눈에 보는 약점 진단** — 도달 단계·빈틈 단계 안내, 만점/아슬아슬 통과 단계, 다시 볼 개념, 국어는 문법↔비문학·서술형 균형 진단
  - 서술형 카드(AI 첨삭 또는 자가 체크 체크박스, 모범 답안·키워드 접기)
  - 전 문항 해설 펼치기(내 답·정답·해설)
  - **[📋 진단 결과 복사]** — 채팅에 붙여넣어 닝닝이에게 바로 보낼 수 있는 텍스트(총점·단계별·진단·문항별·틀린 문항·서술형 답안/점수/모범 답안), 복사될 텍스트 미리 보기, 다시 풀기
  - 최근 결과는 localStorage에 저장(`study_lab_last_science`, `study_lab_last_korean`) → 홈에서 다시 보기
- **다크 모드** 자동 (`prefers-color-scheme`).
- **모든 데이터는 브라우저(localStorage)에만 저장** — 서버 없음.

## Gemini 키 — `c15-printer` 와 호환

국어 서술형 AI 채점은 `c15-printer`와 **같은 키 저장소와 같은 암호 백업 형식**을 써.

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
| `index.html` | 앱 껍데기 — 스크립트 9개(keys → 레테 문항 → 공부 데이터 → gemini → app → study) |
| `style.css` | 모바일 퍼스트 스타일(360px 기준, 라이트/다크) + 공부 모드 스타일 |
| `app.js` | 홈(2탭)·레테 풀이·결과 렌더링, 채점, 진단 로직, 복사 텍스트, 모달/토스트, `window.StudyLab` 노출 |
| `study.js` | 개념·연습 공부 모드(과학 단원/국어 세트, 즉시 채점, 힌트/해설, 문단 메모·하이라이트, AI 질문 모달, 서술형 AI 첨삭·자가 체크) |
| `questions-science.js` | 레테 과학 15문항 + 인라인 SVG(굴절 도식, 회로도, 속력-시간 그래프) + 표 |
| `questions-korean.js` | 레테 국어 14문항 + 비문학 지문 P1 + 서술형 2문항(모범 답안·채점 기준 3·키워드) |
| `study-science.js` / `study-science.json` | 공부 모드 과학 6단원 개념 카드(SVG 6종) + 확인 퀴즈 30문항(`SC101`~`SC130`) |
| `study-korean.js` / `study-korean.json` | 공부 모드 국어 지문 4편 + 객관식 12 + 서술형 4문항(`KR101`~`KR116`) |
| `gemini.js` | 서술형 채점·`AI에게 더 물어보기` REST 호출, JSON 파싱, 모델 폴백, 오류 메시지 |
| `keys.js` | `C15Keys` — 암호 백업(`keys.enc.json`) 형식 호환 |
| `keys.enc.json` | c15-printer와 공유하는 암호화 키 백업 |
| `.nojekyll` | GitHub Pages Jekyll 비활성 |

### 문항 추가·수정

`questions-science.js` / `questions-korean.js`의 `questions` 배열을 고치면 돼.

- 객관식: `{ id, level, topic, type:"choice", stem, options:[...], answer:<0-based>, explanation, diagram?, table?, box?, passageId? }`
- 서술형: `{ id, level, topic, type:"essay", passageId, stem, criteria:[3개], keywords:[...], modelAnswer, explanation }`
- `stem`·`box`·`diagram`·`table`·지문은 저작 HTML(신뢰), 선택지·해설은 텍스트로 렌더링.

`stem`은 `\n` 줄바꿈을 지원(`white-space: pre-line`), `<u>` 밑줄 강조 가능.

- 채점: 객관식 정답 1점, 서술형 상=1점·중=0.5점·하=0점 → 총점 = 문항 수.
- 과학 도달: 단계별 2/3 이상을 연속으로 통과한 마지막 단계. 국어 도달: 1~3단계 2/3 이상, 4단계 3/5 이상을 연속 통과한 마지막 단계.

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

- `qa/qa_360.py` — 레테 모드 회귀 QA(69개 항목): 홈 → 과학 15문항 → 결과·복사 → 국어 14문항 → 서술형 자가 체크 → 결과·복사 → 최근 결과 복원, 키 패널(저장소 keys.enc.json 감지·복호화 왕복), 문항 목록/나가기 모달, 다크 모드, 잘못된 Gemini 키의 AI 오류·자가 체크 폴백.
- `qa/qa_study_360.py` — 공부 모드 QA(88개 항목): 홈 2탭 → 과학 6단원(개념 카드·SVG·확인 5문항·힌트 게이팅·즉시 채점·다시 풀기·AI 질문 모달) → 국어 4세트(문단 번호·핵심어·하이라이트·메모·명제 O/X·서술형 자가 체크·모의 Gemini 응답으로 AI 첨삭/AI 질문 검증) → 새로고침 유지 → 딥링크(?study=&code=) → 360px 가로 넘침 0건.

```bash
python3 qa/qa_360.py
QA_OUT=downloads/study-lab-qa python3 qa/qa_study_360.py   # QA_OUT·CHROME_PATH 로 경로 지정 가능
```
