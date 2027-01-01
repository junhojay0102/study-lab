/*! study-lab · 🔬 중등 과학 개념 1회독 + 취약 보강 (11단원 · 개념 카드 + 확인 퀴즈 50문항)
 *  문항 코드: SC101 ~ SC130 (중1 6단원 × 5문항) · SC201 ~ SC220 (취약 보강 5단원 × 4문항) — 종이 학습지 PDF / answer-plz / OMR 연동용 고정 코드
 *  정답(answer)은 options 배열의 0부터 세는 인덱스.
 *  concept.diagram 은 신뢰된 저작 HTML(인라인 SVG)이며 그대로 화면에 넣는다.
 *  맨 아래에서 각 단원 문항을 평탄화한 SCIENCE_STUDY.questions 배열을 만들어 둔다.
 */
(function (root) {
  "use strict";

  /* ── SVG 1: 척추동물/무척추동물 + 5계 ── */
  const SVG_CLASSIFY = `
<svg viewBox="0 0 320 238" role="img" aria-label="생물 분류: 척추동물과 무척추동물, 그리고 5계 분류">
  <rect x="108" y="8" width="104" height="28" rx="14" fill="var(--sci-soft)" stroke="var(--sci)" stroke-width="1.5"/>
  <text x="160" y="26.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--sci)">생물 분류</text>
  <line x1="160" y1="36" x2="82" y2="58" stroke="var(--muted)" stroke-width="1.5"/>
  <line x1="160" y1="36" x2="238" y2="58" stroke="var(--muted)" stroke-width="1.5"/>
  <rect x="8" y="58" width="150" height="92" rx="12" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="20" y="78" font-size="12.5" font-weight="800" fill="var(--ink)">척추동물 (등뼈 O)</text>
  <text x="20" y="98" font-size="11.5" fill="var(--muted)">어류 · 양서류 · 파충류</text>
  <text x="20" y="114" font-size="11.5" fill="var(--muted)">조류 · 포유류</text>
  <text x="20" y="136" font-size="11" font-weight="800" fill="var(--sci)">고래·박쥐 = 포유류!</text>
  <rect x="162" y="58" width="150" height="92" rx="12" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="174" y="78" font-size="12.5" font-weight="800" fill="var(--ink)">무척추동물 (등뼈 X)</text>
  <text x="174" y="98" font-size="11.5" fill="var(--muted)">지렁이 · 조개·오징어</text>
  <text x="174" y="114" font-size="11.5" fill="var(--muted)">곤충·거미 · 해파리</text>
  <text x="174" y="136" font-size="11" font-weight="800" fill="var(--sci)">개구리 = 양서류(척추)</text>
  <text x="8" y="174" font-size="11.5" font-weight="800" fill="var(--muted)">5계 분류 (생물을 5개의 큰 무리로)</text>
  <rect x="8" y="184" width="56" height="42" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="36" y="203" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">원핵생물</text>
  <text x="36" y="217" text-anchor="middle" font-size="9.5" fill="var(--muted)">세균</text>
  <rect x="69" y="184" width="56" height="42" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="97" y="203" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">원생생물</text>
  <text x="97" y="217" text-anchor="middle" font-size="9.5" fill="var(--muted)">아메바·미역</text>
  <rect x="130" y="184" width="56" height="42" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="158" y="203" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">균계</text>
  <text x="158" y="217" text-anchor="middle" font-size="9.5" fill="var(--muted)">버섯·곰팡이</text>
  <rect x="191" y="184" width="56" height="42" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="219" y="203" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">식물계</text>
  <text x="219" y="217" text-anchor="middle" font-size="9.5" fill="var(--muted)">광합성</text>
  <rect x="252" y="184" width="56" height="42" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="280" y="203" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">동물계</text>
  <text x="280" y="217" text-anchor="middle" font-size="9.5" fill="var(--muted)">척추·무척추</text>
</svg>`;

  /* ── SVG 2: 고체·액체·기체 입자 배열 ── */
  const SVG_STATES = (function () {
    const box = (x, title, sub, dots, foot) => `
  <rect x="${x}" y="10" width="96" height="146" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="${x + 48}" y="30" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">${title}</text>
  <text x="${x + 48}" y="46" text-anchor="middle" font-size="9.5" fill="var(--muted)">${sub}</text>
  ${dots}
  <text x="${x + 48}" y="146" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sci)">${foot}</text>`;

    // 고체: 규칙적 격자
    let solid = "";
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const cx = 18 + 8 + c * 20, cy = 62 + r * 22;
      solid += `<circle cx="${cx}" cy="${cy}" r="6" fill="var(--sci)" opacity="0.85"/>`;
    }
    // 액체: 가깝지만 불규칙
    let liquid = "";
    const liq = [[26, 66], [48, 62], [70, 68], [88, 74], [32, 90], [56, 86], [78, 94], [24, 112], [48, 114], [70, 112], [88, 118], [40, 130]];
    liq.forEach(([dx, dy], i) => {
      liquid += `<circle cx="${dx + 4}" cy="${dy}" r="6" fill="var(--sci)" opacity="${0.75 + (i % 3) * 0.08}"/>`;
    });
    // 기체: 멀리 떨어지고 운동선
    let gas = "";
    const gasDots = [[24, 66], [72, 60], [92, 92], [36, 104], [66, 124]];
    gasDots.forEach(([dx, dy]) => {
      gas += `<circle cx="${dx + 4}" cy="${dy}" r="6" fill="var(--sci)" opacity="0.85"/>`;
      gas += `<line x1="${dx - 6}" y1="${dy - 2}" x2="${dx + 2}" y2="${dy - 8}" stroke="var(--muted)" stroke-width="1.3" stroke-linecap="round"/>`;
      gas += `<line x1="${dx + 6}" y1="${dy + 4}" x2="${dx + 14}" y2="${dy + 8}" stroke="var(--muted)" stroke-width="1.3" stroke-linecap="round"/>`;
    });
    return `
<svg viewBox="0 0 320 164" role="img" aria-label="고체·액체·기체의 입자 배열: 고체는 규칙적, 액체는 불규칙하게 가까이, 기체는 멀리 떨어져 자유롭게 운동">
  ${box(8, "고체", "모양·부피 일정", solid, "제자리에서 진동")}
  ${box(112, "액체", "부피 일정·모양 변함", liquid, "서로 미끄러져 이동")}
  ${box(216, "기체", "모양·부피 모두 변함", gas, "자유롭게 운동")}
</svg>`;
  })();

  /* ── SVG 3: 보일의 법칙 · 샤를의 법칙 ── */
  const SVG_GAS_LAWS = `
<svg viewBox="0 0 320 190" role="img" aria-label="보일의 법칙: 압력이 커지면 부피가 줄어드는 반비례 그래프, 샤를의 법칙: 절대온도가 커지면 부피가 커지는 비례 그래프">
  <!-- 왼쪽: 보일 -->
  <rect x="6" y="8" width="150" height="174" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="81" y="26" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci)">보일: 압력 ↑ → 부피 ↓</text>
  <line x1="34" y1="150" x2="142" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="34" y1="150" x2="34" y2="40" stroke="currentColor" stroke-width="1.8"/>
  <path d="M52 56 C64 100 84 126 136 138" fill="none" stroke="var(--sci)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="52" cy="56" r="4" fill="var(--sci)"/>
  <circle cx="78" cy="112" r="4" fill="var(--sci)"/>
  <circle cx="126" cy="136" r="4" fill="var(--sci)"/>
  <text x="52" y="48" text-anchor="middle" font-size="9.5" fill="var(--muted)">(1기압, V)</text>
  <text x="92" y="108" text-anchor="start" font-size="9.5" fill="var(--muted)">(2기압, ½V)</text>
  <text x="142" y="166" text-anchor="end" font-size="10" fill="var(--muted)">부피 V</text>
  <text x="12" y="42" font-size="10" fill="var(--muted)">P</text>
  <text x="81" y="178" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">온도 일정 · P × V = 일정</text>
  <!-- 오른쪽: 샤를 -->
  <rect x="164" y="8" width="150" height="174" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="239" y="26" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci)">샤를: 온도 ↑ → 부피 ↑</text>
  <line x1="190" y1="150" x2="300" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="190" y1="150" x2="190" y2="40" stroke="currentColor" stroke-width="1.8"/>
  <line x1="200" y1="136" x2="288" y2="56" stroke="var(--sci)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="210" cy="127" r="4" fill="var(--sci)"/>
  <circle cx="278" cy="65" r="4" fill="var(--sci)"/>
  <text x="210" y="146" text-anchor="middle" font-size="9.5" fill="var(--muted)">0℃</text>
  <text x="278" y="146" text-anchor="middle" font-size="9.5" fill="var(--muted)">273℃</text>
  <text x="210" y="118" text-anchor="middle" font-size="9.5" fill="var(--muted)">V</text>
  <text x="286" y="80" text-anchor="end" font-size="9.5" fill="var(--muted)">2V</text>
  <text x="300" y="166" text-anchor="end" font-size="10" fill="var(--muted)">온도 T(K)</text>
  <text x="170" y="44" font-size="10" fill="var(--muted)">V</text>
  <text x="239" y="178" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">압력 일정 · V/T = 일정</text>
</svg>`;

  /* ── SVG 4: 부력과 중력 ── */
  const SVG_FORCES = `
<svg viewBox="0 0 320 190" role="img" aria-label="물속에 뜬 물체에 작용하는 위쪽 부력과 아래쪽 중력. 부력이 무게보다 크면 물체가 뜬다.">
  <defs>
    <marker id="arrU4up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="var(--sci)"/>
    </marker>
    <marker id="arrU4down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="var(--kor)"/>
    </marker>
  </defs>
  <rect x="8" y="118" width="190" height="62" rx="10" fill="var(--sci-soft)"/>
  <line x1="8" y1="118" x2="198" y2="118" stroke="var(--sci)" stroke-width="1.5" stroke-dasharray="5 4"/>
  <text x="16" y="134" font-size="10.5" fill="var(--muted)">물 (액체)</text>
  <rect x="78" y="76" width="52" height="44" rx="8" fill="var(--paper)" stroke="currentColor" stroke-width="2"/>
  <text x="104" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">물체</text>
  <line x1="104" y1="76" x2="104" y2="30" stroke="var(--sci)" stroke-width="3" marker-end="url(#arrU4up)"/>
  <text x="112" y="34" font-size="11.5" font-weight="800" fill="var(--sci)">부력 (위)</text>
  <line x1="104" y1="120" x2="104" y2="164" stroke="var(--kor)" stroke-width="3" marker-end="url(#arrU4down)"/>
  <text x="112" y="158" font-size="11.5" font-weight="800" fill="var(--kor)">중력·무게 (아래)</text>
  <rect x="210" y="14" width="102" height="164" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="261" y="36" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci)">부력의 크기</text>
  <text x="261" y="58" text-anchor="middle" font-size="11" fill="var(--ink)">= 물체가 밀어낸</text>
  <text x="261" y="74" text-anchor="middle" font-size="11" fill="var(--ink)">액체의 무게</text>
  <line x1="222" y1="88" x2="300" y2="88" stroke="var(--line)" stroke-width="1"/>
  <text x="261" y="108" text-anchor="middle" font-size="10.5" fill="var(--muted)">부력 &gt; 무게 → 뜬다</text>
  <text x="261" y="126" text-anchor="middle" font-size="10.5" fill="var(--muted)">부력 &lt; 무게 → 가라앉음</text>
  <text x="261" y="148" text-anchor="middle" font-size="10.5" fill="var(--muted)">부력 = 무게 → 떠서 정지</text>
  <text x="261" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sci)">힘의 방향은 위쪽!</text>
</svg>`;

  /* ── SVG 5: 빛의 반사와 굴절 ── */
  const SVG_LIGHT = `
<svg viewBox="0 0 320 214" role="img" aria-label="물과 공기의 경계에서 빛이 반사하고 굴절하는 도식. 물에서 공기로 나갈 때 법선에서 멀어지고, 반사각은 입사각과 같다.">
  <defs>
    <marker id="arrU5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="var(--sci)"/>
    </marker>
  </defs>
  <rect x="8" y="104" width="304" height="70" rx="8" fill="var(--sci-soft)"/>
  <line x1="8" y1="104" x2="312" y2="104" stroke="currentColor" stroke-width="2"/>
  <text x="16" y="94" font-size="11.5" fill="var(--muted)">공기</text>
  <text x="16" y="124" font-size="11.5" fill="var(--muted)">물</text>
  <line x1="160" y1="22" x2="160" y2="186" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 5"/>
  <text x="167" y="34" font-size="10.5" fill="var(--muted)">법선</text>
  <!-- 입사광 (물 → 경계) -->
  <line x1="78" y1="166" x2="160" y2="104" stroke="var(--sci)" stroke-width="3" marker-end="url(#arrU5)"/>
  <text x="64" y="180" font-size="10.5" font-weight="700" fill="var(--sci)">입사광</text>
  <!-- 반사광 -->
  <line x1="160" y1="104" x2="232" y2="54" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="238" y="50" font-size="10" fill="var(--muted)">반사광(약함)</text>
  <!-- 굴절광 (공기로) -->
  <line x1="160" y1="104" x2="268" y2="66" stroke="var(--sci)" stroke-width="3" marker-end="url(#arrU5)"/>
  <text x="242" y="86" font-size="10.5" font-weight="700" fill="var(--sci)">굴절광</text>
  <circle cx="160" cy="104" r="4" fill="var(--sci)"/>
  <text x="160" y="202" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">물→공기: 법선에서 멀어짐 · 공기→물: 법선 쪽으로</text>
</svg>`;

  /* ── SVG 6: 지구 내부 구조 ── */
  const SVG_EARTH = `
<svg viewBox="0 0 320 210" role="img" aria-label="지구 내부 구조: 가장 바깥 지각, 그 안 맨틀, 액체인 외핵, 가장 안쪽 고체인 내핵">
  <circle cx="98" cy="105" r="88" fill="var(--line)" opacity="0.7"/>
  <circle cx="98" cy="105" r="80" fill="var(--sci-soft)" stroke="var(--line)" stroke-width="1.2"/>
  <circle cx="98" cy="105" r="48" fill="var(--warn-soft)" stroke="var(--line)" stroke-width="1.2"/>
  <circle cx="98" cy="105" r="23" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="98" y="109" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">내핵</text>
  <line x1="140" y1="58" x2="198" y2="40" stroke="var(--muted)" stroke-width="1.2"/>
  <line x1="160" y1="112" x2="198" y2="86" stroke="var(--muted)" stroke-width="1.2"/>
  <line x1="120" y1="170" x2="198" y2="132" stroke="var(--muted)" stroke-width="1.2"/>
  <line x1="184" y1="105" x2="198" y2="105" stroke="var(--muted)" stroke-width="1.2"/>
  <text x="202" y="42" font-size="11.5" font-weight="800" fill="var(--ink)">지각</text>
  <text x="202" y="55" font-size="9.5" fill="var(--muted)">가장 얇은 고체</text>
  <text x="202" y="86" font-size="11.5" font-weight="800" fill="var(--ink)">맨틀</text>
  <text x="202" y="99" font-size="9.5" fill="var(--muted)">고체 · 아주 느린 대류</text>
  <text x="202" y="134" font-size="11.5" font-weight="800" fill="var(--ink)">외핵</text>
  <text x="202" y="147" font-size="9.5" fill="var(--muted)">액체 (S파 통과 X)</text>
  <text x="202" y="172" font-size="11.5" font-weight="800" fill="var(--ink)">내핵</text>
  <text x="202" y="185" font-size="9.5" fill="var(--muted)">고체 · 중심</text>
</svg>`;

  root.SCIENCE_STUDY = {
    id: "science-mid1-concept",
    subject: "science",
    emoji: "🔬",
    title: "중등 과학 개념 1회독 + 취약 보강",
    shortTitle: "과학 개념",
    subtitle: "11단원 · 개념 카드 + 확인 퀴즈 50문항 (중1 6단원 SC101~SC130 + 취약 보강 5단원 SC201~SC220)",
    intro: "생물의 다양성 → 물질의 상태 변화 → 기체의 성질 → 여러 가지 힘 → 빛과 파동 → 지권의 변화 & 광합성 · 취약 보강: 생물 분류 → 상태 변화 → 이온·화학 반응 → 소화·유전 → 계산·그래프 응용",
    codeSystem: { prefix: "SC", first: "SC101", last: "SC220", perUnit: [5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4] },
    units: [
      /* ══════════════ 1단원 · 생물의 다양성 (SC101–SC105) ══════════════ */
      {
        id: "SC1", unitNo: 1, title: "생물의 다양성", shortTitle: "생물 분류",
        subtitle: "척추동물 vs 무척추동물 · 5계 · 종",
        codeFrom: "SC101", codeTo: "SC105",
        concept: {
          headline: "생물은 공통점과 차이점을 기준으로 나눠. 대표 기준은 ‘척추(등뼈)의 유무’와 ‘5계 분류’, 그리고 ‘같은 종’의 기준이야.",
          points: [
            { term: "척추동물", text: "등뼈(척추)가 있는 동물. 어류·양서류·파충류·조류·포유류의 5무리로 나눠." },
            { term: "무척추동물", text: "척추가 없는 동물. 지렁이(환형동물), 조개·오징어(연체동물), 곤충·거미(절지동물), 해파리(자포동물), 불가사리(극피동물) 등." },
            { term: "헷갈림 1", text: "고래·박쥐·개구리는 모습이 달라도 모두 척추동물! 고래·박쥐는 새끼를 낳아 젖을 먹이는 포유류, 개구리는 양서류야." },
            { term: "5계", text: "원핵생물계(세균) · 원생생물계(아메바·미역) · 균계(버섯·곰팡이) · 식물계 · 동물계." },
            { term: "종", text: "같은 지역에 살면서 서로 교배해 번식 능력이 있는 자손을 낳을 수 있는 생물들의 집단. 겉모습만 비슷하다고 같은 종이 아니야." }
          ],
          diagram: SVG_CLASSIFY,
          diagramCaption: "척추 유무에 따른 분류와 5계 분류 한눈에 보기",
          caution: "고래·박쥐는 겉모습이 아니라 ‘새끼를 낳아 젖을 먹이는가’로 포유류임을 기억! 종은 ‘교배해서 번식 가능한 자손이 나오는가’로 판단해."
        },
        questions: [
          {
            code: "SC101", unitNo: 1, unitTitle: "생물의 다양성", topic: "척추동물과 무척추동물", type: "choice",
            stem: "다음 중 척추동물이 <u>아닌</u> 것은?",
            options: ["고래", "박쥐", "개구리", "지렁이"],
            answer: 3,
            hint: "등뼈(척추)가 있는지 없는지를 떠올려 봐. 고래·박쥐·개구리는 각각 어떤 무리일까?",
            explanation: "고래와 박쥐는 새끼를 낳아 젖을 먹이는 포유류, 개구리는 양서류로 모두 척추(등뼈)가 있는 척추동물이야. 지렁이는 척추가 없는 환형동물(무척추동물)이야."
          },
          {
            code: "SC102", unitNo: 1, unitTitle: "생물의 다양성", topic: "포유류의 특징", type: "choice",
            stem: "고래와 박쥐가 속하는 동물의 무리는?",
            options: ["어류", "양서류", "파충류", "포유류"],
            answer: 3,
            hint: "고래는 물속에, 박쥐는 하늘을 날지만 공통점이 있어. 새끼를 어떻게 키우는지 생각해 봐.",
            explanation: "고래와 박쥐는 겉모습과 사는 곳은 달라도 새끼를 낳아 젖을 먹이고, 털(또는 털이 변한 구조)이 있으며 체온이 일정한 포유류야. 물고기처럼 아가미로 숨 쉬지 않고 폐로 숨 쉬어."
          },
          {
            code: "SC103", unitNo: 1, unitTitle: "생물의 다양성", topic: "5계 분류", type: "choice",
            stem: "5계 분류에서 버섯과 곰팡이가 속하는 계는?",
            options: ["원핵생물계", "원생생물계", "균계", "식물계"],
            answer: 2,
            hint: "버섯과 곰팡이는 엽록체가 없어서 스스로 양분을 만들지 못해. 죽은 생물이나 유기물에서 양분을 얻지.",
            explanation: "버섯·곰팡이·효모는 균계에 속해. 균계는 엽록체가 없어 광합성을 하지 못하고, 다른 생물의 몸이나 죽은 유기물을 분해해 양분을 흡수해. 세포벽이 키틴으로 되어 있는 것도 특징이야."
          },
          {
            code: "SC104", unitNo: 1, unitTitle: "생물의 다양성", topic: "종의 개념", type: "choice",
            stem: "생물학에서 ‘같은 종’으로 볼 수 있는 조건으로 가장 알맞은 것은?",
            options: [
              "겉모습이 비슷하고 같은 지역에 살면 모두 같은 종이다.",
              "같은 지역에 살면서 서로 교배해 번식 능력이 있는 자손을 낳을 수 있다.",
              "몸집의 크기가 같고 사는 환경이 같으면 같은 종이다.",
              "사람이 비슷하다고 판단해 이름을 하나로 묶으면 같은 종이다."
            ],
            answer: 1,
            hint: "‘겉모습이 비슷한가’가 아니라, 둘이 교배했을 때 낳은 자손이 다시 새끼를 낳을 수 있는지를 생각해 봐.",
            explanation: "종은 같은 지역에 살면서 서로 교배하여 번식 능력이 있는 자손을 낳을 수 있는 생물들의 집단이야. 겉모습이 비슷해도 교배 결과 번식 능력이 없는 자손이 나온다면 다른 종이고, 같은 종의 자손은 다시 자손을 낳을 수 있어."
          },
          {
            code: "SC105", unitNo: 1, unitTitle: "생물의 다양성", topic: "동물 분류", type: "choice",
            stem: "생물 분류에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "척추가 있는지 없는지에 따라 동물을 척추동물과 무척추동물로 나눌 수 있다.",
              "오징어와 조개는 척추가 없는 연체동물이다.",
              "곤충은 몸이 머리·가슴·배로 나뉘고 다리가 6개인 절지동물이다.",
              "개구리는 어릴 때 아가미로 숨 쉬고, 어른이 되어서도 평생 물속에서만 아가미로 숨 쉰다."
            ],
            answer: 3,
            hint: "개구리는 양서류야. 어릴 때와 어른이 되었을 때 숨 쉬는 방법과 사는 곳이 어떻게 달라지는지 떠올려 봐.",
            explanation: "개구리는 양서류로, 어릴 때(올챙이)는 아가미로 숨 쉬며 물속에 살지만 어른이 되면 폐와 피부로 숨 쉬며 땅 위와 물속을 오가. 따라서 ④가 옳지 않아. ①~③은 모두 옳은 설명이야."
          }
        ]
      },

      /* ══════════════ 2단원 · 물질의 상태 변화 (SC106–SC110) ══════════════ */
      {
        id: "SC2", unitNo: 2, title: "물질의 상태 변화", shortTitle: "상태 변화",
        subtitle: "입자 배열 · 융해·기화 vs 응고·액화 · 얼음의 부피",
        codeFrom: "SC106", codeTo: "SC110",
        concept: {
          headline: "물질은 온도에 따라 고체·액체·기체로 변하고, 이때 입자의 배열과 운동이 달라져. 상태 변화에는 반드시 ‘열의 흡수’ 또는 ‘열의 방출’이 함께 있어.",
          points: [
            { term: "고체", text: "입자가 규칙적으로 배열되어 제자리에서 진동. 모양과 부피가 모두 일정해." },
            { term: "액체", text: "입자가 가까이 있지만 불규칙하게 배열되어 서로 미끄러져 이동. 부피는 일정하지만 모양은 그릇에 따라 변해." },
            { term: "기체", text: "입자가 매우 멀리 떨어져 자유롭게 운동. 모양과 부피가 모두 변해." },
            { term: "열 흡수", text: "융해(고→액), 기화(액→기), 승화(고→기) — 열을 흡수해 입자 운동이 활발해져." },
            { term: "열 방출", text: "응고(액→고), 액화(기→액), 승화(기→고) — 열을 방출해 입자 운동이 둔해져." },
            { term: "물의 특징", text: "물은 얼면 부피가 약 9% 커져(밀도가 작아져) 얼음이 물 위에 뜨고, 질량은 그대로야. 대부분 물질은 얼면 부피가 줄어." }
          ],
          diagram: SVG_STATES,
          diagramCaption: "고체·액체·기체의 입자 배열과 운동",
          caution: "열을 흡수하는 승화는 고체→기체, 열을 방출하는 승화는 기체→고체(성에)! 물이 얼면 질량은 그대로, 부피만 커져."
        },
        questions: [
          {
            code: "SC106", unitNo: 2, unitTitle: "물질의 상태 변화", topic: "상태 변화와 열의 출입", type: "choice",
            stem: "다음 상태 변화 중 열을 <u>흡수</u>하는 것은?",
            options: ["응고", "액화", "기화", "기체 → 고체 승화"],
            answer: 2,
            hint: "입자가 더 활발하게 움직이려면(고체→액체→기체 방향) 열이 필요해. 반대 방향은 열을 내보내.",
            explanation: "기화(액체→기체)는 열을 흡수하는 변화야. 융해(고→액)와 고체→기체 승화도 열을 흡수하고, 응고(액→고)·액화(기→액)·기체→고체 승화는 열을 방출해."
          },
          {
            code: "SC107", unitNo: 2, unitTitle: "물질의 상태 변화", topic: "물이 얼 때의 변화", type: "choice",
            stem: "물이 얼음으로 변할 때 질량과 부피의 변화로 옳은 것은?",
            options: [
              "질량과 부피가 모두 증가한다.",
              "질량은 그대로이고 부피가 증가한다.",
              "질량과 부피가 모두 감소한다.",
              "질량은 감소하고 부피는 증가한다."
            ],
            answer: 1,
            hint: "상태 변화가 일어나도 물질의 양(입자 수)은 변하지 않아. 그렇다면 물이 얼 때 물 분자들의 배열은 더 촘촘해질까, 빈 공간이 생길까?",
            explanation: "물은 얼 때 물 분자들이 육각형 모양으로 배열되며 분자 사이에 빈 공간이 생겨 부피가 약 9% 커져. 하지만 물 분자의 수는 그대로이므로 질량은 변하지 않아. 부피가 커졌으니 밀도는 작아져 얼음이 물 위에 뜨는 거야."
          },
          {
            code: "SC108", unitNo: 2, unitTitle: "물질의 상태 변화", topic: "입자 배열과 상태", type: "choice",
            stem: "‘부피는 일정하지만 모양은 담는 그릇에 따라 변한다.’는 설명에 해당하는 상태와 그 이유를 바르게 짝지은 것은?",
            options: [
              "고체 — 입자가 규칙적으로 배열되어 제자리에서만 진동한다.",
              "액체 — 입자가 서로 가까이 있지만 자유롭게 움직일 수 있어 모양만 변한다.",
              "기체 — 입자가 매우 멀리 떨어져 자유롭게 운동한다.",
              "고체 — 입자가 서로 멀리 떨어져 있어 모양이 자유롭게 변한다."
            ],
            answer: 1,
            hint: "부피는 유지되는데 모양만 변한다는 건 입자들이 서로 가까이 있으면서도 움직일 수 있다는 뜻이야.",
            explanation: "액체는 입자들이 서로 가까이 있어 부피는 일정하지만, 불규칙하게 배열되어 서로 미끄러지듯 움직일 수 있어 모양은 그릇에 따라 변해. 고체는 모양과 부피가 모두 일정하고, 기체는 모양과 부피가 모두 변해."
          },
          {
            code: "SC109", unitNo: 2, unitTitle: "물질의 상태 변화", topic: "상태 변화 구분", type: "choice",
            stem: "다음 현상 중 열을 <u>방출</u>하는 상태 변화가 나머지 셋과 다른 하나는?",
            options: [
              "젖은 빨래가 마른다.",
              "컵에 든 얼음이 녹는다.",
              "냉동실 벽에 수증기가 닿아 성에가 낀다.",
              "물이 끓어 수증기가 된다."
            ],
            answer: 2,
            hint: "빨래 마름·얼음 녹음·물 끓음은 모두 고체→액체→기체 방향(열 흡수). 성에는 수증기(기체)가 얼음(고체)으로 변하는 거야.",
            explanation: "성에는 수증기(기체)가 얼음(고체)으로 변하는 승화로, 열을 방출하는 변화야. ①은 기화, ②는 융해, ④는 기화로 모두 열을 흡수해."
          },
          {
            code: "SC110", unitNo: 2, unitTitle: "물질의 상태 변화", topic: "상태 변화 종합", type: "choice",
            stem: "상태 변화에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "수증기는 눈에 보이지 않는다.",
              "냄비 뚜껑이나 거울에 생기는 물방울은 수증기가 액화한 것이다.",
              "물이 얼면 부피가 커져 밀도가 작아지므로 얼음이 물 위에 뜬다.",
              "상태 변화가 일어날 때 부피는 변하지 않고 질량만 변한다."
            ],
            answer: 3,
            hint: "상태 변화는 물질의 입자 배열과 운동이 바뀌는 것이지, 물질이 없어지거나 새로 생기는 게 아니야.",
            explanation: "상태 변화가 일어나도 물질의 양(입자 수)은 변하지 않으므로 질량은 일정하고, 부피는 변할 수 있어. ④가 옳지 않아. 수증기는 눈에 보이지 않고, 우리가 ‘김’으로 보는 것은 수증기가 액화한 작은 물방울이야. 거울·냄비 뚜껑의 물방울도 수증기가 액화한 것이고, 물은 얼면 부피가 커져 밀도가 작아져."
          }
        ]
      },

      /* ══════════════ 3단원 · 기체의 성질 (SC111–SC115) ══════════════ */
      {
        id: "SC3", unitNo: 3, title: "기체의 성질", shortTitle: "기체",
        subtitle: "기체 압력 · 보일의 법칙 · 샤를의 법칙",
        codeFrom: "SC111", codeTo: "SC115",
        concept: {
          headline: "기체 입자는 멀리 떨어져 빠르게 자유롭게 운동해. 그래서 압력·온도가 변하면 부피가 크게 변하고, 그 규칙이 보일의 법칙과 샤를의 법칙이야.",
          points: [
            { term: "기체 압력", text: "기체 입자가 용기 벽에 충돌하며 미는 힘. 온도가 높거나 입자 수가 많을수록 압력이 커져." },
            { term: "보일의 법칙", text: "일정한 온도에서 일정량의 기체의 부피는 압력에 반비례. P × V = 일정, P₁V₁ = P₂V₂. 압력이 2배면 부피는 ½배." },
            { term: "샤를의 법칙", text: "일정한 압력에서 일정량의 기체의 부피는 절대 온도(K)에 비례. V/T = 일정. 절대 온도 K = ℃ + 273." },
            { term: "샤를 계산", text: "0℃에서 V인 기체는 273℃(=546K, 2배)에서 2V가 돼. 섭씨 온도를 그대로 2배 하면 안 되고 꼭 K로 바꿔야 해." },
            { term: "압축", text: "기체를 압축하면 입자 수는 그대로지만 입자 사이 거리가 가까워져 부피가 줄어." }
          ],
          diagram: SVG_GAS_LAWS,
          diagramCaption: "보일의 법칙(반비례)과 샤를의 법칙(비례) 그래프",
          caution: "보일은 ‘온도 일정’, 샤를은 ‘압력 일정’! 샤를 계산은 반드시 T(K) = 섭씨 + 273으로 바꾼 뒤 비례식을 써."
        },
        questions: [
          {
            code: "SC111", unitNo: 3, unitTitle: "기체의 성질", topic: "기체의 압력", type: "choice",
            stem: "기체가 용기 벽에 압력을 주는 까닭으로 가장 알맞은 것은?",
            options: [
              "기체 입자가 제자리에 고정되어 벽을 계속 밀어내기 때문이다.",
              "기체 입자가 자유롭게 운동하며 용기 벽에 끊임없이 충돌하기 때문이다.",
              "기체 입자 사이의 인력이 액체보다 강하기 때문이다.",
              "기체 입자가 액체처럼 벽에 달라붙어 있기 때문이다."
            ],
            answer: 1,
            hint: "기체 입자는 멈추지 않고 빠르게 움직여. 그 입자들이 용기 벽에 부딪히는 모습을 상상해 봐.",
            explanation: "기체 입자는 매우 빠르게 자유롭게 운동하며 용기 벽에 계속 충돌해. 이 충돌이 벽을 미는 힘이 되어 압력이 생겨. 충돌 횟수가 많거나 세게 부딪힐수록(속도가 빠를수록) 압력이 커져."
          },
          {
            code: "SC112", unitNo: 3, unitTitle: "기체의 성질", topic: "보일의 법칙 계산", type: "choice",
            stem: "온도가 일정할 때, 압력이 2기압일 때 부피가 300mL인 기체를 4기압으로 압축하면 부피는?",
            options: ["100mL", "150mL", "300mL", "600mL"],
            answer: 1,
            hint: "보일의 법칙: 온도가 일정하면 P × V 값이 일정해. 처음 P×V를 계산해 봐.",
            explanation: "보일의 법칙에 따라 P₁V₁ = P₂V₂가 성립해. 2기압 × 300mL = 600이고, 이것이 4기압 × V₂와 같아야 하므로 V₂ = 600 ÷ 4 = 150mL야. 압력이 2배가 되면 부피는 ½배가 돼."
          },
          {
            code: "SC113", unitNo: 3, unitTitle: "기체의 성질", topic: "샤를의 법칙 계산", type: "choice",
            stem: "일정한 압력에서 0℃일 때 부피가 100mL인 기체를 273℃까지 가열하면 부피는?",
            options: ["50mL", "100mL", "200mL", "300mL"],
            answer: 2,
            hint: "샤를의 법칙은 ‘섭씨’가 아니라 ‘절대 온도(K = ℃ + 273)’에 비례해. 0℃와 273℃는 각각 몇 K일까?",
            explanation: "0℃ = 273K, 273℃ = 273 + 273 = 546K로 절대 온도가 2배가 돼. 일정한 압력에서 기체의 부피는 절대 온도에 비례하므로 부피도 2배인 200mL가 돼."
          },
          {
            code: "SC114", unitNo: 3, unitTitle: "기체의 성질", topic: "기체의 성질 종합", type: "choice",
            stem: "기체의 성질에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "일정한 온도에서 기체의 압력이 2배가 되면 부피는 ½배가 된다.",
              "기체를 압축하면 입자 수는 그대로지만 입자 사이 거리가 가까워진다.",
              "온도가 높아지면 기체 입자의 운동이 활발해져 용기 벽에 주는 압력이 커진다.",
              "사용한 고무풍선을 추운 겨울 바깥에 두면 부피가 커진다."
            ],
            answer: 3,
            hint: "추운 곳에 두면 기체 입자의 운동은 활발해질까, 둔해질까? 샤를의 법칙을 떠올려 봐.",
            explanation: "온도가 낮아지면 기체 입자의 운동이 둔해져 부피가 줄어들어. 따라서 추운 바깥에 둔 고무풍선은 부피가 작아져. ①(보일), ②(압축), ③(온도↑ → 압력↑)은 모두 옳아."
          },
          {
            code: "SC115", unitNo: 3, unitTitle: "기체의 성질", topic: "샤를의 법칙 적용", type: "choice",
            stem: "일정한 압력에서 0℃일 때 부피가 273mL인 기체를 91℃로 가열하면 부피는?",
            options: ["273mL", "364mL", "546mL", "819mL"],
            answer: 1,
            hint: "91℃를 절대 온도(K)로 바꾸면 91 + 273 = 364K. 0℃는 273K였지? 절대 온도의 비를 구해 봐.",
            explanation: "0℃ = 273K, 91℃ = 364K야. 절대 온도가 273K에서 364K로 364/273 = 4/3배가 되었으므로, 부피도 273mL의 4/3배인 364mL가 돼. V/T = 일정임을 이용하면 273/273 = V/364 → V = 364mL야."
          }
        ]
      },

      /* ══════════════ 4단원 · 여러 가지 힘 (SC116–SC120) ══════════════ */
      {
        id: "SC4", unitNo: 4, title: "여러 가지 힘", shortTitle: "힘",
        subtitle: "중력(무게 vs 질량) · 탄성력 · 마찰력 · 부력 · 합력과 평형",
        codeFrom: "SC116", codeTo: "SC120",
        concept: {
          headline: "힘은 물체의 모양이나 운동 상태를 바꿔. 대표적인 힘(중력·탄성력·마찰력·부력)의 방향과 크기를 구분하고, 여러 힘을 합친 합력과 평형까지 잡자.",
          points: [
            { term: "질량 vs 무게", text: "질량은 물체 고유의 양(단위 kg, 어디서나 같음, 윗접시저울). 무게는 물체에 작용하는 중력의 크기(단위 N, 장소에 따라 변함, 달에서 약 1/6, 용수철저울)." },
            { term: "중력", text: "지구가 물체를 지구 중심 방향(아래)으로 끌어당기는 힘. 무게 ≈ 질량 × 10N/kg (중학교 근사)." },
            { term: "탄성력", text: "변형된 물체가 원래 모양으로 돌아가려는 힘. 방향은 변형된 방향과 반대. 용수철은 늘어난 길이에 비례해." },
            { term: "마찰력", text: "접촉면에서 물체의 운동을 방해하는 힘. 운동 방향과 반대. 접촉면이 거칠수록, 무게가 클수록 커져." },
            { term: "부력", text: "액체나 기체 속 물체를 위로 밀어 올리는 힘. 크기 = 물체가 밀어낸 액체의 무게. 부력 > 무게면 뜨고, 부력 < 무게면 가라앉아." },
            { term: "합력과 평형", text: "같은 방향이면 더하고, 반대 방향이면 빼고 큰 힘의 방향을 따라. 합력이 0이면 ‘힘의 평형’으로 운동 상태가 변하지 않아." }
          ],
          diagram: SVG_FORCES,
          diagramCaption: "물체에 작용하는 부력과 중력, 그리고 뜨고 가라앉는 조건",
          caution: "질량(kg)은 달에서도 그대로, 무게(N)는 달에서 약 1/6! 마찰력·탄성력은 ‘운동·변형을 방해하는 반대 방향’이야."
        },
        questions: [
          {
            code: "SC116", unitNo: 4, unitTitle: "여러 가지 힘", topic: "질량과 무게", type: "choice",
            stem: "질량과 무게에 대한 설명으로 옳은 것은?",
            options: [
              "질량은 장소에 따라 달라지고, 무게는 어디서나 같다.",
              "질량의 단위는 N이고, 무게의 단위는 kg이다.",
              "달에서 물체의 무게는 지구에서의 약 1/6이다.",
              "달에서도 물체의 질량은 지구에서의 약 1/6이 된다."
            ],
            answer: 2,
            hint: "질량은 물체가 가진 양 자체라 어디서나 변하지 않아. 무게는 중력의 크기라 중력이 약한 달에서는 어떻게 될까?",
            explanation: "달의 중력은 지구의 약 1/6이므로 달에서 물체의 무게(중력의 크기)는 지구에서의 약 1/6이 돼. 질량은 물체 고유의 양이라 장소가 변해도 그대로이고 단위는 kg, 무게의 단위는 N이야."
          },
          {
            code: "SC117", unitNo: 4, unitTitle: "여러 가지 힘", topic: "탄성력과 용수철", type: "choice",
            stem: "용수철에 추를 1개 매달았더니 2cm 늘어났다. 같은 용수철에 추를 3개 매달면 늘어나는 길이는? (탄성 한계 안)",
            options: ["2cm", "4cm", "6cm", "8cm"],
            answer: 2,
            hint: "용수철이 늘어나는 길이는 매단 추의 무게(힘)에 비례해. 추가 3배가 되면 늘어난 길이도?",
            explanation: "용수철의 늘어난 길이는 탄성력의 크기에 비례하고, 탄성력은 매단 추의 무게와 같아. 추 3개는 1개보다 무게가 3배이므로 늘어난 길이도 3배인 2cm × 3 = 6cm가 돼. 탄성력의 방향은 늘어난 방향(아래)과 반대인 위쪽이야."
          },
          {
            code: "SC118", unitNo: 4, unitTitle: "여러 가지 힘", topic: "마찰력", type: "choice",
            stem: "마찰력에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "마찰력은 물체의 운동을 방해하는 방향으로 작용한다.",
              "접촉면이 거칠수록 마찰력이 커진다.",
              "물체의 무게가 클수록 마찰력이 커진다.",
              "마찰력은 항상 유익하므로 가능한 한 크게 만드는 것이 좋다."
            ],
            answer: 3,
            hint: "마찰력이 크면 운동 에너지가 열에너지로 빠져나가 불편할 때도 있어. 하지만 걷기나 브레이크에는 꼭 필요하기도 하지.",
            explanation: "마찰력은 운동을 방해하고 에너지를 열로 바꾸므로 불편할 때가 있지만, 걷기·타이어·브레이크처럼 꼭 필요한 경우도 있어. 그래서 ‘항상 유익하니 크게’가 아니라 상황에 맞게 알맞은 크기로 조절하는 것이 좋아. ④가 옳지 않아."
          },
          {
            code: "SC119", unitNo: 4, unitTitle: "여러 가지 힘", topic: "부력", type: "choice",
            stem: "부력에 대한 설명으로 옳은 것은?",
            options: [
              "부력은 물체를 아래쪽으로 끌어당기는 힘이다.",
              "부력의 크기는 물체가 밀어낸 액체의 무게와 같다.",
              "부력의 크기는 물체의 모양과 관계없이 항상 물체의 무게와 같다.",
              "나무가 물에 뜨는 것은 부력이 전혀 작용하지 않기 때문이다."
            ],
            answer: 1,
            hint: "물속에서 돌을 들면 공기 중보다 가볍게 느껴지지? 액체가 물체를 밀어 올리는 힘이야. 아르키메데스의 원리를 떠올려 봐.",
            explanation: "부력은 액체나 기체 속에서 물체를 위로 밀어 올리는 힘이야. 그 크기는 물체가 밀어낸 액체의 무게와 같아(아르키메데스의 원리). 나무가 물에 뜨는 것은 부력이 작용하기 때문이며, 물에 뜬 상태에서는 부력과 무게가 평형을 이뤄."
          },
          {
            code: "SC120", unitNo: 4, unitTitle: "여러 가지 힘", topic: "합력과 힘의 평형", type: "choice",
            stem: "한 물체에 오른쪽으로 10N, 왼쪽으로 4N의 힘이 동시에 작용할 때, 이 두 힘의 합력은?",
            options: ["왼쪽으로 14N", "오른쪽으로 6N", "왼쪽으로 6N", "오른쪽으로 14N"],
            answer: 1,
            hint: "두 힘이 반대 방향이면 합력의 크기는 두 힘의 차이고, 방향은 더 큰 힘의 방향을 따라.",
            explanation: "반대 방향의 두 힘의 합력은 큰 힘에서 작은 힘을 뺀 크기이고, 방향은 더 큰 힘의 방향이야. 따라서 10N − 4N = 6N, 오른쪽 방향이 돼. 참고로 두 힘의 크기가 같고 방향이 반대여서 합력이 0이면 ‘힘의 평형’ 상태야."
          }
        ]
      },

      /* ══════════════ 5단원 · 빛과 파동 (SC121–SC125) ══════════════ */
      {
        id: "SC5", unitNo: 5, title: "빛과 파동", shortTitle: "빛과 파동",
        subtitle: "반사·굴절 · 볼록/오목 거울·렌즈 · 파동과 소리의 3요소",
        codeFrom: "SC121", codeTo: "SC125",
        concept: {
          headline: "빛은 반사·굴절하며 거울과 렌즈에서 모이거나 퍼져. 소리는 매질을 통해 진동이 퍼지는 파동이고, 세기·높낮이·맵시의 3요소가 있어.",
          points: [
            { term: "빛의 반사", text: "입사각 = 반사각(둘 다 법선과 이루는 각). 평면거울은 물체와 같은 크기의 상이 좌우 대칭으로 보여." },
            { term: "빛의 굴절", text: "매질이 바뀔 때 진행 방향이 꺾임. 물→공기(빛이 나올 때): 법선에서 멀어짐 / 공기→물: 법선 쪽으로 가까워짐. 물속 물체가 실제보다 얕게 보여." },
            { term: "거울", text: "오목거울: 빛을 모음(손전등·반사경, 물체보다 큰 상) / 볼록거울: 빛을 퍼뜨림(자동차 사이드미러, 넓게 보이고 작은 상)." },
            { term: "렌즈", text: "볼록렌즈: 빛을 모음(돋보기·눈·카메라) / 오목렌즈: 빛을 퍼뜨림(항상 작은 상). ※ 볼록거울과 볼록렌즈는 역할이 반대!" },
            { term: "소리의 3요소", text: "세기 = 진폭(큰 소리), 높낮이 = 진동수(Hz, 높은 소리), 맵시(음색) = 파형." },
            { term: "소리의 전달", text: "소리는 종파로 매질이 진동하며 전달(매질자는 제자리 진동). 속력은 고체 > 액체 > 기체(공기 약 340m/s), 진공에서는 전달되지 않아." }
          ],
          diagram: SVG_LIGHT,
          diagramCaption: "물과 공기의 경계에서 빛의 반사와 굴절",
          caution: "물→공기는 법선에서 멀어짐! 볼록거울=퍼뜨림(작은 상) / 오목거울=모음, 볼록렌즈=모음 / 오목렌즈=퍼뜨림 — 거울과 렌즈의 볼록·오목을 헷갈리지 말자."
        },
        questions: [
          {
            code: "SC121", unitNo: 5, unitTitle: "빛과 파동", topic: "빛의 반사", type: "choice",
            stem: "거울에 빛이 입사각 30°로 들어올 때 반사각은? (입사각·반사각은 모두 법선과 이루는 각)",
            options: ["15°", "30°", "60°", "90°"],
            answer: 1,
            hint: "빛의 반사 법칙에서 입사각과 반사각은 어떤 관계일까? 입사각의 기준은 거울면이 아니라 법선이야.",
            explanation: "빛의 반사 법칙에 따라 반사각은 항상 입사각과 같아. 따라서 입사각이 30°이면 반사각도 30°야. 입사각·반사각은 둘 다 법선과 빛 사이의 각을 말해."
          },
          {
            code: "SC122", unitNo: 5, unitTitle: "빛과 파동", topic: "빛의 굴절", type: "choice",
            stem: "물속에서 공기 중으로 나오는 빛은 경계면에서 어떻게 진행하는가?",
            options: [
              "법선에 더 가까워지도록 꺾인다.",
              "법선에서 멀어지도록 꺾인다.",
              "굴절하지 않고 반사만 한다.",
              "거울처럼 반사각이 입사각의 2배가 된다."
            ],
            answer: 1,
            hint: "물속 물체에서 나온 빛이 공기로 나오면, 우리 눈에는 물체가 실제보다 더 얕고 가깝게 보여. 빛은 어느 쪽으로 꺾였을까?",
            explanation: "빛이 물(밀도가 큰 매질)에서 공기(밀도가 작은 매질)로 나갈 때는 법선에서 멀어지는 방향으로 꺾여. 그래서 물속 물체에서 나온 빛이 실제보다 위쪽에서 오는 것처럼 보여 물체가 실제보다 얕게, 가깝게 보이지. 반대로 공기에서 물로 들어갈 때는 법선 쪽으로 가까워져."
          },
          {
            code: "SC123", unitNo: 5, unitTitle: "빛과 파동", topic: "거울과 렌즈", type: "choice",
            stem: "자동차 사이드미러처럼 좁은 거울로 넓은 범위를 보기 위해 쓰이는 거울은?",
            options: ["볼록거울", "오목거울", "평면거울", "볼록렌즈"],
            answer: 0,
            hint: "빛을 넓게 퍼뜨려 좁은 면에 더 많은 풍경이 비치게 하는 거울이야. ‘볼록거울’과 ‘볼록렌즈’의 역할이 헷갈리지 않게 구분해 봐.",
            explanation: "볼록거울은 빛을 넓게 퍼뜨려 작은 상이 보이지만, 좁은 거울에 넓은 범위가 비치는 장점이 있어 자동차 사이드미러로 쓰여. 오목거울은 빛을 모으고 물체보다 큰 상을 보여 손전등 반사경 등에 쓰여. 볼록렌즈는 빛을 모으는 렌즈라 거울과 반대야."
          },
          {
            code: "SC124", unitNo: 5, unitTitle: "빛과 파동", topic: "소리의 3요소", type: "choice",
            stem: "소리의 높낮이를 결정하는 것으로 알맞은 것은?",
            options: ["진폭", "진동수", "파형", "소리가 전달되는 매질"],
            answer: 1,
            hint: "높은 소리는 물체가 빠르게(자주) 진동해. 1초에 몇 번 진동하는지와 관련된 것을 떠올려 봐.",
            explanation: "소리의 높낮이는 진동수(1초에 진동하는 횟수, 단위 Hz)로 결정돼. 진동수가 클수록 높은 소리가 나. 소리의 세기는 진폭, 소리의 맵시(음색)는 파형으로 결정돼."
          },
          {
            code: "SC125", unitNo: 5, unitTitle: "빛과 파동", topic: "파동과 소리의 전달", type: "choice",
            stem: "소리와 파동에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "소리는 공기 중에서 1초에 약 340m씩 진행한다.",
              "소리는 고체에서보다 진공에서 더 빠르게 전달된다.",
              "소리는 매질이 진동하며 전달되고, 매질 자체는 제자리에서 진동할 뿐 이동하지 않는다.",
              "소리의 세기가 셀수록 진폭이 크다."
            ],
            answer: 1,
            hint: "우주에서 우주선이 폭발해도 소리가 들리지 않는 이유를 떠올려 봐. 진공에는 소리를 전달할 매질이 있을까?",
            explanation: "소리는 매질이 있어야 전달되므로 진공에서는 전달되지 않아. 소리의 속력은 고체 > 액체 > 기체 순으로, 고체에서 가장 빠르고 기체(공기)에서 가장 느려. 따라서 ②가 옳지 않아. 소리가 전달될 때 매질은 제자리에서 진동할 뿐 이동하지 않고 에너지만 전달돼."
          }
        ]
      },

      /* ══════════════ 6단원 · 지권의 변화 & 광합성 기초 (SC126–SC130) ══════════════ */
      {
        id: "SC6", unitNo: 6, title: "지권의 변화 & 광합성 기초", shortTitle: "지권·광합성",
        subtitle: "지구 내부 구조 · 암석 · 판 구조론 · 광합성",
        codeFrom: "SC126", codeTo: "SC130",
        concept: {
          headline: "지구 표면은 판이 움직이며 암석과 지형을 바꾸고, 식물은 엽록체에서 빛에너지로 양분(포도당)과 산소를 만들어. 지권의 변화와 광합성의 기본 틀을 잡자.",
          points: [
            { term: "지구 내부", text: "지각(고체, 가장 얇음) → 맨틀(고체지만 아주 천천히 대류) → 외핵(액체, S파 통과 못 함) → 내핵(고체, 중심)." },
            { term: "화성암", text: "마그마가 식어 만들어짐. 화강암(심성암)·현무암(화산암) 등." },
            { term: "퇴적암", text: "물·바람에 운반되어 쌓인 것이 굳어짐. 층리·화석이 특징. 사암·셰일·석회암 등." },
            { term: "변성암", text: "암석이 열과 압력을 받아 변함. 편마암·대리암·편암 등." },
            { term: "판 구조론", text: "베게너의 대륙 이동설(해안선 일치·빙하 흔적·화석 분포)에서 출발 → 해저 확장설·판 구조론으로. 판 경계에서 지진·화산·습곡." },
            { term: "광합성", text: "엽록체에서 빛에너지를 이용해 이산화탄소 + 물 → 포도당 + 산소. (6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂) 만든 포도당은 녹말로 저장." }
          ],
          diagram: SVG_EARTH,
          diagramCaption: "지구 내부 구조(지각→맨틀→외핵→내핵)",
          caution: "화석은 퇴적암에서만! 광합성 장소는 엽록체, 재료는 CO₂(기공)와 H₂O(뿌리), 결과는 포도당(→녹말)과 산소. 아이오딘 반응은 청람색!"
        },
        questions: [
          {
            code: "SC126", unitNo: 6, unitTitle: "지권의 변화 & 광합성 기초", topic: "지구 내부 구조", type: "choice",
            stem: "지구 내부 구조에 대한 설명으로 옳은 것은?",
            options: [
              "지각은 지구 내부에서 가장 두꺼운 층이다.",
              "맨틀은 액체 상태로 외핵과 함께 활발하게 흐른다.",
              "외핵은 액체 상태이며 지진파의 S파가 통과하지 못한다.",
              "내핵은 액체 상태로 지구 중심에 있다."
            ],
            answer: 2,
            hint: "지구 내부를 겉에서 안쪽으로 지각→맨틀→외핵→내핵으로 늘어놓고, 각 층이 고체인지 액체인지, 두께는 어떤지 떠올려 봐.",
            explanation: "외핵은 액체 상태여서 S파가 통과하지 못해. 지각은 가장 바깥의 고체 층으로 가장 얇고, 맨틀은 고체이지만 아주 천천히 대류하며, 내핵은 고체 상태로 지구 중심에 있어. 따라서 ③이 옳아."
          },
          {
            code: "SC127", unitNo: 6, unitTitle: "지권의 변화 & 광합성 기초", topic: "암석의 분류", type: "choice",
            stem: "암석에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "화강암과 현무암은 마그마가 식어서 만들어진 화성암이다.",
              "석회암은 해양 생물의 껍데기 등이 쌓여 만들어진 퇴적암으로 화석이 발견될 수 있다.",
              "편마암은 열과 압력을 받아 만들어지는 변성암이다.",
              "화석은 화성암에서 주로 발견된다."
            ],
            answer: 3,
            hint: "화석은 생물이 쌓여 굳은 암석에서 발견돼. 마그마가 식어서 만들어진 암석에 생물의 흔적이 남을 수 있을까?",
            explanation: "화석은 주로 퇴적암에서 발견돼. 화성암은 마그마가 식어 만들어지며, 변성암은 열과 압력을 받아 변한 암석이야. ④가 옳지 않아."
          },
          {
            code: "SC128", unitNo: 6, unitTitle: "지권의 변화 & 광합성 기초", topic: "대륙 이동설과 판 구조론", type: "choice",
            stem: "베게너가 ‘대륙 이동설’을 주장하며 내세운 증거로 알맞지 <u>않은</u> 것은?",
            options: [
              "남아메리카와 아프리카 해안선이 퍼즐처럼 잘 맞는다.",
              "고생대 빙하의 흔적이 아프리카·인도·남아메리카 등 여러 대륙에서 발견된다.",
              "같은 종의 고생대 화석이 지금은 바다로 떨어진 대륙들에서 함께 발견된다.",
              "맨틀의 대류가 대륙을 움직인다는 것을 직접 관측했다."
            ],
            answer: 3,
            hint: "베게너는 대륙의 ‘겉모습’과 ‘화석·빙하 흔적’처럼 눈에 보이는 증거를 내세웠어. 맨틀의 대류는 훨씬 뒤에 나온 설명이야.",
            explanation: "베게너는 해안선의 일치, 빙하 흔적, 화석 분포, 산맥의 연결 등을 증거로 대륙 이동설을 주장했어. 맨틀의 대류는 그가 살던 시대에는 관측할 수 없던 것으로, 이후 해저 확장설과 판 구조론에서 판을 움직이는 원동력으로 설명된 거야. 따라서 ④가 알맞지 않아."
          },
          {
            code: "SC129", unitNo: 6, unitTitle: "지권의 변화 & 광합성 기초", topic: "광합성의 과정", type: "choice",
            stem: "광합성에 대한 설명으로 옳은 것은?",
            options: [
              "포도당과 산소를 이용해 이산화탄소와 물을 만드는 과정이다.",
              "엽록체에서 빛에너지를 이용해 이산화탄소와 물로 포도당과 산소를 만든다.",
              "빛이 없는 밤에만 일어난다.",
              "물은 잎의 기공으로 흡수하고, 이산화탄소는 뿌리로 흡수한다."
            ],
            answer: 1,
            hint: "광합성의 재료(무엇을 흡수하는지)와 결과(무엇을 만들어 내는지), 장소와 조건을 떠올려 봐. 산소는 들어오는 쪽일까, 나가는 쪽일까?",
            explanation: "광합성은 식물의 엽록체에서 빛에너지를 이용해 이산화탄소와 물로 포도당과 산소를 만드는 과정이야. 빛이 있을 때만 일어나고, 이산화탄소는 잎의 기공으로, 물은 뿌리에서 흡수해. ①은 호흡의 설명이야."
          },
          {
            code: "SC130", unitNo: 6, unitTitle: "지권의 변화 & 광합성 기초", topic: "광합성 산물 확인", type: "choice",
            stem: "광합성으로 만들어 잎에 저장되는 양분과, 아이오딘-아이오딘화 칼륨 용액으로 확인했을 때 나타나는 색을 바르게 짝지은 것은?",
            options: [
              "포도당 — 청람색",
              "녹말 — 청람색",
              "녹말 — 적갈색",
              "단백질 — 보라색"
            ],
            answer: 1,
            hint: "광합성으로 만든 포도당은 바로 쓰이거나 ‘녹말’로 바뀌어 저장돼. 아이오딘-아이오딘화 칼륨 용액은 녹말과 만나면 어떤 색이 될까?",
            explanation: "광합성으로 만든 포도당은 잎에서 녹말로 바뀌어 저장돼. 녹말은 아이오딘-아이오딘화 칼륨 용액과 반응하면 청람색으로 변해. 그래서 햇빛을 받은 잎에 이 용액을 떨어뜨리면 청람색으로 변하는 것으로 광합성이 일어났는지 확인할 수 있어."
          }
        ]
      },

