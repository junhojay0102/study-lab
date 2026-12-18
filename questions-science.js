/*! study-lab · 🔬 과학 계단식 레벨테스트 (15문항 · 5단계 × 3문항)
 *  정답(answer)은 options 배열의 0부터 세는 인덱스.
 *  diagram / table 은 신뢰된 저작 HTML(인라인 SVG·표)이며 그대로 화면에 넣는다.
 */
(function (root) {
  "use strict";

  /* ── SVG 도식: 물 → 공기 굴절 (S2) ── */
  const SVG_REFRACTION = `
<svg viewBox="0 0 320 200" role="img" aria-label="물속 물체에서 나온 빛이 물과 공기의 경계에서 꺾여 나가는 굴절 도식">
  <defs>
    <marker id="arrS2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="var(--sci)"/>
    </marker>
  </defs>
  <rect x="10" y="100" width="300" height="90" rx="8" fill="var(--sci-soft)"/>
  <line x1="10" y1="100" x2="310" y2="100" stroke="currentColor" stroke-width="2"/>
  <text x="22" y="90" font-size="13" fill="var(--muted)">공기</text>
  <text x="22" y="122" font-size="13" fill="var(--muted)">물</text>
  <line x1="175" y1="25" x2="175" y2="180" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 5"/>
  <text x="183" y="38" font-size="12" fill="var(--muted)">법선</text>
  <circle cx="115" cy="160" r="5" fill="currentColor"/>
  <text x="58" y="186" font-size="12" fill="var(--muted)">물속 물체</text>
  <line x1="115" y1="160" x2="175" y2="100" stroke="var(--sci)" stroke-width="3"/>
  <line x1="175" y1="100" x2="270" y2="47" stroke="var(--sci)" stroke-width="3" marker-end="url(#arrS2)"/>
  <circle cx="175" cy="100" r="4" fill="var(--sci)"/>
  <text x="252" y="34" font-size="12" fill="var(--muted)">눈으로</text>
</svg>`;

  /* ── SVG 도식: 전기 회로 (S7) ── */
  const SVG_CIRCUIT = `
<svg viewBox="0 0 320 200" role="img" aria-label="전원과 6옴 저항, 전류계 2암페어가 한 고리로 연결된 회로 도식">
  <path d="M80 42 H130" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M130 42 l8 -12 l11 24 l11 -24 l11 24 l11 -24 l11 24 l11 -24 l8 12" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round"/>
  <path d="M212 42 H270 V152 H188" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M156 152 H80" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M80 152 V126" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M80 108 V42" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
  <!-- 전원(전지) -->
  <line x1="64" y1="108" x2="96" y2="108" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  <line x1="72" y1="126" x2="88" y2="126" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
  <text x="8" y="121" font-size="13" font-weight="700" fill="var(--sci)">V = ?</text>
  <!-- 저항 -->
  <text x="171" y="22" font-size="14" font-weight="700" text-anchor="middle" fill="currentColor">6 Ω</text>
  <!-- 전류계 -->
  <circle cx="172" cy="152" r="16" fill="var(--paper)" stroke="currentColor" stroke-width="3"/>
  <text x="172" y="157.5" font-size="15" font-weight="700" text-anchor="middle" fill="currentColor">A</text>
  <text x="172" y="188" font-size="13" font-weight="700" text-anchor="middle" fill="var(--sci)">2 A</text>
</svg>`;

  /* ── SVG 그래프: 속력-시간 (S13) ── */
  const SVG_SPEED_GRAPH = (function () {
    const L = 48, B = 186, PX = 40, PY = 32;
    const X = (t) => L + t * PX;
    const Y = (v) => B - v * PY;
    let grid = "";
    for (let v = 1; v <= 5; v++) {
      grid += `<line x1="${L}" y1="${Y(v)}" x2="304" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/>`;
      grid += `<text x="${L - 7}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--muted)">${v}</text>`;
    }
    for (let t = 1; t <= 6; t++) {
      grid += `<line x1="${X(t)}" y1="16" x2="${X(t)}" y2="${B}" stroke="var(--line)" stroke-width="1"/>`;
      grid += `<text x="${X(t)}" y="${B + 17}" font-size="11" text-anchor="middle" fill="var(--muted)">${t}</text>`;
    }
    grid += `<text x="${L - 7}" y="${B + 17}" font-size="11" text-anchor="end" fill="var(--muted)">0</text>`;
    return `
<svg viewBox="0 0 320 230" role="img" aria-label="0초에서 2초까지 속력이 0에서 4미터 매 초로 증가하고, 2초에서 4초까지 4미터 매 초로 일정하다가, 4초에서 6초까지 0으로 감소하는 속력-시간 그래프">
  ${grid}
  <line x1="${L}" y1="${B}" x2="304" y2="${B}" stroke="currentColor" stroke-width="2"/>
  <line x1="${L}" y1="${B}" x2="${L}" y2="14" stroke="currentColor" stroke-width="2"/>
  <line x1="${X(2)}" y1="${B}" x2="${X(2)}" y2="${Y(4)}" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="4 4"/>
  <line x1="${X(4)}" y1="${B}" x2="${X(4)}" y2="${Y(4)}" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="4 4"/>
  <line x1="${L}" y1="${Y(4)}" x2="${X(4)}" y2="${Y(4)}" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="4 4"/>
  <polyline points="${X(0)},${Y(0)} ${X(2)},${Y(4)} ${X(4)},${Y(4)} ${X(6)},${Y(0)}" fill="none" stroke="var(--sci)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="${X(2)}" cy="${Y(4)}" r="4" fill="var(--sci)"/>
  <circle cx="${X(4)}" cy="${Y(4)}" r="4" fill="var(--sci)"/>
  <circle cx="${X(6)}" cy="${Y(0)}" r="4" fill="var(--sci)"/>
  <text x="302" y="224" font-size="11.5" text-anchor="end" fill="var(--muted)">시간(초)</text>
  <text x="54" y="14" font-size="11.5" fill="var(--muted)">속력(m/s)</text>
</svg>`;
  })();

  /* ── 표: 질량비 (S14) ── */
  const TABLE_MASS = `
<table class="data-table" aria-label="X와 Y가 반응해 Z가 만들어질 때의 질량 표">
  <thead>
    <tr><th>실험</th><th>반응한 X (g)</th><th>반응한 Y (g)</th><th>생성된 Z (g)</th></tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>3</td><td>5</td><td>8</td></tr>
    <tr><td>2</td><td>9</td><td>ⓐ</td><td>24</td></tr>
    <tr><td>3</td><td>6</td><td>10</td><td>ⓑ</td></tr>
  </tbody>
</table>`;

  root.SCIENCE_TEST = {
    id: "science",
    emoji: "🔬",
    title: "과학 계단식 레테",
    shortTitle: "과학",
    subtitle: "15문항 · 5단계 × 3문항",
    intro: "초6 기본 → 중1 → 중2 → 중3 → 중등 심화·통합과학 맛보기",
    levels: [
      { level: 1, name: "초6 기본", badge: "1단계 · 초6 기본", barSub: "초6 기본", tip: "용해·용액, 빛의 굴절, 생물 분류" },
      { level: 2, name: "중1", badge: "2단계 · 중1", barSub: "중1", tip: "물질의 상태 변화, 힘의 평형, 식물과 광합성" },
      { level: 3, name: "중2", badge: "3단계 · 중2", barSub: "중2", tip: "전기 회로(옴의 법칙), 이온과 화합물, 소화와 순환" },
      { level: 4, name: "중3", badge: "4단계 · 중3", barSub: "중3", tip: "운동과 에너지, 화학 반응식과 질량 보존, 유전 기초" },
      { level: 5, name: "심화", badge: "5단계 · 중등 심화", barSub: "심화·통합과학", tip: "표·그래프 자료 해석, 비례 계산, 통합과학 연결" }
    ],
    questions: [
      /* ───────── 1단계 · 초6 기본 ───────── */
      {
        id: "S1", level: 1, topic: "용해와 용액", type: "choice",
        stem: "다음 중 설탕이 물에 녹는 현상에 대한 설명으로 옳은 것은?",
        options: [
          "설탕이 녹으면 질량이 없어져 사라진다.",
          "설탕 입자가 물 입자 사이사이에 골고루 퍼진다.",
          "물의 온도가 낮을수록 설탕이 더 빨리 녹는다.",
          "설탕을 아무리 많이 넣어도 끝없이 녹는다."
        ],
        answer: 1,
        explanation: "용해는 용질(설탕) 입자가 용매(물) 입자 사이에 골고루 퍼지는 현상이야. 녹아도 설탕의 질량은 그대로 남아 있어(용액의 질량 = 물 + 설탕). 온도가 높을수록 물 입자의 운동이 활발해져 더 빨리 녹고, 일정량 이상 넣으면 더 녹지 않고 가라앉아(포화 용액)."
      },
      {
        id: "S2", level: 1, topic: "빛의 굴절", type: "choice",
        diagram: SVG_REFRACTION,
        stem: "물속에 담긴 빨대가 꺾여 보이거나, 물속 동전이 실제보다 올라와 보이는 까닭으로 가장 알맞은 것은?",
        options: [
          "물속에서 나온 빛이 물과 공기의 경계에서 꺾여 진행하기 때문이다.",
          "물속에서 나온 빛이 모두 물에 흡수되기 때문이다.",
          "빛이 물속에서 공기보다 더 빠르게 진행하기 때문이다.",
          "빛이 물 표면에서 거울처럼 반사되어 되돌아오기 때문이다."
        ],
        answer: 0,
        explanation: "빛이 물에서 공기로 나갈 때(또는 공기에서 물로 들어갈 때) 진행 속도가 달라져 경계면에서 꺾이는 현상을 굴절이라고 해. 그림처럼 물속 물체에서 나온 빛이 물→공기로 나오며 꺾이는데, 우리 눈은 빛이 곧게 왔다고 생각해 물체가 실제보다 얕게(올라와) 보여. 물속에서 빛은 공기보다 느리게 진행한단다."
      },
      {
        id: "S3", level: 1, topic: "생물 분류", type: "choice",
        stem: "다음 동물 중 분류 기준이 나머지 셋과 다른 하나는?",
        options: ["고래", "박쥐", "개구리", "지렁이"],
        answer: 3,
        explanation: "동물을 등뼈(척추)가 있는지에 따라 나누면 척추동물과 무척추동물로 나뉘어. 고래와 박쥐는 포유류(새끼를 낳고 젖을 먹임), 개구리는 양서류이므로 모두 등뼈가 있는 척추동물이야. 지렁이는 등뼈가 없는 환형동물(무척추동물)이라 기준이 달라."
      },

      /* ───────── 2단계 · 중1 ───────── */
      {
        id: "S4", level: 2, topic: "물질의 상태 변화", type: "choice",
        stem: "다음 중 물질의 상태 변화에 대한 설명으로 옳은 것은?",
        options: [
          "얼음이 녹을 때 열을 흡수한다.",
          "물이 수증기로 변할 때 열을 방출한다.",
          "물이 얼면 부피가 작아진다.",
          "수증기가 물로 변할 때 입자 사이 거리는 그대로다."
        ],
        answer: 0,
        explanation: "고체→액체→기체로 갈수록 입자 사이 거리가 멀어지고, 이 방향의 상태 변화(융해·기화)는 열을 흡수해. 반대로 기체→액체→고체(액화·응고)는 열을 방출해. 물이 얼면 부피가 커져 얼음이 물 위에 뜨고, 수증기가 물이 되면 입자 사이 거리가 매우 가까워져."
      },
      {
        id: "S5", level: 2, topic: "힘의 평형", type: "choice",
        stem: "책상 위에 놓인 무게 20 N짜리 상자에 책상이 위쪽으로 20 N의 힘을 준다. 이 상자에 작용하는 힘에 대한 설명으로 옳은 것은?",
        options: [
          "상자에 작용하는 두 힘은 방향이 같아 합력이 40 N이다.",
          "상자에 작용하는 힘의 합력은 0 N이다.",
          "책상이 상자에 준 힘의 반작용은 상자에 작용하는 중력이다.",
          "상자는 힘의 평형 상태가 아니어서 정지해 있을 수 없다."
        ],
        answer: 1,
        explanation: "상자에는 아래로 중력 20 N, 위로 책상이 주는 수직항력 20 N이 작용해. 크기가 같고 방향이 반대이며 한 직선 위에 있으므로 합력은 0 N, 힘의 평형을 이루어 정지 상태를 유지해. 중력의 반작용은 상자가 지구를 끌어당기는 힘이고, 수직항력의 반작용은 상자가 책상을 누르는 힘이야."
      },
      {
        id: "S6", level: 2, topic: "식물과 광합성", type: "choice",
        stem: "햇빛을 쬔 식물의 잎에서 일어나는 광합성에 대한 설명으로 옳은 것은?",
        options: [
          "엽록체에서 빛에너지를 이용해 양분(포도당)을 만든다.",
          "광합성 결과 이산화 탄소를 방출한다.",
          "광합성에는 물이 전혀 필요 없다.",
          "광합성은 밤에만 활발하게 일어난다."
        ],
        answer: 0,
        explanation: "광합성은 잎의 엽록체에서 빛에너지를 이용해 물과 이산화 탄소로 포도당(양분)을 만들고 산소를 방출하는 과정이야. 빛이 있을 때(주로 낮) 활발하게 일어나고, 밤에는 광합성을 하지 못해 호흡만 일어나."
      },

      /* ───────── 3단계 · 중2 ───────── */
      {
        id: "S7", level: 3, topic: "전기 회로와 옴의 법칙", type: "choice",
        diagram: SVG_CIRCUIT,
        stem: "그림과 같은 회로에서 6 Ω 저항에 2 A의 전류가 흐른다. 전원의 전압은?",
        options: ["3 V", "8 V", "12 V", "16 V"],
        answer: 2,
        explanation: "옴의 법칙 V = I × R을 쓰면 전압 = 2 A × 6 Ω = 12 V야. 전압(V)은 전류를 흐르게 하는 압력, 저항(Ω)은 전류의 흐름을 방해하는 정도라서 전류의 세기(A) = 전압 ÷ 저항이 된단다."
      },
      {
        id: "S8", level: 3, topic: "원소·이온·화합물", type: "choice",
        stem: "다음 중 이온과 화합물에 대한 설명으로 옳은 것은?",
        options: [
          "원자가 전자를 잃으면 음이온이 된다.",
          "Na⁺은 나트륨 원자가 전자 1개를 잃고 만들어진다.",
          "염화 나트륨(NaCl)은 분자 하나하나가 모여 이루어져 있다.",
          "Cl⁻은 염소 원자가 전자 1개를 얻고 양이온이 된 것이다."
        ],
        answer: 1,
        explanation: "원자가 전자를 잃으면 (+)전하를 띤 양이온, 얻으면 (−)전하를 띤 음이온이 돼. 나트륨(Na) 원자는 전자 1개를 잃어 Na⁺이 되고, 염소(Cl) 원자는 전자 1개를 얻어 Cl⁻(음이온)이 되지. NaCl은 Na⁺와 Cl⁻이 정전기적 인력으로 끌어당겨 규칙적으로 배열된 이온 화합물이라 분자로 이루어져 있지 않아."
      },
      {
        id: "S9", level: 3, topic: "소화와 순환", type: "choice",
        stem: "사람의 소화와 순환에 대한 설명으로 옳은 것은?",
        options: [
          "녹말은 입에서 침의 아밀라아제에 의해 엿당으로 분해되기 시작한다.",
          "단백질은 주로 침에서 아미노산으로 분해된다.",
          "쓸개에서 지방을 분해하는 소화 효소가 나와 지방을 분해한다.",
          "포도당은 대장에서 흡수된다."
        ],
        answer: 0,
        explanation: "녹말은 입에서 침에 든 아밀라아제에 의해 엿당으로 분해되기 시작해. 단백질은 위에서 펩신, 작은창자에서 트립신 등에 의해 아미노산까지 분해되고, 쓸개즙은 간에서 만들어져 쓸개에 저장될 뿐 소화 효소가 없어 지방을 작은 알갱이로 유화하는 역할만 해. 포도당·아미노산 같은 양분은 주로 작은창자의 융털에서 흡수된단다."
      },

      /* ───────── 4단계 · 중3 ───────── */
      {
        id: "S10", level: 4, topic: "운동과 에너지", type: "choice",
        stem: "질량 2 kg인 물체가 5 m 높이에서 자유 낙하한다. 지면에 닿기 직전 물체의 속력은? (단, 공기 저항은 무시하고 중력 가속도는 10 m/s²이다.)",
        options: ["5 m/s", "10 m/s", "20 m/s", "50 m/s"],
        answer: 1,
        explanation: "공기 저항을 무시하면 위치 에너지가 모두 운동 에너지로 바뀌어(역학적 에너지 보존). 위치 에너지 = mgh = 2 kg × 10 m/s² × 5 m = 100 J이야. ½mv² = 100 J이므로 ½ × 2 × v² = 100 → v² = 100 → v = 10 m/s."
      },
      {
        id: "S11", level: 4, topic: "화학 반응과 질량 보존", type: "choice",
        stem: "탄소(C) 12 g이 산소(O₂)와 완전히 반응해 이산화 탄소(CO₂) 44 g이 만들어졌다. 이때 반응한 산소의 질량은?",
        options: ["12 g", "22 g", "32 g", "56 g"],
        answer: 2,
        explanation: "화학 반응이 일어나도 원자의 종류와 개수는 변하지 않아 질량 보존 법칙이 성립해. 반응 전 물질의 전체 질량 = 반응 후 물질의 전체 질량이므로 12 g + (반응한 산소) = 44 g → 반응한 산소 = 32 g이야. (C + O₂ → CO₂)"
      },
      {
        id: "S12", level: 4, topic: "유전 기초", type: "choice",
        stem: "어떤 형질을 나타내는 유전자가 우성 A, 열성 a 두 가지가 있다. 유전자형이 Aa인 부모 두 사람 사이에서 태어난 아이의 유전자형이 Aa일 확률은?",
        options: ["25%", "50%", "75%", "100%"],
        answer: 1,
        explanation: "두 부모 모두 A와 a를 하나씩 가지고 있어. 부모가 만드는 생식세포는 A 또는 a가 될 수 있고, 자손의 조합은 AA : Aa : aA : aa = 1 : 2 : 1이야. 따라서 유전자형이 Aa일 확률은 2/4 = 50%, AA 25%, aa 25%이고, 우성 형질 : 열성 형질의 표현형 비는 3 : 1이야."
      },

      /* ───────── 5단계 · 중등 심화 / 통합과학 맛보기 ───────── */
      {
        id: "S13", level: 5, topic: "속력-시간 그래프 해석", type: "choice",
        diagram: SVG_SPEED_GRAPH,
        stem: "그래프는 직선 위를 운동하는 물체의 속력을 시간에 따라 나타낸 것이다. 0초부터 6초까지 물체가 이동한 거리는?",
        options: ["8 m", "12 m", "16 m", "24 m"],
        answer: 2,
        explanation: "속력-시간 그래프에서 그래프와 시간축 사이의 넓이가 이동 거리야. 0~2초: 삼각형 ½ × 2초 × 4 m/s = 4 m, 2~4초: 직사각형 2초 × 4 m/s = 8 m, 4~6초: 삼각형 ½ × 2초 × 4 m/s = 4 m. 합하면 4 + 8 + 4 = 16 m야."
      },
      {
        id: "S14", level: 5, topic: "표 해석과 질량비", type: "choice",
        table: TABLE_MASS,
        stem: "표는 두 물질 X와 Y가 반응해 Z가 만들어질 때의 반응 질량을 나타낸 것이다. ⓐ, ⓑ를 바르게 짝지은 것은?",
        options: ["ⓐ = 15, ⓑ = 16", "ⓐ = 15, ⓑ = 18", "ⓐ = 5, ⓑ = 16", "ⓐ = 10, ⓑ = 12"],
        answer: 0,
        explanation: "실험 1에서 X 3 g, Y 5 g이 반응해 Z 8 g이 생겼어(3 + 5 = 8, 질량 보존). 즉 X : Y : Z = 3 : 5 : 8의 일정한 질량비로 반응해. 실험 2는 Z가 24 g으로 3배(8 × 3)이므로 X는 9 g(3 × 3), Y는 5 × 3 = 15 g → ⓐ = 15. 실험 3은 X 6 g, Y 10 g으로 각각 2배(3 × 2, 5 × 2)이므로 Z = 8 × 2 = 16 g → ⓑ = 16."
      },
      {
        id: "S15", level: 5, topic: "생태계의 에너지 흐름", type: "choice",
        stem: "생산자인 식물이 태양 빛에너지의 일부를 광합성으로 화학 에너지로 바꾸어 저장하고, 그 에너지가 먹이 사슬을 따라 소비자에게 전해진다. 이에 대한 설명으로 옳은 것은?",
        options: [
          "생태계에 들어오는 에너지의 근원은 태양이다.",
          "소비자가 호흡으로 내보내는 열에너지는 생산자가 광합성에 그대로 다시 사용한다.",
          "한 영양 단계에서 다음 영양 단계로 전달되는 에너지 양은 약 80%이다.",
          "에너지는 생태계 안에서 완전히 순환하므로 새로운 에너지가 계속 들어올 필요가 없다."
        ],
        answer: 0,
        explanation: "생태계의 에너지는 태양 빛에서 시작해 생산자(광합성) → 소비자 순으로 한 방향으로 흘러가. 각 영양 단계에서 호흡으로 많은 에너지가 열로 빠져나가 다음 단계로 전달되는 양은 대략 10% 정도(10% 법칙)에 불과하지. 에너지는 물질과 달리 순환하지 않으므로 태양에서 계속 새로운 에너지가 들어와야 한단다."
      }
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
