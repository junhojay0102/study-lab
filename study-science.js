/*! study-lab · 🔬 중등 과학 개념 1회독 + 취약 보강 + 시즌 4~6 심화 (26단원 · 개념 카드 + 확인 퀴즈 110문항)
 *  문항 코드: SC101~SC130 (중1 6단원 × 5문항) · SC201~SC220 (취약 보강 5단원 × 4문항) · SC401~SC420 (시즌 4 물리 5단원) · SC501~SC520 (시즌 5 지구과학 5단원) · SC601~SC620 (시즌 6 화학·생명 5단원) — 종이 학습지 PDF / answer-plz / OMR 연동용 고정 코드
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
    title: "중등 과학 개념 1회독 + 취약 보강 + 시즌 4~6 심화",
    shortTitle: "과학 개념",
    subtitle: "26단원 · 개념 카드 + 확인 퀴즈 110문항 (중1 6단원 SC101~SC130 + 취약 보강 5단원 SC201~SC220 + 심화 15단원 SC401~SC620)",
    intro: "생물의 다양성 → 물질의 상태 변화 → 기체의 성질 → 여러 가지 힘 → 빛과 파동 → 지권의 변화 & 광합성 · 취약 보강: 생물 분류 → 상태 변화 → 이온·화학 반응 → 소화·유전 → 계산·그래프 응용 · 시즌 4 물리: 힘의 합력·탄성·마찰 → 부력 → 운동 그래프 → 전기 회로 → 자기장·전자기력 · 시즌 5 지구과학: 지구 내부·판·암석 순환 → 기권·기압·바람 → 해수 → 달의 위상·일식·월식 → 행성·별자리·거리 · 시즌 6 화학·생명: 질량 보존·성분비 → 흡열·발열 → 신경·호르몬·항상성 → 멘델 유전 → 생태계·탄소·온실 효과",
    codeSystem: { prefix: "SC", first: "SC101", last: "SC620", perUnit: [5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] },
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
      },
        {
          "id": "SC12",
          "unitNo": 12,
          "season": 4,
          "title": "힘의 합력·탄성력·마찰력",
          "shortTitle": "힘의 합력·탄성·마찰",
          "subtitle": "알짜힘(합력) · 용수철 탄성력 F=kx · 마찰력의 방향",
          "codeFrom": "SC401",
          "codeTo": "SC404",
          "concept": {
            "headline": "힘은 크기와 방향을 함께 가진 양이야. 여러 힘이 작용하면 하나로 합친 알짜힘을 구하고, 알짜힘의 방향으로 물체의 운동 상태가 바뀌어.",
            "points": [
              {
                "term": "힘의 표현",
                "text": "힘은 크기와 방향을 함께 나타내는 화살표로 표시해. 단위는 N(뉴턴). 힘의 시작점(작용점)과 화살표의 길이(크기), 방향을 함께 그려."
              },
              {
                "term": "알짜힘(합력)",
                "text": "한 물체에 작용하는 여러 힘을 하나로 합친 힘. 같은 방향이면 크기를 더하고, 반대 방향이면 큰 힘에서 작은 힘을 빼며 방향은 큰 힘 쪽이야."
              },
              {
                "term": "탄성력",
                "text": "용수철처럼 원래 모양으로 되돌아가려는 힘. 늘어난 길이에 비례해(훅의 법칙 F = kx). 방향은 늘어난 방향과 반대야. 2N에 4cm 늘어나면 5N에는 10cm 늘어나."
              },
              {
                "term": "마찰력",
                "text": "접촉면에서 운동을 방해하는 힘. 물체의 운동 방향(또는 운동하려는 방향)의 반대 방향으로 작용해. 표면이 거칠수록, 물체가 무거울수록 커져."
              },
              {
                "term": "힘의 평형",
                "text": "알짜힘이 0이면 정지한 물체는 계속 정지하고, 움직이는 물체는 등속 직선 운동을 해. 알짜힘이 0이 아니면 운동 상태(속력·방향)가 바뀌어."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 156\" role=\"img\" aria-label=\"한 물체에 오른쪽 10뉴턴, 왼쪽 4뉴턴의 힘이 작용할 때 알짜힘은 오른쪽 6뉴턴이다\">\n  <text x=\"160\" y=\"20\" text-anchor=\"middle\" font-size=\"11.5\" font-weight=\"800\" fill=\"var(--sci)\">알짜힘 = 같은 방향은 더하기, 반대 방향은 빼기</text>\n  <rect x=\"122\" y=\"54\" width=\"76\" height=\"50\" rx=\"10\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"160\" y=\"84\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"800\" fill=\"var(--ink)\">물체</text>\n  <line x1=\"200\" y1=\"78\" x2=\"283.0\" y2=\"78.0\" stroke=\"var(--sci)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"292,78 283.0,83.0 283.0,73.0\" fill=\"var(--sci)\"/>\n  <text x=\"246\" y=\"68\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">오른쪽 10N</text>\n  <line x1=\"120\" y1=\"78\" x2=\"37.0\" y2=\"78.0\" stroke=\"var(--muted)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"28,78 37.0,73.0 37.0,83.0\" fill=\"var(--muted)\"/>\n  <text x=\"74\" y=\"68\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--muted)\">왼쪽 4N</text>\n  <text x=\"160\" y=\"138\" text-anchor=\"middle\" font-size=\"10.5\" fill=\"var(--ink)\">오른쪽 10N − 왼쪽 4N = <tspan font-weight=\"800\" fill=\"var(--sci)\">오른쪽 6N</tspan></text>\n</svg>",
            "diagramCaption": "오른쪽 10N과 왼쪽 4N이 작용할 때 알짜힘은 오른쪽 6N",
            "caution": "반대 방향의 힘은 ‘큰 힘 − 작은 힘’이고 방향은 큰 힘 쪽! 마찰력은 항상 운동을 방해하는 쪽(운동 방향의 반대)으로 작용해."
          },
          "questions": [
            {
              "code": "SC401",
              "unitNo": 12,
              "unitTitle": "힘의 합력·탄성력·마찰력",
              "season": 4,
              "topic": "반대 방향 두 힘의 알짜힘",
              "type": "choice",
              "stem": "한 물체에 오른쪽으로 12N, 왼쪽으로 5N의 힘이 동시에 작용할 때 알짜힘은?",
              "options": [
                "오른쪽 7N",
                "왼쪽 7N",
                "오른쪽 17N",
                "왼쪽 17N"
              ],
              "answer": 0,
              "hint": "두 힘이 반대 방향이면 큰 힘에서 작은 힘을 빼. 방향은 어느 힘 쪽일까?",
              "explanation": "① 오른쪽 7N이 옳아. 반대 방향의 두 힘은 큰 힘 12N에서 작은 힘 5N을 빼서 7N이 되고, 방향은 큰 힘인 오른쪽이야. 같은 방향이었다면 12+5=17N이지만 둘은 반대 방향이야."
            },
            {
              "code": "SC402",
              "unitNo": 12,
              "unitTitle": "힘의 합력·탄성력·마찰력",
              "season": 4,
              "topic": "탄성력과 늘어난 길이의 비례",
              "type": "choice",
              "stem": "용수철에 2N의 힘을 주었더니 4cm 늘어났다. 같은 용수철에 5N의 힘을 주면 몇 cm 늘어나는가? (탄성력은 늘어난 길이에 비례한다.)",
              "options": [
                "6cm",
                "8cm",
                "10cm",
                "20cm"
              ],
              "answer": 2,
              "hint": "늘어난 길이는 힘에 비례해. 2N에 4cm라면 1N에 몇 cm 늘어나는지 먼저 구해 봐.",
              "explanation": "③ 10cm가 옳아. 탄성력은 늘어난 길이에 비례하므로 2N : 4cm = 5N : x에서 1N에 2cm씩 늘어나 x = 10cm야. 용수철의 탄성력 = k × 늘어난 길이에서 k = 2N ÷ 4cm = 0.5N/cm, 5N ÷ 0.5N/cm = 10cm로 계산해도 같아."
            },
            {
              "code": "SC403",
              "unitNo": 12,
              "unitTitle": "힘의 합력·탄성력·마찰력",
              "season": 4,
              "topic": "마찰력의 방향",
              "type": "choice",
              "stem": "수평면 위에서 물체가 오른쪽으로 미끄러지고 있을 때, 물체에 작용하는 마찰력의 방향은?",
              "options": [
                "오른쪽",
                "위쪽",
                "왼쪽",
                "마찰력은 0이다"
              ],
              "answer": 2,
              "hint": "마찰력은 운동을 방해하는 힘이야. 물체가 어느 쪽으로 움직이고 있는지 먼저 찾아봐.",
              "explanation": "③ 왼쪽이 옳아. 마찰력은 물체의 운동 방향의 반대 방향으로 작용해 운동을 방해하므로, 오른쪽으로 미끄러지는 물체에는 왼쪽으로 작용해. 표면이 거칠수록, 물체가 무거울수록 마찰력은 커져."
            },
            {
              "code": "SC404",
              "unitNo": 12,
              "unitTitle": "힘의 합력·탄성력·마찰력",
              "season": 4,
              "topic": "여러 힘이 작용할 때의 알짜힘",
              "type": "choice",
              "stem": "위 그림처럼 상자에 오른쪽으로 10N, 왼쪽으로 4N의 힘과 왼쪽으로 2N의 마찰력이 동시에 작용한다. 상자에 작용하는 알짜힘은?",
              "options": [
                "왼쪽 4N",
                "오른쪽 4N",
                "오른쪽 8N",
                "오른쪽 16N"
              ],
              "answer": 1,
              "hint": "왼쪽으로 향하는 힘을 모두 모아 봐. 왼쪽 4N과 마찰력 2N을 합한 것과 오른쪽 10N을 비교해.",
              "explanation": "② 오른쪽 4N이 옳아. 왼쪽으로 향하는 힘은 4N+2N=6N이므로, 알짜힘 = 오른쪽 10N − 왼쪽 6N = 오른쪽 4N이야. 10−4=6N(① 아님)처럼 마찰력을 빼먹지 말고, 방향이 같은 힘은 먼저 더해서 정리해.",
              "box": "<div class=\"box\"><b>〈힘의 작용〉</b>\n<svg class=\"q-fig\" viewBox=\"0 0 300 184\" role=\"img\" aria-label=\"상자에 오른쪽 10뉴턴, 왼쪽 4뉴턴, 왼쪽으로 마찰력 2뉴턴이 작용한다\">\n  <line x1=\"196\" y1=\"74\" x2=\"277.0\" y2=\"74.0\" stroke=\"var(--sci)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"286,74 277.0,79.0 277.0,69.0\" fill=\"var(--sci)\"/>\n  <text x=\"241\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">오른쪽 10N</text>\n  <rect x=\"122\" y=\"56\" width=\"70\" height=\"50\" rx=\"10\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"157\" y=\"86\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"800\" fill=\"var(--ink)\">상자</text>\n  <line x1=\"120\" y1=\"70\" x2=\"39.0\" y2=\"70.0\" stroke=\"var(--muted)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"30,70 39.0,65.0 39.0,75.0\" fill=\"var(--muted)\"/>\n  <text x=\"75\" y=\"58\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--muted)\">왼쪽 4N</text>\n  <line x1=\"120\" y1=\"100\" x2=\"39.0\" y2=\"100.0\" stroke=\"var(--warn)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"30,100 39.0,95.0 39.0,105.0\" fill=\"var(--warn)\"/>\n  <text x=\"75\" y=\"118\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--warn)\">마찰력 2N</text>\n  <text x=\"150\" y=\"168\" text-anchor=\"middle\" font-size=\"10\" fill=\"var(--muted)\">상자에 작용하는 알짜힘은?</text>\n</svg></div>"
            }
          ]
        },
        {
          "id": "SC13",
          "unitNo": 13,
          "season": 4,
          "title": "부력과 압력",
          "shortTitle": "부력·압력",
          "subtitle": "압력 = 힘 ÷ 넓이 · 아르키메데스 원리 · 뜨고 가라앉기 · 물속 무게",
          "codeFrom": "SC405",
          "codeTo": "SC408",
          "concept": {
            "headline": "물속의 물체는 위로 밀어 올리는 부력을 받아. 부력의 크기는 물체가 밀어낸 액체의 무게와 같고, 물체의 밀도를 비교하면 뜨고 가라앉는지 알 수 있어.",
            "points": [
              {
                "term": "압력",
                "text": "단위 넓이에 작용하는 힘. 압력 = 힘 ÷ 넓이. 같은 힘을 좁은 면에 주면 압력이 커지고(못 끝이 뾰족한 까닭), 같은 면적이면 힘이 클수록 압력이 커져."
              },
              {
                "term": "부력",
                "text": "액체나 기체 속의 물체가 위로 받는 힘. 방향은 항상 위쪽(중력과 반대)이야. 물속에서 물체가 가볍게 느껴지는 것은 부력 때문이야."
              },
              {
                "term": "아르키메데스 원리",
                "text": "부력의 크기 = 물체가 밀어낸 액체의 무게. 물 100mL의 무게가 1N이면, 물을 200mL 밀어낸 물체가 받는 부력은 2N이야."
              },
              {
                "term": "뜨고 가라앉음",
                "text": "물체의 밀도 < 액체의 밀도 → 뜸(부력 > 중력), 같으면 떠서 잠긴 상태(부력 = 중력), 물체의 밀도 > 액체의 밀도 → 가라앉음(부력 < 중력)."
              },
              {
                "term": "물속에서의 무게",
                "text": "겉보기 무게 = 공기 중 무게 − 부력. 공기 중 5N인 물체가 부력 2N을 받으면 물속에서는 3N으로 가볍게 느껴져."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"물속에 잠긴 물체는 위로 부력, 아래로 중력을 받는다. 부력의 크기는 물체가 밀어낸 액체의 무게와 같다\">\n  <rect x=\"96\" y=\"52\" width=\"128\" height=\"112\" rx=\"8\" fill=\"none\" stroke=\"var(--line)\" stroke-width=\"2\"/>\n  <rect x=\"99\" y=\"76\" width=\"122\" height=\"85\" rx=\"4\" fill=\"var(--sci-soft)\"/>\n  <line x1=\"99\" y1=\"76\" x2=\"221\" y2=\"76\" stroke=\"var(--sci)\" stroke-width=\"1.4\" stroke-dasharray=\"4 3\"/>\n  <rect x=\"132\" y=\"82\" width=\"56\" height=\"40\" rx=\"6\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"160\" y=\"107\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">물체</text>\n  <line x1=\"160\" y1=\"80\" x2=\"160.0\" y2=\"25.0\" stroke=\"var(--sci)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"160,16 164.9,25.0 155.1,25.0\" fill=\"var(--sci)\"/>\n  <text x=\"168\" y=\"34\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--sci)\">부력 (위쪽)</text>\n  <line x1=\"160\" y1=\"124\" x2=\"160.0\" y2=\"165.0\" stroke=\"var(--muted)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"160,174 155.1,165.0 164.9,165.0\" fill=\"var(--muted)\"/>\n  <text x=\"168\" y=\"158\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--muted)\">중력 (아래쪽)</text>\n  <text x=\"160\" y=\"184\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">부력 = 물체가 밀어낸 액체의 무게</text>\n</svg>",
            "diagramCaption": "물속 물체는 위로 부력, 아래로 중력을 받으며 부력 = 밀어낸 액체의 무게",
            "caution": "부력은 ‘물체의 무게’가 아니라 ‘물체가 밀어낸 액체의 무게’! 물에 완전히 잠긴 물체는 더 깊이 들어가도 부력이 변하지 않아(잠긴 부피가 같으므로)."
          },
          "questions": [
            {
              "code": "SC405",
              "unitNo": 13,
              "unitTitle": "부력과 압력",
              "season": 4,
              "topic": "부력과 깊이",
              "type": "choice",
              "stem": "물에 완전히 잠긴 돌을 1m 깊이에서 3m 깊이로 더 가라앉혔다. 이때 돌이 받는 부력의 크기는?",
              "options": [
                "3배로 커진다",
                "2배로 커진다",
                "변하지 않는다",
                "0이 된다"
              ],
              "answer": 2,
              "hint": "부력의 크기는 물체가 밀어낸 액체의 무게야. 물속에 완전히 잠긴 돌이 밀어낸 물의 양은 깊이가 달라져도 같을까?",
              "explanation": "③ 변하지 않는다가 옳아. 물에 완전히 잠긴 돌은 깊이와 관계없이 돌의 부피만큼 물을 밀어내므로, 부력 = 밀어낸 물의 무게로 항상 같아. 깊이를 더 넣어도 부력은 커지지 않고, 더 아래쪽에서 받는 물의 압력만 커져."
            },
            {
              "code": "SC406",
              "unitNo": 13,
              "unitTitle": "부력과 압력",
              "season": 4,
              "topic": "부력의 크기 계산",
              "type": "choice",
              "stem": "물에 완전히 잠긴 물체가 물 200mL를 밀어냈다. 물 100mL의 무게를 1N이라고 할 때, 이 물체가 받는 부력은?",
              "options": [
                "1N",
                "4N",
                "200N",
                "2N"
              ],
              "answer": 3,
              "hint": "부력 = 밀어낸 물의 무게야. 물 100mL가 1N이면 물 200mL의 무게는 몇 N일까?",
              "explanation": "④ 2N이 옳아. 부력은 물체가 밀어낸 액체의 무게와 같아. 물 100mL가 1N이므로 200mL는 200 ÷ 100 × 1N = 2N이야. 물체의 무게(200N 등)가 아니라 ‘밀어낸 물의 무게’로 구하는 것이 핵심이야."
            },
            {
              "code": "SC407",
              "unitNo": 13,
              "unitTitle": "부력과 압력",
              "season": 4,
              "topic": "밀도에 따른 뜨고 가라앉음",
              "type": "choice",
              "stem": "밀도가 0.8g/mL인 나무토막과 1.2g/mL인 플라스틱을 물(밀도 1g/mL)에 넣었다. 옳은 것은?",
              "options": [
                "둘 다 가라앉는다",
                "둘 다 뜬다",
                "나무토막은 뜨고 플라스틱은 가라앉는다",
                "나무토막은 가라앉고 플라스틱은 뜬다"
              ],
              "answer": 2,
              "hint": "물의 밀도는 1g/mL야. 물체의 밀도가 물보다 작으면 뜨고, 크면 가라앉아.",
              "explanation": "③이 옳아. 나무토막은 0.8g/mL < 1g/mL이라 물보다 밀도가 작아 떠(부력 > 중력), 플라스틱은 1.2g/mL > 1g/mL이라 물보다 밀도가 커서 가라앉아(부력 < 중력). 뜨고 가라앉는 것은 무게가 아니라 ‘밀도’로 판단해."
            },
            {
              "code": "SC408",
              "unitNo": 13,
              "unitTitle": "부력과 압력",
              "season": 4,
              "topic": "물속에서의 겉보기 무게",
              "type": "choice",
              "stem": "공기 중에서 5N인 물체를 물에 완전히 잠기게 했더니 부력이 2N이었다. 이때 물속에서 용수철저울이 가리키는 값은?",
              "options": [
                "2N",
                "3N",
                "5N",
                "7N"
              ],
              "answer": 1,
              "hint": "물속에서는 부력만큼 가벼워져. 공기 중 무게에서 부력만큼 빼면 돼.",
              "explanation": "② 3N이 옳아. 물속에서의 겉보기 무게 = 공기 중 무게 − 부력 = 5N − 2N = 3N이야. 부력을 더한 7N(④)은 부력의 방향(위쪽)을 거꾸로 생각한 것이야."
            }
          ]
        },
        {
          "id": "SC14",
          "unitNo": 14,
          "season": 4,
          "title": "운동 그래프 — 속력-시간·위치-시간",
          "shortTitle": "운동 그래프",
          "subtitle": "위치-시간 기울기=속력 · 속력-시간 기울기=가속도·넓이=이동 거리 · 평균 속력",
          "codeFrom": "SC409",
          "codeTo": "SC412",
          "concept": {
            "headline": "위치-시간 그래프의 기울기는 속력, 속력-시간 그래프의 기울기는 속력이 변하는 빠르기(가속도)이고 그래프 아래의 넓이는 이동 거리야.",
            "points": [
              {
                "term": "위치-시간 그래프",
                "text": "가로축=시간, 세로축=위치. 기울기 = 속력. 기울기가 일정한 직선이면 등속 운동, 점점 가파르면 속력이 커지는 운동, 수평선이면 정지 상태야."
              },
              {
                "term": "속력-시간 그래프",
                "text": "가로축=시간, 세로축=속력. 기울기 = 속력이 변하는 빠르기(가속도). 가로로 평평한 구간은 속력이 일정한 등속 운동이야."
              },
              {
                "term": "그래프 아래의 넓이",
                "text": "속력-시간 그래프에서 그래프와 시간 축 사이의 넓이 = 이동 거리. 삼각형·직사각형으로 나눠 넓이를 구해 더해."
              },
              {
                "term": "평균 속력",
                "text": "평균 속력 = 전체 이동 거리 ÷ 전체 걸린 시간. 등가속도 직선 운동에서는 (처음 속력 + 나중 속력) ÷ 2로도 구할 수 있어."
              },
              {
                "term": "읽는 순서",
                "text": "① 가로·세로 축이 무엇인지, 단위는 무엇인지 확인 → ② 구간을 나누기 → ③ 위치-시간은 기울기(속력), 속력-시간은 기울기(가속도)와 넓이(거리) 구분하기."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 196\" role=\"img\" aria-label=\"위치-시간 그래프의 기울기는 속력, 속력-시간 그래프의 넓이는 이동 거리, 기울기는 가속도이다\">\n  <rect x=\"6\" y=\"8\" width=\"150\" height=\"180\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"81\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">위치-시간 그래프</text>\n  <line x1=\"28\" y1=\"160\" x2=\"148\" y2=\"160\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"28\" y1=\"160\" x2=\"28\" y2=\"48\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"28\" y1=\"160\" x2=\"140\" y2=\"64\" stroke=\"var(--sci)\" stroke-width=\"2.6\" stroke-linecap=\"round\"/>\n  <line x1=\"84\" y1=\"112\" x2=\"84\" y2=\"160\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"28\" y1=\"112\" x2=\"84\" y2=\"112\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <text x=\"84\" y=\"174\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">4</text>\n  <text x=\"140\" y=\"174\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">8</text>\n  <text x=\"22\" y=\"116\" text-anchor=\"end\" font-size=\"8.5\" fill=\"var(--muted)\">8</text>\n  <text x=\"32\" y=\"42\" font-size=\"8.5\" fill=\"var(--muted)\">위치(m)</text>\n  <text x=\"146\" y=\"44\" text-anchor=\"end\" font-size=\"8.5\" fill=\"var(--muted)\">시간(s)</text>\n  <text x=\"94\" y=\"152\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">기울기 = 속력</text>\n  <rect x=\"164\" y=\"8\" width=\"150\" height=\"180\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"239\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">속력-시간 그래프</text>\n  <line x1=\"186\" y1=\"160\" x2=\"306\" y2=\"160\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"186\" y1=\"160\" x2=\"186\" y2=\"48\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <path d=\"M186 160 L230 96 L274 96 L274 160 Z\" fill=\"var(--sci-soft)\"/>\n  <polyline points=\"186,160 230,96 274,96 274,160\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>\n  <text x=\"186\" y=\"174\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">0</text>\n  <text x=\"230\" y=\"174\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">4</text>\n  <text x=\"274\" y=\"174\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">8</text>\n  <text x=\"180\" y=\"100\" text-anchor=\"end\" font-size=\"8.5\" fill=\"var(--muted)\">8</text>\n  <text x=\"190\" y=\"42\" font-size=\"8.5\" fill=\"var(--muted)\">속력(m/s)</text>\n  <text x=\"304\" y=\"44\" text-anchor=\"end\" font-size=\"8.5\" fill=\"var(--muted)\">시간(s)</text>\n  <text x=\"236\" y=\"142\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">넓이 = 거리</text>\n</svg>",
            "diagramCaption": "위치-시간 그래프의 기울기 = 속력, 속력-시간 그래프의 넓이 = 이동 거리",
            "caution": "위치-시간 그래프의 ‘기울기’가 속력이고, 속력-시간 그래프의 ‘기울기’는 가속도, ‘넓이’가 이동 거리야. 두 그래프의 세로축이 서로 다르다는 점을 먼저 확인해."
          },
          "questions": [
            {
              "code": "SC409",
              "unitNo": 14,
              "unitTitle": "운동 그래프 — 속력-시간·위치-시간",
              "season": 4,
              "topic": "속력-시간 그래프 넓이 = 이동 거리",
              "type": "choice",
              "stem": "위 속력-시간 그래프에서 0초부터 8초까지 물체가 이동한 거리는?",
              "options": [
                "16m",
                "20m",
                "24m",
                "32m"
              ],
              "answer": 2,
              "hint": "속력-시간 그래프에서 그래프 아래의 넓이가 이동 거리야. 0~2초 삼각형, 2~6초 직사각형, 6~8초 삼각형으로 나눠 더해 봐.",
              "explanation": "③ 24m가 옳아. 0~2초 삼각형 = ½ × 2초 × 4m/s = 4m, 2~6초 직사각형 = 4초 × 4m/s = 16m, 6~8초 삼각형 = ½ × 2초 × 4m/s = 4m. 합계 4+16+4 = 24m야. 2~6초처럼 그래프가 평평한 구간은 속력이 4m/s로 일정한 등속 운동이야.",
              "box": "<div class=\"box\"><b>〈그래프〉</b>\n<svg class=\"q-fig\" viewBox=\"0 0 300 184\" role=\"img\" aria-label=\"속력-시간 그래프: 0초 0m/s에서 2초 4m/s까지 일정하게 증가하고, 2초에서 6초까지 4m/s로 일정하며, 6초에서 8초까지 0m/s로 감소한다\">\n<line x1=\"44\" y1=\"150\" x2=\"270\" y2=\"150\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"44\" y1=\"150\" x2=\"44\" y2=\"44\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <path d=\"M44 150 L94 102 L194 102 L244 150 Z\" fill=\"var(--sci-soft)\"/>\n  <line x1=\"94\" y1=\"102\" x2=\"94\" y2=\"150\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"194\" y1=\"102\" x2=\"194\" y2=\"150\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"44\" y1=\"102\" x2=\"194\" y2=\"102\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <polyline points=\"44,150 94,102 194,102 244,150\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>\n  <circle cx=\"44\" cy=\"150\" r=\"3\" fill=\"var(--sci)\"/>\n  <circle cx=\"94\" cy=\"102\" r=\"3\" fill=\"var(--sci)\"/>\n  <circle cx=\"194\" cy=\"102\" r=\"3\" fill=\"var(--sci)\"/>\n  <circle cx=\"244\" cy=\"150\" r=\"3\" fill=\"var(--sci)\"/>\n  <text x=\"44\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">0</text>\n  <text x=\"94\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">2</text>\n  <text x=\"194\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">6</text>\n  <text x=\"244\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">8</text>\n  <text x=\"38\" y=\"106\" text-anchor=\"end\" font-size=\"9\" fill=\"var(--muted)\">4</text>\n  <text x=\"50\" y=\"34\" font-size=\"9.5\" fill=\"var(--muted)\">속력(m/s)</text>\n  <text x=\"266\" y=\"175\" text-anchor=\"end\" font-size=\"9.5\" fill=\"var(--muted)\">시간(s)</text>\n</svg></div>"
            },
            {
              "code": "SC410",
              "unitNo": 14,
              "unitTitle": "운동 그래프 — 속력-시간·위치-시간",
              "season": 4,
              "topic": "위치-시간 그래프의 기울기",
              "type": "choice",
              "stem": "위 위치-시간 그래프에서 0초부터 4초까지 물체의 속력은?",
              "options": [
                "0.5m/s",
                "2m/s",
                "4m/s",
                "8m/s"
              ],
              "answer": 1,
              "hint": "위치-시간 그래프의 기울기 = 속력이야. 0~4초 동안 위치가 0m에서 8m로 얼마나 변했는지 (변한 위치) ÷ (걸린 시간)으로 구해 봐.",
              "explanation": "② 2m/s가 옳아. 위치-시간 그래프에서 기울기 = 속력 = (위치 변화) ÷ (걸린 시간) = 8m ÷ 4초 = 2m/s야. 4~8초 구간은 위치가 8m에서 그대로이므로 기울기 0, 즉 정지 상태이고, 8~12초는 (16−8)m ÷ 4초 = 2m/s로 다시 움직여.",
              "box": "<div class=\"box\"><b>〈그래프〉</b>\n<svg class=\"q-fig\" viewBox=\"0 0 300 184\" role=\"img\" aria-label=\"위치-시간 그래프: 0초 0m에서 4초 8m까지 직선으로 증가하고, 4초에서 8초까지 8m로 일정하며, 8초에서 12초까지 16m로 다시 직선으로 증가한다\">\n<line x1=\"44\" y1=\"150\" x2=\"270\" y2=\"150\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"44\" y1=\"150\" x2=\"44\" y2=\"34\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"108\" y1=\"102\" x2=\"108\" y2=\"150\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"172\" y1=\"102\" x2=\"172\" y2=\"150\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"236\" y1=\"54\" x2=\"236\" y2=\"150\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"44\" y1=\"102\" x2=\"172\" y2=\"102\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"44\" y1=\"54\" x2=\"236\" y2=\"54\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <polyline points=\"44,150 108,102 172,102 236,54\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>\n  <circle cx=\"108\" cy=\"102\" r=\"3\" fill=\"var(--sci)\"/>\n  <circle cx=\"172\" cy=\"102\" r=\"3\" fill=\"var(--sci)\"/>\n  <circle cx=\"236\" cy=\"54\" r=\"3\" fill=\"var(--sci)\"/>\n  <text x=\"44\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">0</text>\n  <text x=\"108\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">4</text>\n  <text x=\"172\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">8</text>\n  <text x=\"236\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">12</text>\n  <text x=\"38\" y=\"106\" text-anchor=\"end\" font-size=\"9\" fill=\"var(--muted)\">8</text>\n  <text x=\"38\" y=\"58\" text-anchor=\"end\" font-size=\"9\" fill=\"var(--muted)\">16</text>\n  <text x=\"50\" y=\"30\" font-size=\"9.5\" fill=\"var(--muted)\">위치(m)</text>\n  <text x=\"266\" y=\"175\" text-anchor=\"end\" font-size=\"9.5\" fill=\"var(--muted)\">시간(s)</text>\n</svg></div>"
            },
            {
              "code": "SC411",
              "unitNo": 14,
              "unitTitle": "운동 그래프 — 속력-시간·위치-시간",
              "season": 4,
              "topic": "전체 평균 속력",
              "type": "choice",
              "stem": "어떤 자동차가 100m를 10초에 달린 뒤, 이어서 200m를 20초에 달렸다. 전체 300m 동안의 평균 속력은?",
              "options": [
                "10m/s",
                "5m/s",
                "15m/s",
                "30m/s"
              ],
              "answer": 0,
              "hint": "평균 속력 = 전체 이동 거리 ÷ 전체 걸린 시간이야. 구간별 속력을 평균 내지 말고, 거리와 시간을 각각 모두 더해 봐.",
              "explanation": "① 10m/s가 옳아. 전체 이동 거리 = 100m + 200m = 300m, 전체 걸린 시간 = 10초 + 20초 = 30초이므로 평균 속력 = 300m ÷ 30초 = 10m/s야. 두 구간의 속력(10m/s, 10m/s)을 따로 구해 평균 내도 같지만, 속력이 다른 경우에는 반드시 ‘전체 거리 ÷ 전체 시간’으로 구해야 해."
            },
            {
              "code": "SC412",
              "unitNo": 14,
              "unitTitle": "운동 그래프 — 속력-시간·위치-시간",
              "season": 4,
              "topic": "등속 직선 운동의 그래프",
              "type": "choice",
              "stem": "등속 직선 운동을 하는 물체의 그래프로 옳은 것은?",
              "options": [
                "위치-시간 그래프가 기울기가 일정한 직선이다.",
                "위치-시간 그래프가 가로로 평평한 수평선이다.",
                "속력-시간 그래프가 오른쪽 위로 향하는 직선이다.",
                "속력-시간 그래프가 오른쪽 아래로 향하는 직선이다."
              ],
              "answer": 0,
              "hint": "등속 직선 운동은 속력이 변하지 않고 일정한 운동이야. 위치-시간 그래프에서 기울기는 무엇을 뜻했지? 속력-시간 그래프에서는 어떤 모양일까?",
              "explanation": "①이 옳아. 등속 직선 운동은 속력이 일정하므로 위치는 시간에 비례해 늘어나고, 위치-시간 그래프는 기울기가 일정한 직선이야. ② 수평선은 정지, ③·④ 속력-시간 그래프가 위나 아래로 기울면 각각 속력이 커지거나 작아지는 가속 운동이야. 등속 운동의 속력-시간 그래프는 평평한 가로선이야."
            }
          ]
        },
        {
          "id": "SC15",
          "unitNo": 15,
          "season": 4,
          "title": "전기 회로 — 직렬·병렬·옴의 법칙",
          "shortTitle": "전기 회로",
          "subtitle": "V = I × R · 직렬: 전류 같음·합성 저항 R₁+R₂ · 병렬: 전압 같음·합성 저항 작아짐",
          "codeFrom": "SC413",
          "codeTo": "SC416",
          "concept": {
            "headline": "직렬 회로는 전류가 어디에서나 같고 전압은 저항에 비례해 나뉘어. 병렬 회로는 각 가지의 전압이 같고, 저항이 작은 가지에 전류가 더 많이 흘러. 옴의 법칙 V = I × R로 풀어.",
            "points": [
              {
                "term": "전압·전류·저항",
                "text": "전압(V): 전류를 흐르게 하는 힘. 전류(A): 1초 동안 도선을 지나는 전하의 양. 저항(Ω): 전류의 흐름을 방해하는 정도."
              },
              {
                "term": "옴의 법칙",
                "text": "V = I × R (I = V ÷ R, R = V ÷ I). 저항이 일정하면 전압이 커질수록 전류도 커져(비례)."
              },
              {
                "term": "직렬 연결",
                "text": "전류 I는 모든 곳에서 같아. 전체 전압 V = V₁ + V₂로 나뉘고, 합성 저항 R = R₁ + R₂로 커져. 저항이 클수록 전압을 더 많이 나눠 가져."
              },
              {
                "term": "병렬 연결",
                "text": "각 가지의 전압은 전원 전압과 같아. 전체 전류 I = I₁ + I₂로 나뉘고, 합성 저항은 각 저항보다 작아져(1/R = 1/R₁ + 1/R₂). 전압이 같으므로 저항이 작은 가지에 전류가 더 많이 흘러."
              },
              {
                "term": "계산 순서",
                "text": "① 직렬인지 병렬인지 확인 → ② 직렬이면 전류가 같음, 병렬이면 전압이 같음을 이용 → ③ 옴의 법칙 I = V ÷ R를 필요한 부분에 대입해."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 180\" role=\"img\" aria-label=\"직렬 연결은 전류가 같고 전압이 나뉘며 합성 저항은 R1+R2, 병렬 연결은 전압이 같고 전류가 나뉘며 합성 저항이 작아진다\">\n  <rect x=\"6\" y=\"8\" width=\"150\" height=\"164\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"81\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">직렬 연결</text>\n  <line x1=\"36\" y1=\"70\" x2=\"126\" y2=\"70\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"126\" y1=\"70\" x2=\"126\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"126\" y1=\"132\" x2=\"36\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"36\" y1=\"132\" x2=\"36\" y2=\"106\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"36\" y1=\"88\" x2=\"36\" y2=\"70\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"24\" y1=\"94\" x2=\"48\" y2=\"94\" stroke=\"currentColor\" stroke-width=\"2.2\"/>\n  <line x1=\"30\" y1=\"102\" x2=\"42\" y2=\"102\" stroke=\"currentColor\" stroke-width=\"4\"/>\n  <rect x=\"50\" y=\"61\" width=\"24\" height=\"18\" rx=\"4\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"62\" y=\"75\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--ink)\">R₁</text>\n  <rect x=\"88\" y=\"61\" width=\"24\" height=\"18\" rx=\"4\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"100\" y=\"75\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--ink)\">R₂</text>\n  <text x=\"81\" y=\"152\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">전류 같음 · 전압 나눠 가짐</text>\n  <text x=\"81\" y=\"165\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">합성 저항 R = R₁ + R₂</text>\n  <rect x=\"164\" y=\"8\" width=\"150\" height=\"164\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"239\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">병렬 연결</text>\n  <line x1=\"190\" y1=\"66\" x2=\"290\" y2=\"66\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"190\" y1=\"132\" x2=\"290\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"190\" y1=\"132\" x2=\"190\" y2=\"104\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"190\" y1=\"86\" x2=\"190\" y2=\"66\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"179\" y1=\"92\" x2=\"201\" y2=\"92\" stroke=\"currentColor\" stroke-width=\"2.2\"/>\n  <line x1=\"184\" y1=\"100\" x2=\"196\" y2=\"100\" stroke=\"currentColor\" stroke-width=\"4\"/>\n  <line x1=\"226\" y1=\"66\" x2=\"226\" y2=\"82\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"226\" y1=\"102\" x2=\"226\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <rect x=\"215\" y=\"82\" width=\"22\" height=\"20\" rx=\"4\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"226\" y=\"96\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">R₁</text>\n  <line x1=\"268\" y1=\"66\" x2=\"268\" y2=\"82\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"268\" y1=\"102\" x2=\"268\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <rect x=\"257\" y=\"82\" width=\"22\" height=\"20\" rx=\"4\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"268\" y=\"96\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">R₂</text>\n  <text x=\"239\" y=\"152\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">전압 같음 · 전류 나눠 흐름</text>\n  <text x=\"239\" y=\"165\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">합성 저항은 더 작아짐</text>\n</svg>",
            "diagramCaption": "직렬은 전류 같음·저항 더하기, 병렬은 전압 같음·합성 저항 작아짐",
            "caution": "직렬은 ‘전류 같음’, 병렬은 ‘전압 같음’! 병렬에서 저항이 작은 가지에 전류가 많이 흐르는 것은 전압이 같기 때문(I=V÷R)이야."
          },
          "questions": [
            {
              "code": "SC413",
              "unitNo": 15,
              "unitTitle": "전기 회로 — 직렬·병렬·옴의 법칙",
              "season": 4,
              "topic": "직렬 회로의 전체 전류",
              "type": "choice",
              "stem": "위 직렬 회로에서 전원의 전압은 12V, R₁은 2Ω, R₂는 4Ω이다. 회로에 흐르는 전체 전류는?",
              "options": [
                "0.5A",
                "1A",
                "2A",
                "6A"
              ],
              "answer": 2,
              "hint": "직렬이므로 합성 저항은 R₁ + R₂야. 합성 저항을 먼저 구한 뒤 옴의 법칙 I = V ÷ R에 넣어 봐.",
              "explanation": "③ 2A가 옳아. 직렬 연결의 합성 저항 R = R₁ + R₂ = 2Ω + 4Ω = 6Ω이고, 옴의 법칙 I = V ÷ R = 12V ÷ 6Ω = 2A야. 직렬에서는 전류가 어디에서나 2A로 같고, 전압은 R₁에 2A×2Ω=4V, R₂에 2A×4Ω=8V로 나뉘어 합이 12V가 돼.",
              "box": "<div class=\"box\"><b>〈회로도〉</b>\n<svg class=\"q-fig\" viewBox=\"0 0 300 184\" role=\"img\" aria-label=\"직렬 회로: 전원 12볼트, 저항 2옴과 4옴이 한 줄로 연결되어 있다\">\n<line x1=\"60\" y1=\"70\" x2=\"240\" y2=\"70\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"240\" y1=\"70\" x2=\"240\" y2=\"136\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"240\" y1=\"136\" x2=\"60\" y2=\"136\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"60\" y1=\"136\" x2=\"60\" y2=\"106\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"60\" y1=\"86\" x2=\"60\" y2=\"70\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"44\" y1=\"93\" x2=\"76\" y2=\"93\" stroke=\"currentColor\" stroke-width=\"2.4\"/>\n  <line x1=\"52\" y1=\"103\" x2=\"68\" y2=\"103\" stroke=\"currentColor\" stroke-width=\"4\"/>\n  <rect x=\"96\" y=\"57\" width=\"52\" height=\"26\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"122\" y=\"74\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">R₁=2Ω</text>\n  <rect x=\"164\" y=\"57\" width=\"52\" height=\"26\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"190\" y=\"74\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">R₂=4Ω</text>\n  <text x=\"60\" y=\"126\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">12V</text>\n  <text x=\"150\" y=\"166\" text-anchor=\"middle\" font-size=\"10\" fill=\"var(--muted)\">전체 전류 I는?</text>\n</svg></div>"
            },
            {
              "code": "SC414",
              "unitNo": 15,
              "unitTitle": "전기 회로 — 직렬·병렬·옴의 법칙",
              "season": 4,
              "topic": "병렬 회로의 전체 전류",
              "type": "choice",
              "stem": "위 병렬 회로에서 전원의 전압은 6V, R₁은 3Ω, R₂는 6Ω이다. 회로에 흐르는 전체 전류는?",
              "options": [
                "1A",
                "2A",
                "3A",
                "9A"
              ],
              "answer": 2,
              "hint": "병렬이므로 두 저항에 걸리는 전압이 모두 6V야. 각 가지의 전류를 옴의 법칙으로 따로 구한 뒤 더해 봐.",
              "explanation": "③ 3A가 옳아. 병렬 연결에서는 각 가지에 6V가 그대로 걸려. R₁에 흐르는 전류는 6V ÷ 3Ω = 2A, R₂에 흐르는 전류는 6V ÷ 6Ω = 1A야. 전체 전류는 두 가지 전류의 합 2A + 1A = 3A야. 저항이 작은 R₁ 쪽에 전류가 더 많이 흐르는 것을 확인해.",
              "box": "<div class=\"box\"><b>〈회로도〉</b>\n<svg class=\"q-fig\" viewBox=\"0 0 300 184\" role=\"img\" aria-label=\"병렬 회로: 전원 6볼트에 3옴 저항 가지와 6옴 저항 가지가 나란히 연결되어 있다\">\n<line x1=\"60\" y1=\"58\" x2=\"250\" y2=\"58\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"60\" y1=\"132\" x2=\"250\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"60\" y1=\"132\" x2=\"60\" y2=\"102\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"60\" y1=\"86\" x2=\"60\" y2=\"58\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"44\" y1=\"92\" x2=\"76\" y2=\"92\" stroke=\"currentColor\" stroke-width=\"2.4\"/>\n  <line x1=\"52\" y1=\"102\" x2=\"68\" y2=\"102\" stroke=\"currentColor\" stroke-width=\"4\"/>\n  <line x1=\"140\" y1=\"58\" x2=\"140\" y2=\"78\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"140\" y1=\"102\" x2=\"140\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <rect x=\"112\" y=\"78\" width=\"56\" height=\"24\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"140\" y=\"94\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">R₁=3Ω</text>\n  <line x1=\"210\" y1=\"58\" x2=\"210\" y2=\"78\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"210\" y1=\"102\" x2=\"210\" y2=\"132\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <rect x=\"182\" y=\"78\" width=\"56\" height=\"24\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"210\" y=\"94\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">R₂=6Ω</text>\n  <text x=\"60\" y=\"122\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">6V</text>\n  <text x=\"150\" y=\"166\" text-anchor=\"middle\" font-size=\"10\" fill=\"var(--muted)\">전체 전류 I는?</text>\n</svg></div>"
            },
            {
              "code": "SC415",
              "unitNo": 15,
              "unitTitle": "전기 회로 — 직렬·병렬·옴의 법칙",
              "season": 4,
              "topic": "옴의 법칙으로 전류 구하기",
              "type": "choice",
              "stem": "저항이 20Ω인 전열기에 6V의 전압을 걸었다. 전열기에 흐르는 전류는?",
              "options": [
                "0.3A",
                "3A",
                "12A",
                "120A"
              ],
              "answer": 0,
              "hint": "옴의 법칙 I = V ÷ R에 전압 6V와 저항 20Ω을 그대로 넣어 봐.",
              "explanation": "① 0.3A가 옳아. 옴의 법칙 I = V ÷ R = 6V ÷ 20Ω = 0.3A야. 전압을 저항으로 나누는 것을 거꾸로 해서 곱하는 실수(6×20=120)를 하지 않도록 단위와 식을 확인해."
            },
            {
              "code": "SC416",
              "unitNo": 15,
              "unitTitle": "전기 회로 — 직렬·병렬·옴의 법칙",
              "season": 4,
              "topic": "직렬 회로의 전압 분배",
              "type": "choice",
              "stem": "저항 10Ω과 30Ω을 직렬로 20V 전원에 연결했다. 30Ω 저항에 걸리는 전압은?",
              "options": [
                "5V",
                "10V",
                "15V",
                "20V"
              ],
              "answer": 2,
              "hint": "먼저 합성 저항 10Ω+30Ω으로 전체 전류를 구해. 직렬에서는 전류가 같으므로 그 전류 × 30Ω이 30Ω에 걸리는 전압이야.",
              "explanation": "③ 15V가 옳아. 합성 저항 R = 10Ω + 30Ω = 40Ω이므로 전체 전류 I = 20V ÷ 40Ω = 0.5A야. 직렬에서는 전류가 같아서 30Ω에 걸리는 전압 = 0.5A × 30Ω = 15V(10Ω에는 5V)이고, 합은 20V로 전원 전압과 같아. 직렬에서는 저항이 클수록 전압을 더 많이 나눠 가져."
            }
          ]
        },
        {
          "id": "SC16",
          "unitNo": 16,
          "season": 4,
          "title": "자기장과 전자기력 기초",
          "shortTitle": "자기장·전자기력",
          "subtitle": "자기장의 방향(N→S) · 전류 주위의 동심원 자기장 · 전자기력 · 전동기와 발전기",
          "codeFrom": "SC417",
          "codeTo": "SC420",
          "concept": {
            "headline": "자석 주위와 전류가 흐르는 도선 주위에는 자기장이 생겨. 자기장 속에서 전류가 흐르는 도선은 힘(전자기력)을 받고, 이것이 전동기의 원리야.",
            "points": [
              {
                "term": "자기장",
                "text": "자석이나 전류 주위에서 자기력이 작용하는 공간. 나침반의 N극이 가리키는 쪽을 자기장의 방향으로 정해. 자기장은 N극에서 나와 S극으로 들어가는 방향이야."
              },
              {
                "term": "자기력",
                "text": "자석과 자석, 자석과 철 사이에 작용하는 힘. 같은 극끼리는 밀어내고 다른 극끼리는 끌어당겨. 거리가 멀어질수록 급격히 약해져."
              },
              {
                "term": "전류와 자기장",
                "text": "직선 도선에 전류가 흐르면 도선 주위에 동심원 모양의 자기장이 생겨(오른손 법칙: 엄지=전류, 네 손가락=자기장). 전류가 셀수록 자기장도 세져."
              },
              {
                "term": "전자기력",
                "text": "자기장 속에서 전류가 흐르는 도선이 받는 힘. 전류의 방향, 자기장의 방향, 힘의 방향은 서로 수직이야. 전류가 방향을 바꾸면 힘의 방향도 반대가 돼."
              },
              {
                "term": "전동기와 발전기",
                "text": "전동기는 전기 에너지를 운동 에너지로 바꿔(자기장 속 전류가 받는 전자기력 이용). 발전기는 운동 에너지를 전기 에너지로 바꿔(자기장 속에서 코일이 움직이면 전류가 생기는 전자기 유도)."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 180\" role=\"img\" aria-label=\"막대자석 주위의 자기장은 N극에서 나와 S극으로 들어가는 방향이다\">\n  <path d=\"M110 62 C 60 18, 260 18, 210 62\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"1.8\"/>\n  <path d=\"M110 102 C 60 146, 260 146, 210 102\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"1.8\"/>\n  <line x1=\"200\" y1=\"44\" x2=\"210.0\" y2=\"55.3\" stroke=\"var(--sci)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"216,62 206.3,58.6 213.7,52.0\" fill=\"var(--sci)\"/>\n  <line x1=\"200\" y1=\"120\" x2=\"210.0\" y2=\"108.7\" stroke=\"var(--sci)\" stroke-width=\"3.0\" stroke-linecap=\"round\"/>\n  <polygon points=\"216,102 213.7,112.0 206.3,105.4\" fill=\"var(--sci)\"/>\n  <rect x=\"110\" y=\"62\" width=\"50\" height=\"40\" rx=\"4\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <rect x=\"160\" y=\"62\" width=\"50\" height=\"40\" rx=\"4\" fill=\"var(--paper2)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"135\" y=\"88\" text-anchor=\"middle\" font-size=\"16\" font-weight=\"900\" fill=\"var(--sci)\">N</text>\n  <text x=\"185\" y=\"88\" text-anchor=\"middle\" font-size=\"16\" font-weight=\"900\" fill=\"var(--ink)\">S</text>\n  <text x=\"160\" y=\"170\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--ink)\">자기장의 방향: N극에서 나와 S극으로 들어감</text>\n</svg>",
            "diagramCaption": "막대자석 주위 자기장은 N극에서 나와 S극으로 들어가는 방향",
            "caution": "자기장의 방향은 ‘N극에서 나와 S극으로 들어가는’ 방향! 직선 도선 주위의 자기장은 동심원 모양이고, 전동기는 자기장 속 전류가 받는 전자기력을 이용해."
          },
          "questions": [
            {
              "code": "SC417",
              "unitNo": 16,
              "unitTitle": "자기장과 전자기력 기초",
              "season": 4,
              "topic": "자기장의 방향",
              "type": "choice",
              "stem": "막대자석 주위의 자기장 방향에 대한 설명으로 옳은 것은?",
              "options": [
                "S극에서 나와 N극으로 들어간다.",
                "N극에서 나와 S극으로 들어간다.",
                "자기장은 N극 가까이에만 있다.",
                "나침반의 N극은 자기장의 방향과 반대로 움직인다."
              ],
              "answer": 1,
              "hint": "나침반의 N극이 가리키는 방향을 자기장의 방향으로 정해. 자석의 어느 극에서 나와 어느 극으로 들어갈까?",
              "explanation": "②가 옳아. 자기장은 N극에서 나와 S극으로 들어가는 방향이야. 나침반의 N극은 자기장의 방향을 따라 움직이므로 ④는 틀려. 자기장은 자석 주변 전체 공간에 퍼져 있고, 거리가 멀수록 약해져(③ 틀림)."
            },
            {
              "code": "SC418",
              "unitNo": 16,
              "unitTitle": "자기장과 전자기력 기초",
              "season": 4,
              "topic": "전류 주위의 자기장",
              "type": "choice",
              "stem": "직선 도선에 전류가 흐를 때 도선 주위에 생기는 자기장의 모양은?",
              "options": [
                "직선 모양",
                "네모 모양",
                "자기장은 생기지 않는다",
                "동심원 모양"
              ],
              "answer": 3,
              "hint": "직선 도선에 전류를 흘리면 도선을 중심으로 둥글게 감싸는 자기장이 생겨. 오른손 엄지를 전류 방향에 맞추면 네 손가락이 가리키는 모양은?",
              "explanation": "④ 동심원 모양이 옳아. 직선 도선 주위의 자기장은 도선을 중심으로 한 동심원 모양으로 생겨. 전류의 방향은 오른손 엄지, 자기장의 방향은 네 손가락으로 확인하며, 전류가 셀수록 자기장이 세지고 도선에서 멀수록 약해져."
            },
            {
              "code": "SC419",
              "unitNo": 16,
              "unitTitle": "자기장과 전자기력 기초",
              "season": 4,
              "topic": "전동기의 원리",
              "type": "choice",
              "stem": "전동기가 전기 에너지를 운동 에너지로 바꿀 수 있는 까닭은?",
              "options": [
                "자기장 속에서 전류가 흐르는 도선이 힘(전자기력)을 받기 때문이다.",
                "자기장 속에서 코일이 움직이면 전류가 생기기 때문이다.",
                "자석이 철을 끌어당기기 때문이다.",
                "전류가 저항을 만나 열을 내기 때문이다."
              ],
              "answer": 0,
              "hint": "전동기는 전기를 넣으면 돌아가는 장치야. 자기장 속에 전류가 흐르는 도선을 두면 어떤 힘을 받았는지 떠올려 봐.",
              "explanation": "①이 옳아. 전동기는 자기장 속에서 전류가 흐르는 도선(코일)이 전자기력을 받아 힘을 내고, 그 힘으로 코일이 계속 돌면서 전기 에너지를 운동 에너지로 바꿔. ②는 발전기(전자기 유도)의 원리, ③은 전동기의 회전 원리가 아니고, ④는 전열기에서 열이 나는 원리야."
            },
            {
              "code": "SC420",
              "unitNo": 16,
              "unitTitle": "자기장과 전자기력 기초",
              "season": 4,
              "topic": "전자기력의 방향",
              "type": "choice",
              "stem": "자기장 속에 놓인 전류가 흐르는 도선이 위쪽으로 힘을 받았다. 전류의 방향만 반대로 바꾸면 도선이 받는 힘의 방향은?",
              "options": [
                "아래쪽",
                "위쪽",
                "변하지 않는다",
                "힘이 사라진다"
              ],
              "answer": 0,
              "hint": "자기장 속에서 전류가 흐르는 도선이 받는 힘의 방향은 전류의 방향과 자기장의 방향에 따라 정해져. 전류의 방향을 반대로 바꾸면 힘의 방향은 어떻게 될까?",
              "explanation": "① 아래쪽이 옳아. 자기장 속에서 전류가 흐르는 도선이 받는 전자기력의 방향은 전류의 방향에 따라 정해지므로, 전류의 방향만 반대로 바꾸면 힘의 방향도 반대인 아래쪽이 돼. 자기장의 방향까지 함께 바꾸면 힘의 방향은 그대로 위쪽이야."
            }
          ]
        },
        {
          "id": "SC17",
          "unitNo": 17,
          "season": 5,
          "title": "지구 내부 구조·판 구조론·암석의 순환",
          "shortTitle": "지구 내부·판·암석",
          "subtitle": "지각~내핵 · 판의 경계(수렴·발산·보존) · 화성암→퇴적암→변성암 순환",
          "codeFrom": "SC501",
          "codeTo": "SC504",
          "concept": {
            "headline": "지구는 지각·맨틀·외핵·내핵의 층상 구조이고, 표면은 여러 판으로 나뉘어 조금씩 움직여(판 구조론). 판 경계에서는 지진과 화산이 활발하고, 암석은 끊임없이 순환해.",
            "points": [
              {
                "term": "지구 내부 구조",
                "text": "지각(고체, 가장 얇음) → 맨틀(고체, 가장 두꺼움) → 외핵(액체) → 내핵(고체, 중심). 외핵이 액체이므로 S파가 통과하지 못해."
              },
              {
                "term": "지진파로 탐사",
                "text": "S파는 고체만, P파는 고체와 액체 모두 통과해. 층을 지날 때 지진파의 속도와 경로가 달라지는 것을 분석해 지구 내부 구조를 알아내."
              },
              {
                "term": "판 구조론",
                "text": "지구 표면(암권)은 여러 판으로 나뉘고 맨틀 대류에 의해 1년에 수 cm씩 움직여. 판의 경계는 수렴형(부딪힘)·발산형(벌어짐)·보존형(어긋남)이 있어."
              },
              {
                "term": "판 경계의 지형",
                "text": "수렴 경계: 해구·습곡 산맥·화산·지진(히말라야, 안데스) / 발산 경계: 해령·새 지각 생성 / 보존 경계: 변환 단층·지진."
              },
              {
                "term": "암석의 순환",
                "text": "마그마가 식어 화성암(화강암·현무암) → 풍화·침식 후 쌓여 퇴적암(층·화석: 셰일·사암·석회암) → 높은 열·압력으로 변성암(편마암·대리암) → 다시 녹아 마그마로. 이 순환은 끊임없이 반복돼."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"지구 내부 구조: 지각, 맨틀, 외핵, 내핵의 네 층. 외핵은 액체라 S파가 통과하지 못한다\">\n  <path d=\"M18 34 A132 132 0 0 1 150 166 L18 166 Z\" fill=\"var(--warn-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <path d=\"M18 46 A120 120 0 0 1 138 166 L18 166 Z\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.5\"/>\n  <path d=\"M18 108 A58 58 0 0 1 76 166 L18 166 Z\" fill=\"var(--paper)\" stroke=\"var(--muted)\" stroke-width=\"1.5\"/>\n  <path d=\"M18 140 A26 26 0 0 1 44 166 L18 166 Z\" fill=\"var(--sci)\" opacity=\"0.28\" stroke=\"var(--sci)\" stroke-width=\"1.4\"/>\n  <text x=\"52\" y=\"28\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--warn)\">지각(고체)</text>\n  <text x=\"96\" y=\"92\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--sci)\">맨틀</text>\n  <text x=\"40\" y=\"124\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">외핵</text>\n  <text x=\"28\" y=\"156\" text-anchor=\"middle\" font-size=\"8\" font-weight=\"800\" fill=\"var(--ink)\">내핵</text>\n  <text x=\"164\" y=\"36\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">지각: 고체 (얇은 층)</text>\n  <text x=\"164\" y=\"54\" font-size=\"9.5\" fill=\"var(--ink)\">맨틀: 고체 (가장 두꺼움)</text>\n  <text x=\"164\" y=\"72\" font-size=\"9.5\" fill=\"var(--ink)\">외핵: 액체 (S파 통과 X)</text>\n  <text x=\"164\" y=\"90\" font-size=\"9.5\" fill=\"var(--ink)\">내핵: 고체 (지구 중심)</text>\n  <text x=\"164\" y=\"114\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">지진파로 알아내는 내부</text>\n  <text x=\"164\" y=\"130\" font-size=\"9\" fill=\"var(--muted)\">S파: 고체만 통과</text>\n  <text x=\"164\" y=\"146\" font-size=\"9\" fill=\"var(--muted)\">P파: 고체·액체 모두 통과</text>\n  <text x=\"164\" y=\"162\" font-size=\"8.5\" fill=\"var(--muted)\">층마다 파의 속도·경로가 달라짐</text>\n</svg>",
            "diagramCaption": "지구 내부는 지각–맨틀–외핵–내핵이며 외핵은 액체(S파 통과 못 함)",
            "caution": "외핵은 액체라 S파가 통과하지 못하고 P파만 통과해! 판의 경계에서는 지진·화산이 활발하며, 암석은 화성암→퇴적암→변성암→마그마로 끊임없이 순환해."
          },
          "questions": [
            {
              "code": "SC501",
              "unitNo": 17,
              "unitTitle": "지구 내부 구조·판 구조론·암석의 순환",
              "season": 5,
              "topic": "지진파와 지구 내부 구조",
              "type": "choice",
              "stem": "지구 내부 구조에서 지진파 S파가 통과하지 못하는 층은?",
              "options": [
                "지각",
                "맨틀",
                "외핵",
                "내핵"
              ],
              "answer": 2,
              "hint": "S파는 고체만 통과하고 액체는 통과하지 못해. 지구 내부 네 층 중 액체 상태인 층을 찾아봐.",
              "explanation": "③ 외핵이 옳아. 외핵은 액체 상태이므로 S파가 통과하지 못하고 P파만 통과해. 지각과 맨틀, 내핵은 고체야. S파가 어떤 깊이에서 갑자기 사라지는지 관찰해 외핵이 액체임을 알게 되었어."
            },
            {
              "code": "SC502",
              "unitNo": 17,
              "unitTitle": "지구 내부 구조·판 구조론·암석의 순환",
              "season": 5,
              "topic": "판의 경계와 지형",
              "type": "choice",
              "stem": "두 판이 서로 부딪히는 수렴형 경계에서 주로 나타나는 지형과 활동으로 옳은 것은?",
              "options": [
                "해령과 새로운 지각의 생성",
                "해구, 습곡 산맥, 화산 활동",
                "판이 어긋나며 변환 단층만 형성",
                "화산과 지진이 전혀 없는 조용한 지역"
              ],
              "answer": 1,
              "hint": "수렴형은 두 판이 가까워지며 부딪히는 경계야. 한 판이 다른 판 아래로 들어가면 바다에서는 해구가, 육지에서는 높은 산맥과 화산이 생겨.",
              "explanation": "②가 옳아. 수렴형 경계에서는 한 판이 다른 판 아래로 들어가 해구가 생기고, 지각이 압축되어 습곡 산맥(히말라야·안데스)과 화산 활동, 지진이 활발해. ① 해령과 새 지각 생성은 발산형, ③ 변환 단층은 보존형 경계의 특징이야."
            },
            {
              "code": "SC503",
              "unitNo": 17,
              "unitTitle": "지구 내부 구조·판 구조론·암석의 순환",
              "season": 5,
              "topic": "암석의 순환",
              "type": "choice",
              "stem": "윗글을 바탕으로 암석의 순환을 설명한 것으로 옳지 <u>않은</u> 것은?",
              "options": [
                "화성암은 마그마가 식어 굳어 만들어지며 화강암·현무암이 있다.",
                "퇴적암은 층을 이루고 화석이 들어 있기도 하며 셰일·사암·석회암이 있다.",
                "변성암은 높은 열과 압력을 받아 만들어지며 편마암·대리암이 있다.",
                "변성암은 다시 퇴적암이나 마그마로 바뀌지 않는다."
              ],
              "answer": 3,
              "hint": "암석의 순환은 한 방향으로 끝나지 않고 끊임없이 반복돼. 변성암이 풍화·침식을 받거나 다시 녹으면 어떻게 될까?",
              "explanation": "④가 옳지 않아. 암석의 순환은 끊임없이 반복되므로 변성암도 풍화·침식되어 퇴적암이 될 수 있고, 다시 높은 열을 받아 녹으면 마그마로 돌아갈 수 있어. ① 화성암, ② 퇴적암, ③ 변성암의 예는 모두 옳은 설명이야."
            },
            {
              "code": "SC504",
              "unitNo": 17,
              "unitTitle": "지구 내부 구조·판 구조론·암석의 순환",
              "season": 5,
              "topic": "지구 내부 탐사 방법",
              "type": "choice",
              "stem": "지구 내부를 직접 파고 들어가지 않고 알 수 있는 방법과 그 까닭으로 가장 적절한 것은?",
              "options": [
                "지진파가 층을 지날 때 속도와 경로가 바뀌는 것을 분석하기 때문이다.",
                "우주선으로 지구를 촬영해 내부를 보기 때문이다.",
                "시추 장비로 내핵까지 뚫어 직접 확인하기 때문이다.",
                "화산재의 색깔만 보고 내부를 추측하기 때문이다."
              ],
              "answer": 0,
              "hint": "지구 내부는 너무 깊고 뜨거워 직접 들어가기 어려워. 지진이 일어날 때 퍼지는 파동이 층을 지나며 어떻게 달라지는지 생각해 봐.",
              "explanation": "①이 옳아. 지진이 일어나면 지진파(P파·S파)가 지구 내부를 퍼져 나가는데, 층을 지날 때 속도와 경로가 바뀌고 어떤 층에서는 S파가 사라져. 이 변화를 분석해 지각·맨틀·외핵·내핵의 구조를 알아내. 내핵까지 시추하는 것은 현재 불가능해."
            }
          ]
        },
        {
          "id": "SC18",
          "unitNo": 18,
          "season": 5,
          "title": "기권의 층상 구조·기압·바람·날씨",
          "shortTitle": "기권·기압·바람",
          "subtitle": "대류권~열권 · 기압과 고도 · 바람(고→저기압) · 해륙풍 · 고기압/저기압",
          "codeFrom": "SC505",
          "codeTo": "SC508",
          "concept": {
            "headline": "기권은 높이에 따라 온도 변화가 다른 네 층으로 나뉘어. 공기는 무게가 있어 기압을 만들고, 기압 차이가 바람을 일으켜 날씨를 바꿔.",
            "points": [
              {
                "term": "기권의 층상 구조",
                "text": "대류권(0~약 11km, 위로 갈수록 기온↓, 날씨·구름·수증기 대부분) → 성층권(약 11~50km, 오존층, 비행기 항로, 기온↑) → 중간권(기온↓, 유성 소멸) → 열권(기온↑, 오로라·인공위성)."
              },
              {
                "term": "기압",
                "text": "공기가 누르는 힘(단위 넓이에 작용하는 공기의 무게). 고도가 높아질수록 공기가 적어져 기압이 낮아져. 같은 높이에서는 기온이 낮은 곳일수록 공기가 무거워 기압이 높아."
              },
              {
                "term": "바람",
                "text": "기압이 높은 곳에서 낮은 곳으로 공기가 이동하는 것. 등압선이 촘촘할수록 바람이 세게 불어. 북반구 지표 부근 바람은 지구 자전 때문에 진행 방향의 오른쪽으로 휘어."
              },
              {
                "term": "해륙풍",
                "text": "낮에는 육지가 빨리 데워져 육지의 기압이 바다보다 낮아지므로 바다에서 육지로 부는 해풍이 분다. 밤에는 육지가 빨리 식어 육지 기압이 높아지므로 육지에서 바다로 부는 육풍이 분다."
              },
              {
                "term": "날씨",
                "text": "저기압: 공기가 위로 올라가 구름·비가 생김. 고기압: 공기가 내려와 맑음. 우리나라는 편서풍을 타고 서쪽에서 다가오는 저기압·기단의 영향을 받아."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"기권의 층상 구조: 대류권, 성층권, 중간권, 열권과 각 층의 기온 변화와 특징\">\n  <rect x=\"12\" y=\"10\" width=\"140\" height=\"46\" rx=\"8\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.4\"/>\n  <text x=\"82\" y=\"30\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">열권</text>\n  <text x=\"82\" y=\"46\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">약 80km 이상</text>\n  <rect x=\"12\" y=\"60\" width=\"140\" height=\"36\" rx=\"8\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <text x=\"82\" y=\"76\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">중간권</text>\n  <text x=\"82\" y=\"90\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">약 50~80km</text>\n  <rect x=\"12\" y=\"100\" width=\"140\" height=\"38\" rx=\"8\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.4\"/>\n  <text x=\"82\" y=\"117\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">성층권</text>\n  <text x=\"82\" y=\"131\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">약 11~50km</text>\n  <rect x=\"12\" y=\"142\" width=\"140\" height=\"44\" rx=\"8\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <text x=\"82\" y=\"160\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">대류권</text>\n  <text x=\"82\" y=\"176\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">0 ~ 약 11km</text>\n  <text x=\"160\" y=\"30\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">위로 갈수록 기온 ↑</text>\n  <text x=\"160\" y=\"46\" font-size=\"9.5\" fill=\"var(--ink)\">오로라 · 인공위성</text>\n  <text x=\"160\" y=\"74\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">위로 갈수록 기온 ↓</text>\n  <text x=\"160\" y=\"88\" font-size=\"9.5\" fill=\"var(--ink)\">유성 대부분 소멸</text>\n  <text x=\"160\" y=\"114\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">오존층 · 비행기 항로</text>\n  <text x=\"160\" y=\"129\" font-size=\"9.5\" fill=\"var(--ink)\">위로 갈수록 기온 ↑</text>\n  <text x=\"160\" y=\"158\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">구름·비·바람 (날씨)</text>\n  <text x=\"160\" y=\"172\" font-size=\"9.5\" fill=\"var(--ink)\">위로 갈수록 기온 ↓</text>\n  <text x=\"160\" y=\"184\" font-size=\"9\" fill=\"var(--muted)\">수증기 대부분</text>\n</svg>",
            "diagramCaption": "기권의 네 층 — 대류권·성층권·중간권·열권과 높이에 따른 기온 변화",
            "caution": "대류권은 ‘위로 갈수록 기온↓’, 성층권은 ‘오존층 때문에 위로 갈수록 기온↑’! 날씨 현상과 수증기 대부분은 대류권에 있고, 유성이 소멸하는 곳은 중간권이야."
          },
          "questions": [
            {
              "code": "SC505",
              "unitNo": 18,
              "unitTitle": "기권의 층상 구조·기압·바람·날씨",
              "season": 5,
              "topic": "날씨 현상이 일어나는 층",
              "type": "choice",
              "stem": "구름·비·바람 같은 날씨 변화가 주로 일어나고 수증기의 대부분이 있는 기권의 층은?",
              "options": [
                "성층권",
                "중간권",
                "대류권",
                "열권"
              ],
              "answer": 2,
              "hint": "위로 올라가는 공기와 아래로 내려오는 공기가 활발히 움직이며 구름이 만들어지는 층은 지표에서 가장 가까운 층이야.",
              "explanation": "③ 대류권이 옳아. 지표에서 약 11km 높이까지인 대류권에는 수증기의 대부분이 있고 공기가 활발히 대류해 구름·비·바람 같은 날씨 변화가 일어나. 성층권은 오존층과 비행기 항로, 중간권은 유성 소멸, 열권은 오로라·인공위성이 있는 층이야."
            },
            {
              "code": "SC506",
              "unitNo": 18,
              "unitTitle": "기권의 층상 구조·기압·바람·날씨",
              "season": 5,
              "topic": "성층권의 특징",
              "type": "choice",
              "stem": "성층권에 대한 설명으로 옳은 것은?",
              "options": [
                "위로 갈수록 기온이 낮아진다.",
                "유성이 대부분 이 층에서 소멸한다.",
                "오로라와 인공위성이 주로 이 층에 있다.",
                "오존층이 있어 자외선을 흡수하고, 위로 갈수록 기온이 높아진다."
              ],
              "answer": 3,
              "hint": "성층권에는 태양의 자외선을 막아 주는 오존층이 있어. 오존이 자외선을 흡수하면서 그 층의 기온은 어떻게 될까?",
              "explanation": "④가 옳아. 성층권에는 오존층이 있어 태양의 자외선을 흡수하고, 그 열로 위로 갈수록 기온이 높아져. 유성 대부분은 중간권에서 소멸하고, 오로라·인공위성은 열권의 특징이야. 대류권은 위로 갈수록 기온이 낮아져."
            },
            {
              "code": "SC507",
              "unitNo": 18,
              "unitTitle": "기권의 층상 구조·기압·바람·날씨",
              "season": 5,
              "topic": "낮의 해륙풍",
              "type": "choice",
              "stem": "맑은 날 낮에 바닷가에서 바람이 부는 방향과 그 까닭으로 옳은 것은?",
              "options": [
                "바다에서 육지로 분다(해풍) — 낮에는 육지가 빨리 데워져 육지의 기압이 바다보다 낮기 때문이다.",
                "육지에서 바다로 분다(육풍) — 낮에는 육지가 빨리 식어 육지의 기압이 높기 때문이다.",
                "바다에서 육지로 분다(해풍) — 밤에 바다가 천천히 식어 바다의 기압이 높기 때문이다.",
                "육지에서 바다로 분다(육풍) — 낮에 바다가 빨리 데워져 바다의 기압이 낮기 때문이다."
              ],
              "answer": 0,
              "hint": "낮에는 육지와 바다 중 어느 쪽이 더 빨리 데워질까? 데워진 곳의 공기는 위로 올라가 기압이 어떻게 될까?",
              "explanation": "①이 옳아. 낮에는 육지가 바다보다 빨리 데워져 육지 위의 공기가 위로 올라가고 육지의 기압이 낮아져. 바람은 기압이 높은 바다에서 낮은 육지로 불므로 이를 해풍이라고 해. 밤에는 반대로 육지가 빨리 식어 육풍이 불어(②·③·④는 낮의 상황과 반대이거나 까닭이 틀림)."
            },
            {
              "code": "SC508",
              "unitNo": 18,
              "unitTitle": "기권의 층상 구조·기압·바람·날씨",
              "season": 5,
              "topic": "기압과 바람의 원리",
              "type": "choice",
              "stem": "기압과 바람에 대한 설명으로 옳지 <u>않은</u> 것은?",
              "options": [
                "바람은 기압이 높은 곳에서 낮은 곳으로 분다.",
                "등압선이 촘촘할수록 바람이 세게 분다.",
                "고도가 높아질수록 공기의 양이 적어져 기압이 낮아진다.",
                "같은 높이에서 기온이 높은 곳일수록 공기가 무거워 기압이 높다."
              ],
              "answer": 3,
              "hint": "같은 높이에서 따뜻한 공기와 차가운 공기 중 어느 쪽이 더 무거운지 생각해 봐. 기온이 높은 곳의 공기는 위로 올라가 기압이 어떻게 될까?",
              "explanation": "④가 옳지 않아. 같은 높이에서는 기온이 낮은 곳일수록 공기가 무거워 기압이 높고, 기온이 높은 곳은 공기가 가벼워 위로 올라가므로 기압이 낮아. ① 바람은 고기압에서 저기압으로 불고, ② 등압선이 촘촘할수록 기압 차가 커서 바람이 세며, ③ 고도가 높을수록 공기가 적어 기압이 낮아."
            }
          ]
        },
        {
          "id": "SC19",
          "unitNo": 19,
          "season": 5,
          "title": "해수의 수온·염분·해류",
          "shortTitle": "해수 수온·염분·해류",
          "subtitle": "수온약층 · 염분(아열대↑·적도·극지↓) · 난류/한류 · 어장과 기후",
          "codeFrom": "SC509",
          "codeTo": "SC512",
          "concept": {
            "headline": "해수의 수온과 염분은 지역과 깊이에 따라 달라. 바람과 수온 차이로 해류가 생기고, 해류는 열과 영양분을 옮겨 기후와 어장에 큰 영향을 줘.",
            "points": [
              {
                "term": "수온",
                "text": "표층 수온은 적도에서 높고 극지방에서 낮아(위도에 따라). 깊어질수록 낮아지며 심해는 약 2~4℃로 거의 일정해. 수온이 급격히 낮아지는 얕은 층을 수온약층이라고 해."
              },
              {
                "term": "염분",
                "text": "해수 1kg에 녹아 있는 염류의 양(g). 평균 약 35psu. 증발이 활발한 아열대 해역에서 높고, 비가 많이 오거나 강물이 흘러드는 적도·극지방에서 낮아. 극지방은 바닷물이 얼 때 소금이 빠져나가 표층 염분이 낮아져."
              },
              {
                "term": "해류",
                "text": "일정한 방향으로 흐르는 바닷물. 바람이 부는 방향으로 흐르는 표층 해류(무역풍·편서풍)와, 수온·염분 차이로 깊은 바다에서 움직이는 심층 해류가 있어."
              },
              {
                "term": "난류와 한류",
                "text": "난류: 저위도에서 고위도로 흐르는 따뜻한 해류(쿠로시오 해류, 멕시코 만류). 한류: 고위도에서 저위도로 흐르는 차가운 해류(오야시오 해류, 캘리포니아 해류). 한류와 난류가 만나는 곳은 영양 염류가 풍부해 좋은 어장이 돼."
              },
              {
                "term": "해류와 기후",
                "text": "난류가 흐르는 해안은 주변보다 따뜻하고 습해(영국 서해안의 멕시코 만류). 한류가 흐르는 해안은 시원하고 건조하며, 한류 위로 따뜻한 공기가 지나가면 안개가 끼어."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"해수의 깊이에 따른 수온 변화: 표층은 따뜻하고 수온약층에서 급격히 낮아지며 심해는 약 2~4도로 거의 일정하다\">\n  <text x=\"32\" y=\"20\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">수온(℃)</text>\n  <line x1=\"30\" y1=\"28\" x2=\"30\" y2=\"170\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <line x1=\"30\" y1=\"170\" x2=\"156\" y2=\"170\" stroke=\"currentColor\" stroke-width=\"1.8\"/>\n  <polyline points=\"132,32 128,46 118,60 60,88 52,120 50,166\" fill=\"none\" stroke=\"var(--sci)\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>\n  <line x1=\"50\" y1=\"32\" x2=\"132\" y2=\"32\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <line x1=\"50\" y1=\"88\" x2=\"60\" y2=\"88\" stroke=\"var(--muted)\" stroke-width=\"1\" stroke-dasharray=\"3 3\"/>\n  <text x=\"40\" y=\"184\" font-size=\"8.5\" fill=\"var(--muted)\">0</text>\n  <text x=\"76\" y=\"184\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">10</text>\n  <text x=\"112\" y=\"184\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">20</text>\n  <text x=\"148\" y=\"184\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">30</text>\n  <text x=\"168\" y=\"40\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--sci)\">표층: 수온 높음</text>\n  <text x=\"168\" y=\"74\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">수온약층: 급격히 ↓</text>\n  <text x=\"168\" y=\"90\" font-size=\"9\" fill=\"var(--muted)\">깊이에 따라 빠르게 낮아짐</text>\n  <text x=\"168\" y=\"124\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">심해: 약 2~4℃ 일정</text>\n  <text x=\"168\" y=\"152\" font-size=\"9\" fill=\"var(--muted)\">염분: 아열대 ↑ (증발)</text>\n  <text x=\"168\" y=\"166\" font-size=\"9\" fill=\"var(--muted)\">적도·극지 ↓ (비·강물·얼음)</text>\n</svg>",
            "diagramCaption": "깊어질수록 낮아지는 수온(수온약층)과 염분 분포, 난류·한류가 만나는 어장",
            "caution": "염분은 ‘증발이 활발한 아열대에서 높고, 비·강물·녹는 얼음이 많은 적도와 극지방에서 낮다’! 난류는 저위도→고위도(따뜻함), 한류는 고위도→저위도(차가움)야."
          },
          "questions": [
            {
              "code": "SC509",
              "unitNo": 19,
              "unitTitle": "해수의 수온·염분·해류",
              "season": 5,
              "topic": "염분이 높은 해역",
              "type": "choice",
              "stem": "표층 해수의 염분이 가장 높은 해역은?",
              "options": [
                "아열대 해역 (증발이 활발하다)",
                "적도 부근 (비가 많이 온다)",
                "극지방 (바닷물이 언다)",
                "큰 강의 하구 (민물이 흘러든다)"
              ],
              "answer": 0,
              "hint": "염분은 물이 증발하면 높아지고, 비나 강물이 섞이거나 얼음이 얼면 낮아져. 보기 중 증발이 가장 활발한 곳을 골라 봐.",
              "explanation": "① 아열대 해역이 옳아. 증발이 활발해 물만 날아가므로 염분이 높아. 적도 부근은 비가 많이 오고, 큰 강의 하구는 민물이 흘러들며, 극지방은 얼음이 얼 때 소금이 빠져나가 표층 염분이 낮아져."
            },
            {
              "code": "SC510",
              "unitNo": 19,
              "unitTitle": "해수의 수온·염분·해류",
              "season": 5,
              "topic": "깊이에 따른 수온 변화",
              "type": "choice",
              "stem": "해수의 깊이에 따른 수온 변화로 옳은 것은?",
              "options": [
                "깊어질수록 계속해서 높아진다.",
                "표층에서 깊어질수록 낮아지다가 심해에서는 약 2~4℃로 거의 일정하다.",
                "깊이와 관계없이 어디서나 일정하다.",
                "극지방에서만 깊어질수록 높아진다."
              ],
              "answer": 1,
              "hint": "바다 속은 햇빛이 닿는 표층만 따뜻해. 깊어지면 수온이 어떻게 되고, 아주 깊은 심해는 몇 ℃쯤일까?",
              "explanation": "②가 옳아. 표층 수온은 위도에 따라 높고 낮지만, 깊어질수록 낮아지며 심해는 약 2~4℃로 거의 일정해. 수온이 급격히 낮아지는 얕은 층을 수온약층이라고 해. 깊어질수록 높아지거나(①·④) 어디서나 일정하다(③)고 한 것은 틀려."
            },
            {
              "code": "SC511",
              "unitNo": 19,
              "unitTitle": "해수의 수온·염분·해류",
              "season": 5,
              "topic": "난류와 한류",
              "type": "choice",
              "stem": "난류와 한류에 대한 설명으로 옳지 <u>않은</u> 것은?",
              "options": [
                "난류는 저위도에서 고위도로 흐르며 따뜻하다.",
                "한류는 고위도에서 저위도로 흐르며 차갑다.",
                "한류와 난류가 만나는 해역은 영양 염류가 풍부해 어장이 발달한다.",
                "멕시코 만류는 대표적인 한류이다."
              ],
              "answer": 3,
              "hint": "멕시코 만류는 어느 바다에서 어느 방향으로 흐르는지 생각해 봐. 저위도의 따뜻한 물을 고위도로 옮기는 해류야.",
              "explanation": "④가 옳지 않아. 멕시코 만류는 저위도의 따뜻한 해수를 고위도로 옮기는 대표적인 난류이야. ① 난류(저위도→고위도, 따뜻함), ② 한류(고위도→저위도, 차가움), ③ 한류와 난류가 만나는 곳의 좋은 어장(북서 태평양 등)은 모두 옳은 설명이야."
            },
            {
              "code": "SC512",
              "unitNo": 19,
              "unitTitle": "해수의 수온·염분·해류",
              "season": 5,
              "topic": "해류와 기후",
              "type": "choice",
              "stem": "영국 서해안이 같은 위도의 다른 지역보다 겨울이 따뜻한 까닭으로 가장 적절한 것은?",
              "options": [
                "멕시코 만류(난류)가 따뜻한 해수를 고위도까지 운반하기 때문이다.",
                "캘리포니아 한류가 차가운 바람을 보내기 때문이다.",
                "무역풍이 차가운 공기를 불어넣기 때문이다.",
                "해수의 염분이 높아 열을 저장하지 못하기 때문이다."
              ],
              "answer": 0,
              "hint": "영국 서해안은 대서양을 건너온 해류의 영향을 받아. 따뜻한 해류인지 차가운 해류인지, 그것이 기후를 어떻게 바꾸는지 생각해 봐.",
              "explanation": "①이 옳아. 멕시코 만류는 난류로 따뜻한 해수를 고위도까지 운반해, 그 위를 지나는 바람을 데워 영국 서해안의 겨울이 같은 위도 다른 지역보다 따뜻해. 한류(캘리포니아 한류)는 기후를 시원하고 건조하게 만들며, 무역풍과 염분은 이 지역의 겨울 기온을 높이는 까닭이 아니야."
            }
          ]
        },
        {
          "id": "SC20",
          "unitNo": 20,
          "season": 5,
          "title": "달의 위상·일식·월식",
          "shortTitle": "달의 위상·일식·월식",
          "subtitle": "삭→초승달→상현달→보름달→하현달 · 일식(삭) · 월식(망) · 사리와 조금",
          "codeFrom": "SC513",
          "codeTo": "SC516",
          "concept": {
            "headline": "달은 태양 빛을 받아 빛나며, 달·지구·태양의 위치 관계가 달라지면서 달의 모양(위상)이 바뀌어. 일식은 달이 태양을 가릴 때, 월식은 달이 지구 그림자에 들어갈 때 생겨.",
            "points": [
              {
                "term": "달의 운동",
                "text": "달은 스스로 빛을 내지 않고 태양 빛을 반사해 빛나. 달은 지구 주위를 서쪽에서 동쪽으로 약 29.5일(삭망월)에 한 바퀴 돌아."
              },
              {
                "term": "달의 위상",
                "text": "삭(음력 1일, 보이지 않음) → 초승달 → 상현달(7~8일, 오른쪽 반) → 보름달(15일) → 하현달(22~23일, 왼쪽 반) → 그믐달. 위상이 바뀌는 까닭은 태양·지구·달의 상대적 위치가 달라지기 때문이야."
              },
              {
                "term": "일식",
                "text": "달이 태양과 지구 사이에 들어가 태양을 가리는 현상. 삭(음력 1일 무렵)에 일어나고, 달 그림자가 닿는 좁은 지역에서만 볼 수 있어."
              },
              {
                "term": "월식",
                "text": "지구가 태양과 달 사이에 들어가 달이 지구 그림자 속에 들어가는 현상. 망(보름 무렵)에 일어나고, 밤인 지역이면 넓은 범위에서 볼 수 있어. 개기월식 때 달이 붉게 보이는 것은 지구 대기를 지난 태양 빛 중 붉은 빛이 달에 도달하기 때문이야."
              },
              {
                "term": "조석",
                "text": "달과 태양의 인력으로 바닷물이 하루 두 번 오르내려. 달·지구·태양이 일직선이 되는 삭과 보름에는 조수 간만의 차가 가장 큰 사리, 상현·하현에는 차가 가장 작은 조금이 생겨."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 186\" role=\"img\" aria-label=\"일식은 달이 태양과 지구 사이에 들어가 태양을 가리는 현상, 월식은 달이 지구 그림자에 들어가는 현상이다\">\n  <text x=\"160\" y=\"16\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--sci)\">일식: 태양 — 달 — 지구 (삭)</text>\n  <polygon points=\"148,50 236,36 236,72 148,58\" fill=\"var(--muted)\" opacity=\"0.22\"/>\n  <circle cx=\"44\" cy=\"54\" r=\"20\" fill=\"var(--warn-soft)\" stroke=\"var(--warn)\" stroke-width=\"1.6\"/>\n  <circle cx=\"140\" cy=\"54\" r=\"9\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <circle cx=\"236\" cy=\"54\" r=\"15\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"44\" y=\"88\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">태양</text>\n  <text x=\"140\" y=\"76\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">달</text>\n  <text x=\"236\" y=\"88\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">지구</text>\n  <text x=\"160\" y=\"110\" text-anchor=\"middle\" font-size=\"10.5\" font-weight=\"800\" fill=\"var(--sci)\">월식: 태양 — 지구 — 달 (망)</text>\n  <polygon points=\"174,128 282,114 282,150 174,136\" fill=\"var(--muted)\" opacity=\"0.22\"/>\n  <circle cx=\"44\" cy=\"132\" r=\"20\" fill=\"var(--warn-soft)\" stroke=\"var(--warn)\" stroke-width=\"1.6\"/>\n  <circle cx=\"160\" cy=\"132\" r=\"15\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"254\" cy=\"132\" r=\"9\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.6\"/>\n  <text x=\"44\" y=\"166\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">태양</text>\n  <text x=\"160\" y=\"166\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">지구</text>\n  <text x=\"254\" y=\"166\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">달</text>\n  <text x=\"160\" y=\"182\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">그림자(회색) 속에 들어가는 달 = 월식</text>\n</svg>",
            "diagramCaption": "일식(태양–달–지구, 삭)과 월식(태양–지구–달, 망)의 위치 관계",
            "caution": "일식은 ‘달’이 태양과 지구 사이(삭), 월식은 ‘지구’가 태양과 달 사이(망)! 개기월식 때 달이 붉은 것은 지구 대기를 지난 붉은 빛이 달에 닿기 때문이야."
          },
          "questions": [
            {
              "code": "SC513",
              "unitNo": 20,
              "unitTitle": "달의 위상·일식·월식",
              "season": 5,
              "topic": "달의 위상이 바뀌는 까닭",
              "type": "choice",
              "stem": "달의 위상이 날마다 달라지는 까닭으로 가장 적절한 것은?",
              "options": [
                "달이 스스로 내는 빛의 양이 바뀌기 때문이다.",
                "태양·지구·달의 상대적인 위치가 달라지기 때문이다.",
                "지구가 태양 주위를 도는 속도가 바뀌기 때문이다.",
                "구름이 달을 가리기 때문이다."
              ],
              "answer": 1,
              "hint": "달은 스스로 빛을 내지 않고 태양 빛을 반사해. 지구에서 보이는 밝은 부분의 모양은 달·지구·태양이 어떤 위치에 있느냐에 따라 어떻게 달라질까?",
              "explanation": "②가 옳아. 달은 스스로 빛을 내지 않고 태양 빛을 반사해 빛나는데, 달이 지구 주위를 돌면서 태양·지구·달의 상대적인 위치가 달라져 지구에서 보이는 밝은 부분의 모양(위상)이 바뀌어. 달이 내는 빛의 양이 바뀌는 것(①)이 아니야."
            },
            {
              "code": "SC514",
              "unitNo": 20,
              "unitTitle": "달의 위상·일식·월식",
              "season": 5,
              "topic": "일식의 특징",
              "type": "choice",
              "stem": "일식에 대한 설명으로 옳은 것은?",
              "options": [
                "보름달일 때, 지구가 태양과 달 사이에 들어간다.",
                "삭(음력 1일 무렵)에 달이 태양과 지구 사이에 들어가 태양을 가린다.",
                "달이 지구 그림자에 들어가 붉게 보인다.",
                "밤인 지역이면 지구 어디에서나 항상 볼 수 있다."
              ],
              "answer": 1,
              "hint": "일식은 ‘태양이 가려지는 것’이야. 태양을 가리려면 해와 우리 사이에 어떤 천체가 와야 할까? 그 천체는 어떤 위상일까?",
              "explanation": "②가 옳아. 일식은 달이 태양과 지구 사이에 들어가 태양을 가리는 현상으로, 삭(음력 1일 무렵)에 일어나 달 그림자가 닿는 좁은 지역에서만 볼 수 있어. ①·③은 월식(보름·망)의 설명이고, ④ 일식은 달 그림자가 지나는 좁은 지역에서만 관찰돼."
            },
            {
              "code": "SC515",
              "unitNo": 20,
              "unitTitle": "달의 위상·일식·월식",
              "season": 5,
              "topic": "개기월식 때 달이 붉은 까닭",
              "type": "choice",
              "stem": "개기월식 때 달이 붉게 보이는 까닭으로 가장 적절한 것은?",
              "options": [
                "달이 스스로 붉은 빛을 내기 때문이다.",
                "지구에서 붉은 불빛을 비추기 때문이다.",
                "지구 대기를 지난 태양 빛 중 붉은 빛이 달에 도달하기 때문이다.",
                "달 표면에 붉은 먼지가 많기 때문이다."
              ],
              "answer": 2,
              "hint": "개기월식 때 달은 지구 그림자 속에 들어가. 그런데도 완전히 깜깜해지지 않고 붉게 보이는 것은 지구 대기가 태양 빛을 꺾어 달에 보내기 때문이야. 어떤 색이 가장 잘 통과할까?",
              "explanation": "③가 옳아. 지구 대기를 지난 태양 빛 가운데 푸른 빛은 대기에서 산란되어 퍼지고, 붉은 빛이 더 잘 통과해 달에 도달하므로 개기월식 때 달이 붉게 보여. 달이 스스로 빛을 내는 것은 아니야."
            },
            {
              "code": "SC516",
              "unitNo": 20,
              "unitTitle": "달의 위상·일식·월식",
              "season": 5,
              "topic": "사리와 조금",
              "type": "choice",
              "stem": "조수 간만의 차가 가장 커지는 사리에 해당하는 날은?",
              "options": [
                "상현달 (음력 7~8일)",
                "하현달 (음력 22~23일)",
                "초승달 (음력 3일)",
                "보름달 (음력 15일)"
              ],
              "answer": 3,
              "hint": "조수 간만의 차가 가장 클 때는 달과 태양의 인력이 같은 방향으로 겹칠 때야. 달·지구·태양이 일직선이 되는 위상을 골라 봐.",
              "explanation": "④ 보름달(음력 15일)이 옳아. 보름(망)과 삭에는 달·지구·태양이 일직선이 되어 달과 태양의 인력이 같은 방향으로 겹치므로 조수 간만의 차가 가장 큰 사리가 생겨. 상현달과 하현달에는 달과 태양의 인력 방향이 직각을 이루어 조수 간만의 차가 가장 작은 조금이 생겨."
            }
          ]
        },
        {
          "id": "SC21",
          "unitNo": 21,
          "season": 5,
          "title": "태양계 행성·별자리·거리",
          "shortTitle": "행성·별자리·거리",
          "subtitle": "지구형/목성형 행성 · 연주시차와 파섹 · 1광년=빛이 1년 가는 거리 · 계절 별자리",
          "codeFrom": "SC517",
          "codeTo": "SC520",
          "concept": {
            "headline": "태양계는 태양과 그 주위를 도는 8개 행성, 위성, 소행성 등으로 이루어져 있어. 별까지의 거리는 연주시차로 구하고 광년 단위로 나타내며, 별자리는 지구의 공전 때문에 계절마다 달라져.",
            "points": [
              {
                "term": "행성의 분류",
                "text": "수성·금성·지구·화성은 지구형 행성(크기 작음, 밀도 큼, 암석, 위성 적고 고리 없음). 목성·토성·천왕성·해왕성은 목성형 행성(크기 큼, 밀도 작음, 기체, 위성 많고 고리)."
              },
              {
                "term": "행성의 특징",
                "text": "수성·금성은 위성이 없고 지구는 1개, 화성은 2개. 목성은 가장 큰 행성(대적점), 토성은 뚜렷한 고리, 천왕성은 청록색, 해왕성은 가장 멀리 있고 푸른색이야."
              },
              {
                "term": "연주시차",
                "text": "어떤 별을 지구 공전 궤도의 반대편 두 위치에서 관측했을 때 먼 배경 별에 비해 별의 위치가 달라 보이는 현상. 가까운 별일수록 연주시차가 커. 연주시차 1″(초)를 만드는 거리를 1pc(파섹)이라 하고 약 3.26광년이야."
              },
              {
                "term": "거리 단위",
                "text": "1광년 = 빛이 1년 동안 가는 거리(약 9.5조 km). 1AU = 지구에서 태양까지의 평균 거리(약 1억 5,000만 km). 태양계 밖 별까지의 거리는 광년이나 파섹으로 나타내."
              },
              {
                "term": "별자리",
                "text": "밤하늘에서 별을 이어 만든 모양. 지구가 태양 주위를 공전하므로 밤에 보이는 별자리가 계절마다 달라져(여름 대삼각형, 겨울 오리온자리). 북극성은 북쪽 하늘에서 거의 움직이지 않아 방향을 찾는 데 쓰여."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"연주시차: 지구가 공전 궤도의 반대편 두 위치에서 가까운 별을 볼 때 먼 배경 별에 대한 위치가 달라 보인다\">\n  <text x=\"160\" y=\"16\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--muted)\">먼 배경 별 (거의 움직이지 않음)</text>\n  <circle cx=\"90\" cy=\"34\" r=\"2\" fill=\"var(--muted)\"/>\n  <circle cx=\"130\" cy=\"30\" r=\"2\" fill=\"var(--muted)\"/>\n  <circle cx=\"170\" cy=\"34\" r=\"2\" fill=\"var(--muted)\"/>\n  <circle cx=\"214\" cy=\"30\" r=\"2\" fill=\"var(--muted)\"/>\n  <circle cx=\"250\" cy=\"34\" r=\"2\" fill=\"var(--muted)\"/>\n  <line x1=\"60\" y1=\"150\" x2=\"260\" y2=\"30\" stroke=\"var(--muted)\" stroke-width=\"1.3\" stroke-dasharray=\"4 3\"/>\n  <line x1=\"200\" y1=\"150\" x2=\"120\" y2=\"30\" stroke=\"var(--muted)\" stroke-width=\"1.3\" stroke-dasharray=\"4 3\"/>\n  <line x1=\"60\" y1=\"150\" x2=\"200\" y2=\"150\" stroke=\"var(--line)\" stroke-width=\"1.4\" stroke-dasharray=\"2 3\"/>\n  <circle cx=\"130\" cy=\"150\" r=\"11\" fill=\"var(--warn-soft)\" stroke=\"var(--warn)\" stroke-width=\"1.5\"/>\n  <text x=\"130\" y=\"154\" text-anchor=\"middle\" font-size=\"7.5\" font-weight=\"800\" fill=\"var(--ink)\">태양</text>\n  <circle cx=\"60\" cy=\"150\" r=\"8\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.5\"/>\n  <circle cx=\"200\" cy=\"150\" r=\"8\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.5\"/>\n  <circle cx=\"160\" cy=\"90\" r=\"5.5\" fill=\"var(--sci)\"/>\n  <text x=\"168\" y=\"86\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">가까운 별</text>\n  <text x=\"60\" y=\"172\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--ink)\">지구(1월)</text>\n  <text x=\"200\" y=\"172\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--ink)\">지구(7월)</text>\n  <text x=\"160\" y=\"188\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">지구 공전 궤도의 반대편에서 보면 별의 겉보기 위치가 달라져</text>\n</svg>",
            "diagramCaption": "연주시차 — 지구 공전 궤도의 두 위치에서 본 가까운 별의 겉보기 위치 차이",
            "caution": "가까운 별일수록 연주시차가 ‘크다’! 1광년은 시간이 아니라 ‘빛이 1년 동안 가는 거리’이고, 계절마다 다른 별자리가 보이는 까닭은 지구의 공전이야."
          },
          "questions": [
            {
              "code": "SC517",
              "unitNo": 21,
              "unitTitle": "태양계 행성·별자리·거리",
              "season": 5,
              "topic": "지구형 행성",
              "type": "choice",
              "stem": "태양계 행성 중 지구형 행성에 해당하는 것은?",
              "options": [
                "목성",
                "토성",
                "화성",
                "해왕성"
              ],
              "answer": 2,
              "hint": "지구형 행성은 수성·금성·지구·화성처럼 크기가 작고 밀도가 큰 암석 행성이야. 보기 중 태양에서 가까운 쪽은 어느 것인지 봐.",
              "explanation": "③ 화성이 옳아. 화성은 수성·금성·지구와 함께 크기가 작고 밀도가 큰 지구형 행성(암석 행성)이야. 목성·토성·해왕성은 크기가 크고 밀도가 작은 목성형 행성(기체 행성)이야."
            },
            {
              "code": "SC518",
              "unitNo": 21,
              "unitTitle": "태양계 행성·별자리·거리",
              "season": 5,
              "topic": "연주시차의 원리",
              "type": "choice",
              "stem": "연주시차에 대한 설명으로 옳은 것은?",
              "options": [
                "가까운 별일수록 연주시차가 작다.",
                "가까운 별일수록 연주시차가 크고, 연주시차를 이용해 별까지의 거리를 구할 수 있다.",
                "연주시차는 별의 밝기가 변하는 현상이다.",
                "연주시차가 클수록 별이 더 멀리 있다."
              ],
              "answer": 1,
              "hint": "지구가 공전 궤도의 반대편에 있을 때 별을 보면, 가까운 별일수록 배경에 비해 더 많이 움직여 보여. 연주시차가 크다는 것은 별이 가까운 걸까, 먼 걸까?",
              "explanation": "②가 옳아. 연주시차는 지구 공전 궤도의 두 위치에서 별을 보았을 때 위치가 달라 보이는 현상으로, 가까운 별일수록 시차가 커. 그래서 연주시차가 작을수록 별이 멀고, 시차의 크기로 별까지의 거리를 구할 수 있어. 별의 밝기 변화(③)와는 관계가 없어."
            },
            {
              "code": "SC519",
              "unitNo": 21,
              "unitTitle": "태양계 행성·별자리·거리",
              "season": 5,
              "topic": "1광년의 뜻",
              "type": "choice",
              "stem": "1광년의 뜻으로 옳은 것은?",
              "options": [
                "지구가 태양 주위를 한 바퀴 도는 시간",
                "빛이 1년 동안 진행하는 거리",
                "지구에서 태양까지의 평균 거리",
                "별이 한 해 동안 하늘에서 움직인 각도"
              ],
              "answer": 1,
              "hint": "‘광년’은 ‘년(年)’이 들어가 있지만 시간 단위일까, 거리 단위일까? ‘빛이 1년 동안 가는 거리’로 약 9.5조 km야.",
              "explanation": "②가 옳아. 1광년은 빛이 1년 동안 진행하는 거리로 약 9.5조 km야. 시간이 아니라 거리 단위야. ①은 지구의 공전 주기, ③은 1AU(천문단위)의 뜻이야."
            },
            {
              "code": "SC520",
              "unitNo": 21,
              "unitTitle": "태양계 행성·별자리·거리",
              "season": 5,
              "topic": "계절에 따른 별자리 변화",
              "type": "choice",
              "stem": "계절에 따라 밤하늘에서 보이는 별자리가 달라지는 까닭은?",
              "options": [
                "지구가 태양 주위를 공전하기 때문",
                "지구가 자전하기 때문",
                "별들이 지구 주위를 돌기 때문",
                "달이 지구 주위를 돌기 때문"
              ],
              "answer": 0,
              "hint": "지구가 태양 주위를 돌면서 밤에 보이는 하늘의 방향(태양의 반대쪽)이 계절마다 달라져. 어느 운동 때문일까?",
              "explanation": "① 지구가 태양 주위를 공전하기 때문이 옳아. 지구가 공전하면서 밤에 바라보는 하늘의 방향이 계절마다 달라져 밤에 보이는 별자리도 달라져(여름철 대삼각형, 겨울철 오리온자리). 지구의 자전은 하루 동안 별이 동쪽에서 서쪽으로 움직이는 것과 관계가 있어."
            }
          ]
        },
        {
          "id": "SC22",
          "unitNo": 22,
          "season": 6,
          "title": "질량 보존·일정 성분비·기체 반응 법칙",
          "shortTitle": "질량 보존·성분비",
          "subtitle": "질량 보존 · 일정 성분비(H:O=1:8) · 기체 부피비 · 화학 반응식의 계수",
          "codeFrom": "SC601",
          "codeTo": "SC604",
          "concept": {
            "headline": "화학 반응이 일어나도 원자의 종류와 수는 변하지 않아 질량은 보존돼. 화합물을 이루는 원소의 질량비는 항상 일정하고, 기체가 반응할 때 부피비도 간단한 정수비를 이뤄.",
            "points": [
              {
                "term": "질량 보존 법칙",
                "text": "화학 반응 전후 물질의 총 질량은 같아. 반응 전후 원자의 종류와 수가 변하지 않기 때문이야. 예: 탄산 칼슘 10g → 산화 칼슘 5.6g + 이산화 탄소 4.4g."
              },
              {
                "term": "일정 성분비 법칙",
                "text": "한 화합물을 이루는 성분 원소의 질량비는 항상 일정해. 물은 수소 : 산소 = 1 : 8, 이산화 탄소는 탄소 : 산소 = 3 : 8."
              },
              {
                "term": "기체 반응 법칙",
                "text": "같은 온도와 압력에서 기체가 반응할 때 반응·생성 기체의 부피비는 간단한 정수비야. 수소 : 산소 : 수증기 = 2 : 1 : 2."
              },
              {
                "term": "화학 반응식",
                "text": "반응물과 생성물을 화학식으로 쓰고 양쪽의 원자 수가 같도록 계수를 맞춰. 2H₂ + O₂ → 2H₂O처럼 수소 원자 4개, 산소 원자 2개가 양쪽에 같아."
              },
              {
                "term": "계산 방법",
                "text": "질량비·부피비를 비례식으로 세워 모르는 값을 구해. 두 반응물의 비가 맞지 않으면 먼저 다 없어지는(한계) 쪽을 기준으로 생성물의 양을 정해."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 150\" role=\"img\" aria-label=\"수소 분자 2개와 산소 분자 1개가 반응해 물 분자 2개가 된다. 반응 전후에 수소 원자 4개, 산소 원자 2개로 변하지 않는다\">\n  <text x=\"160\" y=\"16\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">2H₂ + O₂ → 2H₂O — 원자의 종류와 수는 그대로</text>\n  <circle cx=\"28\" cy=\"64\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"42\" cy=\"64\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"60\" cy=\"64\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"74\" cy=\"64\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"51\" y=\"94\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--ink)\">2H₂</text>\n  <text x=\"92\" y=\"70\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"800\" fill=\"var(--ink)\">+</text>\n  <circle cx=\"116\" cy=\"64\" r=\"12\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"140\" cy=\"64\" r=\"12\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"128\" y=\"94\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--ink)\">O₂</text>\n  <line x1=\"164\" y1=\"66\" x2=\"192\" y2=\"66\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n  <polygon points=\"198,66 186,59 186,73\" fill=\"currentColor\"/>\n  <circle cx=\"224\" cy=\"64\" r=\"12\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"203\" cy=\"50\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"203\" cy=\"78\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"272\" cy=\"64\" r=\"12\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"251\" cy=\"50\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <circle cx=\"251\" cy=\"78\" r=\"7\" fill=\"var(--paper)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"242\" y=\"100\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--ink)\">2H₂O</text>\n  <text x=\"160\" y=\"122\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">작은 원 = 수소 원자(H) · 큰 원 = 산소 원자(O)</text>\n  <text x=\"160\" y=\"139\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">반응 전 H 4개·O 2개 → 반응 후에도 H 4개·O 2개</text>\n</svg>",
            "diagramCaption": "2H₂ + O₂ → 2H₂O — 원자의 종류와 수가 같아 질량이 보존된다",
            "caution": "반응 전후 ‘원자의 종류와 수’가 같아서 질량이 보존돼! 물의 질량비는 수소 1 : 산소 8, 기체 부피비는 수소 2 : 산소 1 : 수증기 2야."
          },
          "questions": [
            {
              "code": "SC601",
              "unitNo": 22,
              "unitTitle": "질량 보존·일정 성분비·기체 반응 법칙",
              "season": 6,
              "topic": "질량 보존 법칙",
              "type": "choice",
              "stem": "밀폐된 용기 속에서 탄산 칼슘 10g을 가열했더니 산화 칼슘 5.6g과 이산화 탄소 4.4g이 생겼다. 이 결과로 확인할 수 있는 법칙은?",
              "options": [
                "질량 보존 법칙",
                "일정 성분비 법칙",
                "기체 반응 법칙",
                "질량이 늘어나는 법칙"
              ],
              "answer": 0,
              "hint": "반응 전 질량 10g과 반응 후 생성물의 질량 합 5.6g+4.4g을 비교해 봐. 두 값이 어떤 관계일까?",
              "explanation": "① 질량 보존 법칙이 옳아. 반응 전 탄산 칼슘 10g = 반응 후 산화 칼슘 5.6g + 이산화 탄소 4.4g = 10g으로, 반응 전후 총 질량이 같아. 이것은 원자의 종류와 수가 변하지 않기 때문이며 질량 보존 법칙이라 해."
            },
            {
              "code": "SC602",
              "unitNo": 22,
              "unitTitle": "질량 보존·일정 성분비·기체 반응 법칙",
              "season": 6,
              "topic": "일정 성분비 법칙 계산",
              "type": "choice",
              "stem": "물을 이루는 수소와 산소의 질량비는 1 : 8이다. 수소 4g과 산소 32g을 완전히 반응시킬 때 만들어지는 물의 질량은?",
              "options": [
                "32g",
                "34g",
                "36g",
                "40g"
              ],
              "answer": 2,
              "hint": "수소 4g에 필요한 산소는 질량비 1 : 8로 따지면 4g × 8 = 32g이야. 두 물질이 남는 것 없이 모두 반응했으니 질량을 더해 봐.",
              "explanation": "③ 36g이 옳아. 질량비 수소 : 산소 = 1 : 8이므로 수소 4g과 산소 32g은 정확히 1 : 8로 모두 반응해 남는 물질이 없어. 질량 보존 법칙에 따라 생성된 물의 질량 = 4g + 32g = 36g이야."
            },
            {
              "code": "SC603",
              "unitNo": 22,
              "unitTitle": "질량 보존·일정 성분비·기체 반응 법칙",
              "season": 6,
              "topic": "기체 반응 법칙의 부피비",
              "type": "choice",
              "stem": "같은 온도와 압력에서 수소 2L와 산소 1L가 반응하면 수증기 2L가 생긴다. 수소 6L와 산소 3L가 완전히 반응할 때 생성되는 수증기의 부피는?",
              "options": [
                "3L",
                "4L",
                "6L",
                "12L"
              ],
              "answer": 2,
              "hint": "수소 : 산소 : 수증기의 부피비는 2 : 1 : 2야. 수소 6L는 2L의 몇 배인지 생각해 봐.",
              "explanation": "③ 6L가 옳아. 기체 반응의 부피비 수소 : 산소 : 수증기 = 2 : 1 : 2이므로, 수소 6L와 산소 3L가 정확히 2 : 1로 모두 반응해 수증기도 2배인 6L가 생겨. 같은 온도·압력에서는 기체의 부피비가 분자 수의 비와 같아."
            },
            {
              "code": "SC604",
              "unitNo": 22,
              "unitTitle": "질량 보존·일정 성분비·기체 반응 법칙",
              "season": 6,
              "topic": "화학 반응식의 계수",
              "type": "choice",
              "stem": "다음 화학 반응식을 완성할 때 ( ) 안에 들어갈 계수로 옳은 것은?\n( )H₂ + O₂ → ( )H₂O",
              "options": [
                "1, 1",
                "2, 1",
                "2, 2",
                "3, 2"
              ],
              "answer": 2,
              "hint": "반응식 양쪽의 원자 수가 같아야 해. 오른쪽 H₂O에는 수소 2개·산소 1개가 있으니, 산소 O₂ 1개에 맞추려면 물은 몇 개가 필요할까?",
              "explanation": "③ 2, 2가 옳아. 2H₂ + O₂ → 2H₂O로 쓰면 왼쪽에 수소 원자 4개·산소 원자 2개, 오른쪽에 수소 원자 4개·산소 원자 2개로 양쪽이 같아져. 2, 1로 쓰면 오른쪽 물 1개에는 수소 2개밖에 없어 왼쪽의 수소 4개와 맞지 않아."
            }
          ]
        },
        {
          "id": "SC23",
          "unitNo": 23,
          "season": 6,
          "title": "흡열·발열과 에너지 전환",
          "shortTitle": "흡열·발열·에너지",
          "subtitle": "발열(연소·호흡·손난로) · 흡열(광합성·아이스팩) · 에너지 보존 · 에너지 효율",
          "codeFrom": "SC605",
          "codeTo": "SC608",
          "concept": {
            "headline": "화학 반응에는 열을 내놓는 발열 반응과 열을 흡수하는 흡열 반응이 있어. 에너지는 형태를 바꾸며 이동하지만 전체 에너지의 양은 변하지 않아(에너지 보존).",
            "points": [
              {
                "term": "발열 반응",
                "text": "주변으로 열을 방출해 주변 온도가 높아지는 반응. 예: 초·목재·마그네슘의 연소, 철의 녹슴, 손난로에서 철 가루의 산화, 우리 몸의 세포 호흡, 중화 반응."
              },
              {
                "term": "흡열 반응",
                "text": "주변에서 열을 흡수해 주변 온도가 낮아지는 반응. 예: 질산 암모늄이 물에 녹을 때(아이스팩), 탄산 칼슘의 열분해, 물의 전기 분해, 광합성(빛 에너지 흡수)."
              },
              {
                "term": "에너지 전환",
                "text": "화학 에너지 ↔ 열에너지(연소), 빛에너지 → 화학에너지(광합성), 전기에너지 → 빛에너지(전구), 전기에너지 → 운동에너지(전동기), 운동에너지 → 전기에너지(발전기)."
              },
              {
                "term": "에너지 보존",
                "text": "에너지는 새로 생기거나 없어지지 않고 형태만 바뀌며 전체 양은 일정해. 마찰이나 저항으로 줄어든 것처럼 보여도 열에너지 등으로 바뀌어 남아 있어."
              },
              {
                "term": "에너지 효율",
                "text": "공급된 에너지 중 유용하게 쓰인 에너지의 비율. 전구에 100J을 넣어 빛 20J·열 80J이 나오면 효율은 20 ÷ 100 = 20%이고, 백열등은 많은 에너지가 열로 손실돼 LED보다 효율이 낮아."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 180\" role=\"img\" aria-label=\"발열 반응은 반응물에서 생성물로 갈 때 열을 내놓고, 흡열 반응은 열을 흡수한다\">\n  <rect x=\"6\" y=\"8\" width=\"150\" height=\"164\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"81\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">발열 반응</text>\n  <rect x=\"24\" y=\"52\" width=\"60\" height=\"22\" rx=\"5\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.5\"/>\n  <text x=\"54\" y=\"67\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">반응물</text>\n  <rect x=\"24\" y=\"100\" width=\"60\" height=\"22\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--muted)\" stroke-width=\"1.5\"/>\n  <text x=\"54\" y=\"115\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">생성물</text>\n  <line x1=\"100\" y1=\"58\" x2=\"100\" y2=\"106\" stroke=\"var(--sci)\" stroke-width=\"2.2\"/>\n  <polygon points=\"100,114 94,102 106,102\" fill=\"var(--sci)\"/>\n  <text x=\"108\" y=\"88\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">열 방출</text>\n  <text x=\"81\" y=\"148\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">반응물 > 생성물 (에너지)</text>\n  <text x=\"81\" y=\"163\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">주변 온도 ↑</text>\n  <rect x=\"164\" y=\"8\" width=\"150\" height=\"164\" rx=\"12\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"239\" y=\"26\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">흡열 반응</text>\n  <rect x=\"182\" y=\"100\" width=\"60\" height=\"22\" rx=\"5\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.5\"/>\n  <text x=\"212\" y=\"115\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">반응물</text>\n  <rect x=\"182\" y=\"52\" width=\"60\" height=\"22\" rx=\"5\" fill=\"var(--paper)\" stroke=\"var(--muted)\" stroke-width=\"1.5\"/>\n  <text x=\"212\" y=\"67\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">생성물</text>\n  <line x1=\"258\" y1=\"106\" x2=\"258\" y2=\"58\" stroke=\"var(--sci)\" stroke-width=\"2.2\"/>\n  <polygon points=\"258,50 252,62 264,62\" fill=\"var(--sci)\"/>\n  <text x=\"266\" y=\"88\" font-size=\"9\" font-weight=\"800\" fill=\"var(--sci)\">열 흡수</text>\n  <text x=\"239\" y=\"148\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">반응물 < 생성물 (에너지)</text>\n  <text x=\"239\" y=\"163\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">주변 온도 ↓</text>\n</svg>",
            "diagramCaption": "발열 반응은 열을 내놓고(주변 온도↑), 흡열 반응은 열을 흡수한다(주변 온도↓)",
            "caution": "광합성은 ‘빛에너지를 흡수하는 흡열 반응’, 연소는 ‘열을 내놓는 발열 반응’! 에너지 보존은 총량이 변하지 않는다는 뜻이고, 효율은 ‘유용한 에너지 ÷ 공급 에너지’야."
          },
          "questions": [
            {
              "code": "SC605",
              "unitNo": 23,
              "unitTitle": "흡열·발열과 에너지 전환",
              "season": 6,
              "topic": "흡열 반응 찾기",
              "type": "choice",
              "stem": "다음 중 흡열 반응인 것은?",
              "options": [
                "마그네슘이 연소할 때",
                "질산 암모늄이 물에 녹아 온도가 낮아질 때",
                "철이 녹슬 때",
                "손난로에서 철 가루가 산화할 때"
              ],
              "answer": 1,
              "hint": "흡열 반응은 주변에서 열을 빼앗아 주변 온도가 낮아지는 반응이야. 보기 중 ‘온도가 낮아질 때’라는 말이 눈에 띄지?",
              "explanation": "②가 옳아. 질산 암모늄이 물에 녹을 때 주위의 열을 흡수해 주변 온도가 낮아지므로 흡열 반응이야(아이스팩의 원리). ① 마그네슘의 연소, ③ 철의 녹슴, ④ 손난로의 철 산화는 모두 열을 내놓는 발열 반응이야."
            },
            {
              "code": "SC606",
              "unitNo": 23,
              "unitTitle": "흡열·발열과 에너지 전환",
              "season": 6,
              "topic": "에너지 전환의 예",
              "type": "choice",
              "stem": "에너지 전환의 예로 옳지 <u>않은</u> 것은?",
              "options": [
                "광합성 — 빛에너지 → 화학에너지",
                "연소 — 화학에너지 → 열에너지·빛에너지",
                "전동기 — 전기에너지 → 운동에너지",
                "발전기 — 전기에너지 → 운동에너지"
              ],
              "answer": 3,
              "hint": "발전기는 움직이는 코일로 전기를 만들어 내는 장치야. 전기와 운동 에너지 중 어느 쪽이 ‘들어가고’ 어느 쪽이 ‘나오는지’ 생각해 봐.",
              "explanation": "④가 옳지 않아. 발전기는 운동 에너지를 전기 에너지로 바꾸는 장치야(전동기가 전기에너지 → 운동에너지). ① 광합성은 빛에너지를 화학에너지로, ② 연소는 화학에너지를 열·빛에너지로, ③ 전동기는 전기에너지를 운동에너지로 바꿔."
            },
            {
              "code": "SC607",
              "unitNo": 23,
              "unitTitle": "흡열·발열과 에너지 전환",
              "season": 6,
              "topic": "에너지 보존 법칙",
              "type": "choice",
              "stem": "에너지 보존 법칙에 대한 설명으로 옳은 것은?",
              "options": [
                "에너지는 쓰면 사라진다.",
                "에너지는 형태만 바뀌고 전체 양은 변하지 않는다.",
                "마찰이 있으면 에너지의 총량이 줄어든다.",
                "식물은 빛에너지를 새로 만들어 낸다."
              ],
              "answer": 1,
              "hint": "에너지는 사라지지 않고 형태만 바뀌어. 마찰로 운동이 줄어든 것처럼 보여도 어디로 갔을까? 식물은 빛에너지를 ‘새로 만드는’ 것일까?",
              "explanation": "②가 옳아. 에너지는 새로 생기거나 없어지지 않고 형태만 바뀌며 전체 양은 변하지 않아. 마찰이 있어도 운동 에너지가 열에너지로 바뀔 뿐 총량은 같고(③ 틀림), 식물은 빛에너지를 흡수해 화학에너지로 ‘전환’할 뿐 새로 만들어 내지 않아(④ 틀림)."
            },
            {
              "code": "SC608",
              "unitNo": 23,
              "unitTitle": "흡열·발열과 에너지 전환",
              "season": 6,
              "topic": "에너지 효율 계산",
              "type": "choice",
              "stem": "전구에 전기 에너지 100J을 공급했더니 빛에너지 20J, 열에너지 80J로 바뀌었다. 이 전구의 에너지 효율은?",
              "options": [
                "20%",
                "50%",
                "80%",
                "100%"
              ],
              "answer": 0,
              "hint": "에너지 효율 = 유용하게 쓰인 에너지 ÷ 공급된 에너지 × 100(%)이야. 전구에서 우리가 필요로 하는 것은 빛에너지야.",
              "explanation": "① 20%가 옳아. 전구에서 유용하게 쓰는 에너지는 빛에너지 20J이므로 효율 = 20J ÷ 100J × 100 = 20%야. 나머지 80J은 열에너지로 손실된 것이야. 공급한 에너지 100J은 빛 20J + 열 80J로 모두 바뀌어 에너지 보존이 성립해."
            }
          ]
        },
        {
          "id": "SC24",
          "unitNo": 24,
          "season": 6,
          "title": "신경계·호르몬·항상성",
          "shortTitle": "신경·호르몬·항상성",
          "subtitle": "뉴런 · 중추/말초 신경계 · 무조건 반사 · 호르몬 · 체온·혈당량 조절",
          "codeFrom": "SC609",
          "codeTo": "SC612",
          "concept": {
            "headline": "우리 몸은 신경계(빠름·전기 신호)와 호르몬(느림·화학 신호)으로 환경 변화를 감지하고, 체온·혈당량 같은 내부 상태를 일정하게 유지해(항상성).",
            "points": [
              {
                "term": "뉴런(신경 세포)",
                "text": "신경계의 기본 단위. 자극을 받아 전기 신호(신경 흥분)를 전달해. 세포체·가지 돌기·축삭 돌기·신경 말단으로 이루어져."
              },
              {
                "term": "중추·말초 신경계",
                "text": "뇌와 척수는 중추 신경계로 자극을 분석·판단해 명령을 내려. 온몸으로 뻗은 신경은 말초 신경계로 감각 기관의 자극을 중추로, 중추의 명령을 근육·샘으로 전달해."
              },
              {
                "term": "무조건 반사",
                "text": "무릎 반사, 손을 뜨거운 것에 댔다 떼는 반응처럼 척수만 거쳐 의식 없이 빠르게 일어나는 반응. 반사가 일어난 뒤에도 자극은 뇌에 전달되어 아픔을 느껴."
              },
              {
                "term": "호르몬",
                "text": "내분비샘(뇌하수체·갑상샘·이자·부신 등)에서 나와 혈액을 타고 온몸으로 이동해 특정 기관에 작용해. 양은 적어도 강하게 작용하고, 신경보다 느리지만 오래 지속돼."
              },
              {
                "term": "항상성",
                "text": "체온(약 37℃), 혈당량 등을 일정하게 유지하는 성질. 더울 때 땀 분비·피부 혈관 확장, 추울 때 근육 떨림·혈관 수축. 혈당량은 인슐린(낮춤)과 글루카곤(높임)이 조절해."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 180\" role=\"img\" aria-label=\"무조건 반사의 경로: 감각 기관에서 감각 신경을 거쳐 척수로 가고, 운동 신경을 거쳐 근육이 반응한다. 자극은 뇌에도 전달된다\">\n  <rect x=\"128\" y=\"12\" width=\"64\" height=\"30\" rx=\"9\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.5\"/>\n  <text x=\"160\" y=\"32\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--ink)\">뇌</text>\n  <line x1=\"154\" y1=\"58\" x2=\"154\" y2=\"46\" stroke=\"var(--sci)\" stroke-width=\"1.8\"/>\n  <polygon points=\"154,42 149,50 159,50\" fill=\"var(--sci)\"/>\n  <text x=\"164\" y=\"50\" font-size=\"8.5\" fill=\"var(--muted)\">뇌에도 전달</text>\n  <rect x=\"10\" y=\"68\" width=\"66\" height=\"40\" rx=\"9\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"43\" y=\"84\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">감각 기관</text>\n  <text x=\"43\" y=\"98\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">(피부)</text>\n  <rect x=\"128\" y=\"60\" width=\"64\" height=\"52\" rx=\"10\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <text x=\"160\" y=\"84\" text-anchor=\"middle\" font-size=\"11\" font-weight=\"800\" fill=\"var(--sci)\">척수</text>\n  <text x=\"160\" y=\"100\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">(중추)</text>\n  <rect x=\"244\" y=\"68\" width=\"66\" height=\"40\" rx=\"9\" fill=\"var(--paper)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"277\" y=\"84\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">근육</text>\n  <text x=\"277\" y=\"98\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">(반응)</text>\n  <line x1=\"78\" y1=\"88\" x2=\"122\" y2=\"88\" stroke=\"var(--sci)\" stroke-width=\"2.2\"/>\n  <polygon points=\"126,88 116,83 116,93\" fill=\"var(--sci)\"/>\n  <text x=\"102\" y=\"72\" text-anchor=\"middle\" font-size=\"8.5\" font-weight=\"800\" fill=\"var(--sci)\">감각 신경</text>\n  <line x1=\"194\" y1=\"88\" x2=\"238\" y2=\"88\" stroke=\"var(--sci)\" stroke-width=\"2.2\"/>\n  <polygon points=\"242,88 232,83 232,93\" fill=\"var(--sci)\"/>\n  <text x=\"218\" y=\"72\" text-anchor=\"middle\" font-size=\"8.5\" font-weight=\"800\" fill=\"var(--sci)\">운동 신경</text>\n  <text x=\"160\" y=\"148\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">무릎 반사: 척수만 거치는 빠른 무조건 반사</text>\n  <text x=\"160\" y=\"164\" text-anchor=\"middle\" font-size=\"9\" fill=\"var(--muted)\">반사 뒤에도 뇌에 자극이 전달되어 아픔을 느껴</text>\n</svg>",
            "diagramCaption": "무조건 반사 경로 — 감각 기관 → 감각 신경 → 척수 → 운동 신경 → 근육",
            "caution": "무조건 반사는 ‘척수’가 중추로 의식 없이 빠르게 일어나! 호르몬은 신경보다 ‘느리지만 오래’ 작용하며, 인슐린은 혈당량을 낮추고 글루카곤은 높여."
          },
          "questions": [
            {
              "code": "SC609",
              "unitNo": 24,
              "unitTitle": "신경계·호르몬·항상성",
              "season": 6,
              "topic": "무조건 반사의 경로",
              "type": "choice",
              "stem": "무릎을 쳤을 때 무릎이 저절로 올라가는 반응에 대한 설명으로 옳은 것은?",
              "options": [
                "대뇌가 명령을 내려 일어나는 의식적 반응이다.",
                "척수가 중추가 되어 의식 없이 빠르게 일어나는 무조건 반사이다.",
                "호르몬이 혈액을 통해 전달되어 일어난다.",
                "반사가 일어난 뒤에는 뇌에 자극이 전달되지 않는다."
              ],
              "answer": 1,
              "hint": "무릎 반사는 생각하기도 전에 빠르게 일어나. 이 반응의 중추는 뇌일까, 척수일까? 반사 뒤에 아픔이나 놀람을 느끼는지도 떠올려 봐.",
              "explanation": "②가 옳아. 무릎 반사는 감각 신경 → 척수 → 운동 신경 경로를 거쳐 의식의 관여 없이 빠르게 일어나는 무조건 반사야. 반사가 일어난 뒤에도 자극은 뇌에 전달되어 아픔을 느낄 수 있으므로 ①·④는 틀리고, 호르몬이 아니라 신경계가 관여해(③ 틀림)."
            },
            {
              "code": "SC610",
              "unitNo": 24,
              "unitTitle": "신경계·호르몬·항상성",
              "season": 6,
              "topic": "호르몬의 특징",
              "type": "choice",
              "stem": "호르몬에 대한 설명으로 옳지 <u>않은</u> 것은?",
              "options": [
                "내분비샘에서 분비된다.",
                "혈액을 통해 온몸으로 운반된다.",
                "특정 기관에 작용해 몸의 기능을 조절한다.",
                "신경보다 전달 속도가 빠르고 효과가 아주 짧게 나타난다."
              ],
              "answer": 3,
              "hint": "호르몬은 혈액을 타고 이동해. 신경이 전선처럼 빠르게 신호를 보내는 것과 비교하면 속도와 지속 시간은 어떨까?",
              "explanation": "④가 옳지 않아. 호르몬은 혈액을 타고 이동하므로 신경보다 전달 속도가 느리지만 효과가 더 오래 지속돼. ① 내분비샘에서 분비, ② 혈액으로 운반, ③ 특정 기관에 작용해 기능을 조절하는 것은 모두 옳은 설명이야."
            },
            {
              "code": "SC611",
              "unitNo": 24,
              "unitTitle": "신경계·호르몬·항상성",
              "season": 6,
              "topic": "체온 조절과 항상성",
              "type": "choice",
              "stem": "더운 여름에 우리 몸이 체온을 일정하게 유지하는 방법으로 옳지 <u>않은</u> 것은?",
              "options": [
                "땀을 많이 흘린다.",
                "피부 가까이의 혈관이 확장된다.",
                "피부에서 공기로 열을 더 많이 내보낸다.",
                "근육이 떨려 열을 발생시킨다."
              ],
              "answer": 3,
              "hint": "더울 때 몸은 열을 밖으로 내보내려 해. 땀을 흘리거나 피부 혈관이 넓어지는 것은 열을 내보내는 방법이야. 근육이 떨리는 것은 어느 계절에 나타날까?",
              "explanation": "④가 옳지 않아. 근육이 떨려 열을 발생시키는 것은 추울 때 체온을 높이기 위한 반응이야. 더울 때는 땀을 흘려 증발열로 열을 빼앗기고(①), 피부 혈관을 확장해 피부에서 열을 더 많이 내보내(②·③)."
            },
            {
              "code": "SC612",
              "unitNo": 24,
              "unitTitle": "신경계·호르몬·항상성",
              "season": 6,
              "topic": "혈당량 조절 호르몬",
              "type": "choice",
              "stem": "혈당량을 조절하는 호르몬과 그 작용을 바르게 짝지은 것은?",
              "options": [
                "인슐린 — 혈당량 낮춤 · 글루카곤 — 혈당량 높임",
                "인슐린 — 혈당량 높임 · 글루카곤 — 혈당량 낮춤",
                "인슐린과 글루카곤 — 둘 다 혈당량을 높임",
                "인슐린과 글루카곤 — 둘 다 혈당량을 낮춤"
              ],
              "answer": 0,
              "hint": "식사 뒤 혈당량이 높아지면 혈당을 낮추는 호르몬이 나와야 해. 인슐린과 글루카곤은 서로 반대 작용을 해.",
              "explanation": "①이 옳아. 인슐린은 간과 근육에 포도당을 저장하게 해 혈당량을 낮추고, 글루카곤은 간에 저장된 글리코젠을 포도당으로 바꾸게 해 혈당량을 높여. 두 호르몬이 서로 반대로 작용해 혈당량을 일정하게 유지해."
            }
          ]
        },
        {
          "id": "SC25",
          "unitNo": 25,
          "season": 6,
          "title": "멘델 유전 — 우성·열성·분리의 법칙",
          "shortTitle": "멘델 유전",
          "subtitle": "우성·열성 · 유전자형/표현형 · 분리의 법칙 · 잡종 2대 RR:Rr:rr=1:2:1 · 3:1",
          "codeFrom": "SC613",
          "codeTo": "SC616",
          "concept": {
            "headline": "멘델은 완두로 유전 법칙을 밝혔어. 잡종 1대에서 겉으로 나타나는 형질이 우성, 숨는 형질이 열성이고, 대립 유전자는 생식세포를 만들 때 분리되어 자손에게 전달돼.",
            "points": [
              {
                "term": "형질과 유전",
                "text": "형질은 생물이 가진 특성(둥근 완두·주름진 완두). 유전은 부모의 형질이 자손에게 전달되는 것이야. 유전자는 염색체 위에 있고 부모에게서 한 개씩 물려받아 대립 유전자 쌍을 이뤄."
              },
              {
                "term": "우성과 열성",
                "text": "잡종 1대(Rr)에서 겉으로 나타나는 형질이 우성(둥근 R), 나타나지 않는 형질이 열성(주름 r). 겉으로 드러난 형질이 표현형, 유전자 조성(RR·Rr·rr)이 유전자형이야."
              },
              {
                "term": "분리의 법칙",
                "text": "잡종 1대(Rr)가 생식세포를 만들 때 대립 유전자 R와 r가 분리되어 각각 다른 생식세포로 들어가. 그래서 생식세포는 R : r = 1 : 1로 만들어져."
              },
              {
                "term": "잡종 2대의 비",
                "text": "Rr × Rr을 교배하면 유전자형은 RR : Rr : rr = 1 : 2 : 1이고, 표현형은 우성 : 열성 = 3 : 1(둥근 : 주름)이야."
              },
              {
                "term": "확률로 계산",
                "text": "Rr × Rr에서 열성(rr)이 나올 확률은 ¼이야. 자손이 800개라면 이론상 주름진 완두는 800 × ¼ = 200개야. 열성 개체(rr)와 교배하면 우성 개체의 유전자형을 확인할 수 있어."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 190\" role=\"img\" aria-label=\"Rr과 Rr을 교배한 표: 유전자형은 RR, Rr, Rr, rr이고 표현형 우성 대 열성은 3대 1이다\">\n  <text x=\"160\" y=\"22\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">R = 둥근 완두(우성) · r = 주름진 완두(열성)</text>\n  <rect x=\"88\" y=\"44\" width=\"40\" height=\"40\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"128\" y=\"44\" width=\"48\" height=\"40\" fill=\"var(--sci-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"176\" y=\"44\" width=\"48\" height=\"40\" fill=\"var(--sci-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <text x=\"152\" y=\"70\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"var(--sci)\">R</text>\n  <text x=\"200\" y=\"70\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"var(--sci)\">r</text>\n  <rect x=\"88\" y=\"84\" width=\"40\" height=\"40\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"128\" y=\"84\" width=\"48\" height=\"40\" fill=\"var(--sci-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"176\" y=\"84\" width=\"48\" height=\"40\" fill=\"var(--sci-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <text x=\"108\" y=\"110\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"var(--sci)\">R</text>\n  <text x=\"152\" y=\"110\" text-anchor=\"middle\" font-size=\"12.5\" font-weight=\"800\" fill=\"var(--ink)\">RR</text>\n  <text x=\"200\" y=\"110\" text-anchor=\"middle\" font-size=\"12.5\" font-weight=\"800\" fill=\"var(--ink)\">Rr</text>\n  <rect x=\"88\" y=\"124\" width=\"40\" height=\"40\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"128\" y=\"124\" width=\"48\" height=\"40\" fill=\"var(--sci-soft)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <rect x=\"176\" y=\"124\" width=\"48\" height=\"40\" fill=\"var(--paper2)\" stroke=\"var(--line)\" stroke-width=\"1.4\"/>\n  <text x=\"108\" y=\"150\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"900\" fill=\"var(--sci)\">r</text>\n  <text x=\"152\" y=\"150\" text-anchor=\"middle\" font-size=\"12.5\" font-weight=\"800\" fill=\"var(--ink)\">Rr</text>\n  <text x=\"200\" y=\"150\" text-anchor=\"middle\" font-size=\"12.5\" font-weight=\"800\" fill=\"var(--muted)\">rr</text>\n  <text x=\"44\" y=\"58\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">Rr × Rr</text>\n  <text x=\"44\" y=\"78\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">생식세포</text>\n  <text x=\"44\" y=\"112\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">R : r = 1 : 1</text>\n  <text x=\"240\" y=\"72\" font-size=\"9\" fill=\"var(--muted)\">우성 3</text>\n  <text x=\"240\" y=\"112\" font-size=\"9\" fill=\"var(--muted)\">우성 3</text>\n  <text x=\"240\" y=\"152\" font-size=\"9\" fill=\"var(--muted)\">열성 1</text>\n  <text x=\"160\" y=\"182\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">표현형 우성 : 열성 = 3 : 1</text>\n</svg>",
            "diagramCaption": "Rr × Rr 교배표 — RR : Rr : rr = 1 : 2 : 1, 표현형 우성 : 열성 = 3 : 1",
            "caution": "우성은 ‘잡종 1대에서 겉으로 드러나는 형질’! Rr × Rr의 유전자형 비는 1 : 2 : 1, 표현형 비는 3 : 1이며, 열성(rr)은 ¼(25%) 확률로 나와."
          },
          "questions": [
            {
              "code": "SC613",
              "unitNo": 25,
              "unitTitle": "멘델 유전 — 우성·열성·분리의 법칙",
              "season": 6,
              "topic": "잡종 1대의 유전자형과 표현형",
              "type": "choice",
              "stem": "둥근 완두(R, 우성)와 주름진 완두(r, 열성)를 교배했을 때 잡종 1대의 유전자형과 표현형은?",
              "options": [
                "RR, 둥근",
                "rr, 주름",
                "Rr, 주름",
                "Rr, 둥근"
              ],
              "answer": 3,
              "hint": "순종 둥근(RR)과 순종 주름(rr)을 교배하면 자손은 부모에게서 하나씩 R와 r를 받아. 우성 R가 있으면 겉모습은 어느 쪽일까?",
              "explanation": "④ Rr, 둥근이 옳아. RR × rr의 자손은 부모에게서 각각 R와 r를 하나씩 받아 모두 Rr(유전자형)이 되고, 우성인 R가 있으므로 표현형은 둥근 완두야. 열성 형질 r는 잡종 1대에서는 나타나지 않아."
            },
            {
              "code": "SC614",
              "unitNo": 25,
              "unitTitle": "멘델 유전 — 우성·열성·분리의 법칙",
              "season": 6,
              "topic": "잡종 2대의 표현형 비",
              "type": "choice",
              "stem": "Rr × Rr을 교배했을 때 잡종 2대의 표현형 비(둥근 : 주름)는?",
              "options": [
                "1 : 1",
                "2 : 1",
                "3 : 1",
                "9 : 3"
              ],
              "answer": 2,
              "hint": "교배표에 나온 RR, Rr, Rr, rr 중 둥근 완두는 몇 개이고 주름진 완두는 몇 개인지 세어 봐.",
              "explanation": "③ 3 : 1이 옳아. Rr × Rr의 자손은 RR : Rr : Rr : rr = 1 : 2 : 1로 나오는데, RR과 Rr은 모두 둥근 완두(우성)이고 rr만 주름진 완두(열성)야. 그래서 표현형 비는 둥근 : 주름 = 3 : 1이야."
            },
            {
              "code": "SC615",
              "unitNo": 25,
              "unitTitle": "멘델 유전 — 우성·열성·분리의 법칙",
              "season": 6,
              "topic": "열성 자손의 수 계산",
              "type": "choice",
              "stem": "Rr × Rr을 교배해 자손 800개를 얻었다. 이론적으로 주름진 완두(열성)는 약 몇 개인가?",
              "options": [
                "200개",
                "100개",
                "400개",
                "600개"
              ],
              "answer": 0,
              "hint": "교배표에서 열성(rr)이 나오는 칸은 4칸 중 몇 칸인지 찾아봐. 800개의 ¼은 얼마일까?",
              "explanation": "① 200개가 옳아. Rr × Rr에서 rr(주름진 완두)이 나올 확률은 4칸 중 1칸인 ¼이야. 따라서 800 × ¼ = 200개가 이론적인 열성 자손의 수야(우성은 600개)."
            },
            {
              "code": "SC616",
              "unitNo": 25,
              "unitTitle": "멘델 유전 — 우성·열성·분리의 법칙",
              "season": 6,
              "topic": "분리의 법칙",
              "type": "choice",
              "stem": "분리의 법칙에 대한 설명으로 옳은 것은?",
              "options": [
                "대립 유전자 R와 r가 하나로 합쳐져 자손에게 전달된다.",
                "생식세포를 만들 때 대립 유전자 R와 r가 분리되어 각각 다른 생식세포로 전달된다.",
                "열성 형질은 잡종 1대에서 반드시 나타난다.",
                "대립 유전자는 부모 중 한쪽에게서만 물려받는다."
              ],
              "answer": 1,
              "hint": "Rr인 잡종 1대가 생식세포를 만들 때 R와 r는 한 생식세포에 함께 들어갈까, 아니면 나뉠까? 생식세포는 R : r = 1 : 1로 만들어졌어.",
              "explanation": "②가 옳아. 대립 유전자 R와 r는 생식세포가 만들어질 때 서로 분리되어 각각 다른 생식세포로 들어가며, 그래서 생식세포는 R : r = 1 : 1이 돼. 부모에게서 한 개씩 물려받으므로 ④는 틀리고, 잡종 1대에서는 우성만 나타나 ③도 틀려."
            }
          ]
        },
        {
          "id": "SC26",
          "unitNo": 26,
          "season": 6,
          "title": "생태계·탄소 순환·온실 효과",
          "shortTitle": "생태계·탄소·온실",
          "subtitle": "생산자·소비자·분해자 · 먹이 사슬과 에너지 · 탄소 순환 · 온실 효과와 지구 온난화",
          "codeFrom": "SC617",
          "codeTo": "SC620",
          "concept": {
            "headline": "생태계에서 생물과 환경은 탄소 같은 물질과 에너지를 주고받아. 사람의 활동으로 대기 중 온실 기체가 늘면 온실 효과가 커져 지구 평균 기온이 높아져.",
            "points": [
              {
                "term": "생태계의 구성",
                "text": "생산자(광합성: 식물·조류), 소비자(초식·육식 동물), 분해자(세균·곰팡이 — 사체·배설물을 무기물로 분해). 빛·물·온도·공기 같은 비생물적 요인도 중요해."
              },
              {
                "term": "먹이 사슬과 에너지",
                "text": "생산자 → 1차 소비자 → 2차 소비자… 에너지는 먹이 단계를 지날 때마다 호흡·열로 일부가 빠져나가 줄어들어(에너지 피라미드). 반면 탄소 같은 물질은 생태계 안에서 순환해."
              },
              {
                "term": "탄소의 순환",
                "text": "식물이 광합성으로 대기의 CO₂를 유기물로 바꾸고, 먹이 사슬을 거쳐 동물·분해자의 호흡과 분해로 다시 대기로 돌아가. 바다·화석 연료·석회암에도 탄소가 저장돼."
              },
              {
                "term": "온실 효과",
                "text": "대기 중 CO₂·메테인·수증기 같은 온실 기체가 지표에서 나가는 복사열을 흡수해 지표를 따뜻하게 유지해. 온실 효과가 전혀 없으면 지구는 훨씬 추워 생명이 살기 어려워."
              },
              {
                "term": "지구 온난화",
                "text": "화석 연료 연소와 산림 파괴로 CO₂가 늘어 온실 효과가 강해지면 지구 온난화, 해수면 상승, 이상 기후가 생겨. 재생 에너지 사용, 에너지 절약, 숲 보전, 국제 협약으로 줄여야 해."
              }
            ],
            "diagram": "\n<svg viewBox=\"0 0 320 196\" role=\"img\" aria-label=\"탄소의 순환: 식물이 광합성으로 이산화 탄소를 흡수하고, 동물과 분해자가 호흡·분해로 이산화 탄소를 대기로 내보낸다\">\n  <text x=\"160\" y=\"16\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"800\" fill=\"var(--sci)\">대기 중 이산화 탄소(CO₂)</text>\n  <line x1=\"120\" y1=\"26\" x2=\"90\" y2=\"76\" stroke=\"var(--sci)\" stroke-width=\"2\"/>\n  <polygon points=\"86,83 96,76 88,69\" fill=\"var(--sci)\"/>\n  <text x=\"124\" y=\"48\" font-size=\"8.5\" font-weight=\"800\" fill=\"var(--sci)\">광합성</text>\n  <text x=\"124\" y=\"60\" font-size=\"8.5\" fill=\"var(--sci)\">CO₂ 흡수</text>\n  <circle cx=\"80\" cy=\"98\" r=\"16\" fill=\"var(--sci-soft)\" stroke=\"var(--sci)\" stroke-width=\"1.6\"/>\n  <line x1=\"80\" y1=\"114\" x2=\"80\" y2=\"134\" stroke=\"var(--ink)\" stroke-width=\"2.4\"/>\n  <text x=\"80\" y=\"152\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">식물</text>\n  <text x=\"80\" y=\"164\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">(생산자)</text>\n  <ellipse cx=\"182\" cy=\"108\" rx=\"20\" ry=\"12\" fill=\"var(--paper2)\" stroke=\"var(--ink)\" stroke-width=\"1.5\"/>\n  <text x=\"182\" y=\"140\" text-anchor=\"middle\" font-size=\"9.5\" font-weight=\"800\" fill=\"var(--ink)\">동물(소비자)</text>\n  <line x1=\"100\" y1=\"112\" x2=\"156\" y2=\"110\" stroke=\"var(--muted)\" stroke-width=\"2\"/>\n  <polygon points=\"162,110 152,105 152,115\" fill=\"var(--muted)\"/>\n  <text x=\"128\" y=\"102\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">먹이 사슬</text>\n  <line x1=\"178\" y1=\"96\" x2=\"154\" y2=\"30\" stroke=\"var(--sci)\" stroke-width=\"2\"/>\n  <polygon points=\"152,24 148,34 158,32\" fill=\"var(--sci)\"/>\n  <text x=\"172\" y=\"50\" font-size=\"8.5\" font-weight=\"800\" fill=\"var(--sci)\">호흡</text>\n  <text x=\"172\" y=\"62\" font-size=\"8.5\" fill=\"var(--sci)\">CO₂ 배출</text>\n  <circle cx=\"272\" cy=\"116\" r=\"13\" fill=\"var(--paper2)\" stroke=\"var(--muted)\" stroke-width=\"1.5\"/>\n  <text x=\"272\" y=\"120\" text-anchor=\"middle\" font-size=\"7.5\" font-weight=\"800\" fill=\"var(--ink)\">분해자</text>\n  <text x=\"272\" y=\"146\" text-anchor=\"middle\" font-size=\"8.5\" fill=\"var(--muted)\">(세균·곰팡이)</text>\n  <line x1=\"204\" y1=\"114\" x2=\"254\" y2=\"116\" stroke=\"var(--muted)\" stroke-width=\"2\"/>\n  <polygon points=\"260,116 250,111 250,121\" fill=\"var(--muted)\"/>\n  <line x1=\"264\" y1=\"104\" x2=\"224\" y2=\"28\" stroke=\"var(--sci)\" stroke-width=\"2\"/>\n  <polygon points=\"222,22 218,32 228,30\" fill=\"var(--sci)\"/>\n  <text x=\"258\" y=\"66\" font-size=\"8.5\" font-weight=\"800\" fill=\"var(--sci)\">분해</text>\n  <text x=\"258\" y=\"78\" font-size=\"7.5\" fill=\"var(--sci)\">CO₂ 배출</text>\n  <text x=\"160\" y=\"184\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"800\" fill=\"var(--ink)\">화석 연료 연소 → 대기 CO₂ 증가 → 온실 효과 ↑</text>\n</svg>",
            "diagramCaption": "탄소의 순환 — 광합성(흡수)과 호흡·분해(배출)로 대기 중 CO₂가 돌아간다",
            "caution": "온실 효과는 ‘해로운 것’만이 아니야! 온실 기체가 없으면 지구는 훨씬 추워져. 문제는 화석 연료 연소 등으로 온실 기체가 ‘너무 빨리 늘어나는 것’이야."
          },
          "questions": [
            {
              "code": "SC617",
              "unitNo": 26,
              "unitTitle": "생태계·탄소 순환·온실 효과",
              "season": 6,
              "topic": "분해자의 역할",
              "type": "choice",
              "stem": "생태계에서 분해자의 역할로 옳은 것은?",
              "options": [
                "광합성으로 유기물을 만든다.",
                "동물의 사체와 배설물을 분해해 무기물로 되돌린다.",
                "다른 동물을 먹어 에너지를 얻는다.",
                "대기 중 산소를 모두 없앤다."
              ],
              "answer": 1,
              "hint": "분해자는 세균·곰팡이 같은 생물이야. 죽은 생물이나 배설물을 어떻게 바꾸어 환경으로 되돌리는지 생각해 봐.",
              "explanation": "②가 옳아. 분해자는 세균·곰팡이처럼 생물의 사체와 배설물을 분해해 무기물(물·이산화 탄소 등)로 되돌려 생산자가 다시 이용할 수 있게 해. ①은 생산자, ③은 소비자의 역할이야."
            },
            {
              "code": "SC618",
              "unitNo": 26,
              "unitTitle": "생태계·탄소 순환·온실 효과",
              "season": 6,
              "topic": "탄소 순환의 경로",
              "type": "choice",
              "stem": "탄소가 대기에서 식물로 들어가는 과정과 식물에서 대기로 나오는 과정을 바르게 짝지은 것은?",
              "options": [
                "호흡 — 광합성",
                "증산 — 광합성",
                "광합성 — 호흡",
                "분해 — 증산"
              ],
              "answer": 2,
              "hint": "식물이 대기의 이산화 탄소를 이용해 양분(유기물)을 만드는 과정은 무엇인지, 식물이 살아가며 산소와 함께 이산화 탄소를 내보내는 과정은 무엇인지 떠올려 봐.",
              "explanation": "③가 옳아. 식물은 광합성으로 대기의 CO₂를 흡수해 유기물로 만들고, 살아가면서 호흡으로 유기물을 분해해 CO₂를 대기로 내보내. 증산은 물이 수증기로 빠져나가는 과정이라 탄소와는 관계가 없어."
            },
            {
              "code": "SC619",
              "unitNo": 26,
              "unitTitle": "생태계·탄소 순환·온실 효과",
              "season": 6,
              "topic": "온실 효과의 이해",
              "type": "choice",
              "stem": "온실 효과에 대한 설명으로 옳지 <u>않은</u> 것은?",
              "options": [
                "온실 기체는 지표에서 나가는 복사열을 흡수한다.",
                "온실 효과가 전혀 없으면 지구는 지금보다 훨씬 추워진다.",
                "화석 연료를 태우면 대기 중 이산화 탄소가 늘어난다.",
                "온실 효과는 모두 해로우므로 온실 기체를 전부 없애야 한다."
              ],
              "answer": 3,
              "hint": "온실 효과가 없으면 지구 평균 기온이 지금보다 훨씬 낮아져 생명이 살기 어려워져. 온실 효과 자체가 해로운 것일까, 너무 강해지는 것이 문제일까?",
              "explanation": "④가 옳지 않아. 온실 효과는 지구를 따뜻하게 유지해 생명이 살 수 있게 하는 필요한 작용이야. 문제는 화석 연료 연소 등으로 온실 기체가 너무 빠르게 늘어 온실 효과가 강해지는 것이야. ①~③은 모두 옳은 설명이야."
            },
            {
              "code": "SC620",
              "unitNo": 26,
              "unitTitle": "생태계·탄소 순환·온실 효과",
              "season": 6,
              "topic": "지구 온난화 줄이기",
              "type": "choice",
              "stem": "지구 온난화를 줄이기 위한 노력으로 적절하지 <u>않은</u> 것은?",
              "options": [
                "태양광·풍력 같은 재생 에너지를 늘린다.",
                "에너지를 절약하고 대중교통을 이용한다.",
                "숲을 보전하고 나무를 많이 심는다.",
                "석탄·석유를 더 많이 태워 전기를 만든다."
              ],
              "answer": 3,
              "hint": "지구 온난화를 줄이려면 온실 기체를 적게 내보내야 해. 석탄·석유는 타면 어떤 기체가 많이 나올까?",
              "explanation": "④가 옳지 않아. 석탄·석유 같은 화석 연료를 태우면 이산화 탄소가 많이 나와 온실 효과를 강하게 해. 재생 에너지 확대(①), 에너지 절약과 대중교통 이용(②), 숲 보전과 나무 심기(③)는 모두 온실 기체를 줄이거나 흡수하는 노력이야."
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