{
        id: "SC7",
        unitNo: 7,
        title: "생물 분류 다시 잡기",
        shortTitle: "생물 분류 2",
        subtitle: "척추동물 5무리 · 무척추동물 · 식물 분류(포자/종자 · 겉씨/속씨)",
        codeFrom: "SC201",
        codeTo: "SC204",
        concept: {
          headline: "생물은 ‘등뼈(척추)의 유무’, ‘번식 방법(포자/종자)’, ‘씨방의 유무’ 같은 차이점을 기준으로 단계적으로 나눠.",
          points: [
            {
              term: "척추동물 5무리",
              text: "어류(아가미·비늘, 물속) · 양서류(올챙이 아가미 → 어른 폐·피부) · 파충류(비늘·껍질 있는 알, 땅) · 조류(깃털·부리) · 포유류(새끼 낳아 젖 먹임·털)."
            },
            {
              term: "헷갈림 동물",
              text: "고래·박쥐는 겉모습이 달라도 포유류, 펭귄은 헤엄쳐도 조류, 개구리는 양서류 — 모두 척추동물! 지렁이·오징어·거미·불가사리는 무척추동물."
            },
            {
              term: "무척추동물",
              text: "절지동물(곤충: 머리·가슴·배, 다리 6개 / 거미·게: 다리 8개 등) · 연체동물(조개·오징어) · 환형동물(지렁이) · 자포동물(해파리) · 극피동물(불가사리)."
            },
            {
              term: "식물 분류",
              text: "포자로 번식(이끼·고사리) ↔ 종자로 번식. 종자식물은 꽃·씨방이 없는 겉씨식물(소나무·은행나무)과 꽃·씨방이 있는 속씨식물(벚나무·장미·사과나무)로 나뉘어."
            },
            {
              term: "분류의 목표",
              text: "차이점이 큰 것부터 공통점이 많은 작은 무리로 단계적으로 나누고, 진화적으로 가까운(계통이 가까운) 생물을 묶는 것이 기본 목표야."
            }
          ],
          diagram: `
<svg viewBox="0 0 320 250" role="img" aria-label="생물 분류: 동물은 척추 유무로 척추동물(어류·양서류·파충류·조류·포유류)과 무척추동물로, 식물은 번식 방법으로 포자 식물과 종자 식물(겉씨·속씨)로 나눈다">
  <rect x="106" y="6" width="108" height="26" rx="13" fill="var(--sci-soft)" stroke="var(--sci)" stroke-width="1.5"/>
  <text x="160" y="23" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--sci)">생물 분류</text>
  <line x1="160" y1="32" x2="81" y2="44" stroke="var(--muted)" stroke-width="1.5"/>
  <line x1="160" y1="32" x2="239" y2="44" stroke="var(--muted)" stroke-width="1.5"/>
  <rect x="6" y="44" width="150" height="200" rx="12" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="81" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci)">동물 — 척추 유무</text>
  <rect x="14" y="74" width="134" height="82" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.3"/>
  <text x="22" y="92" font-size="11" font-weight="800" fill="var(--ink)">척추동물 (등뼈 O)</text>
  <text x="22" y="109" font-size="9.5" fill="var(--muted)">어류 · 양서류 · 파충류</text>
  <text x="22" y="124" font-size="9.5" fill="var(--muted)">조류 · 포유류</text>
  <text x="22" y="142" font-size="8.5" font-weight="700" fill="var(--sci)">고래·박쥐=포유류, 펭귄=조류</text>
  <rect x="14" y="164" width="134" height="72" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.3"/>
  <text x="22" y="182" font-size="11" font-weight="800" fill="var(--ink)">무척추동물 (등뼈 X)</text>
  <text x="22" y="199" font-size="9.5" fill="var(--muted)">절지동물: 곤충·거미·게·새우</text>
  <text x="22" y="214" font-size="9.5" fill="var(--muted)">연체동물: 조개·오징어</text>
  <text x="22" y="229" font-size="9.5" fill="var(--muted)">지렁이·해파리·불가사리</text>
  <rect x="164" y="44" width="150" height="200" rx="12" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="239" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci)">식물 — 번식 방법</text>
  <rect x="172" y="74" width="134" height="48" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.3"/>
  <text x="180" y="92" font-size="11" font-weight="800" fill="var(--ink)">포자 식물</text>
  <text x="180" y="109" font-size="9" fill="var(--muted)">이끼 · 고사리 (꽃·종자 X)</text>
  <rect x="172" y="130" width="134" height="106" rx="10" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.3"/>
  <text x="180" y="148" font-size="11" font-weight="800" fill="var(--ink)">종자 식물</text>
  <text x="180" y="166" font-size="9.5" font-weight="700" fill="var(--ink)">겉씨: 소나무 · 은행나무</text>
  <text x="180" y="180" font-size="8.5" fill="var(--muted)">꽃 X · 씨방 없이 씨를 만듦</text>
  <text x="180" y="200" font-size="9.5" font-weight="700" fill="var(--ink)">속씨: 벚나무 · 장미</text>
  <text x="180" y="214" font-size="8.5" fill="var(--muted)">꽃 O · 씨방 안에 씨를 만듦</text>
  <text x="180" y="230" font-size="8.5" fill="var(--muted)">사과나무도 속씨식물!</text>
</svg>`,
          diagramCaption: "생물 분류 — 동물은 척추 유무, 식물은 번식 방법으로 나눠",
          caution: "‘물에 사는 동물=어류’, ‘나는 동물=조류’가 아니야! 고래·박쥐=포유류, 펭귄=조류. 소나무·은행나무는 꽃이 없어도 종자로 번식하는 겉씨식물이야."
        },
        questions: [
          {
            code: "SC201",
            unitNo: 7,
            unitTitle: "생물 분류 다시 잡기",
            topic: "식물 분류 — 겉씨/속씨",
            type: "choice",
            stem: "다음 중 겉씨식물과 속씨식물을 바르게 나눈 것은?",
            options: [
              "겉씨식물: 소나무, 은행나무 / 속씨식물: 벚나무, 사과나무",
              "겉씨식물: 벚나무, 사과나무 / 속씨식물: 소나무, 은행나무",
              "겉씨식물: 이끼, 고사리 / 속씨식물: 소나무, 은행나무",
              "겉씨식물: 장미, 사과나무 / 속씨식물: 고사리, 이끼"
            ],
            answer: 0,
            hint: "겉씨식물은 꽃이 없고 씨방 없이 ‘맨씨앗’을 만들어. 소나무·은행나무처럼 우리 주변에서 흔히 보는 바늘잎·은행잎 나무를 떠올려 봐. 이끼와 고사리는 애초에 꽃도 종자도 없지.",
            explanation: "①이 옳아. 소나무와 은행나무는 꽃이 없고 씨방 없이 씨를 만드는 겉씨식물이고, 벚나무·사과나무·장미는 꽃이 피고 씨방 안에 씨를 만드는 속씨식물이야. 이끼와 고사리는 포자로 번식하는 식물이라 종자식물이 아니야."
          },
          {
            code: "SC202",
            unitNo: 7,
            unitTitle: "생물 분류 다시 잡기",
            topic: "척추동물 5무리",
            type: "choice",
            stem: "다음 중 동물의 무리와 그 특징을 바르게 짝지은 것은?",
            options: [
              "펭귄 — 어류: 아가미로 숨 쉬고 비늘로 덮여 있다.",
              "박쥐 — 조류: 깃털과 날개가 있어 하늘을 난다.",
              "개구리 — 파충류: 비늘로 덮인 피부로 땅 위에서만 산다.",
              "고래 — 포유류: 새끼를 낳아 젖을 먹인다."
            ],
            answer: 3,
            hint: "겉모습이나 사는 곳이 아니라 ‘숨 쉬는 방법, 새끼 키우는 방법, 몸을 덮은 것’을 기준으로 떠올려 봐. 펭귄은 헤엄치지만 폐로 숨 쉬고 깃털이 있지.",
            explanation: "④가 옳아. 고래는 물속에 살아도 폐로 숨 쉬고 새끼를 낳아 젖을 먹이는 포유류야. 펭귄은 아가미가 아니라 폐로 숨 쉬고 깃털·날개가 있는 조류이고, 박쥐는 털이 있고 새끼에게 젖을 먹이는 포유류이며, 개구리는 어릴 때 아가미·어른이 되면 폐와 피부로 숨 쉬는 양서류야."
          },
          {
            code: "SC203",
            unitNo: 7,
            unitTitle: "생물 분류 다시 잡기",
            topic: "절지동물 — 곤충과 거미",
            type: "choice",
            stem: "다음 중 곤충과 거미에 대한 설명으로 옳은 것은?",
            options: [
              "거미는 몸이 머리·가슴·배로 나뉘고 다리가 6개이다.",
              "곤충과 거미는 모두 등뼈가 있는 척추동물이다.",
              "곤충은 몸이 머리·가슴·배 세 부분으로 나뉘고, 다리가 6개이다.",
              "게와 새우는 곤충과 같은 무리로, 다리가 6개이다."
            ],
            answer: 2,
            hint: "사슴벌레·개미·나비를 떠올려 봐. 머리·가슴·배로 나뉘고 다리가 6개인 동물이 곤충이야. 거미는 다리가 몇 개였지?",
            explanation: "③이 옳아. 곤충은 머리·가슴·배 세 부분, 다리 6개(가슴에 붙음)에 보통 날개가 있어. 거미는 머리·가슴 부분과 배의 두 부분, 다리 8개로 곤충과 다른 절지동물이고, 곤충·거미·게·새우는 모두 등뼈가 없는 무척추동물(절지동물)이야."
          },
          {
            code: "SC204",
            unitNo: 7,
            unitTitle: "생물 분류 다시 잡기",
            topic: "생물 분류 기준과 계통",
            type: "choice",
            stem: "생물 분류에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "차이점이 큰 것부터 공통점이 많은 작은 무리로 단계적으로 나눈다.",
              "같은 ‘종’은 같은 지역에 살며 서로 교배해 번식 능력이 있는 자손을 낳을 수 있는 생물들의 집단이다.",
              "겉모습이 닮은 생물은 모두 가까운 계통이므로 같은 무리로 분류한다.",
              "진화적으로 가까운 생물, 곧 유연관계가 가까운 생물을 묶는 것이 분류의 기본 목표이다."
            ],
            answer: 2,
            hint: "겉모습은 환경에 따라 닮을 수 있어(고래는 물고기처럼 생겼지만 포유류). 분류의 기준은 ‘얼마나 가까운 친척인가(계통)’라는 점을 떠올려 봐.",
            explanation: "③이 옳지 않아. 고래는 물고기처럼 생겼지만 포유류이고, 박쥐의 날개와 곤충의 날개는 겉모습만 비슷할 뿐 가까운 계통이 아니야. 분류는 겉모습의 유사함만이 아니라 진화적 유연관계(계통)가 가까운 생물을 묶는 것을 기본 목표로 해. ①·②·④는 옳아."
          }
        ]
      },

{
        id: "SC8",
        unitNo: 8,
        title: "물질의 상태 변화 다시 잡기",
        shortTitle: "상태 변화 2",
        subtitle: "입자 배열·운동 · 열출입(흡수/방출) · 물과 얼음의 부피·밀도",
        codeFrom: "SC205",
        codeTo: "SC208",
        concept: {
          headline: "상태 변화는 입자의 배열과 운동이 바뀌는 현상. 열을 흡수하면 입자 운동이 활발해지고(고→액→기), 방출하면 둔해져. 질량은 그대로, 부피와 밀도는 달라져.",
          points: [
            {
              term: "입자 배열·운동",
              text: "고체=규칙적으로 배열되어 제자리에서 진동만, 액체=서로 가깝지만 불규칙하게 미끄러지듯 이동, 기체=아주 멀리 떨어져 자유롭게 운동."
            },
            {
              term: "열 흡수",
              text: "융해(고→액) · 기화(액→기) · 고→기 승화. 입자가 활발해지는 방향이라 열을 흡수해(드라이아이스가 사라지는 것)."
            },
            {
              term: "열 방출",
              text: "응고(액→고) · 액화(기→액) · 기→고 승화(냉동실 성에). 입자 운동이 둔해지는 방향이라 열을 방출해."
            },
            {
              term: "물 → 얼음",
              text: "물 분자가 육각형으로 배열되며 사이에 빈 공간 → 부피가 약 9% 커짐. 분자 수는 그대로라 질량 일정 → 밀도 감소 → 얼음이 물 위에 뜸(물은 4℃에서 밀도 최대)."
            },
            {
              term: "헷갈림",
              text: "수증기는 눈에 보이지 않아! 흰 ‘김’·입김·유리창에 낀 뿌연 것은 수증기가 액화한 작은 물방울이야."
            }
          ],
          diagram: `
<svg viewBox="0 0 320 192" role="img" aria-label="상태 변화 삼각형: 융해·기화와 고체에서 기체로 가는 승화는 열을 흡수하고, 응고·액화와 기체에서 고체로 가는 승화는 열을 방출한다. 물은 얼면 부피가 커지고 밀도가 작아진다">
  <defs>
    <marker id="arrSC8f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--sci)"/></marker>
    <marker id="arrSC8r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--kor)"/></marker>
  </defs>
  <text x="160" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">열 흡수(→) = 입자 운동 활발 · 열 방출(←) = 둔해짐</text>
  <rect x="4" y="38" width="76" height="42" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="42" y="58" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">고체</text>
  <text x="42" y="72" text-anchor="middle" font-size="8.5" fill="var(--muted)">규칙적 배열</text>
  <rect x="122" y="38" width="76" height="42" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="160" y="58" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">액체</text>
  <text x="160" y="72" text-anchor="middle" font-size="8.5" fill="var(--muted)">불규칙 · 이동</text>
  <rect x="240" y="38" width="76" height="42" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="278" y="58" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">기체</text>
  <text x="278" y="72" text-anchor="middle" font-size="8.5" fill="var(--muted)">멀리 · 자유 운동</text>
  <line x1="84" y1="52" x2="117" y2="52" stroke="var(--sci)" stroke-width="2" marker-end="url(#arrSC8f)"/>
  <text x="101" y="45" text-anchor="middle" font-size="8" font-weight="700" fill="var(--sci)">융해·흡수</text>
  <line x1="118" y1="68" x2="85" y2="68" stroke="var(--kor)" stroke-width="2" marker-end="url(#arrSC8r)"/>
  <text x="101" y="82" text-anchor="middle" font-size="8" font-weight="700" fill="var(--kor)">응고·방출</text>
  <line x1="202" y1="52" x2="235" y2="52" stroke="var(--sci)" stroke-width="2" marker-end="url(#arrSC8f)"/>
  <text x="219" y="45" text-anchor="middle" font-size="8" font-weight="700" fill="var(--sci)">기화·흡수</text>
  <line x1="236" y1="68" x2="203" y2="68" stroke="var(--kor)" stroke-width="2" marker-end="url(#arrSC8r)"/>
  <text x="219" y="82" text-anchor="middle" font-size="8" font-weight="700" fill="var(--kor)">액화·방출</text>
  <path d="M14 82 L14 112 L310 112 L310 84" fill="none" stroke="var(--sci)" stroke-width="2" marker-end="url(#arrSC8f)"/>
  <text x="160" y="107" text-anchor="middle" font-size="9" font-weight="800" fill="var(--sci)">고 → 기 승화 (열 흡수)</text>
  <path d="M306 84 L306 132 L10 132 L10 84" fill="none" stroke="var(--kor)" stroke-width="2" marker-end="url(#arrSC8r)"/>
  <text x="160" y="148" text-anchor="middle" font-size="9" font-weight="800" fill="var(--kor)">기 → 고 승화 (열 방출 · 성에)</text>
  <text x="160" y="169" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">물 → 얼음: 부피 약 9% 커짐 · 질량 그대로</text>
  <text x="160" y="185" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">→ 밀도 작아짐 → 얼음이 물 위에 뜬다</text>
</svg>`,
          diagramCaption: "상태 변화 6가지와 열출입 · 물이 얼 때의 부피·밀도",
          caution: "수증기(눈에 안 보임)와 물방울(흰 김)을 구분! 물이 얼면 부피 ↑·질량 그대로·밀도 ↓. 대부분의 물질은 액체→고체일 때 부피가 줄지만 물은 예외야."
        },
        questions: [
          {
            code: "SC205",
            unitNo: 8,
            unitTitle: "물질의 상태 변화 다시 잡기",
            topic: "물이 얼 때의 입자 배열",
            type: "choice",
            stem: "물이 얼음으로 변할 때의 변화를 바르게 설명한 것은?",
            options: [
              "물 분자의 수가 늘어나 부피가 커진다.",
              "물 분자가 육각형 모양으로 배열되며 사이에 빈 공간이 생겨 부피가 커진다.",
              "물 분자가 더 활발하게 움직여 부피가 커진다.",
              "물 분자 사이의 거리가 가까워져 부피가 작아지고 밀도가 커진다."
            ],
            answer: 1,
            hint: "물이 어는 것은 액체→고체, 열을 내보내는 변화야. 분자의 수는 그대로인데 부피가 커졌다면, 분자 사이에 무엇이 생겼을까?",
            explanation: "②가 옳아. 물은 얼 때 분자들이 규칙적인 육각형 모양으로 배열되면서 분자 사이에 빈 공간이 생겨 부피가 약 9% 커져. 분자 수(=질량)는 그대로이고 부피만 커지므로 밀도는 작아져 얼음이 물 위에 떠. 열을 방출하는 변화라 분자의 운동은 오히려 둔해져."
          },
          {
            code: "SC206",
            unitNo: 8,
            unitTitle: "물질의 상태 변화 다시 잡기",
            topic: "열을 흡수·방출하는 상태 변화",
            type: "choice",
            stem: "위 〈보기〉에서 열을 <u>방출</u>하는 상태 변화만을 고른 것은?",
            options: [
              "ㄱ, ㄴ",
              "ㄱ, ㄷ",
              "ㄴ, ㄹ",
              "ㄷ, ㄹ"
            ],
            answer: 3,
            hint: "입자가 더 활발해지는 방향(고체→액체→기체)은 열을 흡수, 반대 방향(기체→액체→고체)은 열을 방출해. ㄷ·ㄹ이 각각 어느 방향인지 확인해 봐.",
            explanation: "④가 옳아. ㄷ은 수증기(기체)→물방울(액체)로 액화, ㄹ은 수증기(기체)→성에(고체)로 기→고 승화이며 둘 다 열을 방출해. ㄱ은 융해(고→액), ㄴ은 기화(액→기)로 열을 흡수하는 변화야.",
            box: "<div class=\"box\"><b>〈보기〉</b><div class=\"box-line\">ㄱ. 얼음이 녹아 물이 된다.</div><div class=\"box-line\">ㄴ. 젖은 빨래가 마른다.</div><div class=\"box-line\">ㄷ. 수증기가 유리창에 닿아 물방울이 된다.</div><div class=\"box-line\">ㄹ. 냉동실 벽에 성에가 낀다.</div></div>"
          },
          {
            code: "SC207",
            unitNo: 8,
            unitTitle: "물질의 상태 변화 다시 잡기",
            topic: "물과 얼음의 질량·부피·밀도",
            type: "choice",
            stem: "물 100g을 얼렸더니 얼음의 부피가 약 109mL가 되었다. 이에 대한 설명으로 옳은 것은? (물 100g의 부피는 100mL)",
            options: [
              "얼음의 질량은 100g 그대로이고, 밀도는 물보다 작아졌다.",
              "얼음의 질량은 100g 그대로이고, 밀도는 물보다 커졌다.",
              "얼음의 질량은 109g으로 늘어났다.",
              "얼음의 부피가 커진 것은 물 분자의 수가 늘어났기 때문이다."
            ],
            answer: 0,
            hint: "질량은 물질의 양(입자 수)이라 상태가 변해도 그대로야. 부피가 커졌다면 밀도 = 질량 ÷ 부피는 어떻게 될까?",
            explanation: "①이 옳아. 상태가 변해도 물 분자의 수는 그대로이므로 질량은 100g으로 일정해. 부피가 100mL에서 약 109mL로 커졌으니 밀도(질량÷부피)는 작아지고(약 0.92g/mL), 그래서 얼음이 물 위에 떠. 참고로 물은 4℃에서 밀도가 가장 커."
          },
          {
            code: "SC208",
            unitNo: 8,
            unitTitle: "물질의 상태 변화 다시 잡기",
            topic: "상태 변화 종합 — 옳지 않은 것",
            type: "choice",
            stem: "상태 변화에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "수증기는 눈에 보이지 않고, 흰 ‘김’은 수증기가 액화한 작은 물방울이다.",
              "상태 변화가 일어나도 물질을 이루는 입자의 수는 변하지 않는다.",
              "드라이아이스가 사라지는 것은 고체에서 기체로 곧바로 승화하며 열을 흡수하는 현상이다.",
              "액체가 고체로 변할 때는 항상 부피가 줄어든다."
            ],
            answer: 3,
            hint: "‘항상’이라는 말이 나오면 예외를 떠올려 봐. 대부분의 물질은 액체→고체가 되면 부피가 줄지만, 우리 주변의 아주 중요한 물질은 반대였지?",
            explanation: "④가 옳지 않아. 대부분의 물질은 액체→고체가 되면 부피가 줄지만, 물은 얼 때 부피가 약 9% 커져(예외). ①~③은 모두 옳아. 승화는 열을 흡수하는 경우(드라이아이스·고→기)와 방출하는 경우(성에·기→고)가 있어."
          }
        ]
      },

{
        id: "SC9",
        unitNo: 9,
        title: "원소·이온과 화학 반응",
        shortTitle: "이온·화학 반응",
        subtitle: "원소 vs 화합물 · 양이온/음이온 · 이온 화합물 · 화학 반응식과 질량 보존",
        codeFrom: "SC209",
        codeTo: "SC212",
        concept: {
          headline: "원소가 결합해 화합물이 되고, 원자가 전자를 잃거나 얻으면 이온이 돼. 화학 반응에서는 원자의 종류와 수가 그대로여서 질량이 보존돼.",
          points: [
            {
              term: "원소 vs 화합물",
              text: "원소=한 종류의 원자로만 된 물질(산소 O₂, 구리 Cu, 수소 H₂). 화합물=두 종류 이상의 원소가 일정한 비율로 결합한 물질(물 H₂O, 이산화 탄소 CO₂, 소금 NaCl)."
            },
            {
              term: "원소 기호·분자",
              text: "H₂O 1분자 = 수소 원자 2개 + 산소 원자 1개. 앞의 큰 숫자는 분자 수 — 2H₂O는 물 분자 2개(수소 원자 4개, 산소 원자 2개)."
            },
            {
              term: "이온",
              text: "원자가 전자를 잃으면 (+)전하 양이온(Na⁺ · Mg²⁺는 전자 2개 잃음), 얻으면 (−)전하 음이온(Cl⁻ · O²⁻는 전자 2개 얻음). 이온식의 윗첨자 = 전하(잃거나 얻은 전자 수)."
            },
            {
              term: "이온 화합물",
              text: "양이온과 음이온이 전기적 인력으로 결합. 전체 전하가 0이 되게 수를 맞춰 — Mg²⁺ 1개 + Cl⁻ 2개 = MgCl₂."
            },
            {
              term: "화학 반응·질량 보존",
              text: "화학 변화는 성질이 다른 새 물질이 생기는 변화(녹이 슴, 연소). 화학 반응식에서 반응 전후 원자의 종류와 수가 같아 → 질량 보존 법칙. 2H₂ + O₂ → 2H₂O(수소 원자 4개, 산소 원자 2개 그대로)."
            }
          ],
          diagram: `
<svg viewBox="0 0 320 192" role="img" aria-label="이온의 형성: 나트륨 원자가 전자 1개를 잃으면 Na+ 양이온, 염소 원자가 전자 1개를 얻으면 Cl- 음이온이 된다">
  <defs>
    <marker id="arrSC9" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--sci)"/></marker>
  </defs>
  <text x="10" y="20" font-size="10.5" font-weight="800" fill="var(--ink)">① 전자를 잃으면 (+) 양이온</text>
  <rect x="8" y="30" width="92" height="40" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="54" y="48" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">Na 원자</text>
  <text x="54" y="62" text-anchor="middle" font-size="8.5" fill="var(--muted)">전자 11 · 양성자 11</text>
  <line x1="104" y1="52" x2="137" y2="52" stroke="var(--sci)" stroke-width="2" marker-end="url(#arrSC9)"/>
  <text x="121" y="45" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--sci)">전자 1개</text>
  <text x="121" y="66" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--sci)">잃음</text>
  <rect x="142" y="30" width="170" height="40" rx="10" fill="var(--sci-soft)" stroke="var(--sci)" stroke-width="1.5"/>
  <text x="227" y="48" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci)">Na⁺ (양이온)</text>
  <text x="227" y="62" text-anchor="middle" font-size="8.5" fill="var(--muted)">전자 10 &lt; 양성자 11 → (+)전하</text>
  <text x="10" y="96" font-size="10.5" font-weight="800" fill="var(--ink)">② 전자를 얻으면 (−) 음이온</text>
  <rect x="8" y="106" width="92" height="40" rx="10" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="54" y="124" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">Cl 원자</text>
  <text x="54" y="138" text-anchor="middle" font-size="8.5" fill="var(--muted)">전자 17 · 양성자 17</text>
  <line x1="104" y1="128" x2="137" y2="128" stroke="var(--sci)" stroke-width="2" marker-end="url(#arrSC9)"/>
  <text x="121" y="121" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--sci)">전자 1개</text>
  <text x="121" y="142" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--sci)">얻음</text>
  <rect x="142" y="106" width="170" height="40" rx="10" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1.5"/>
  <text x="227" y="124" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--warn)">Cl⁻ (음이온)</text>
  <text x="227" y="138" text-anchor="middle" font-size="8.5" fill="var(--muted)">전자 18 &gt; 양성자 17 → (−)전하</text>
  <text x="160" y="168" text-anchor="middle" font-size="9" font-weight="700" fill="var(--ink)">Mg²⁺(전자 2개 잃음) · O²⁻(전자 2개 얻음)</text>
  <text x="160" y="185" text-anchor="middle" font-size="9" font-weight="800" fill="var(--sci)">Mg²⁺ 1개 + Cl⁻ 2개 → MgCl₂ (전하 합 0)</text>
</svg>`,
          diagramCaption: "이온의 형성 — 전자를 잃으면 양이온, 얻으면 음이온",
          caution: "윗첨자는 ‘전하’! Mg²⁺는 전자 2개를 잃은 양이온, O²⁻는 전자 2개를 얻은 음이온. 전자를 잃으면 (+) 양이온이라는 방향을 헷갈리지 마."
        },
        questions: [
          {
            code: "SC209",
            unitNo: 9,
            unitTitle: "원소·이온과 화학 반응",
            topic: "원소와 화합물 구분",
            type: "choice",
            stem: "다음 중 화합물만 바르게 묶은 것은?",
            options: [
              "산소, 구리",
              "수소, 소금",
              "물, 이산화 탄소",
              "구리, 산화 구리"
            ],
            answer: 2,
            hint: "한 종류의 원자로만 되어 있으면 원소, 두 종류 이상의 원소가 결합해 있으면 화합물이야. ‘소금’(염화 나트륨)과 ‘산화 구리’의 이름 속에 여러 원소가 들어 있지?",
            explanation: "③이 옳아. 물(H₂O)과 이산화 탄소(CO₂)는 각각 수소와 산소, 탄소와 산소가 결합한 화합물이야. 산소(O₂)·구리(Cu)·수소(H₂)는 원소이고, 소금(NaCl)과 산화 구리(CuO)는 화합물이라 ②·④처럼 원소와 섞이면 ‘화합물만’이 아니며 ①은 원소만 묶은 거야."
          },
          {
            code: "SC210",
            unitNo: 9,
            unitTitle: "원소·이온과 화학 반응",
            topic: "이온의 형성 — 양이온/음이온",
            type: "choice",
            stem: "다음 중 이온에 대한 설명으로 옳은 것은?",
            options: [
              "원자가 전자를 잃으면 음이온이 된다.",
              "마그네슘 원자가 전자 2개를 잃으면 Mg²⁺ 양이온이 된다.",
              "염소 원자가 전자 1개를 잃으면 Cl⁻ 음이온이 된다.",
              "이온식에서 윗첨자 2−는 전자를 2개 잃었다는 뜻이다."
            ],
            answer: 1,
            hint: "전자를 잃으면 (+)전하(양이온), 얻으면 (−)전하(음이온)야. 윗첨자는 ‘전하’를 뜻하고, Mg²⁺의 2+는 전자 2개를 잃었다는 뜻이야.",
            explanation: "②가 옳아. 마그네슘 원자는 전자 2개를 잃어 Mg²⁺ 양이온이 돼. ①은 반대(전자를 잃으면 양이온), ③ 염소는 전자 1개를 ‘얻어’ Cl⁻ 음이온이 되고, ④ 윗첨자 2−는 전자 2개를 ‘얻었다’는 뜻이야."
          },
          {
            code: "SC211",
            unitNo: 9,
            unitTitle: "원소·이온과 화학 반응",
            topic: "질량 보존 법칙 계산",
            type: "choice",
            stem: "탄산 칼슘 10g을 가열했더니 이산화 탄소 4.4g과 산화 칼슘이 남았다. 남은 산화 칼슘의 질량은?",
            options: [
              "5.6g",
              "4.4g",
              "10g",
              "14.4g"
            ],
            answer: 0,
            hint: "화학 반응이 일어나도 원자는 없어지지 않아(질량 보존 법칙). 반응 전 질량의 합 = 반응 후 생성물 질량의 합이야. 10g = 4.4g + (산화 칼슘) →?",
            explanation: "① 5.6g이 옳아. 탄산 칼슘 10g이 이산화 탄소 4.4g과 산화 칼슘으로 분해됐으므로 질량 보존 법칙에 따라 10g = 4.4g + (산화 칼슘) → 산화 칼슘 = 5.6g이야. 원자의 종류와 수, 질량은 반응 전후로 같아."
          },
          {
            code: "SC212",
            unitNo: 9,
            unitTitle: "원소·이온과 화학 반응",
            topic: "이온 화합물과 화학 반응식",
            type: "choice",
            stem: "다음 중 이온 화합물과 화학 반응에 대한 설명으로 옳지 <u>않은</u> 것은?",
            options: [
              "염화 마그네슘은 Mg²⁺ 1개와 Cl⁻ 2개가 결합해 전체 전하가 0이 된다.",
              "2H₂ + O₂ → 2H₂O에서 반응 전후 수소 원자 4개, 산소 원자 2개로 원자 수가 같다.",
              "철이 산소와 만나 녹이 슬면 철과 다른 새 물질인 산화 철이 생긴다.",
              "화학 반응이 일어나면 원자의 종류가 다른 원자로 바뀌므로 질량이 달라질 수 있다."
            ],
            answer: 3,
            hint: "화학 반응에서 ‘원자의 종류와 수’가 바뀔까? 원자들은 다른 원자로 바뀌지 않고 자리만 바꿔 결합해. 그래서 질량이 보존돼.",
            explanation: "④가 옳지 않아. 화학 반응은 원자의 종류와 수가 그대로인 채 결합 방식만 바뀌는 것이므로 질량이 보존돼. ①은 이온 화합물 MgCl₂의 전하 균형(2+ + 2×1− = 0), ②는 수소 원자 4개·산소 원자 2개가 그대로인 화학 반응식, ③은 철이 산화 철로 변하는 화학 변화의 예야."
          }
        ]
      },

{
        id: "SC10",
        unitNo: 10,
        title: "소화와 유전 기초",
        shortTitle: "소화·유전",
        subtitle: "소화 효소와 최종 산물 · 영양소 검출 · 유전 용어 · 멘델 3:1",
        codeFrom: "SC213",
        codeTo: "SC216",
        concept: {
          headline: "소화는 큰 영양소를 흡수할 수 있는 작은 단위로 쪼개는 과정, 유전은 부모의 유전자가 생식세포를 통해 자손에 전해지는 것.",
          points: [
            {
              term: "녹말 소화",
              text: "아밀레이스(침·이자액) → 엿당 → 말타아제(소장) → 포도당."
            },
            {
              term: "단백질·지방 소화",
              text: "단백질: 펩신(위) → 트립신(소장) → 아미노산. 지방: 담즙으로 유화(소화 효소 아님!) → 라이페이스(이자액) → 지방산 + 글리세롤."
            },
            {
              term: "영양소 검출",
              text: "녹말 + 아이오딘-아이오딘화 칼륨 → 청람색 · 단백질 + 뷰렛 → 보라색 · 지방 + 수단Ⅲ → 선홍색 · 포도당 + 베네딕트 → 황적색."
            },
            {
              term: "유전 용어",
              text: "형질=겉으로 드러나는 특징. 대립유전자=한 형질을 결정하는 한 쌍의 유전자(A와 a). 유전자형=AA·Aa·aa, 표현형=겉에 나타난 모습. 우성(A)·열성(a), 순종 AA·aa · 잡종 Aa."
            },
            {
              term: "멘델의 법칙",
              text: "순종 둥근(RR) × 주름(rr) → F1 모두 둥근(Rr) → F1끼리 교배 F2는 유전자형 RR:Rr:rr = 1:2:1, 표현형 둥근:주름 = 3:1."
            }
          ],
          diagram: `
<svg viewBox="0 0 320 222" role="img" aria-label="소화: 녹말은 아밀레이스와 말타아제를 거쳐 포도당, 단백질은 펩신과 트립신을 거쳐 아미노산, 지방은 담즙으로 유화된 뒤 라이페이스로 지방산과 글리세롤이 된다. 유전: Rr 곱하기 Rr에서 유전자형 RR 대 Rr 대 rr 은 1 대 2 대 1, 표현형 둥근 대 주름은 3 대 1">
  <text x="10" y="18" font-size="10.5" font-weight="800" fill="var(--sci)">① 소화 — 영양소를 흡수할 수 있는 단위로</text>
  <rect x="6" y="26" width="308" height="88" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="16" y="47" font-size="10" font-weight="800" fill="var(--ink)">녹말</text>
  <text x="46" y="47" font-size="9.5" fill="var(--sci)">→ 엿당 → 포도당</text>
  <text x="150" y="47" font-size="8" fill="var(--muted)">아밀레이스(침·이자액) → 말타아제(소장)</text>
  <text x="16" y="72" font-size="10" font-weight="800" fill="var(--ink)">단백질</text>
  <text x="52" y="72" font-size="9.5" fill="var(--sci)">→ 아미노산</text>
  <text x="150" y="72" font-size="8" fill="var(--muted)">펩신(위) → 트립신(소장)</text>
  <text x="16" y="97" font-size="10" font-weight="800" fill="var(--ink)">지방</text>
  <text x="46" y="97" font-size="9.5" fill="var(--sci)">→ 지방산 + 글리세롤</text>
  <text x="150" y="97" font-size="8" fill="var(--muted)">담즙(유화·효소 X) → 라이페이스(이자액)</text>
  <text x="10" y="134" font-size="10.5" font-weight="800" fill="var(--sci)">② 유전 — Rr × Rr 교배 (F1끼리)</text>
  <text x="79" y="148" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted)">R</text>
  <text x="109" y="148" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted)">r</text>
  <text x="50" y="171" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted)">R</text>
  <text x="50" y="201" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted)">r</text>
  <rect x="64" y="152" width="30" height="30" fill="var(--sci-soft)" stroke="var(--line)" stroke-width="1.3"/>
  <rect x="94" y="152" width="30" height="30" fill="var(--sci-soft)" stroke="var(--line)" stroke-width="1.3"/>
  <rect x="64" y="182" width="30" height="30" fill="var(--sci-soft)" stroke="var(--line)" stroke-width="1.3"/>
  <rect x="94" y="182" width="30" height="30" fill="var(--warn-soft)" stroke="var(--line)" stroke-width="1.3"/>
  <text x="79" y="172" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">RR</text>
  <text x="109" y="172" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">Rr</text>
  <text x="79" y="202" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">Rr</text>
  <text x="109" y="202" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">rr</text>
  <text x="138" y="164" font-size="9.5" fill="var(--ink)">유전자형 RR : Rr : rr</text>
  <text x="138" y="181" font-size="11.5" font-weight="800" fill="var(--ink)">= 1 : 2 : 1</text>
  <text x="138" y="201" font-size="10.5" font-weight="800" fill="var(--sci)">표현형 둥근 : 주름 = 3 : 1</text>
  <text x="138" y="216" font-size="8.5" fill="var(--muted)">둥근(R)이 주름(r)보다 우성 · rr만 주름</text>
</svg>`,
          diagramCaption: "소화 효소와 최종 산물 · Rr × Rr 교배(3:1)",
          caution: "담즙은 소화 효소가 아니라 지방을 잘게 흩어지게(유화) 하는 액체! 생식세포에는 대립유전자 중 하나만 들어가고, F2에서 주름(rr)은 1/4(25%)이야."
        },
        questions: [
          {
            code: "SC213",
            unitNo: 10,
            unitTitle: "소화와 유전 기초",
            topic: "녹말 소화 효소와 산물",
            type: "choice",
            stem: "녹말이 포도당까지 소화되는 과정에 관여하는 소화 효소를 순서대로 바르게 짝지은 것은?",
            options: [
              "아밀레이스 → 말타아제",
              "펩신 → 트립신",
              "라이페이스 → 아밀레이스",
              "말타아제 → 트립신"
            ],
            answer: 0,
            hint: "녹말은 먼저 침과 이자액의 아밀레이스에 의해 엿당이 되고, 다시 소장에서 말타아제에 의해 포도당이 돼. 펩신·트립신은 무슨 영양소를 소화할까?",
            explanation: "①이 옳아. 녹말은 아밀레이스(침·이자액)에 의해 엿당으로, 엿당은 말타아제(소장)에 의해 포도당으로 분해돼. 펩신·트립신은 단백질을 아미노산까지 분해하는 효소이고, 라이페이스는 지방을 지방산과 글리세롤로 분해해."
          },
          {
            code: "SC214",
            unitNo: 10,
            unitTitle: "소화와 유전 기초",
            topic: "지방의 소화와 담즙",
            type: "choice",
            stem: "지방의 소화에 대한 설명으로 옳은 것은?",
            options: [
              "담즙에는 지방을 분해하는 소화 효소가 들어 있다.",
              "담즙이 지방을 잘게 흩어지게 해(유화) 라이페이스가 작용하기 쉽게 한다.",
              "지방은 아밀레이스에 의해 아미노산으로 분해된다.",
              "단백질은 라이페이스에 의해 지방산과 글리세롤로 분해된다."
            ],
            answer: 1,
            hint: "담즙은 간에서 만들어져 쓸개에 저장되는 액체야. 효소가 아니라 ‘기름때를 잘게 쪼개는 세제’ 같은 역할을 해. 지방을 실제로 분해하는 효소는 이자액의 라이페이스지.",
            explanation: "②가 옳아. 담즙은 소화 효소가 없지만 지방을 작은 방울로 잘게 흩어지게 해(유화) 라이페이스가 작용할 수 있는 표면적을 넓혀 줘. 지방은 라이페이스에 의해 지방산과 글리세롤로, 단백질은 펩신·트립신에 의해 아미노산으로, 녹말은 아밀레이스·말타아제에 의해 포도당으로 분해돼."
          },
          {
            code: "SC215",
            unitNo: 10,
            unitTitle: "소화와 유전 기초",
            topic: "유전 용어 — 유전자형·표현형",
            type: "choice",
            stem: "완두의 둥근 씨앗 유전자를 R(우성), 주름진 씨앗 유전자를 r(열성)이라고 하자. 유전자형이 Rr인 완두에 대한 설명으로 옳은 것은?",
            options: [
              "표현형은 주름진 씨앗이고, 순종이다.",
              "유전자형 Rr을 ‘표현형’이라고 한다.",
              "생식세포에는 R와 r가 함께 들어 있다.",
              "표현형은 둥근 씨앗이고, 잡종이다."
            ],
            answer: 3,
            hint: "유전자형은 기호(RR·Rr·rr)로 나타낸 유전 구성, 표현형은 겉으로 드러난 모습(둥근/주름)이야. 우성 R이 하나만 있어도 R의 형질이 겉으로 나타나. 생식세포에는 대립유전자 중 하나만 들어가.",
            explanation: "④가 옳아. Rr은 우성 R과 열성 r를 하나씩 가진 잡종(순종이 아님)이고, 우성인 R의 형질이 겉으로 나타나므로 표현형은 둥근 씨앗이야. Rr 같은 기호는 유전자형이고, 생식세포에는 대립유전자 R, r 중 하나만 들어가."
          },
          {
            code: "SC216",
            unitNo: 10,
            unitTitle: "소화와 유전 기초",
            topic: "멘델 유전 비율 계산",
            type: "choice",
            stem: "순종 둥근 완두(RR)와 순종 주름진 완두(rr)를 교배해 F1을 얻고, F1끼리 교배해 F2 800개를 얻었다. F2에서 주름진 완두는 약 몇 개일까?",
            options: [
              "100개",
              "200개",
              "400개",
              "600개"
            ],
            answer: 1,
            hint: "RR × rr → F1은 모두 Rr(둥근). Rr × Rr의 F2는 RR:Rr:rr = 1:2:1, 표현형 둥근:주름 = 3:1이야. 800개의 1/4은?",
            explanation: "② 200개가 옳아. F1은 모두 Rr(둥근)이고, Rr끼리 교배하면 F2는 RR:Rr:rr = 1:2:1, 표현형은 둥근:주름 = 3:1로 나와. 주름진 완두(rr)의 비율은 1/4이므로 800 × 1/4 = 200개야(유전자형 RR:Rr:rr = 200:400:200)."
          }
        ]
      },

{
        id: "SC11",
        unitNo: 11,
        title: "계산·그래프 응용 (중2~3)",
        shortTitle: "계산·그래프",
        subtitle: "속력-시간 그래프 넓이 · 옴의 법칙 V=IR · 밀도=질량÷부피 · 그래프 기울기",
        codeFrom: "SC217",
        codeTo: "SC220",
        concept: {
          headline: "그래프는 ‘가로·세로 축이 무엇인지, 기울기와 넓이가 무엇을 뜻하는지’를 먼저 읽고, 공식은 단위를 맞춘 뒤 대입해.",
          points: [
            {
              term: "속력-시간 그래프",
              text: "세로축=속력, 가로축=시간. 기울기 = 속력이 변하는 빠르기, 그래프 아래 넓이 = 이동 거리. 속력이 일정한 구간은 가로선으로 그려져."
            },
            {
              term: "옴의 법칙",
              text: "V = I × R (전압 V, 전류 I, 저항 R). 직렬: 전류는 같고 전압은 나눠 가짐(합성 저항 R₁+R₂). 병렬: 전압은 같고 전류는 나눠 흐름."
            },
            {
              term: "전압-전류 그래프",
              text: "가로축이 전류 I, 세로축이 전압 V이면 원점을 지나는 직선의 기울기 = 저항 R(기울기가 클수록 저항이 커)."
            },
            {
              term: "밀도",
              text: "밀도(g/mL) = 질량(g) ÷ 부피(mL). 질량-부피 그래프의 기울기 = 밀도. 물에 넣은 물체의 부피 = (넣은 뒤 물 높이) − (처음 물 높이)."
            },
            {
              term: "비례·반비례",
              text: "비례: y/x가 일정(샤를 V/T, 용수철 F/x). 반비례: x×y가 일정(보일 P×V). 한 점의 값을 읽어 식을 세우면 미지수가 구해져."
            }
          ],
          diagram: `
<svg viewBox="0 0 320 190" role="img" aria-label="그래프 읽기: 속력-시간 그래프 아래의 넓이는 이동 거리, 전압-전류 그래프의 기울기는 저항">
  <rect x="6" y="8" width="150" height="174" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="81" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="var(--sci)">속력-시간 그래프</text>
  <line x1="28" y1="150" x2="148" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="28" y1="150" x2="28" y2="48" stroke="currentColor" stroke-width="1.8"/>
  <path d="M28 150 L84 78 L140 78 L140 150 Z" fill="var(--sci-soft)"/>
  <path d="M28 150 L84 78 L140 78" fill="none" stroke="var(--sci)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="84" y1="78" x2="84" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <text x="84" y="163" text-anchor="middle" font-size="8.5" fill="var(--muted)">4</text>
  <text x="140" y="163" text-anchor="middle" font-size="8.5" fill="var(--muted)">8</text>
  <text x="22" y="81" text-anchor="end" font-size="8.5" fill="var(--muted)">8</text>
  <text x="44" y="42" font-size="8.5" fill="var(--muted)">속력(m/s)</text>
  <text x="146" y="175" text-anchor="end" font-size="8.5" fill="var(--muted)">시간(s)</text>
  <text x="88" y="120" text-anchor="middle" font-size="9" font-weight="800" fill="var(--sci)">넓이 = 이동 거리</text>
  <rect x="164" y="8" width="150" height="174" rx="12" fill="var(--paper2)" stroke="var(--line)" stroke-width="1.5"/>
  <text x="239" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="var(--sci)">전압-전류 그래프</text>
  <line x1="186" y1="150" x2="306" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="186" y1="150" x2="186" y2="48" stroke="currentColor" stroke-width="1.8"/>
  <line x1="186" y1="150" x2="282" y2="62" stroke="var(--sci)" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="234" cy="106" r="3.5" fill="var(--sci)"/>
  <text x="190" y="42" font-size="8.5" fill="var(--muted)">전압 V</text>
  <text x="304" y="164" text-anchor="end" font-size="8.5" fill="var(--muted)">전류 I</text>
  <text x="246" y="118" font-size="8.5" fill="var(--muted)">V = I × R</text>
  <text x="239" y="177" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink)">기울기 = 저항 R</text>
</svg>`,
          diagramCaption: "그래프 읽기 — 속력-시간 그래프의 넓이 = 이동 거리, 전압-전류 그래프의 기울기 = 저항",
          caution: "속력-시간 그래프에서 ‘높이’는 속력, ‘넓이’가 거리! 그래프의 기울기는 속력이지 거리가 아니야. 단위(km/h → m/s)를 먼저 맞추고 대입해."
        },
        questions: [
          {
            code: "SC217",
            unitNo: 11,
            unitTitle: "계산·그래프 응용 (중2~3)",
            topic: "속력-시간 그래프 — 넓이=이동 거리",
            type: "choice",
            stem: "위 속력-시간 그래프에서 0초부터 8초까지 물체가 이동한 거리는?",
            options: [
              "24m",
              "32m",
              "48m",
              "64m"
            ],
            answer: 2,
            hint: "속력-시간 그래프에서 ‘그래프 아래의 넓이’가 이동 거리야. 0~4초는 삼각형(밑 4 × 높이 8 ÷ 2), 4~8초는 직사각형(밑 4 × 높이 8)으로 나눠 더해 봐.",
            explanation: "③ 48m가 옳아. 0~4초 삼각형의 넓이 = ½ × 4초 × 8m/s = 16m, 4~8초 직사각형의 넓이 = 4초 × 8m/s = 32m. 합계 16 + 32 = 48m야. 0~4초 구간에서 그래프의 기울기(2m/s²)는 속력이 1초에 2m/s씩 늘어난다는 뜻이야.",
            box: `<div class="box"><b>〈그래프〉</b>
<svg class="q-fig" viewBox="0 0 300 184" role="img" aria-label="속력-시간 그래프: 0초 0m/s에서 4초 8m/s까지 일정하게 증가하고, 4초에서 8초까지 8m/s 일정, 8초에서 10초까지 0m/s로 감소한다">
  <line x1="40" y1="150" x2="272" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="40" y1="150" x2="40" y2="44" stroke="currentColor" stroke-width="1.8"/>
  <line x1="128" y1="78" x2="128" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="216" y1="78" x2="216" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="40" y1="78" x2="216" y2="78" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <polyline points="40,150 128,78 216,78 260,150" fill="none" stroke="var(--sci)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="40" cy="150" r="3" fill="var(--sci)"/>
  <circle cx="128" cy="78" r="3" fill="var(--sci)"/>
  <circle cx="216" cy="78" r="3" fill="var(--sci)"/>
  <circle cx="260" cy="150" r="3" fill="var(--sci)"/>
  <text x="40" y="164" text-anchor="middle" font-size="9" fill="var(--muted)">0</text>
  <text x="128" y="164" text-anchor="middle" font-size="9" fill="var(--muted)">4</text>
  <text x="216" y="164" text-anchor="middle" font-size="9" fill="var(--muted)">8</text>
  <text x="260" y="164" text-anchor="middle" font-size="9" fill="var(--muted)">10</text>
  <text x="34" y="82" text-anchor="end" font-size="9" fill="var(--muted)">8</text>
  <text x="46" y="32" font-size="9.5" fill="var(--muted)">속력(m/s)</text>
  <text x="268" y="177" text-anchor="end" font-size="9.5" fill="var(--muted)">시간(s)</text>
</svg></div>`
          },
          {
            code: "SC218",
            unitNo: 11,
            unitTitle: "계산·그래프 응용 (중2~3)",
            topic: "옴의 법칙 — 직렬 회로 계산",
            type: "choice",
            stem: "저항 4Ω과 6Ω을 직렬로 연결하고 양단에 10V의 전압을 걸었다. 이 회로에 흐르는 전류의 세기는?",
            options: [
              "0.1A",
              "0.4A",
              "1A",
              "1.6A"
            ],
            answer: 2,
            hint: "직렬 연결에서는 두 저항에 같은 전류가 흐르고, 전체 저항은 4Ω + 6Ω이야. 옴의 법칙 I = V ÷ R에 대입해 봐.",
            explanation: "③ 1A가 옳아. 직렬 연결에서는 전체 저항이 R = R₁ + R₂ = 4Ω + 6Ω = 10Ω이고 전류는 어디서나 같아. 옴의 법칙 I = V/R = 10V ÷ 10Ω = 1A야. 이때 4Ω에는 4V, 6Ω에는 6V가 나뉘어 걸려."
          },
          {
            code: "SC219",
            unitNo: 11,
            unitTitle: "계산·그래프 응용 (중2~3)",
            topic: "밀도 계산 — 물에 잠긴 부피 차",
            type: "choice",
            stem: "질량이 60g인 돌을 물 200mL가 든 눈금실린더에 넣었더니 물의 높이가 220mL가 되었다. 이 돌의 밀도는?",
            options: [
              "0.3g/mL",
              "2.7g/mL",
              "3g/mL",
              "12g/mL"
            ],
            answer: 2,
            hint: "돌의 부피 = 220mL − 200mL = 20mL. 밀도 = 질량 ÷ 부피 = 60g ÷ 20mL야. 단위도 g/mL로 맞춰.",
            explanation: "③ 3g/mL가 옳아. 돌이 물속에 잠기며 물의 부피를 20mL만큼 밀어냈으므로 돌의 부피는 220 − 200 = 20mL(=20cm³)야. 밀도 = 질량 ÷ 부피 = 60g ÷ 20mL = 3g/mL이고, 이는 3g/cm³와 같아."
          },
          {
            code: "SC220",
            unitNo: 11,
            unitTitle: "계산·그래프 응용 (중2~3)",
            topic: "전압-전류 그래프 — 기울기=저항",
            type: "choice",
            stem: "위 그래프는 어떤 저항에 걸린 전압과 흐르는 전류의 관계를 나타낸 것이다. 이 저항에 12V의 전압을 걸었을 때 흐르는 전류는?",
            options: [
              "0.2A",
              "0.4A",
              "0.6A",
              "1.2A"
            ],
            answer: 2,
            hint: "그래프에서 전압 ÷ 전류를 계산해 저항을 먼저 구해 봐. 예: 6V일 때 0.3A → R = 6V ÷ 0.3A. 그다음 I = V ÷ R에 12V를 넣어.",
            explanation: "③ 0.6A가 옳아. 그래프에서 6V일 때 전류가 0.3A이므로 저항 R = V/I = 6V ÷ 0.3A = 20Ω이야(전압-전류 그래프의 기울기 = 저항). 12V를 걸면 I = V/R = 12V ÷ 20Ω = 0.6A가 흘러. 전압이 2배가 되면 전류도 2배(비례)야.",
            box: `<div class="box"><b>〈그래프〉</b>
<svg class="q-fig" viewBox="0 0 300 184" role="img" aria-label="전압-전류 그래프: 원점을 지나는 직선으로 2V에서 0.1A, 4V에서 0.2A, 6V에서 0.3A이고 8V는 0.4A이다">
  <line x1="48" y1="150" x2="272" y2="150" stroke="currentColor" stroke-width="1.8"/>
  <line x1="48" y1="150" x2="48" y2="44" stroke="currentColor" stroke-width="1.8"/>
  <line x1="98" y1="126" x2="98" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="148" y1="102" x2="148" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="198" y1="78" x2="198" y2="150" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="48" y1="126" x2="98" y2="126" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="48" y1="102" x2="148" y2="102" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="48" y1="78" x2="198" y2="78" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3"/>
  <line x1="48" y1="150" x2="248" y2="54" stroke="var(--sci)" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="98" cy="126" r="3" fill="var(--sci)"/>
  <circle cx="148" cy="102" r="3" fill="var(--sci)"/>
  <circle cx="198" cy="78" r="3" fill="var(--sci)"/>
  <text x="98" y="164" text-anchor="middle" font-size="8.5" fill="var(--muted)">0.1</text>
  <text x="148" y="164" text-anchor="middle" font-size="8.5" fill="var(--muted)">0.2</text>
  <text x="198" y="164" text-anchor="middle" font-size="8.5" fill="var(--muted)">0.3</text>
  <text x="248" y="164" text-anchor="middle" font-size="8.5" fill="var(--muted)">0.4</text>
  <text x="40" y="130" text-anchor="end" font-size="9" fill="var(--muted)">2</text>
  <text x="40" y="106" text-anchor="end" font-size="9" fill="var(--muted)">4</text>
  <text x="40" y="82" text-anchor="end" font-size="9" fill="var(--muted)">6</text>
  <text x="40" y="58" text-anchor="end" font-size="9" fill="var(--muted)">8</text>
  <text x="54" y="34" font-size="9.5" fill="var(--muted)">전압 V(V)</text>
  <text x="268" y="177" text-anchor="end" font-size="9.5" fill="var(--muted)">전류 I(A)</text>
</svg></div>`
          }
        ]
      }
    ]
  };

  /* 평탄화 배열 — PDF 학습지·answer-plz·OMR 이 문항을 코드 순으로 바로 읽을 수 있게 */
  root.SCIENCE_STUDY.questions = root.SCIENCE_STUDY.units.reduce(function (acc, u) {
    return acc.concat(u.questions);
  }, []);
})(typeof window !== "undefined" ? window : globalThis);
