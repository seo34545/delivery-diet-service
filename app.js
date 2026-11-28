(function () {
  "use strict";

  /* ========================================================================
     1. 한국 시간(KST) 유틸 & 상수 데이터
     ======================================================================== */
  const STORAGE_KEY = "delivery_diet_state_v1";

  function getKstDateKey(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    return `${map.year}-${map.month}-${map.day}`;
  }

  function shiftDateKey(dateKey, deltaDays) {
    const [y, m, d] = dateKey.split("-").map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
    const yy = utc.getUTCFullYear();
    const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(utc.getUTCDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  }

  function formatKoreanDate(dateKey) {
    const [y, m, d] = dateKey.split("-").map(Number);
    return `${y}년 ${m}월 ${d}일`;
  }

  const MISSIONS = [
    {
      id: "no_cutlery",
      title: "일회용 수저 받지 않기",
      desc: "집에 있는 다회용 수저·젓가락으로 식사했어요.",
      xp: 10,
      category: "disposable",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><path d="M10 6V26M14 6V14C14 15.7 12.7 17 11 17H9C7.3 17 6 15.7 6 14V6M22 6C24.5 6 26 8.5 26 11.5C26 14 24.5 16 22 16V26" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/><line x1="5" y1="27" x2="27" y2="5" stroke="#F28C4B" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    {
      id: "no_sauce",
      title: "불필요한 소스 및 반찬 받지 않기",
      desc: "남길 것 같은 기본 반찬과 일회용 소스를 미리 거절했어요.",
      xp: 10,
      category: "disposable",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><rect x="7" y="10" width="18" height="14" rx="4" fill="#FFE7D4" stroke="#24593C" stroke-width="2.2"/><path d="M11 10V7H21V10" stroke="#24593C" stroke-width="2.2"/><line x1="6" y1="26" x2="26" y2="6" stroke="#F28C4B" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    {
      id: "portion_order",
      title: "먹을 만큼만 주문하기",
      desc: "과잉 주문 없이 알맞은 양을 골라 음식을 남기지 않았어요.",
      xp: 20,
      category: "portion",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><path d="M6 17C6 22.5 10.5 26 16 26C21.5 26 26 22.5 26 17H6Z" fill="#CBE7CE" stroke="#24593C" stroke-width="2.2"/><path d="M4 17H28" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13C12 10 14 9 16 11C18 9 20 10 20 13" stroke="#499F68" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: "proper_recycle",
      title: "배달 용기 올바르게 분리배출하기",
      desc: "음식물을 비우고 깨끗이 헹궈 재질별로 분리배출했어요.",
      xp: 20,
      category: "recycle",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><path d="M12 9L16 4L20 9" stroke="#24593C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 21L5 15L11 13" stroke="#499F68" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 21L27 15L21 13" stroke="#F28C4B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 24H21" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: "home_cook",
      title: "배달 대신 직접 조리하기",
      desc: "배달을 쉬고 집밥이나 직접 만든 간단한 한 끼를 즐겼어요.",
      xp: 30,
      category: "cook",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><path d="M6 17H22C22 21.5 18.5 25 14 25C9.5 25 6 21.5 6 17Z" fill="#FFE7D4" stroke="#24593C" stroke-width="2.2"/><path d="M22 18H28" stroke="#24593C" stroke-width="2.6" stroke-linecap="round"/><path d="M11 12V9M15 11V8" stroke="#F28C4B" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: "reusable_container",
      title: "다회용기 이용하기",
      desc: "다회용기 배달 옵션이나 직접 용기를 지참해 포장했어요.",
      xp: 40,
      category: "reusable",
      icon: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none"><rect x="6" y="10" width="20" height="15" rx="4" fill="#CBE7CE" stroke="#24593C" stroke-width="2.2"/><path d="M11 10V7H21V10" stroke="#24593C" stroke-width="2.2"/><path d="M16 14V21M12.5 17.5H19.5" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/></svg>`
    }
  ];

  const MISSION_MAP = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

  const GROWTH_STAGES = [
    { level: 1, name: "씨앗", minXp: 0, nextXp: 10, desc: "따뜻한 흙 속에서 새싹을 틔울 준비를 하고 있어요." },
    { level: 2, name: "새싹", minXp: 10, nextXp: 30, desc: "파릇파릇한 작은 새싹이 흙을 뚫고 올라왔어요!" },
    { level: 3, name: "어린 식물", minXp: 30, nextXp: 60, desc: "줄기가 단단해지고 싱그러운 잎이 자라고 있어요." },
    { level: 4, name: "성숙한 식물", minXp: 60, nextXp: 100, desc: "잎이 풍성해지고 예쁜 꽃봉오리가 맺혔어요!" },
    { level: 5, name: "꽃이 핀 식물", minXp: 100, nextXp: 100, desc: "건강하게 활짝 피어나 정원의 주인공이 되었어요!" }
  ];

  function getStageInfo(plantXp) {
    if (plantXp >= 100) return GROWTH_STAGES[4];
    if (plantXp >= 60) return GROWTH_STAGES[3];
    if (plantXp >= 30) return GROWTH_STAGES[2];
    if (plantXp >= 10) return GROWTH_STAGES[1];
    return GROWTH_STAGES[0];
  }

  const PLANT_SPECIES = [
    { id: "sunflower", name: "해바라기", tagline: "햇살을 닮은 환한 노란 꽃", petalColor: "#FFD166", accentColor: "#F28C4B" },
    { id: "tulip", name: "튤립", tagline: "도톰하고 포근한 봄빛 꽃잎", petalColor: "#FF8A65", accentColor: "#F4511E" },
    { id: "daisy", name: "데이지", tagline: "산뜻하고 순수한 하얀 꽃송이", petalColor: "#FFFDF8", accentColor: "#FFD166" },
    { id: "cherry_blossom", name: "벚꽃나무", tagline: "연분홍 꽃비가 흩날리는 작은 나무", petalColor: "#FFB7C5", accentColor: "#FF8FA3" },
    { id: "clover", name: "클로버", tagline: "행운의 네잎과 작은 하얀 꽃", petalColor: "#7ED389", accentColor: "#499F68" },
    { id: "monstera", name: "몬스테라", tagline: "멋스러운 트임 잎이 매력적인 관엽식물", petalColor: "#52B788", accentColor: "#2D6A4F" },
    { id: "lavender", name: "라벤더", tagline: "은은한 보랏빛 향기가 피어나는 허브", petalColor: "#B388EB", accentColor: "#805AD5" },
    { id: "cactus", name: "선인장", tagline: "사막에서도 꿋꿋하게 피우는 주황빛 꽃", petalColor: "#68B684", accentColor: "#F28C4B" }
  ];
  const SPECIES_MAP = Object.fromEntries(PLANT_SPECIES.map((s) => [s.id, s]));

  const ACHIEVEMENTS = [
    { id: "first_step", title: "첫걸음", desc: "첫 번째 친환경 미션을 완료했어요.", target: 1, metric: "totalMissions", color: "#6BCB77" },
    { id: "green_sprout", title: "초록 새싹", desc: "첫 번째 식물 성장을 완료했어요.", target: 1, metric: "completedPlants", color: "#499F68" },
    { id: "earth_guardian", title: "지구 지킴이", desc: "누적 친환경 미션 10회를 완료했어요.", target: 10, metric: "totalMissions", color: "#3A86FF" },
    { id: "week_miracle", title: "일주일의 기적", desc: "7일 연속 친환경 실천을 이어갔어요.", target: 7, metric: "longestStreak", color: "#F28C4B" },
    { id: "beginner_gardener", title: "초보 정원사", desc: "식물 3그루를 성장 완료했어요.", target: 3, metric: "completedPlants", color: "#95D5B2" },
    { id: "expert_gardener", title: "전문 정원사", desc: "식물 5그루를 성장 완료했어요.", target: 5, metric: "completedPlants", color: "#FFB703" },
    { id: "green_garden", title: "초록 정원", desc: "식물 10그루를 성장 완료해 풍성한 정원을 만들었어요.", target: 10, metric: "completedPlants", color: "#24593C" }
  ];

  /* ========================================================================
     2. 식물 SVG 일러스트 렌더러 (8종 × 5단계 고유 디자인)
     ======================================================================== */
  function renderPlantSvg(speciesId, level, options = {}) {
    const { inPot = true, animate = false, sizeClass = "plant-svg" } = options;
    const growClass = animate ? "plant-growing" : "";
    const potMarkup = inPot
      ? `<g class="plant-pot">
           <ellipse cx="120" cy="212" rx="46" ry="8" fill="rgba(36,89,60,0.12)"/>
           <path d="M84 176H156L146 210C145 213 142 215 138 215H102C98 215 95 213 94 210L84 176Z" fill="#E3976B" stroke="#24593C" stroke-width="3.2" stroke-linejoin="round"/>
           <rect x="78" y="167" width="84" height="13" rx="6.5" fill="#F28C4B" stroke="#24593C" stroke-width="3.2"/>
           <ellipse cx="120" cy="171" rx="34" ry="5" fill="#7D5A44"/>
         </g>`
      : `<ellipse cx="120" cy="186" rx="32" ry="7" fill="rgba(36,89,60,0.18)"/>`;

    const groundY = inPot ? 171 : 184;
    let plantMarkup = "";

    if (level === 1) {
      plantMarkup = renderSeedStage(speciesId, groundY);
    } else if (level === 2) {
      plantMarkup = renderSproutStage(speciesId, groundY);
    } else if (level === 3) {
      plantMarkup = renderYoungStage(speciesId, groundY);
    } else if (level === 4) {
      plantMarkup = renderMatureStage(speciesId, groundY);
    } else {
      plantMarkup = renderBloomStage(speciesId, groundY);
    }

    return `
      <svg class="${sizeClass} ${growClass}" viewBox="0 0 240 230" fill="none" role="img" aria-label="${SPECIES_MAP[speciesId]?.name || "식물"} ${level}단계 일러스트">
        ${potMarkup}
        <g class="plant-breeze">${plantMarkup}</g>
      </svg>
    `;
  }

  function renderSeedStage(speciesId, y) {
    if (speciesId === "tulip") {
      return `<g class="anim-sprout"><path d="M120 ${y - 26}C110 ${y - 16} 107 ${y - 2} 120 ${y}C133 ${y - 2} 130 ${y - 16} 120 ${y - 26}Z" fill="#C98A63" stroke="#24593C" stroke-width="3"/><path d="M115 ${y - 12}C117 ${y - 6} 123 ${y - 6} 125 ${y - 12}" stroke="#8B5A3C" stroke-width="2" stroke-linecap="round"/></g>`;
    }
    if (speciesId === "cherry_blossom") {
      return `<g class="anim-sprout"><ellipse cx="120" cy="${y - 9}" rx="12" ry="10" fill="#B67B5B" stroke="#24593C" stroke-width="3"/><path d="M120 ${y - 19}V${y - 25}" stroke="#499F68" stroke-width="3" stroke-linecap="round"/></g>`;
    }
    if (speciesId === "cactus") {
      return `<g class="anim-sprout"><circle cx="120" cy="${y - 9}" r="10" fill="#77B885" stroke="#24593C" stroke-width="3"/><circle cx="116" cy="${y - 11}" r="1.5" fill="#24593C"/><circle cx="124" cy="${y - 8}" r="1.5" fill="#24593C"/></g>`;
    }
    const seedFill = speciesId === "sunflower" ? "#6D594A" : speciesId === "lavender" ? "#957DAD" : "#C59B6D";
    return `<g class="anim-sprout"><ellipse cx="120" cy="${y - 8}" rx="13" ry="9" transform="rotate(-14 120 ${y - 8})" fill="${seedFill}" stroke="#24593C" stroke-width="3"/><path d="M114 ${y - 9}Q120 ${y - 12} 127 ${y - 7}" stroke="#FFFDF8" stroke-width="2" stroke-linecap="round" opacity="0.7"/></g>`;
  }

  function renderSproutStage(speciesId, y) {
    if (speciesId === "cactus") {
      return `<g class="anim-sprout"><rect x="108" y="${y - 34}" width="24" height="34" rx="12" fill="#78C287" stroke="#24593C" stroke-width="3"/><path d="M120 ${y - 32}V${y - 2}" stroke="#499F68" stroke-width="2"/><path d="M106 ${y - 20}L101 ${y - 23}M134 ${y - 16}L139 ${y - 19}" stroke="#24593C" stroke-width="2" stroke-linecap="round"/></g>`;
    }
    if (speciesId === "tulip") {
      return `<g class="anim-sprout"><path d="M120 ${y}Q114 ${y - 26} 111 ${y - 44}Q121 ${y - 34} 122 ${y}" fill="#7ED389" stroke="#24593C" stroke-width="2.8" stroke-linejoin="round"/><path d="M121 ${y}Q128 ${y - 24} 131 ${y - 38}Q121 ${y - 30} 119 ${y}" fill="#499F68" stroke="#24593C" stroke-width="2.8" stroke-linejoin="round"/></g>`;
    }
    const leafColor = speciesId === "lavender" ? "#8EB897" : "#7ED389";
    return `<g class="anim-sprout"><path class="anim-stem" d="M120 ${y}V${y - 36}" stroke="#24593C" stroke-width="3.5" stroke-linecap="round"/><path class="anim-leaf" d="M120 ${y - 26}C106 ${y - 26} 100 ${y - 36} 103 ${y - 44}C113 ${y - 44} 120 ${y - 36} 120 ${y - 26}Z" fill="${leafColor}" stroke="#24593C" stroke-width="2.8" stroke-linejoin="round"/><path class="anim-leaf anim-leaf-delay" d="M120 ${y - 28}C134 ${y - 28} 140 ${y - 38} 137 ${y - 46}C127 ${y - 46} 120 ${y - 38} 120 ${y - 28}Z" fill="#52B788" stroke="#24593C" stroke-width="2.8" stroke-linejoin="round"/></g>`;
  }

  function renderYoungStage(speciesId, y) {
    switch (speciesId) {
      case "sunflower":
        return `<path class="anim-stem" d="M120 ${y}C119 ${y - 25} 121 ${y - 50} 120 ${y - 68}" stroke="#3C8D58" stroke-width="5" stroke-linecap="round"/>
          <path class="anim-leaf" d="M120 ${y - 28}C98 ${y - 24} 84 ${y - 40} 92 ${y - 54}C106 ${y - 56} 118 ${y - 42} 120 ${y - 28}Z" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M120 ${y - 42}C142 ${y - 38} 156 ${y - 54} 148 ${y - 68}C134 ${y - 70} 122 ${y - 56} 120 ${y - 42}Z" fill="#499F68" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf" d="M120 ${y - 64}C112 ${y - 72} 115 ${y - 84} 120 ${y - 84}C125 ${y - 84} 128 ${y - 72} 120 ${y - 64}Z" fill="#95D5B2" stroke="#24593C" stroke-width="2.6"/>`;
      case "tulip":
        return `<path class="anim-leaf" d="M117 ${y}C98 ${y - 26} 94 ${y - 60} 105 ${y - 76}C114 ${y - 58} 118 ${y - 28} 120 ${y}" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M123 ${y}C142 ${y - 26} 146 ${y - 60} 135 ${y - 76}C126 ${y - 58} 122 ${y - 28} 120 ${y}" fill="#499F68" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-stem" d="M120 ${y}V${y - 56}" stroke="#2E6F4B" stroke-width="4" stroke-linecap="round"/>`;
      case "daisy":
        return `<path class="anim-leaf" d="M120 ${y - 6}C95 ${y - 10} 84 ${y - 22} 92 ${y - 30}C104 ${y - 30} 116 ${y - 18} 120 ${y - 6}Z" fill="#7ED389" stroke="#24593C" stroke-width="2.6"/>
          <path class="anim-leaf anim-leaf-delay" d="M120 ${y - 6}C145 ${y - 10} 156 ${y - 22} 148 ${y - 30}C136 ${y - 30} 124 ${y - 18} 120 ${y - 6}Z" fill="#52B788" stroke="#24593C" stroke-width="2.6"/>
          <path class="anim-stem" d="M120 ${y}Q114 ${y - 35} 118 ${y - 62}" stroke="#499F68" stroke-width="3.8" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q128 ${y - 28} 132 ${y - 52}" stroke="#499F68" stroke-width="3.4" stroke-linecap="round"/>`;
      case "cherry_blossom":
        return `<path class="anim-stem" d="M120 ${y}C120 ${y - 30} 117 ${y - 54} 120 ${y - 78}" stroke="#7A5238" stroke-width="7" stroke-linecap="round"/>
          <path class="anim-stem" d="M119 ${y - 44}C104 ${y - 54} 96 ${y - 64} 90 ${y - 70}" stroke="#7A5238" stroke-width="4.5" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y - 52}C134 ${y - 60} 142 ${y - 68} 148 ${y - 74}" stroke="#7A5238" stroke-width="4.5" stroke-linecap="round"/>
          <circle class="anim-leaf" cx="90" cy="${y - 72}" r="11" fill="#7ED389" stroke="#24593C" stroke-width="2.4"/>
          <circle class="anim-leaf anim-leaf-delay" cx="120" cy="${y - 82}" r="13" fill="#6BCB77" stroke="#24593C" stroke-width="2.4"/>
          <circle class="anim-leaf" cx="148" cy="${y - 76}" r="10" fill="#52B788" stroke="#24593C" stroke-width="2.4"/>`;
      case "clover":
        return `<path class="anim-stem" d="M120 ${y}Q112 ${y - 26} 105 ${y - 48}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q128 ${y - 28} 136 ${y - 52}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          ${cloverLeafGroup(105, y - 48, 0.82, false)}${cloverLeafGroup(136, y - 52, 0.85, false)}`;
      case "monstera":
        return `<path class="anim-stem" d="M120 ${y}Q106 ${y - 28} 102 ${y - 56}" stroke="#2E6F4B" stroke-width="4.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q134 ${y - 32} 138 ${y - 62}" stroke="#2E6F4B" stroke-width="4.2" stroke-linecap="round"/>
          <path class="anim-leaf" d="M102 ${y - 56}C82 ${y - 56} 78 ${y - 82} 102 ${y - 88}C122 ${y - 82} 118 ${y - 56} 102 ${y - 56}Z" fill="#52B788" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M138 ${y - 62}C120 ${y - 62} 118 ${y - 90} 138 ${y - 96}C160 ${y - 90} 156 ${y - 62} 138 ${y - 62}Z" fill="#40916C" stroke="#24593C" stroke-width="2.8"/>`;
      case "lavender":
        return `<path class="anim-leaf" d="M120 ${y}L100 ${y - 44}M120 ${y}L110 ${y - 52}M120 ${y}L120 ${y - 56}M120 ${y}L130 ${y - 52}M120 ${y}L140 ${y - 44}" stroke="#6B9E78" stroke-width="4.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}V${y - 72}" stroke="#499F68" stroke-width="3" stroke-linecap="round"/>`;
      case "cactus":
        return `<g class="anim-sprout"><rect x="101" y="${y - 62}" width="38" height="62" rx="19" fill="#68B684" stroke="#24593C" stroke-width="3.2"/>
          <path d="M120 ${y - 60}V${y - 4}" stroke="#3B8757" stroke-width="2.4"/><path d="M110 ${y - 55}V${y - 6}M130 ${y - 55}V${y - 6}" stroke="#3B8757" stroke-width="1.8" opacity="0.7"/>
          <path d="M99 ${y - 42}L92 ${y - 46}M99 ${y - 24}L92 ${y - 26}M141 ${y - 42}L148 ${y - 46}M141 ${y - 24}L148 ${y - 26}" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/></g>`;
    }
  }

  function renderMatureStage(speciesId, y) {
    switch (speciesId) {
      case "sunflower":
        return `${renderYoungStage("sunflower", y)}
          <path class="anim-stem" d="M120 ${y - 64}V${y - 96}" stroke="#3C8D58" stroke-width="5" stroke-linecap="round"/>
          <g class="anim-bud"><circle cx="120" cy="${y - 102}" r="14" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/><circle cx="120" cy="${y - 106}" r="7" fill="#FFD166"/></g>`;
      case "tulip":
        return `<path class="anim-leaf" d="M117 ${y}C90 ${y - 28} 86 ${y - 76} 102 ${y - 96}C114 ${y - 70} 118 ${y - 32} 120 ${y}" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M123 ${y}C150 ${y - 28} 154 ${y - 76} 138 ${y - 96}C126 ${y - 70} 122 ${y - 32} 120 ${y}" fill="#499F68" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-stem" d="M120 ${y}V${y - 92}" stroke="#2E6F4B" stroke-width="4.5" stroke-linecap="round"/>
          <path class="anim-bud" d="M120 ${y - 116}C109 ${y - 104} 110 ${y - 88} 120 ${y - 88}C130 ${y - 88} 131 ${y - 104} 120 ${y - 116}Z" fill="#FF9E80" stroke="#24593C" stroke-width="2.8"/>`;
      case "daisy":
        return `${renderYoungStage("daisy", y)}
          <path class="anim-stem" d="M118 ${y - 60}Q119 ${y - 78} 116 ${y - 92}" stroke="#499F68" stroke-width="3.6" stroke-linecap="round"/>
          <circle class="anim-bud" cx="116" cy="${y - 96}" r="9" fill="#FFFDF8" stroke="#24593C" stroke-width="2.6"/>
          <circle class="anim-bud" cx="133" cy="${y - 58}" r="7" fill="#FFD166" stroke="#24593C" stroke-width="2.4"/>`;
      case "cherry_blossom":
        return `<path class="anim-stem" d="M120 ${y}C120 ${y - 34} 116 ${y - 60} 120 ${y - 88}" stroke="#7A5238" stroke-width="8" stroke-linecap="round"/>
          <path class="anim-stem" d="M119 ${y - 46}C100 ${y - 58} 90 ${y - 68} 82 ${y - 76}" stroke="#7A5238" stroke-width="5" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y - 54}C138 ${y - 64} 148 ${y - 74} 156 ${y - 80}" stroke="#7A5238" stroke-width="5" stroke-linecap="round"/>
          <ellipse class="anim-leaf" cx="84" cy="${y - 82}" rx="20" ry="15" fill="#7ED389" stroke="#24593C" stroke-width="2.6"/>
          <ellipse class="anim-leaf" cx="154" cy="${y - 84}" rx="19" ry="15" fill="#52B788" stroke="#24593C" stroke-width="2.6"/>
          <ellipse class="anim-leaf anim-leaf-delay" cx="120" cy="${y - 98}" rx="26" ry="20" fill="#6BCB77" stroke="#24593C" stroke-width="2.6"/>
          <circle class="anim-bud" cx="98" cy="${y - 96}" r="5" fill="#FFB7C5" stroke="#24593C" stroke-width="1.8"/>
          <circle class="anim-bud" cx="138" cy="${y - 98}" r="5" fill="#FFB7C5" stroke="#24593C" stroke-width="1.8"/>`;
      case "clover":
        return `<path class="anim-stem" d="M120 ${y}Q104 ${y - 32} 96 ${y - 62}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q120 ${y - 38} 120 ${y - 72}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q138 ${y - 32} 146 ${y - 60}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          ${cloverLeafGroup(96, y - 62, 0.9, false)}${cloverLeafGroup(120, y - 72, 1.0, true)}${cloverLeafGroup(146, y - 60, 0.88, false)}`;
      case "monstera":
        return `<path class="anim-stem" d="M120 ${y}Q98 ${y - 36} 90 ${y - 68}" stroke="#2E6F4B" stroke-width="4.4" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q124 ${y - 45} 126 ${y - 88}" stroke="#2E6F4B" stroke-width="4.6" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q146 ${y - 34} 152 ${y - 64}" stroke="#2E6F4B" stroke-width="4.2" stroke-linecap="round"/>
          ${monsteraLeaf(90, y - 68, -22, 0.85, "#52B788")}
          ${monsteraLeaf(126, y - 88, 6, 1.0, "#40916C")}
          ${monsteraLeaf(152, y - 64, 26, 0.8, "#74C69D")}`;
      case "lavender":
        return `<path class="anim-leaf" d="M120 ${y}L94 ${y - 50}M120 ${y}L106 ${y - 58}M120 ${y}L120 ${y - 62}M120 ${y}L134 ${y - 58}M120 ${y}L146 ${y - 50}" stroke="#6B9E78" stroke-width="4.5" stroke-linecap="round"/>
          <path class="anim-stem" d="M105 ${y - 24}L98 ${y - 92}" stroke="#499F68" stroke-width="3" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y - 20}V${y - 100}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M135 ${y - 24}L142 ${y - 90}" stroke="#499F68" stroke-width="3" stroke-linecap="round"/>
          <ellipse class="anim-bud" cx="98" cy="${y - 94}" rx="5" ry="9" fill="#B388EB" stroke="#24593C" stroke-width="2"/>
          <ellipse class="anim-bud" cx="120" cy="${y - 102}" rx="6" ry="11" fill="#9D72DF" stroke="#24593C" stroke-width="2"/>
          <ellipse class="anim-bud" cx="142" cy="${y - 92}" rx="5" ry="9" fill="#B388EB" stroke="#24593C" stroke-width="2"/>`;
      case "cactus":
        return `<path d="M101 ${y - 36}C84 ${y - 36} 82 ${y - 58} 90 ${y - 62}C97 ${y - 64} 99 ${y - 48} 102 ${y - 46}" fill="#68B684" stroke="#24593C" stroke-width="3"/>
          <rect x="99" y="${y - 82}" width="42" height="82" rx="21" fill="#68B684" stroke="#24593C" stroke-width="3.2"/>
          <path d="M120 ${y - 80}V${y - 4}M110 ${y - 74}V${y - 6}M130 ${y - 74}V${y - 6}" stroke="#3B8757" stroke-width="2.2"/>
          <circle class="anim-bud" cx="120" cy="${y - 88}" r="9" fill="#F28C4B" stroke="#24593C" stroke-width="2.6"/>`;
    }
  }

  function renderBloomStage(speciesId, y) {
    switch (speciesId) {
      case "sunflower": {
        const petals = Array.from({ length: 12 }, (_, i) =>
          `<ellipse cx="120" cy="${y - 126}" rx="9" ry="20" fill="${i % 2 === 0 ? "#FFD166" : "#FFC233"}" stroke="#24593C" stroke-width="2.2" transform="rotate(${i * 30} 120 ${y - 102})"/>`
        ).join("");
        return `<path class="anim-stem" d="M120 ${y}C118 ${y - 36} 122 ${y - 72} 120 ${y - 100}" stroke="#3C8D58" stroke-width="6" stroke-linecap="round"/>
          <path class="anim-leaf" d="M120 ${y - 30}C94 ${y - 26} 78 ${y - 46} 88 ${y - 62}C106 ${y - 64} 118 ${y - 46} 120 ${y - 30}Z" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M120 ${y - 50}C146 ${y - 46} 162 ${y - 66} 152 ${y - 82}C134 ${y - 84} 122 ${y - 66} 120 ${y - 50}Z" fill="#499F68" stroke="#24593C" stroke-width="2.8"/>
          <g class="anim-bloom">${petals}
            <circle cx="120" cy="${y - 102}" r="18" fill="#7D4F35" stroke="#24593C" stroke-width="3"/>
            <circle cx="114" cy="${y - 104}" r="2" fill="#FFFDF8"/><circle cx="126" cy="${y - 104}" r="2" fill="#FFFDF8"/>
            <path d="M115 ${y - 97}Q120 ${y - 93} 125 ${y - 97}" stroke="#FFFDF8" stroke-width="2" stroke-linecap="round"/>
          </g>`;
      }
      case "tulip":
        return `<path class="anim-leaf" d="M116 ${y}C84 ${y - 28} 82 ${y - 82} 100 ${y - 104}C114 ${y - 76} 118 ${y - 34} 120 ${y}" fill="#6BCB77" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-leaf anim-leaf-delay" d="M124 ${y}C156 ${y - 28} 158 ${y - 82} 140 ${y - 104}C126 ${y - 76} 122 ${y - 34} 120 ${y}" fill="#499F68" stroke="#24593C" stroke-width="2.8"/>
          <path class="anim-stem" d="M120 ${y}V${y - 92}" stroke="#2E6F4B" stroke-width="4.8" stroke-linecap="round"/>
          <g class="anim-bloom">
            <path d="M120 ${y - 134}C108 ${y - 122} 106 ${y - 98} 120 ${y - 92}C134 ${y - 98} 132 ${y - 122} 120 ${y - 134}Z" fill="#FF7043" stroke="#24593C" stroke-width="2.8"/>
            <path d="M98 ${y - 124}C94 ${y - 102} 104 ${y - 90} 120 ${y - 90}C114 ${y - 104} 108 ${y - 118} 98 ${y - 124}Z" fill="#FF9E80" stroke="#24593C" stroke-width="2.8"/>
            <path d="M142 ${y - 124}C146 ${y - 102} 136 ${y - 90} 120 ${y - 90}C126 ${y - 104} 132 ${y - 118} 142 ${y - 124}Z" fill="#FFAB91" stroke="#24593C" stroke-width="2.8"/>
          </g>`;
      case "daisy": {
        const daisyHead = (cx, cy, rScale) => {
          const p = Array.from({ length: 10 }, (_, i) =>
            `<ellipse cx="${cx}" cy="${cy - 16 * rScale}" rx="${5.5 * rScale}" ry="${13 * rScale}" fill="#FFFDF8" stroke="#24593C" stroke-width="2" transform="rotate(${i * 36} ${cx} ${cy})"/>`
          ).join("");
          return `<g class="anim-bloom">${p}<circle cx="${cx}" cy="${cy}" r="${9.5 * rScale}" fill="#FFD166" stroke="#24593C" stroke-width="2.4"/></g>`;
        };
        return `<path class="anim-leaf" d="M120 ${y - 6}C90 ${y - 10} 78 ${y - 24} 88 ${y - 34}C102 ${y - 34} 114 ${y - 20} 120 ${y - 6}Z" fill="#7ED389" stroke="#24593C" stroke-width="2.6"/>
          <path class="anim-leaf anim-leaf-delay" d="M120 ${y - 6}C150 ${y - 10} 162 ${y - 24} 152 ${y - 34}C138 ${y - 34} 126 ${y - 20} 120 ${y - 6}Z" fill="#52B788" stroke="#24593C" stroke-width="2.6"/>
          <path class="anim-stem" d="M120 ${y}Q106 ${y - 44} 112 ${y - 94}" stroke="#499F68" stroke-width="3.8" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q136 ${y - 38} 142 ${y - 72}" stroke="#499F68" stroke-width="3.4" stroke-linecap="round"/>
          ${daisyHead(112, y - 98, 1.05)}
          ${daisyHead(142, y - 74, 0.78)}`;
      }
      case "cherry_blossom": {
        const blossom = (cx, cy, s = 1) => `<g class="anim-bloom" transform="translate(${cx},${cy}) scale(${s})">
          <circle cx="0" cy="-6" r="5" fill="#FFD6E0" stroke="#24593C" stroke-width="1.5"/>
          <circle cx="6" cy="-2" r="5" fill="#FFB7C5" stroke="#24593C" stroke-width="1.5"/>
          <circle cx="4" cy="5" r="5" fill="#FFD6E0" stroke="#24593C" stroke-width="1.5"/>
          <circle cx="-4" cy="5" r="5" fill="#FFB7C5" stroke="#24593C" stroke-width="1.5"/>
          <circle cx="-6" cy="-2" r="5" fill="#FFD6E0" stroke="#24593C" stroke-width="1.5"/>
          <circle cx="0" cy="0" r="3" fill="#FF8FA3"/>
        </g>`;
        return `<path class="anim-stem" d="M120 ${y}C120 ${y - 34} 116 ${y - 62} 120 ${y - 92}" stroke="#7A5238" stroke-width="9" stroke-linecap="round"/>
          <path class="anim-stem" d="M119 ${y - 46}C98 ${y - 58} 88 ${y - 70} 78 ${y - 78}" stroke="#7A5238" stroke-width="5.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y - 54}C140 ${y - 64} 150 ${y - 74} 160 ${y - 82}" stroke="#7A5238" stroke-width="5.2" stroke-linecap="round"/>
          <ellipse class="anim-leaf" cx="80" cy="${y - 86}" rx="26" ry="20" fill="#FFE3EB" stroke="#24593C" stroke-width="2.6"/>
          <ellipse class="anim-leaf" cx="158" cy="${y - 88}" rx="25" ry="20" fill="#FFD6E0" stroke="#24593C" stroke-width="2.6"/>
          <ellipse class="anim-leaf anim-leaf-delay" cx="120" cy="${y - 108}" rx="34" ry="26" fill="#FFC9D6" stroke="#24593C" stroke-width="2.8"/>
          ${blossom(82, y - 88, 0.9)}${blossom(120, y - 112, 1.05)}${blossom(154, y - 88, 0.9)}${blossom(104, y - 98, 0.78)}${blossom(138, y - 100, 0.78)}`;
      }
      case "clover":
        return `<path class="anim-stem" d="M120 ${y}Q96 ${y - 36} 88 ${y - 70}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q120 ${y - 44} 120 ${y - 84}" stroke="#499F68" stroke-width="3.4" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q144 ${y - 36} 152 ${y - 68}" stroke="#499F68" stroke-width="3.2" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q106 ${y - 52} 104 ${y - 98}" stroke="#499F68" stroke-width="2.6" stroke-linecap="round"/>
          ${cloverLeafGroup(88, y - 70, 0.92, false)}${cloverLeafGroup(120, y - 84, 1.1, true)}${cloverLeafGroup(152, y - 68, 0.92, false)}
          <g class="anim-bloom"><circle cx="104" cy="${y - 102}" r="9" fill="#FFFDF8" stroke="#24593C" stroke-width="2.2"/><circle cx="104" cy="${y - 102}" r="4" fill="#FFD166"/></g>`;
      case "monstera":
        return `<path class="anim-stem" d="M120 ${y}Q94 ${y - 38} 84 ${y - 72}" stroke="#2E6F4B" stroke-width="4.4" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q120 ${y - 50} 122 ${y - 100}" stroke="#2E6F4B" stroke-width="4.8" stroke-linecap="round"/>
          <path class="anim-stem" d="M120 ${y}Q148 ${y - 38} 156 ${y - 70}" stroke="#2E6F4B" stroke-width="4.4" stroke-linecap="round"/>
          ${monsteraLeaf(84, y - 72, -26, 0.92, "#52B788")}
          ${monsteraLeaf(122, y - 100, 2, 1.14, "#40916C")}
          ${monsteraLeaf(156, y - 70, 26, 0.9, "#74C69D")}`;
      case "lavender": {
        const spike = (x1, y1, x2, y2) => {
          const dots = [0.62, 0.72, 0.82, 0.92, 1.0].map((t, idx) => {
            const cx = x1 + (x2 - x1) * t;
            const cy = y1 + (y2 - y1) * t;
            return `<ellipse class="anim-bloom" cx="${cx}" cy="${cy}" rx="${6.5 - idx * 0.6}" ry="5" fill="${idx % 2 === 0 ? "#B388EB" : "#9D72DF"}" stroke="#24593C" stroke-width="1.8"/>`;
          }).join("");
          return `<path class="anim-stem" d="M${x1} ${y1}L${x2} ${y2}" stroke="#499F68" stroke-width="3" stroke-linecap="round"/>${dots}`;
        };
        return `<path class="anim-leaf" d="M120 ${y}L88 ${y - 52}M120 ${y}L104 ${y - 60}M120 ${y}L120 ${y - 64}M120 ${y}L136 ${y - 60}M120 ${y}L152 ${y - 52}" stroke="#6B9E78" stroke-width="4.6" stroke-linecap="round"/>
          ${spike(110, y - 20, 92, y - 104)}
          ${spike(120, y - 22, 120, y - 116)}
          ${spike(130, y - 20, 148, y - 102)}`;
      }
      case "cactus":
        return `<path d="M101 ${y - 40}C82 ${y - 40} 80 ${y - 68} 89 ${y - 72}C97 ${y - 74} 99 ${y - 54} 102 ${y - 52}" fill="#68B684" stroke="#24593C" stroke-width="3"/>
          <path d="M139 ${y - 32}C156 ${y - 32} 158 ${y - 56} 149 ${y - 60}C142 ${y - 62} 140 ${y - 46} 138 ${y - 44}" fill="#68B684" stroke="#24593C" stroke-width="3"/>
          <rect x="98" y="${y - 90}" width="44" height="90" rx="22" fill="#68B684" stroke="#24593C" stroke-width="3.2"/>
          <path d="M120 ${y - 88}V${y - 4}M109 ${y - 82}V${y - 6}M131 ${y - 82}V${y - 6}" stroke="#3B8757" stroke-width="2.2"/>
          <g class="anim-bloom">
            <ellipse cx="110" cy="${y - 98}" rx="8" ry="12" transform="rotate(-25 110 ${y - 98})" fill="#FF8A65" stroke="#24593C" stroke-width="2.2"/>
            <ellipse cx="130" cy="${y - 98}" rx="8" ry="12" transform="rotate(25 130 ${y - 98})" fill="#FF8A65" stroke="#24593C" stroke-width="2.2"/>
            <ellipse cx="120" cy="${y - 103}" rx="8" ry="14" fill="#F28C4B" stroke="#24593C" stroke-width="2.4"/>
            <circle cx="120" cy="${y - 96}" r="5" fill="#FFD166"/>
          </g>`;
    }
    return "";
  }

  function cloverLeafGroup(cx, cy, scale, fourLeaf) {
    const leaves = fourLeaf
      ? `<circle cx="-8" cy="-8" r="8" fill="#7ED389" stroke="#24593C" stroke-width="2.2"/>
         <circle cx="8" cy="-8" r="8" fill="#6BCB77" stroke="#24593C" stroke-width="2.2"/>
         <circle cx="-8" cy="6" r="8" fill="#52B788" stroke="#24593C" stroke-width="2.2"/>
         <circle cx="8" cy="6" r="8" fill="#7ED389" stroke="#24593C" stroke-width="2.2"/>`
      : `<circle cx="0" cy="-10" r="8" fill="#7ED389" stroke="#24593C" stroke-width="2.2"/>
         <circle cx="-9" cy="4" r="8" fill="#6BCB77" stroke="#24593C" stroke-width="2.2"/>
         <circle cx="9" cy="4" r="8" fill="#52B788" stroke="#24593C" stroke-width="2.2"/>`;
    return `<g class="anim-leaf" transform="translate(${cx},${cy}) scale(${scale})">${leaves}</g>`;
  }

  function monsteraLeaf(cx, cy, rot, scale, color) {
    return `<g class="anim-leaf" transform="translate(${cx},${cy}) rotate(${rot}) scale(${scale})">
      <path d="M0 10C-26 6 -28 -26 0 -36C28 -26 26 6 0 10Z" fill="${color}" stroke="#24593C" stroke-width="2.6"/>
      <path d="M0 8V-30" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-19 -8L-7 -8M-16 -20L-6 -18M19 -8L7 -8M16 -20L6 -18" stroke="#EAF6EC" stroke-width="3.2" stroke-linecap="round"/>
    </g>`;
  }

  /* ========================================================================
     3. 설문 / 초록 주문서 / 분리배출 데이터
     ======================================================================== */
  const SURVEY_QUESTIONS = [
    {
      id: "freq",
      title: "1. 일주일 평균 배달음식 주문 횟수는 어느 정도인가요?",
      options: [
        { label: "주 0~1회 (가끔 이용해요)", score: 15, weak: null },
        { label: "주 2~3회 (보통이에요)", score: 10, weak: null },
        { label: "주 4~5회 (자주 이용해요)", score: 5, weak: "배달 빈도가 높아 일회용기 배출량이 많은 편이에요." },
        { label: "주 6회 이상 (거의 매일 주문해요)", score: 2, weak: "잦은 배달 이용으로 일회용품과 포장 폐기물이 빠르게 쌓이고 있어요." }
      ],
      missionHint: "home_cook"
    },
    {
      id: "cutlery",
      title: "2. 배달 시 일회용 수저(젓가락·포크)를 받는 빈도는 어떤가요?",
      options: [
        { label: "항상 ‘안 받음’으로 체크해요", score: 15, weak: null },
        { label: "집에서 먹을 때는 대체로 빼는 편이에요", score: 11, weak: null },
        { label: "자주 깜빡하고 그대로 받아요", score: 5, weak: "일회용 수저 ‘안 받기’ 체크를 자주 놓치는 편이에요." },
        { label: "거의 매번 일회용 수저를 받아서 써요", score: 1, weak: "불필요한 일회용 수저 사용 비중이 매우 높아요." }
      ],
      missionHint: "no_cutlery"
    },
    {
      id: "leftover",
      title: "3. 배달 음식을 다 먹지 못하고 남기는 빈도는 어떤가요?",
      options: [
        { label: "거의 남기지 않고 다 먹어요", score: 15, weak: null },
        { label: "가끔 조금 남기는 편이에요", score: 10, weak: null },
        { label: "자주 남아서 음식물 쓰레기가 나와요", score: 4, weak: "음식이 남아 음식물 쓰레기가 반복해서 발생하고 있어요." },
        { label: "항상 많이 남아서 버리는 편이에요", score: 1, weak: "먹는 양에 비해 주문량이 많아 음식물 쓰레기가 많이 발생해요." }
      ],
      missionHint: "portion_order"
    },
    {
      id: "sauce",
      title: "4. 먹지 않는 소스·피클·단무지 등 기본 반찬을 받는 빈도는?",
      options: [
        { label: "안 먹는 건 요청사항으로 미리 빼요", score: 15, weak: null },
        { label: "가끔 빼달라고 요청해요", score: 10, weak: null },
        { label: "일단 다 받고 안 먹으면 버려요", score: 4, weak: "먹지 않는 기본 반찬·일회용 소스가 그대로 쓰레기가 되고 있어요." },
        { label: "빼달라고 요청해 본 적이 없어요", score: 1, weak: "기본 반찬·소스 제외 요청 습관을 아직 시작하지 않으셨어요." }
      ],
      missionHint: "no_sauce"
    },
    {
      id: "recycle",
      title: "5. 다 먹은 배달 용기 분리배출은 어떻게 하고 계신가요?",
      options: [
        { label: "음식물·양념을 깨끗이 씻어 재질별로 분리배출해요", score: 15, weak: null },
        { label: "대충 물로 헹군 뒤 분리수거함에 넣어요", score: 9, weak: "기름기나 양념이 남은 용기는 재활용이 어려워 세척 마무리가 더 필요해요." },
        { label: "씻기 번거로워서 일반쓰레기나 그대로 버릴 때가 많아요", score: 3, weak: "세척 과정 없이 버려져 재활용 가능한 용기가 소각·매립되고 있어요." },
        { label: "분리배출 방법을 잘 몰라 헷갈려요", score: 4, weak: "용기 재질과 오염 상태에 맞는 분리배출 기준 파악이 필요해요." }
      ],
      missionHint: "proper_recycle"
    },
    {
      id: "overorder",
      title: "6. 최소 주문금액을 맞추기 위해 필요 이상으로 추가 주문한 적이 있나요?",
      options: [
        { label: "전혀 없어요 (부족하면 포장·직접 조리해요)", score: 15, weak: null },
        { label: "가끔 사이드 메뉴를 더 담아요", score: 9, weak: "최소 주문금액 때문에 사이드 메뉴를 추가하는 경향이 있어요." },
        { label: "자주 최소 금액 맞추려고 더 시켜요", score: 4, weak: "최소 주문금액으로 인한 과잉 주문이 잦은 편이에요." },
        { label: "거의 매번 억지로 금액을 채워 주문해요", score: 1, weak: "과잉 주문으로 용기와 음식물 쓰레기가 함께 늘어나고 있어요." }
      ],
      missionHint: "portion_order"
    },
    {
      id: "reusable",
      title: "7. 다회용기 배달이나 개인 용기 포장(용기내) 이용 경험이 있나요?",
      options: [
        { label: "자주 이용하고 있어요", score: 10, weak: null },
        { label: "1~2번 이용해 본 적 있어요", score: 7, weak: null },
        { label: "알고는 있지만 아직 이용해 보지 않았어요", score: 4, weak: "다회용기 선택 옵션을 아직 실생활에 연결하지 못했어요." },
        { label: "들어본 적이 없거나 이용해 본 적 없어요", score: 2, weak: "다회용기 배달·포장 옵션을 아직 접해 보지 못하셨어요." }
      ],
      missionHint: "reusable_container"
    }
  ];

  const FOOD_CATEGORIES = [
    {
      id: "chicken", name: "치킨",
      waste: ["종이 박스(기름 오염)", "플라스틱 소스컵", "치킨무 플라스틱 용기·비닐 뚜껑", "비닐봉지", "일회용 포크·물티슈"],
      ecoTip: "치킨무나 곁들임 소스를 먹지 않는다면 제외 요청하세요. 뼈와 살코기는 일반쓰레기, 깨끗한 상자 윗부분만 종이류로 분리하면 쓰레기가 크게 줄어요.",
      portionTip: {
        1: "1인 가구라면 한 마리 대신 반 마리·순살 소량 세트나 조각 메뉴로 남김 없이 주문해 보세요.",
        mid: "2~3인은 뼈/순살 기본 1마리에 불필요한 사이드(감자튀김·치즈볼) 추가를 줄여보세요.",
        large: "여럿이 먹을 땐 미리 먹을 수 있는 마리 수를 정하고 소스 중복 주문만 줄여도 용기가 확 줄어요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M12 24C8 20 10 12 18 10C25 8 30 13 28 20C26 25 18 28 12 24Z" fill="#F28C4B" stroke="#24593C" stroke-width="2.2"/><path d="M13 25L8 31M15 27L10 33" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round"/><circle cx="10" cy="31" r="2.2" fill="#FFFDF8" stroke="#24593C" stroke-width="1.5"/></svg>`
    },
    {
      id: "pizza", name: "피자",
      waste: ["대형 종이 피자 박스", "피자 세이버(플라스틱 삼발이)", "피클·갈릭디핑·핫소스 포장재", "비닐봉지"],
      ecoTip: "집에 토바스코나 파마산 치즈가 있다면 핫소스·치즈 가루·피클을 제외 요청해 보세요. 기름이 묻은 밑판 종이는 일반쓰레기로 분리해야 해요.",
      portionTip: {
        1: "1인 식사라면 라지(L) 대신 레귤러(R) 또는 1인용 슬라이스/퍼스널 피자를 선택하세요.",
        mid: "2~3인은 R 또는 M 사이즈 1판으로 충분하며, 스파게티·사이드 추가를 줄이면 일회용 용기가 줄어요.",
        large: "4인 이상 모임에서는 조각 수에 맞춰 L 사이즈를 나눠 주문해 남는 조각이 없게 조절해 보세요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M20 7L33 31H7L20 7Z" fill="#FFD166" stroke="#24593C" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 29H33" stroke="#F28C4B" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="20" r="2.5" fill="#D96B27"/><circle cx="16" cy="25" r="2" fill="#D96B27"/><circle cx="24" cy="25" r="2" fill="#D96B27"/></svg>`
    },
    {
      id: "malatang", name: "마라탕",
      waste: ["대형 플라스틱 국물 용기(PP)", "일회용 수저·젓가락", "단무지·땅콩소스 소포장", "이중 비닐랩"],
      ecoTip: "마라탕 국물은 고춧기름 때문에 용기 착색이 쉬워요. 다회용기 배달 옵션을 가장 먼저 확인하고, 안 먹는 단무지·땅콩소스는 꼭 빼주세요.",
      portionTip: {
        1: "1인 주문 시 최소 주문금액 때문에 재료를 과하게 담기보다 다음 날 데워 먹을 1인분만 적정 무게로 담아보세요.",
        mid: "2~3인이 함께 먹는다면 한 그릇에 합쳐 주문하거나 공용 사리를 나누어 플라스틱 용기 수를 줄여보세요.",
        large: "여럿이 먹을 때는 큰 냄비 1~2개로 합포장 요청을 하면 개별 플라스틱 통 사용을 크게 아낄 수 있어요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M7 19C7 27 12 32 20 32C28 32 33 27 33 19H7Z" fill="#F28C4B" stroke="#24593C" stroke-width="2.2"/><path d="M5 19H35" stroke="#24593C" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="14" r="3" fill="#6BCB77"/><circle cx="23" cy="14" r="3" fill="#FFD166"/></svg>`
    },
    {
      id: "tteokbokki", name: "떡볶이",
      waste: ["PP 플라스틱 용기·비닐 실링", "튀김 종이봉투", "단무지·어묵 국물 소용기", "일회용 포크·젓가락"],
      ecoTip: "세트 메뉴 대신 단품을 고르면 안 먹는 사이드 용기를 줄일 수 있어요. 포크나 나무젓가락은 집 수저로 대신해 보세요.",
      portionTip: {
        1: "1인분 떡볶이에 튀김·순대 풀세트를 시키면 남기 쉬워요. 1인 세트나 단품+소량 토핑으로 조절하세요.",
        mid: "2~3인은 떡볶이 1통에 원하는 튀김만 낱개 추가해 잔반을 막아보세요.",
        large: "4인 이상이면 대용량 1통으로 합쳐 주문해 개별 플라스틱 용기와 국물 쓰레기를 줄일 수 있어요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><rect x="8" y="16" width="24" height="14" rx="5" fill="#FF8A65" stroke="#24593C" stroke-width="2.2"/><rect x="12" y="19" width="7" height="4" rx="2" fill="#FFFDF8"/><rect x="21" y="21" width="7" height="4" rx="2" fill="#FFFDF8"/></svg>`
    },
    {
      id: "korean", name: "한식 및 도시락",
      waste: ["다수의 반찬 플라스틱 통", "국물 용기", "김·간장·와사비 소포장", "일회용 수저"],
      ecoTip: "한식은 소형 반찬통이 가장 많이 발생합니다. 평소 안 먹는 밑반찬·김·국물은 요청사항에서 제외하고, 다회용기 매장을 우선 탐색해 보세요.",
      portionTip: {
        1: "1인 가구는 백반·찌개 주문 시 공깃밥 양을 반 공기로 조절하거나 집에 밥이 있다면 밥 제외 옵션을 활용하세요.",
        mid: "2~3인이 같은 메뉴를 먹는다면 개별 도시락 대신 찌개 1개+반찬 공용 구성으로 통 개수를 절반 이하로 줄일 수 있어요.",
        large: "여럿이 함께할 땐 다회용기 배달이나 대용량 전골·볶음 메뉴를 나누는 편이 훨씬 친환경적이에요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><rect x="7" y="10" width="26" height="20" rx="5" fill="#CBE7CE" stroke="#24593C" stroke-width="2.2"/><line x1="20" y1="10" x2="20" y2="30" stroke="#24593C" stroke-width="2"/><line x1="7" y1="20" x2="20" y2="20" stroke="#24593C" stroke-width="2"/></svg>`
    },
    {
      id: "chinese", name: "중식",
      waste: ["플라스틱 면·탕수육 용기", "비닐 실링 필름", "단무지·양파·춘장 3종 소포장", "일회용 나무젓가락"],
      ecoTip: "단무지·양파·춘장 중 안 먹는 항목만 빼도 소포장 쓰레기가 3개 이상 줄어요. 일부 중식당은 다회용 그릇 회수를 지원하니 확인해 보세요.",
      portionTip: {
        1: "1인 가구라면 1인 탕수육·반반 메뉴를 활용해 한 번에 다 먹을 수 있는 양만 주문하세요.",
        mid: "2~3인이 1인 1메뉴+요리를 시키면 남기기 쉬워요. 면류 수량을 인원에 맞게 딱 맞추는 것이 핵심입니다.",
        large: "4인 이상 모임에서는 요리 1~2개를 크게 시켜 덜어 먹으면 작은 일회용 소스가 중복으로 오지 않아요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M8 20C8 27 13 31 20 31C27 31 32 27 32 20H8Z" fill="#FFFDF8" stroke="#24593C" stroke-width="2.2"/><path d="M12 18C14 13 26 13 28 18" fill="#FFD166" stroke="#24593C" stroke-width="2"/><line x1="15" y1="9" x2="22" y2="17" stroke="#F28C4B" stroke-width="2.2" stroke-linecap="round"/><line x1="25" y1="9" x2="18" y2="17" stroke="#F28C4B" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      id: "burger", name: "햄버거",
      waste: ["종이 포장지·상자", "감자튀김 종이 슬리브", "일회용 음료 컵·뚜껑·빨대", "케첩 소포장"],
      ecoTip: "음료가 집에 있다면 단품만 주문해 일회용 컵·빨대를 아예 없앨 수 있어요. 케첩이 남는다면 개수를 꼭 줄여 요청하세요.",
      portionTip: {
        1: "1인 주문 시 버거 단품+필요한 사이드만 골라 감자튀김이 눅눅해져 버려지는 일을 예방하세요.",
        mid: "2~3인 주문에는 음료를 큰 PET병 1개나 집 음료로 대체하고 세트 개수를 조절해 보세요.",
        large: "4인 이상은 박스형 팩 메뉴를 선택하면 개별 종이 봉투와 포장 부피를 줄일 수 있어요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M8 18C8 12 13 9 20 9C27 9 32 12 32 18H8Z" fill="#F28C4B" stroke="#24593C" stroke-width="2.2"/><rect x="7" y="19" width="26" height="4" rx="2" fill="#6BCB77" stroke="#24593C" stroke-width="1.8"/><rect x="8" y="24" width="24" height="6" rx="3" fill="#E3976B" stroke="#24593C" stroke-width="2.2"/></svg>`
    },
    {
      id: "cafe", name: "카페 및 디저트",
      waste: ["일회용 플라스틱·종이 컵", "플라스틱 빨대·컵홀더", "케이크 플라스틱 받침·포크", "음료 캐리어"],
      ecoTip: "근거리 카페는 방문 포장 시 개인 텀블러 할인 혜택을 제공하는 곳이 많아요. 배달 시에는 ‘빨대·컵홀더·포크 제외’를 꼭 체크하세요.",
      portionTip: {
        1: "1잔 배달 최소 금액을 채우려고 디저트를 억지로 추가하기보다, 마실 만큼만 포장(픽업)하는 편이 좋아요.",
        mid: "2~3잔 주문 시 비닐봉투 대신 종이 캐리어 1개만 요청해 불필요한 완충재를 줄이세요.",
        large: "4잔 이상 모임에는 개별 음료 여러 잔보다 보틀(대용량) 음료+집 컵 활용을 추천해요."
      },
      icon: `<svg viewBox="0 0 40 40" width="32" height="32" fill="none"><path d="M12 14H28L26 32H14L12 14Z" fill="#CBE7CE" stroke="#24593C" stroke-width="2.2"/><path d="M10 14H30" stroke="#24593C" stroke-width="2.4" stroke-linecap="round"/><path d="M23 7L20 14" stroke="#F28C4B" stroke-width="2.4" stroke-linecap="round"/></svg>`
    }
  ];
  const FOOD_MAP = Object.fromEntries(FOOD_CATEGORIES.map((f) => [f.id, f]));

  const WASTE_TYPES = [
    { id: "plastic_container", name: "플라스틱 배달 용기", suggestedMat: "pp", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><rect x="6" y="10" width="24" height="16" rx="4" fill="#E3F4E6" stroke="#24593C" stroke-width="2.2"/><path d="M6 14H30" stroke="#24593C" stroke-width="2"/></svg>` },
    { id: "paper_box", name: "종이 상자", suggestedMat: "paper", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><rect x="6" y="9" width="24" height="18" rx="3" fill="#F4EFE2" stroke="#24593C" stroke-width="2.2"/><path d="M13 15H23" stroke="#D96B27" stroke-width="2.2" stroke-linecap="round"/></svg>` },
    { id: "plastic_bag", name: "비닐봉지", suggestedMat: "vinyl", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><path d="M11 12H25L27 29H9L11 12Z" fill="#FFFDF8" stroke="#24593C" stroke-width="2.2"/><path d="M14 12V9C14 7.5 15.5 6.5 18 6.5C20.5 6.5 22 7.5 22 9V12" stroke="#24593C" stroke-width="2"/></svg>` },
    { id: "cutlery", name: "일회용 수저", suggestedMat: "ps", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><path d="M12 7V29M24 7C26.5 7 28 9.5 28 12.5C28 15 26 17 24 17V29" stroke="#24593C" stroke-width="2.2" stroke-linecap="round"/></svg>` },
    { id: "disposable_cup", name: "일회용 컵", suggestedMat: "pet", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><path d="M10 10H26L24 29H12L10 10Z" fill="#DFF3FF" stroke="#24593C" stroke-width="2.2"/><path d="M8 10H28" stroke="#24593C" stroke-width="2.4" stroke-linecap="round"/></svg>` },
    { id: "sauce_pack", name: "소스 용기 · 포장재", suggestedMat: "composite", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><rect x="9" y="8" width="18" height="20" rx="3" fill="#FFE7D4" stroke="#24593C" stroke-width="2.2"/><circle cx="18" cy="18" r="4" fill="#F28C4B"/></svg>` },
    { id: "aluminum", name: "알루미늄 용기", suggestedMat: "metal", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><path d="M7 13H29L26 26H10L7 13Z" fill="#E6EAEF" stroke="#24593C" stroke-width="2.2"/><path d="M11 18H25" stroke="#7B8C81" stroke-width="2" stroke-linecap="round"/></svg>` },
    { id: "food_waste", name: "음식물 쓰레기", suggestedMat: "organic", icon: `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><circle cx="18" cy="19" r="10" fill="#FFF3D6" stroke="#24593C" stroke-width="2.2"/><path d="M13 18Q18 14 23 18" stroke="#D96B27" stroke-width="2.2" stroke-linecap="round"/></svg>` }
  ];

  const MATERIAL_TYPES = [
    { id: "pp", name: "PP (폴리프로필렌/도시락 용기)" },
    { id: "pet", name: "PET (투명 페트·음료 컵)" },
    { id: "ps", name: "PS / 스티로폼 / 경질 플라스틱" },
    { id: "paper", name: "종이류 (일반/코팅 종이)" },
    { id: "vinyl", name: "비닐류 (필름/봉투)" },
    { id: "metal", name: "알루미늄 / 캔·금속" },
    { id: "composite", name: "복합재질 (소형 소스팩 등)" },
    { id: "organic", name: "음식물 (유기물)" }
  ];

  const POLLUTION_LEVELS = [
    { id: "clean", title: "깨끗함", desc: "음식물·기름 얼룩이나 이물질이 거의 없어요." },
    { id: "light", title: "양념·기름 약간 묻음", desc: "물로 헹구거나 주방세제로 닦아낼 수 있어요." },
    { id: "heavy", title: "심한 오염·제거 어려움", desc: "기름·고춧가루가 배어 씻어도 지워지지 않아요." }
  ];

  /* ========================================================================
     4. 상태 관리 & 결정론적 재계산 (localStorage)
     ======================================================================== */
  function createDefaultState() {
    return {
      logs: [],
      plantedQueue: ["sunflower"],
      unlockedDates: {},
      diagnosis: null,
      lastActiveDate: getKstDateKey()
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        plantedQueue: Array.isArray(parsed.plantedQueue) && parsed.plantedQueue.length ? parsed.plantedQueue : ["sunflower"],
        unlockedDates: parsed.unlockedDates && typeof parsed.unlockedDates === "object" ? parsed.unlockedDates : {},
        diagnosis: parsed.diagnosis || null,
        lastActiveDate: parsed.lastActiveDate || getKstDateKey()
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("localStorage 저장 중 오류:", e);
    }
  }

  function computeStreaks(uniqueDatesSet, todayKey) {
    if (uniqueDatesSet.size === 0) return { currentStreak: 0, longestStreak: 0 };
    const sorted = Array.from(uniqueDatesSet).sort();
    let longest = 1;
    let run = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (shiftDateKey(sorted[i - 1], 1) === sorted[i]) {
        run += 1;
        if (run > longest) longest = run;
      } else {
        run = 1;
      }
    }

    let current = 0;
    let cursor = uniqueDatesSet.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
    if (uniqueDatesSet.has(cursor)) {
      while (uniqueDatesSet.has(cursor)) {
        current += 1;
        cursor = shiftDateKey(cursor, -1);
      }
    }
    return { currentStreak: current, longestStreak: longest };
  }

  function computeDerived(suppressBanner = false) {
    const todayKey = getKstDateKey();
    const totalXP = state.logs.reduce((sum, l) => sum + (Number(l.xp) || 0), 0);
    const completedCount = Math.floor(totalXP / 100);
    const currentPlantXP = totalXP % 100;

    // 완료된 식물 수보다 queue가 짧을 경우 기본 종 보정 (안전장치)
    while (state.plantedQueue.length < completedCount) {
      const nextIdx = state.plantedQueue.length % PLANT_SPECIES.length;
      state.plantedQueue.push(PLANT_SPECIES[nextIdx].id);
    }

    const awaitingSeedSelection = state.plantedQueue.length <= completedCount;
    const activeSpeciesId = awaitingSeedSelection
      ? state.plantedQueue[completedCount - 1] || "sunflower"
      : state.plantedQueue[completedCount];

    // 각 완료 식물이 달성된 날짜 추정 (누적 100 XP 돌파 시점)
    const sortedLogs = [...state.logs].sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date.localeCompare(b.date)));
    const completionDates = [];
    let acc = 0;
    sortedLogs.forEach((log) => {
      const prevMilestone = Math.floor(acc / 100);
      acc += log.xp;
      const nextMilestone = Math.floor(acc / 100);
      for (let m = prevMilestone + 1; m <= nextMilestone; m++) {
        completionDates.push(log.date);
      }
    });

    const completedPlants = state.plantedQueue.slice(0, completedCount).map((spId, idx) => ({
      order: idx + 1,
      speciesId: spId,
      completedDate: completionDates[idx] || todayKey
    }));

    const todayLogs = state.logs.filter((l) => l.date === todayKey);
    const uniqueDates = new Set(state.logs.map((l) => l.date));
    const { currentStreak, longestStreak } = computeStreaks(uniqueDates, todayKey);

    const stats = {
      todayKey,
      todayMissions: todayLogs.length,
      totalMissions: state.logs.length,
      totalXP,
      disposableCount: state.logs.filter((l) => l.missionId === "no_cutlery" || l.missionId === "no_sauce").length,
      recycleCount: state.logs.filter((l) => l.missionId === "proper_recycle").length,
      reusableCount: state.logs.filter((l) => l.missionId === "reusable_container").length,
      completedPlants: completedCount,
      currentStreak,
      longestStreak
    };

    // 도전과제 일관 평가
    const newlyUnlocked = [];
    const nextUnlockedDates = {};
    ACHIEVEMENTS.forEach((ach) => {
      const val = stats[ach.metric] || 0;
      if (val >= ach.target) {
        const existing = state.unlockedDates[ach.id];
        if (!existing) newlyUnlocked.push(ach);
        nextUnlockedDates[ach.id] = existing || todayKey;
      }
    });
    state.unlockedDates = nextUnlockedDates;
    saveState();

    if (!suppressBanner && newlyUnlocked.length > 0) {
      showAchievementBanner(newlyUnlocked[0]);
    }

    return {
      todayKey,
      totalXP,
      completedCount,
      currentPlantXP,
      awaitingSeedSelection,
      activeSpeciesId,
      completedPlants,
      todayLogs,
      stats
    };
  }

  /* ========================================================================
     5. 화면 이동 & 공통 UI 피드백
     ======================================================================== */
  let currentPage = "home";
  let uiChartMode = "weekly";
  let uiCalYear, uiCalMonth, uiSelectedDate;

  function initCalendarCursor() {
    const todayKey = getKstDateKey();
    const [y, m] = todayKey.split("-").map(Number);
    uiCalYear = y;
    uiCalMonth = m;
    uiSelectedDate = todayKey;
  }
  initCalendarCursor();

  function navigateTo(pageId) {
    currentPage = pageId;
    document.querySelectorAll(".page-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `page-${pageId}`);
    });
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      if (btn.classList.contains("nav-btn") || btn.classList.contains("m-nav-btn")) {
        btn.classList.toggle("active", btn.dataset.nav === pageId);
      }
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    renderAll();
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  let achTimer = null;
  function showAchievementBanner(ach) {
    const banner = document.getElementById("achievementBanner");
    document.getElementById("achievementBannerIcon").innerHTML = renderAchievementIcon(ach.color);
    document.getElementById("achievementBannerTitle").textContent = ach.title;
    document.getElementById("achievementBannerDesc").textContent = ach.desc;
    banner.classList.remove("hidden");
    clearTimeout(achTimer);
    achTimer = setTimeout(() => banner.classList.add("hidden"), 4200);
  }

  function renderAchievementIcon(color) {
    return `<svg viewBox="0 0 36 36" width="28" height="28" fill="none"><circle cx="18" cy="15" r="9" fill="${color}" stroke="#24593C" stroke-width="2"/><path d="M14 23L12 31L18 28L24 31L22 23" fill="#FFD166" stroke="#24593C" stroke-width="2" stroke-linejoin="round"/><path d="M18 11L19.4 13.8L22.5 14.2L20.2 16.4L20.8 19.5L18 18L15.2 19.5L15.8 16.4L13.5 14.2L16.6 13.8Z" fill="#FFFDF8"/></svg>`;
  }

  /* ========================================================================
     6. 미션 완료 / 수정 / 취소 및 식물 성장 이펙트
     ======================================================================== */
  function playGardenEffects(isLevelUp, levelUpLabel) {
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      if (isLevelUp) {
        const ov = document.getElementById("levelUpOverlay");
        document.getElementById("levelUpMessage").textContent = levelUpLabel;
        ov.classList.remove("hidden");
        setTimeout(() => ov.classList.add("hidden"), 2400);
      }
      return;
    }

    const layers = [document.getElementById("gardenEffectsLayer"), document.getElementById("homePlantEffects")].filter(Boolean);
    layers.forEach((layer) => {
      layer.innerHTML = "";
      for (let i = 0; i < 6; i++) {
        const drop = document.createElement("div");
        drop.className = "water-drop";
        drop.style.left = `${34 + i * 6 + Math.random() * 5}%`;
        drop.style.top = `${12 + (i % 2) * 10}px`;
        drop.style.animationDelay = `${i * 0.08}s`;
        layer.appendChild(drop);
      }
      for (let i = 0; i < 7; i++) {
        const sp = document.createElement("div");
        sp.className = "sparkle-particle";
        sp.style.left = `${22 + Math.random() * 56}%`;
        sp.style.top = `${25 + Math.random() * 50}%`;
        sp.style.animationDelay = `${0.15 + i * 0.07}s`;
        layer.appendChild(sp);
      }
      if (isLevelUp) {
        const colors = ["#FFD166", "#F28C4B", "#6BCB77", "#FFB7C5", "#74C7FF"];
        for (let i = 0; i < 20; i++) {
          const c = document.createElement("div");
          c.className = "confetti-piece";
          c.style.left = `${8 + Math.random() * 84}%`;
          c.style.background = colors[i % colors.length];
          c.style.animationDelay = `${Math.random() * 0.35}s`;
          layer.appendChild(c);
        }
      }
      setTimeout(() => { layer.innerHTML = ""; }, 2000);
    });

    if (isLevelUp) {
      const ov = document.getElementById("levelUpOverlay");
      document.getElementById("levelUpMessage").textContent = levelUpLabel;
      ov.classList.remove("hidden");
      setTimeout(() => ov.classList.add("hidden"), 2800);
    }
  }

  function completeMission(missionId, dateKey = getKstDateKey()) {
    const mission = MISSION_MAP[missionId];
    if (!mission) return;

    const duplicate = state.logs.some((l) => l.date === dateKey && l.missionId === missionId);
    if (duplicate) {
      showToast("이 날짜에는 이미 완료한 미션이에요! (하루 1회 지급)");
      return;
    }

    const prevDerived = computeDerived(true);
    const prevLevel = getStageInfo(prevDerived.currentPlantXP).level;
    const prevCompleted = prevDerived.completedCount;

    state.logs.push({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: dateKey,
      missionId,
      xp: mission.xp,
      createdAt: Date.now()
    });
    saveState();

    const nextDerived = computeDerived(false);
    const nextLevel = getStageInfo(nextDerived.currentPlantXP).level;
    const harvested = nextDerived.completedCount > prevCompleted;
    const leveledUp = harvested || nextLevel > prevLevel;

    renderAll(true);

    if (harvested) {
      const harvestedSpeciesId = state.plantedQueue[prevCompleted] || "sunflower";
      const carryover = nextDerived.currentPlantXP;
      playGardenEffects(true, `${SPECIES_MAP[harvestedSpeciesId].name} 개화 완료! 정원에 심었어요!`);
      openSeedModal({
        harvestedSpeciesId,
        carryoverXp: carryover,
        reason: "harvest"
      });
    } else if (leveledUp) {
      const st = getStageInfo(nextDerived.currentPlantXP);
      playGardenEffects(true, `Level ${st.level} · ${st.name}으로 성장했어요!`);
      showToast(`${mission.title} 완료! (+${mission.xp} XP · ${st.name} 달성)`);
    } else {
      playGardenEffects(false, "");
      showToast(`${mission.title} 완료! (+${mission.xp} XP)`);
    }
  }

  function deleteLogById(logId) {
    const idx = state.logs.findIndex((l) => l.id === logId);
    if (idx === -1) return;
    state.logs.splice(idx, 1);
    saveState();
    computeDerived(true);
    renderAll();
    showToast("실천 기록을 취소하고 경험치·식물 상태를 갱신했어요.");
  }

  function updateLogMission(logId, newMissionId) {
    const log = state.logs.find((l) => l.id === logId);
    const mission = MISSION_MAP[newMissionId];
    if (!log || !mission) return;
    const dup = state.logs.some((l) => l.id !== logId && l.date === log.date && l.missionId === newMissionId);
    if (dup) {
      showToast("같은 날짜에 이미 등록된 미션으로는 변경할 수 없어요.");
      renderRecordsPage();
      return;
    }
    log.missionId = newMissionId;
    log.xp = mission.xp;
    saveState();
    computeDerived(false);
    renderAll();
    showToast("실천 기록을 수정하고 경험치·정원을 반영했어요.");
  }

  /* ========================================================================
     7. 씨앗 선택 & 정원 상세 모달
     ======================================================================== */
  function openSeedModal({ harvestedSpeciesId = null, carryoverXp = 0, reason = "browse" } = {}) {
    const derived = computeDerived(true);
    const modal = document.getElementById("seedModal");
    const badge = document.getElementById("seedModalBadge");
    const title = document.getElementById("seedModalTitle");
    const desc = document.getElementById("seedModalDesc");
    const preview = document.getElementById("seedModalHarvestPreview");
    const grid = document.getElementById("seedSelectionGrid");

    if (reason === "harvest" && harvestedSpeciesId) {
      const sp = SPECIES_MAP[harvestedSpeciesId];
      badge.textContent = "축하해요! 최종 성장 및 개화";
      title.textContent = `${sp.name}가 활짝 피어 정원에 저장되었어요!`;
      desc.textContent = carryoverXp > 0
        ? `100 XP를 초과한 ${carryoverXp} XP는 새로 선택할 식물의 성장에 바로 이어집니다!`
        : "다음으로 정원에 피워낼 새로운 씨앗을 골라주세요.";
      preview.classList.remove("hidden");
      preview.innerHTML = `
        <div style="width:96px;height:100px;flex-shrink:0;">${renderPlantSvg(harvestedSpeciesId, 5, { inPot: true, animate: true })}</div>
        <div>
          <strong style="color:var(--green-deep);font-size:1.04rem;display:block;">정원 ${derived.completedCount}번째 식물 등록 완료!</strong>
          <span style="font-size:0.86rem;color:var(--text-secondary);">나만의 정원에서 바람에 흔들리는 ${sp.name}을 언제든 감상할 수 있어요.</span>
        </div>
      `;
    } else {
      badge.textContent = derived.awaitingSeedSelection ? "새 씨앗 선택" : "식물 도감 · 씨앗 변경";
      title.textContent = derived.awaitingSeedSelection
        ? `새 씨앗을 선택해 주세요! (이월 경험치 ${derived.currentPlantXP} XP)`
        : "키우고 싶은 식물을 선택할 수 있어요";
      desc.textContent = derived.awaitingSeedSelection
        ? "선택한 씨앗에 이월 경험치가 즉시 반영됩니다."
        : "현재 성장 중인 식물의 종류를 바꾸면 지금의 경험치는 그대로 유지됩니다.";
      preview.classList.add("hidden");
      preview.innerHTML = "";
    }

    grid.innerHTML = PLANT_SPECIES.map((sp) => {
      const isCurrent = !derived.awaitingSeedSelection && derived.activeSpeciesId === sp.id;
      return `
        <button type="button" class="seed-pick-btn ${isCurrent ? "current-seed" : ""}" data-pick-species="${sp.id}">
          <div style="width:78px;height:84px;">${renderPlantSvg(sp.id, 5, { inPot: false, animate: false })}</div>
          <strong>${sp.name}</strong>
          <span>${isCurrent ? "현재 키우는 중" : sp.tagline}</span>
        </button>
      `;
    }).join("");

    grid.querySelectorAll("[data-pick-species]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pickedId = btn.dataset.pickSpecies;
        const d = computeDerived(true);
        if (d.awaitingSeedSelection) {
          state.plantedQueue.push(pickedId);
        } else {
          state.plantedQueue[d.completedCount] = pickedId;
        }
        saveState();
        modal.classList.add("hidden");
        renderAll(true);
        showToast(`${SPECIES_MAP[pickedId].name} 씨앗을 심었어요!`);
      });
    });

    modal.classList.remove("hidden");
  }

  function openPlantDetailModal(plantedItem) {
    const sp = SPECIES_MAP[plantedItem.speciesId];
    const body = document.getElementById("plantDetailBody");
    body.innerHTML = `
      ${renderPlantSvg(sp.id, 5, { inPot: true, animate: true })}
      <span class="eco-pill eco-pill-green">${plantedItem.order}번째 정원 식구</span>
      <h2 id="plantDetailTitle" style="margin:10px 0 4px;color:var(--green-deep);">${sp.name}</h2>
      <p style="margin:0 0 12px;color:var(--text-secondary);font-size:0.9rem;">${sp.tagline}</p>
      <div style="background:var(--bg-ivory);border:1px solid var(--border-soft);border-radius:14px;padding:12px;font-size:0.86rem;color:var(--text-secondary);">
        완성 날짜: <strong style="color:var(--green-deep);">${formatKoreanDate(plantedItem.completedDate)}</strong> · 누적 100 XP 달성
      </div>
    `;
    document.getElementById("plantDetailModal").classList.remove("hidden");
  }

  /* ========================================================================
     8. 홈 & 정원 렌더링
     ======================================================================== */
  function renderHomeAndGarden(animatePlant = false) {
    const derived = computeDerived(true);
    const { stats, activeSpeciesId, currentPlantXP, awaitingSeedSelection, completedPlants, todayLogs, todayKey } = derived;
    const species = SPECIES_MAP[activeSpeciesId] || PLANT_SPECIES[0];
    const stage = getStageInfo(currentPlantXP);

    // 헤더 상태 배지
    document.getElementById("headerPlantLabel").textContent = awaitingSeedSelection
      ? "새 씨앗 대기"
      : `${species.name} · Lv.${stage.level} ${stage.name}`;
    document.getElementById("headerXpLabel").textContent = `${currentPlantXP} / 100 XP`;

    // 홈 Hero 통계 & 식물 프리뷰
    document.getElementById("homeTotalMissions").textContent = `${stats.totalMissions}회`;
    document.getElementById("homeGrownPlants").textContent = `${stats.completedPlants}그루`;
    document.getElementById("homeTodayMissions").textContent = `${stats.todayMissions} / ${MISSIONS.length}`;
    document.getElementById("homeKstDateBadge").textContent = `한국 시간 ${todayKey} 기준`;

    document.getElementById("homePlantTitle").textContent = awaitingSeedSelection
      ? "새 식물을 심을 준비가 되었어요!"
      : `${species.name} 키우는 중`;
    document.getElementById("homePlantLevelBadge").textContent = `Level ${stage.level} · ${stage.name}`;
    document.getElementById("homePlantSvgHost").innerHTML = renderPlantSvg(species.id, stage.level, { inPot: true, animate: animatePlant });
    document.getElementById("homeStageDesc").textContent = stage.desc;
    document.getElementById("homeXpProgressText").textContent = `${currentPlantXP} / 100 XP`;
    document.getElementById("homeXpFill").style.width = `${Math.min(100, currentPlantXP)}%`;
    document.getElementById("homeXpTrack").setAttribute("aria-valuenow", String(currentPlantXP));

    const nextRemain = Math.max(0, stage.nextXp - currentPlantXP);
    const nextStageName = stage.level < 5 ? GROWTH_STAGES[stage.level].name : "정원 저장";
    document.getElementById("homeNextLevelHint").textContent = awaitingSeedSelection
      ? `초과 경험치 ${currentPlantXP} XP 이월 대기 중! 정원에서 새 씨앗을 골라주세요.`
      : `다음 단계(${nextStageName})까지 ${nextRemain} XP 남았어요!`;

    // 홈 오늘의 미션
    const doneSet = new Set(todayLogs.map((l) => l.missionId));
    document.getElementById("homeMissionsGrid").innerHTML = MISSIONS.map((m) => {
      const isDone = doneSet.has(m.id);
      return `
        <div class="quick-mission-card ${isDone ? "done" : ""}">
          <div>
            <div class="qm-top">
              <span class="qm-icon" aria-hidden="true">${m.icon}</span>
              <span class="xp-tag">+${m.xp} XP</span>
            </div>
            <h3 class="qm-title" style="margin-top:10px;">${m.title}</h3>
            <p class="qm-desc">${m.desc}</p>
          </div>
          <button type="button" class="btn btn-small ${isDone ? "btn-secondary" : "btn-primary"} btn-full" data-complete-mission="${m.id}" ${isDone ? "disabled" : ""}>
            ${isDone ? "오늘 완료함 (중복 지급 방지)" : "실천 완료 (+XP)"}
          </button>
        </div>
      `;
    }).join("");

    // 정원 페이지 상단 & 파노라마
    document.getElementById("gardenCountBadge").textContent = `수집한 식물 ${stats.completedPlants}그루`;
    document.getElementById("gardenTotalPracticeBadge").textContent = `누적 실천 ${stats.totalMissions}회`;
    document.getElementById("gardenKstBadge").textContent = `한국 시간 ${todayKey} · 00:00 초기화`;
    document.getElementById("gardenTodayCount").textContent = `${stats.todayMissions} / ${MISSIONS.length} 완료`;

    const sceneSub = document.getElementById("gardenSceneSubtitle");
    const plantedRow = document.getElementById("gardenPlantedRow");
    if (completedPlants.length === 0) {
      sceneSub.textContent = "첫 번째 식물을 100 XP까지 키워 정원에 심어보세요! 식물이 모일수록 정원이 풍성해져요.";
      plantedRow.innerHTML = `<div class="garden-empty-hint">아직 정원에 심어진 식물이 없어요. 아래 미션을 실천해 첫 식물을 100 XP까지 키워 보세요!</div>`;
    } else {
      sceneSub.textContent = `지금까지 ${completedPlants.length}그루의 식물을 키워 정원에 심었어요! 식물을 클릭하면 상세 정보를 볼 수 있어요.`;
      plantedRow.innerHTML = completedPlants.map((p, i) => {
        const sp = SPECIES_MAP[p.speciesId];
        return `
          <button type="button" class="garden-planted-item" data-garden-idx="${i}" aria-label="${p.order}번째 ${sp.name} 상세 보기">
            ${renderPlantSvg(p.speciesId, 5, { inPot: false, animate: false })}
            <span class="garden-plant-tag">#${p.order} ${sp.name}</span>
          </button>
        `;
      }).join("");
      plantedRow.querySelectorAll("[data-garden-idx]").forEach((btn) => {
        btn.addEventListener("click", () => openPlantDetailModal(completedPlants[Number(btn.dataset.gardenIdx)]));
      });
    }

    // 정원 스튜디오
    const banner = document.getElementById("awaitingSeedBanner");
    if (awaitingSeedSelection) {
      banner.classList.remove("hidden");
      document.getElementById("awaitingSeedText").textContent = `초과 이월 경험치 ${currentPlantXP} XP가 새 씨앗에 바로 적용돼요!`;
    } else {
      banner.classList.add("hidden");
    }

    document.getElementById("studioPlantName").textContent = awaitingSeedSelection
      ? "새 씨앗을 골라주세요"
      : species.name;
    document.getElementById("studioLevelBadge").textContent = `Level ${stage.level} · ${stage.name}`;
    document.getElementById("gardenPlantSvgHost").innerHTML = renderPlantSvg(species.id, stage.level, { inPot: true, animate: animatePlant });
    document.getElementById("studioStageMeaning").textContent = stage.desc;
    document.getElementById("studioXpText").textContent = `${currentPlantXP} / 100 XP`;
    document.getElementById("studioXpFill").style.width = `${Math.min(100, currentPlantXP)}%`;
    document.getElementById("studioXpTrack").setAttribute("aria-valuenow", String(currentPlantXP));
    document.getElementById("studioNextHint").textContent = `다음 단계(${nextStageName})까지 ${nextRemain} XP`;
    document.getElementById("studioTotalXpText").textContent = `총 누적 경험치: ${stats.totalXP} XP`;

    document.querySelectorAll("#stageStepsBar .stage-step").forEach((el) => {
      const lv = Number(el.dataset.lv);
      el.classList.toggle("reached", stage.level > lv);
      el.classList.toggle("current", stage.level === lv);
    });

    // 정원 오늘의 미션 체크리스트
    document.getElementById("gardenMissionsList").innerHTML = MISSIONS.map((m) => {
      const log = todayLogs.find((l) => l.missionId === m.id);
      const isDone = Boolean(log);
      return `
        <div class="garden-mission-row ${isDone ? "completed" : ""}">
          <div class="gm-left">
            <span class="gm-icon" aria-hidden="true">${m.icon}</span>
            <div class="gm-info">
              <h3>${m.title} <span class="xp-tag" style="margin-left:4px;">+${m.xp} XP</span></h3>
              <p>${m.desc}</p>
            </div>
          </div>
          <div class="gm-actions">
            ${isDone
              ? `<span class="eco-pill eco-pill-green">오늘 완료</span>
                 <button type="button" class="btn btn-small btn-ghost" data-undo-log="${log.id}">취소</button>`
              : `<button type="button" class="btn btn-small btn-primary" data-complete-mission="${m.id}">완료하기</button>`
            }
          </div>
        </div>
      `;
    }).join("");

    // 8종 식물 도감
    const collectedCounts = {};
    completedPlants.forEach((p) => { collectedCounts[p.speciesId] = (collectedCounts[p.speciesId] || 0) + 1; });
    document.getElementById("speciesCollectionGrid").innerHTML = PLANT_SPECIES.map((sp) => {
      const count = collectedCounts[sp.id] || 0;
      const isGrowing = !awaitingSeedSelection && activeSpeciesId === sp.id;
      return `
        <div class="species-card ${count > 0 ? "collected" : ""} ${isGrowing ? "active-growing" : ""}">
          <div class="species-preview-svg">${renderPlantSvg(sp.id, 5, { inPot: true, animate: false })}</div>
          <h3>${sp.name}</h3>
          <p>${sp.tagline}</p>
          <span class="eco-pill ${count > 0 ? "eco-pill-green" : isGrowing ? "eco-pill-orange" : ""}" style="background:${count === 0 && !isGrowing ? "var(--bg-beige)" : ""};color:${count === 0 && !isGrowing ? "var(--text-muted)" : ""};">
            ${count > 0 ? `${count}그루 수집 완료` : isGrowing ? "현재 키우는 중" : "아직 미수집"}
          </span>
        </div>
      `;
    }).join("");

    // 정원 내 도전과제
    const unlockedCount = Object.keys(state.unlockedDates).length;
    document.getElementById("gardenAchSummary").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} 달성 완료`;
    document.getElementById("gardenAchievementsGrid").innerHTML = renderAchievementsCardsHtml(stats);

    // 미션 버튼 이벤트 바인딩 (홈 · 정원 영역 한정)
    document.querySelectorAll("#homeMissionsGrid [data-complete-mission], #gardenMissionsList [data-complete-mission]").forEach((btn) => {
      btn.addEventListener("click", () => completeMission(btn.dataset.completeMission));
    });
    document.querySelectorAll("#gardenMissionsList [data-undo-log]").forEach((btn) => {
      btn.addEventListener("click", () => deleteLogById(btn.dataset.undoLog));
    });
  }

  function renderAchievementsCardsHtml(stats) {
    return ACHIEVEMENTS.map((ach) => {
      const val = stats[ach.metric] || 0;
      const unlockedDate = state.unlockedDates[ach.id];
      const unlocked = Boolean(unlockedDate);
      const pct = Math.min(100, Math.round((val / ach.target) * 100));
      return `
        <div class="achievement-card ${unlocked ? "unlocked" : "locked"}">
          <div class="ach-top">
            <div class="ach-icon-wrap">${renderAchievementIcon(ach.color)}</div>
            <span class="ach-status-pill">${unlocked ? `달성 (${unlockedDate})` : "도전 중"}</span>
          </div>
          <h3>${ach.title}</h3>
          <p>${ach.desc}</p>
          <div class="ach-progress-track"><div class="ach-progress-fill" style="width:${pct}%"></div></div>
          <span class="ach-progress-text">${Math.min(val, ach.target)} / ${ach.target}</span>
        </div>
      `;
    }).join("");
  }

  /* ========================================================================
     9. 배달 습관 진단 (7문항 + 검증 + 맞춤 결과)
     ======================================================================== */
  let surveyStep = 0;
  let surveyAnswers = Array(SURVEY_QUESTIONS.length).fill(null);

  function renderDiagnosisPage() {
    const surveyCard = document.getElementById("diagnosisSurveyCard");
    const resultCard = document.getElementById("diagnosisResultCard");
    if (state.diagnosis) {
      surveyCard.classList.add("hidden");
      resultCard.classList.remove("hidden");
      renderDiagnosisResult(state.diagnosis);
      return;
    }

    surveyCard.classList.remove("hidden");
    resultCard.classList.add("hidden");

    const q = SURVEY_QUESTIONS[surveyStep];
    const pct = Math.round(((surveyStep + 1) / SURVEY_QUESTIONS.length) * 100);
    document.getElementById("surveyStepText").textContent = `질문 ${surveyStep + 1} / ${SURVEY_QUESTIONS.length}`;
    document.getElementById("surveyProgressPct").textContent = `${pct}%`;
    document.getElementById("surveyProgressBar").style.width = `${pct}%`;

    const dotsHost = document.getElementById("surveyStepDots");
    dotsHost.innerHTML = SURVEY_QUESTIONS.map((_, idx) => {
      const cls = idx === surveyStep ? "current" : surveyAnswers[idx] !== null ? "answered" : "";
      return `<button type="button" class="step-dot-btn ${cls}" data-jump-step="${idx}">${idx + 1}번</button>`;
    }).join("");
    dotsHost.querySelectorAll("[data-jump-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        surveyStep = Number(btn.dataset.jumpStep);
        document.getElementById("diagnosisValidationAlert").classList.add("hidden");
        renderDiagnosisPage();
      });
    });

    const host = document.getElementById("surveyQuestionHost");
    host.innerHTML = `
      <h2 class="survey-q-title">${q.title}</h2>
      <div class="survey-options">
        ${q.options.map((opt, idx) => `
          <button type="button" class="survey-option-btn ${surveyAnswers[surveyStep] === idx ? "selected" : ""}" data-opt-idx="${idx}">
            <span>${opt.label}</span>
            <span class="survey-option-radio" aria-hidden="true"></span>
          </button>
        `).join("")}
      </div>
    `;

    host.querySelectorAll("[data-opt-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        surveyAnswers[surveyStep] = Number(btn.dataset.optIdx);
        document.getElementById("diagnosisValidationAlert").classList.add("hidden");
        renderDiagnosisPage();
      });
    });

    document.getElementById("btnSurveyPrev").disabled = surveyStep === 0;
    document.getElementById("btnSurveyNext").textContent =
      surveyStep === SURVEY_QUESTIONS.length - 1 ? "진단 결과 보기" : "다음 질문";
  }

  function evaluateDiagnosis() {
    const missingNums = [];
    surveyAnswers.forEach((ans, idx) => {
      if (ans === null) missingNums.push(`${idx + 1}번 문항`);
    });

    if (missingNums.length > 0) {
      const alertBox = document.getElementById("diagnosisValidationAlert");
      alertBox.classList.remove("hidden");
      alertBox.innerHTML = `<div><strong>아직 선택하지 않은 질문이 있어요!</strong><ul><li>미선택 항목: ${missingNums.join(", ")} (상단 번호 버튼을 눌러 선택해 주세요.)</li></ul></div>`;
      return;
    }

    let rawScore = 0;
    const weakItems = [];
    const missionScores = {};
    MISSIONS.forEach((m) => { missionScores[m.id] = 0; });

    SURVEY_QUESTIONS.forEach((q, idx) => {
      const opt = q.options[surveyAnswers[idx]];
      const maxOptScore = Math.max(...q.options.map((o) => o.score));
      rawScore += opt.score;
      const deficit = maxOptScore - opt.score;
      if (opt.weak) weakItems.push({ deficit, text: opt.weak, missionId: q.missionHint });
      missionScores[q.missionHint] = (missionScores[q.missionHint] || 0) + deficit;
    });

    // 최대 합계 = 15*6 + 10 = 100점
    const score = Math.min(100, Math.max(0, rawScore));

    let typeInfo;
    if (score >= 82) {
      typeInfo = {
        title: "초록별 에코 배달 마스터",
        summary: "이미 일회용품을 줄이고 올바르게 분리배출하는 습관이 탄탄하게 자리 잡았어요!",
        badgeColor: "#499F68",
        tips: [
          "다회용기 배달 가능 매장을 즐겨찾기해 친환경 소비를 더 넓혀 보세요.",
          "배달 대신 직접 조리하는 날을 주 1~2회 더 늘려 정원을 풍성하게 가꿔보세요.",
          "주변 친구·자취생에게 ‘초록 주문서’ 요청 팁을 공유해 보세요."
        ]
      };
    } else if (score >= 60) {
      typeInfo = {
        title: "성장하는 새싹 다이어터",
        summary: "친환경 배달에 관심이 많고 실천도 하지만, 가끔 놓치는 부분만 다듬으면 훨씬 가벼워져요!",
        badgeColor: "#6BCB77",
        tips: [
          "배달 앱 기본 설정에서 ‘일회용 수저·포크 안 받기’를 항상 고정해 두세요.",
          "초록 주문서를 활용해 안 먹는 소스·밑반찬 제외 문구를 미리 저장해 두세요.",
          "양념 묻은 용기는 물로 1차 헹군 뒤 분리배출하는 루틴을 만들어 보세요."
        ]
      };
    } else if (score >= 38) {
      typeInfo = {
        title: "무심코 일회용 수집가형",
        summary: "바쁜 일상 속에서 편의성 위주로 주문하다 보니 일회용품과 소포장 쓰레기가 쌓이고 있어요.",
        badgeColor: "#F28C4B",
        tips: [
          "오늘부터 ‘일회용 수저 제외’ 한 가지만 먼저 실천해도 쓰레기가 눈에 띄게 줄어듭니다.",
          "최소 주문금액이 부담될 땐 사이드 추가 대신 집 앞 방문 포장이나 직접 조리를 선택해 보세요.",
          "분리배출 도우미를 보며 용기 오염도에 맞게 세척·배출하는 습관을 익혀 보세요."
        ]
      };
    } else {
      typeInfo = {
        title: "배달 다이어트 시급! 초보 정원사",
        summary: "지금 바로 배달 다이어트를 시작하면 가장 큰 변화를 체감할 수 있는 단계예요. 작은 미션부터 차근차근 시작해요!",
        badgeColor: "#D96B27",
        tips: [
          "집에 있는 수저 사용하기·안 먹는 단무지/소스 거절하기부터 부담 없이 시작해 보세요.",
          "1인 주문 시 남기기 쉬운 세트 메뉴 대신 단품이나 소용량 메뉴를 골라 음식물 쓰레기를 줄여보세요.",
          "배달을 쉬는 날에는 간단한 직접 조리 미션으로 식물 경험치 +30 XP를 모아 보세요."
        ]
      };
    }

    if (weakItems.length === 0) {
      weakItems.push({ text: "현재 주요 배달 습관이 매우 양호합니다. 다회용기 이용과 직접 조리 빈도를 꾸준히 유지해 보세요." });
    }

    const sortedMissionIds = Object.entries(missionScores)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, 3);

    state.diagnosis = {
      score,
      typeInfo,
      weakTexts: weakItems.slice(0, 3).map((w) => w.text),
      recommendedMissions: sortedMissionIds,
      diagnosedAt: getKstDateKey()
    };
    saveState();
    renderDiagnosisPage();
    showToast("배달 습관 진단이 완료되었어요!");
  }

  function renderDiagnosisResult(diag) {
    document.getElementById("diagTypeVisual").innerHTML = `
      <svg viewBox="0 0 80 80" width="76" height="76" fill="none">
        <circle cx="40" cy="40" r="34" fill="#EAF6EC" stroke="${diag.typeInfo.badgeColor}" stroke-width="3.5"/>
        <path d="M40 54V26" stroke="#24593C" stroke-width="4" stroke-linecap="round"/>
        <path d="M40 38C28 38 22 30 24 21C33 21 40 28 40 38Z" fill="#7ED389" stroke="#24593C" stroke-width="2.8"/>
        <path d="M40 33C52 33 58 25 56 16C47 16 40 23 40 33Z" fill="${diag.typeInfo.badgeColor}" stroke="#24593C" stroke-width="2.8"/>
      </svg>
    `;
    document.getElementById("diagTypeTitle").textContent = diag.typeInfo.title;
    document.getElementById("diagTypeSummary").textContent = diag.typeInfo.summary;
    document.getElementById("diagScoreValue").textContent = `${diag.score}점`;

    document.getElementById("diagWeakList").innerHTML = diag.weakTexts.map((txt, i) => `
      <li><strong>점검 포인트 ${i + 1}</strong><span>${txt}</span></li>
    `).join("");

    document.getElementById("diagTipsList").innerHTML = diag.typeInfo.tips.map((tip, i) => `
      <li><strong>개선 솔루션 ${i + 1}</strong><span>${tip}</span></li>
    `).join("");

    const todayKey = getKstDateKey();
    const doneTodaySet = new Set(state.logs.filter((l) => l.date === todayKey).map((l) => l.missionId));

    document.getElementById("diagMissionsList").innerHTML = diag.recommendedMissions.map((mId) => {
      const m = MISSION_MAP[mId];
      const isDone = doneTodaySet.has(m.id);
      return `
        <div class="diag-mission-card">
          <div>
            <span class="xp-tag">+${m.xp} XP</span>
            <h4 style="margin-top:8px;">${m.title}</h4>
            <p>${m.desc}</p>
          </div>
          <button type="button" class="btn btn-small ${isDone ? "btn-secondary" : "btn-primary"}" data-complete-mission="${m.id}" ${isDone ? "disabled" : ""}>
            ${isDone ? "오늘 완료함" : "오늘 바로 실천하기"}
          </button>
        </div>
      `;
    }).join("");

    document.querySelectorAll("#diagMissionsList [data-complete-mission]").forEach((btn) => {
      btn.addEventListener("click", () => completeMission(btn.dataset.completeMission));
    });
  }

  /* ========================================================================
     10. 초록 주문서 (입력 검증 + 식사 인원 슬라이더 + 요청사항 생성/복사)
     ======================================================================== */
  let orderDraft = {
    foodId: null,
    cutlery: null,
    strawFork: null,
    sideSauce: null,
    partySize: 1,
    minimalWrap: true,
    generated: false
  };

  function renderOrderPage() {
    const foodGrid = document.getElementById("foodCategoryGrid");
    foodGrid.innerHTML = FOOD_CATEGORIES.map((f) => `
      <button type="button" class="food-btn ${orderDraft.foodId === f.id ? "active" : ""}" data-food-id="${f.id}">
        ${f.icon}
        <span>${f.name}</span>
      </button>
    `).join("");

    foodGrid.querySelectorAll("[data-food-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        orderDraft.foodId = btn.dataset.foodId;
        document.getElementById("orderValidationAlert").classList.add("hidden");
        renderOrderPage();
      });
    });

    document.querySelectorAll("[data-order-field]").forEach((btn) => {
      const field = btn.dataset.orderField;
      const val = btn.dataset.val;
      btn.classList.toggle("active", orderDraft[field] === val);
    });

    const range = document.getElementById("partySizeRange");
    range.value = String(orderDraft.partySize);
    document.getElementById("partySizeLabel").textContent =
      orderDraft.partySize === 1 ? "1명 (1인 가구)" : orderDraft.partySize >= 6 ? "6명 이상" : `${orderDraft.partySize}명`;
    document.getElementById("chkMinimalWrap").checked = orderDraft.minimalWrap;

    const placeholder = document.getElementById("orderResultPlaceholder");
    const content = document.getElementById("orderResultContent");

    if (!orderDraft.generated) {
      placeholder.classList.remove("hidden");
      content.classList.add("hidden");
      return;
    }

    placeholder.classList.add("hidden");
    content.classList.remove("hidden");

    const food = FOOD_MAP[orderDraft.foodId];
    const portionKey = orderDraft.partySize === 1 ? 1 : orderDraft.partySize <= 3 ? "mid" : "large";

    document.getElementById("orderFoodGuideBlocks").innerHTML = `
      <div class="order-guide-block">
        <strong>${food.name} 주문 시 발생할 수 있는 일회용품</strong>
        <div class="waste-tags">${food.waste.map((w) => `<span class="waste-tag">${w}</span>`).join("")}</div>
      </div>
      <div class="order-guide-block">
        <strong>불필요한 폐기물을 줄이는 주문 방법</strong>
        <span>${food.ecoTip}</span>
      </div>
      <div class="order-guide-block">
        <strong>${orderDraft.partySize >= 6 ? "6명 이상" : orderDraft.partySize + "명"} 식사 기준 과잉 주문 예방 방법</strong>
        <span>${food.portionTip[portionKey]}</span>
      </div>
    `;

    const clauses = [];
    if (orderDraft.cutlery === "exclude") clauses.push("일회용 수저·젓가락은 보내지 말아 주세요");
    if (orderDraft.strawFork === "exclude_both") clauses.push("일회용 빨대와 포크는 모두 제외해 주세요");
    else if (orderDraft.strawFork === "exclude_straw") clauses.push("일회용 빨대는 빼주세요");
    else if (orderDraft.strawFork === "exclude_fork") clauses.push("일회용 포크는 빼주세요");

    if (orderDraft.sideSauce === "exclude_both") clauses.push("기본 반찬과 불필요한 일회용 소스는 빼주세요");
    else if (orderDraft.sideSauce === "exclude_sauce") clauses.push("불필요한 추가 소스는 제외해 주세요");
    else if (orderDraft.sideSauce === "exclude_side") clauses.push("기본 반찬(피클·단무지 등)은 빼주세요");

    if (orderDraft.minimalWrap) clauses.push("불필요한 이중 비닐·과대 포장은 최소화 부탁드립니다");

    const reqText = clauses.length > 0
      ? `[초록 주문 요청 - ${food.name} / ${orderDraft.partySize >= 6 ? "6명 이상" : orderDraft.partySize + "인"}]\n안녕하세요! 환경 보호를 위해 ${clauses.join(", ")}. 맛있는 음식 감사합니다 :)`
      : `[주문 요청 - ${food.name} / ${orderDraft.partySize >= 6 ? "6명 이상" : orderDraft.partySize + "인"}]\n맛있게 조리 부탁드립니다. 다 먹은 용기는 깨끗이 씻어 분리배출하겠습니다!`;

    document.getElementById("generatedOrderText").value = reqText;
  }

  function validateAndGenerateOrder() {
    const missing = [];
    if (!orderDraft.foodId) missing.push("주문하려는 음식 종류");
    if (!orderDraft.cutlery) missing.push("일회용 수저 필요 여부");
    if (!orderDraft.strawFork) missing.push("빨대 및 포크 필요 여부");
    if (!orderDraft.sideSauce) missing.push("기본 반찬 및 소스 필요 여부");

    const alertEl = document.getElementById("orderValidationAlert");
    if (missing.length > 0) {
      orderDraft.generated = false;
      alertEl.classList.remove("hidden");
      alertEl.innerHTML = `<div><strong>아직 선택하지 않은 항목이 있어요! 아래 항목을 선택해 주세요.</strong><ul>${missing.map((m) => `<li>${m}</li>`).join("")}</ul></div>`;
      renderOrderPage();
      return;
    }

    alertEl.classList.add("hidden");
    orderDraft.generated = true;
    renderOrderPage();
    showToast("맞춤형 초록 주문서가 생성되었어요!");
  }

  /* ========================================================================
     11. 분리배출 도우미 (종류 + 재질 + 오염상태 + 검증)
     ======================================================================== */
  let recycleDraft = {
    wasteId: null,
    materialId: null,
    pollutionId: null,
    checked: false
  };

  function getRecycleAdvice(wasteId, materialId, pollutionId) {
    const waste = WASTE_TYPES.find((w) => w.id === wasteId);
    const mat = MATERIAL_TYPES.find((m) => m.id === materialId);

    // 음식물 쓰레기 또는 유기물
    if (wasteId === "food_waste" || materialId === "organic") {
      return {
        statusLabel: "음식물쓰레기 전용 배출",
        statusClass: "bin-conditional",
        binName: "음식물류 폐기물 수거함 (뼈·껍데기 제외)",
        steps: [
          { title: "물기·국물 최대한 제거", desc: "수분이 많으면 처리 효율이 떨어지므로 체에 걸러 물기를 빼주세요." },
          { title: "이물질·포장재 분리", desc: "이쑤시개, 비닐 조각, 소스 봉지가 섞이지 않도록 골라내세요." },
          { title: "일반쓰레기 예외 구분", desc: "치킨 뼈, 조개·달걀 껍데기, 마른 양파 껍질은 일반쓰레기(종량제)로 버립니다." }
        ],
        caution: "남은 양념 국물은 기름기를 휴지로 닦아내거나 거름망에 거른 뒤 버려 수질 오염을 줄여주세요."
      };
    }

    // 복합재질 / 일회용 수저 / 낱개 비닐·복합 소스 포장재
    if (wasteId === "cutlery" || materialId === "composite" || (wasteId === "sauce_pack" && materialId === "vinyl")) {
      return {
        statusLabel: "재활용 어려움 (일반쓰레기)",
        statusClass: "bin-general",
        binName: "일반쓰레기 (종량제 봉투)",
        steps: [
          { title: "내용물 비우기", desc: "소스팩이나 낱개 포장재 안의 남은 양념을 비워 악취를 예방하세요." },
          { title: "크기·재질 확인", desc: "일회용 수저와 작은 소스 파우치는 크기가 작거나 복합재질이라 선별 기계에서 걸러지기 어렵습니다." },
          { title: "종량제 봉투 배출", desc: "재활용품함에 섞어 넣지 말고 종량제 봉투에 담아 배출해 주세요." }
        ],
        caution: "일회용 수저·소스팩은 애초에 주문 시 제외 요청하는 것이 가장 효과적인 감량 방법입니다."
      };
    }

    // 플라스틱 소스 용기 (PP/PET/PS 등)
    if (wasteId === "sauce_pack") {
      if (pollutionId === "heavy") {
        return {
          statusLabel: "재활용 불가 (일반쓰레기)",
          statusClass: "bin-general",
          binName: "일반쓰레기 (종량제 봉투)",
          steps: [
            { title: "남은 소스 비우기", desc: "기름진 소스나 고춧가루 양념은 휴지로 닦아 일반쓰레기로 버려요." },
            { title: "세척 어려움 판별", desc: "세척해도 착색·기름기가 남는 소형 용기는 재활용 품질을 떨어뜨립니다." },
            { title: "종량제 봉투 배출", desc: "비닐 뚜껑과 본체 모두 종량제 봉투로 배출해 주세요." }
          ],
          caution: "집에 있는 소스를 활용하고 주문 시 추가 소스를 거절하면 소스 용기 쓰레기를 막을 수 있어요."
        };
      }
      return {
        statusLabel: pollutionId === "clean" ? "조건부 재활용 가능 (플라스틱류)" : "세척 후 배출 (크기 주의)",
        statusClass: "bin-conditional",
        binName: "플라스틱류 (너무 작으면 종량제)",
        steps: [
          { title: "비닐 실링 뚜껑 분리", desc: "윗면 비닐 필름은 떼어내 일반쓰레기로, 플라스틱 뚜껑·용기는 따로 모아요." },
          { title: "기름기·양념 깨끗이 헹구기", desc: "물과 소량의 세제로 소스 잔여물을 완전히 씻어 말립니다." },
          { title: "크기 확인 후 배출", desc: "손바닥보다 작은 용기는 선별이 어려워 지자체에 따라 종량제 봉투로 분류되니, 재질별로 묶거나 지역 기준을 확인하세요." }
        ],
        caution: "배달 소스 용기는 크기가 매우 작아 선별장을 통과하지 못하는 경우가 많으므로, 먹지 않는 소스는 주문 전 제외 요청하는 것을 추천합니다."
      };
    }

    // 심한 오염 상태
    if (pollutionId === "heavy") {
      return {
        statusLabel: "재활용 불가 (일반쓰레기)",
        statusClass: "bin-general",
        binName: "일반쓰레기 (종량제 봉투)",
        steps: [
          { title: "세척 가능 여부 확인", desc: "주방세제나 햇빛에 두어도 지워지지 않는 심한 기름때·고춧가루 착색은 재활용 품질을 떨어뜨립니다." },
          { title: "부분 분리 검토", desc: "피자 상자처럼 윗면만 깨끗하다면 깨끗한 부분만 찢어 종이류로 분리하고 오염된 부분만 버려요." },
          { title: "종량제 봉투 배출", desc: "심하게 오염된 부분은 일반쓰레기(종량제 봉투)로 배출해 다른 재활용품 오염을 막아주세요." }
        ],
        caution: "오염된 용기를 그대로 재활용함에 넣으면 주변의 깨끗한 플라스틱·종이까지 함께 폐기될 수 있습니다."
      };
    }

    // 재질별 세척 가능(clean / light)
    if (materialId === "paper" || wasteId === "paper_box") {
      return {
        statusLabel: pollutionId === "clean" ? "재활용 가능 (종이류)" : "오염 제거 후 재활용 가능",
        statusClass: pollutionId === "clean" ? "bin-recycle" : "bin-conditional",
        binName: "종이류 분리수거함",
        steps: [
          { title: "테이프·스티커 제거", desc: "택배·배달 봉인 테이프, 영수증, 비닐 코팅 부속품을 떼어 일반쓰레기로 버립니다." },
          { title: "기름 묻은 부위 확인", desc: "치킨·피자 상자의 기름 젖은 밑판이나 속지는 찢어서 종량제 봉투에 버려주세요." },
          { title: "납작하게 펼쳐 배출", desc: "물기에 젖지 않게 접거나 펼쳐서 종이류 수거함에 넣습니다." }
        ],
        caution: "반짝이는 비닐 코팅이 양면에 입혀진 종이나 영수증(감열지)은 종이류가 아닌 일반쓰레기입니다."
      };
    }

    if (materialId === "vinyl" || wasteId === "plastic_bag") {
      return {
        statusLabel: pollutionId === "clean" ? "재활용 가능 (비닐류)" : "세척·건조 후 재활용 가능",
        statusClass: pollutionId === "clean" ? "bin-recycle" : "bin-conditional",
        binName: "비닐류 분리수거함",
        steps: [
          { title: "이물질·테이프 제거", desc: "영수증 스티커와 음식물 부스러기를 털어내고, 양념이 묻었다면 가볍게 씻습니다." },
          { title: "물기 말리기", desc: "물기가 남은 비닐은 재활용 공정에서 곰팡이와 악취의 원인이 되니 말려주세요." },
          { title: "흩날리지 않게 배출", desc: "비닐봉지 안에 깨끗한 비닐들을 모아 묶어 배출하면 수거가 편해집니다." }
        ],
        caution: "기름·양념이 씻기지 않는 랩이나 실링 비닐은 종량제 봉투로 배출해 주세요."
      };
    }

    if (materialId === "metal" || wasteId === "aluminum") {
      return {
        statusLabel: pollutionId === "clean" ? "재활용 가능 (캔·고철류)" : "세척 후 재활용 가능",
        statusClass: pollutionId === "clean" ? "bin-recycle" : "bin-conditional",
        binName: "캔/금속류 (호일은 일반쓰레기)",
        steps: [
          { title: "두꺼운 용기 vs 얇은 호일 구분", desc: "두꺼운 알루미늄 도시락 용기는 세척 후 금속류 배출이 가능하나, 얇은 은박 호일은 일반쓰레기입니다." },
          { title: "이물질 헹구기", desc: "타거나 눌어붙은 음식물을 깨끗이 닦고 물기를 빼주세요." },
          { title: "재질 확인 후 배출", desc: "지자체별로 알루미늄 용기 수거 기준이 다를 수 있으니 안내 표기를 확인하세요." }
        ],
        caution: "얇은 알루미늄 호일·일회용 은박 접시는 재활용 선별이 어려워 종량제 봉투에 버립니다."
      };
    }

    if (materialId === "pet" || wasteId === "disposable_cup") {
      return {
        statusLabel: pollutionId === "clean" ? "재활용 가능 (플라스틱/PET)" : "세척 후 재활용 가능",
        statusClass: pollutionId === "clean" ? "bin-recycle" : "bin-conditional",
        binName: "플라스틱류 (PET 마크 확인)",
        steps: [
          { title: "내용물 비우고 헹구기", desc: "음료·얼음·휘핑크림 등을 비우고 물로 깨끗이 헹궈 주세요." },
          { title: "라벨·빨대·홀더 분리", desc: "종이 컵홀더는 종이류, 빨대는 일반쓰레기, 비닐 라벨은 비닐류로 나눕니다." },
          { title: "재질 통일 배출", desc: "투명 PET 컵과 PP 뚜껑은 재질 표기를 확인해 플라스틱 수거함에 넣습니다." }
        ],
        caution: "종이컵의 경우 내부가 폴리에틸렌(PE) 코팅되어 일반 종이와 분리해 종이팩·별도 수거 기준에 따릅니다."
      };
    }

    // 기본 PP / PS 플라스틱 용기
    return {
      statusLabel: pollutionId === "clean" ? "재활용 가능 (플라스틱류)" : "세척 후 재활용 가능",
      statusClass: pollutionId === "clean" ? "bin-recycle" : "bin-conditional",
      binName: `플라스틱류 (${mat.name.split(" ")[0]})`,
      steps: [
        { title: "비닐 실링·스티커 제거", desc: "용기 테두리에 붙은 비닐 필름과 배달 스티커를 떼어내 일반쓰레기로 버려요." },
        { title: "세제로 기름기 제거", desc: "약간의 주방세제와 미온수로 양념과 기름기를 깨끗이 씻어 말립니다." },
        { title: "플라스틱 수거함 배출", desc: "물기를 털어낸 뒤 같은 플라스틱류끼리 모아 배출해 주세요." }
      ],
      caution: materialId === "ps"
        ? "배달용 스티로폼(PS) 용기나 얇은 PS 뚜껑 중 양념·기름이 스며든 경우엔 일반쓰레기로 버리는 것이 원칙입니다."
        : "플라스틱 용기의 붉은 고춧가루 얼룩은 세척 후 햇빛에 반나절 두면 색소가 분해되어 재활용 품질을 높일 수 있어요."
    };
  }

  function renderRecyclePage() {
    const wasteGrid = document.getElementById("wasteTypeGrid");
    wasteGrid.innerHTML = WASTE_TYPES.map((w) => `
      <button type="button" class="waste-btn ${recycleDraft.wasteId === w.id ? "active" : ""}" data-waste-id="${w.id}">
        ${w.icon}
        <span>${w.name}</span>
      </button>
    `).join("");

    wasteGrid.querySelectorAll("[data-waste-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recycleDraft.wasteId = btn.dataset.wasteId;
        document.getElementById("recycleValidationAlert").classList.add("hidden");
        renderRecyclePage();
      });
    });

    const matGrid = document.getElementById("materialTypeGrid");
    matGrid.innerHTML = MATERIAL_TYPES.map((m) => `
      <button type="button" class="material-btn ${recycleDraft.materialId === m.id ? "active" : ""}" data-mat-id="${m.id}">
        ${m.name}
      </button>
    `).join("");

    matGrid.querySelectorAll("[data-mat-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recycleDraft.materialId = btn.dataset.matId;
        document.getElementById("recycleValidationAlert").classList.add("hidden");
        renderRecyclePage();
      });
    });

    const polGrid = document.getElementById("pollutionGrid");
    polGrid.innerHTML = POLLUTION_LEVELS.map((p) => `
      <button type="button" class="pollution-btn ${recycleDraft.pollutionId === p.id ? "active" : ""}" data-pol-id="${p.id}">
        <strong>${p.title}</strong>
        <span>${p.desc}</span>
      </button>
    `).join("");

    polGrid.querySelectorAll("[data-pol-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recycleDraft.pollutionId = btn.dataset.polId;
        document.getElementById("recycleValidationAlert").classList.add("hidden");
        renderRecyclePage();
      });
    });

    const placeholder = document.getElementById("recycleGuidePlaceholder");
    const resultEl = document.getElementById("recycleGuideResult");
    if (!recycleDraft.checked) {
      placeholder.classList.remove("hidden");
      resultEl.classList.add("hidden");
      return;
    }

    placeholder.classList.add("hidden");
    resultEl.classList.remove("hidden");

    const waste = WASTE_TYPES.find((w) => w.id === recycleDraft.wasteId);
    const mat = MATERIAL_TYPES.find((m) => m.id === recycleDraft.materialId);
    const pol = POLLUTION_LEVELS.find((p) => p.id === recycleDraft.pollutionId);
    const advice = getRecycleAdvice(recycleDraft.wasteId, recycleDraft.materialId, recycleDraft.pollutionId);

    resultEl.innerHTML = `
      <div class="recycle-result-header">
        <div class="recycle-header-left">
          <div class="recycle-visual-icon">${waste.icon}</div>
          <div>
            <span class="eyebrow">${waste.name} · ${mat.name} · ${pol.title}</span>
            <h2 class="section-title-sm" style="margin:0;">배출함: ${advice.binName}</h2>
          </div>
        </div>
        <div class="recycle-badges">
          <span class="bin-badge ${advice.statusClass}">${advice.statusLabel}</span>
        </div>
      </div>

      <h3 style="margin:0 0 12px;font-size:1rem;color:var(--green-deep);">배출 전 필요한 처리 과정 및 올바른 분리배출 방법</h3>
      <div class="recycle-steps-grid">
        ${advice.steps.map((s, idx) => `
          <div class="recycle-step-box">
            <span class="r-step-badge">STEP ${idx + 1}</span>
            <h4>${s.title}</h4>
            <p>${s.desc}</p>
          </div>
        `).join("")}
      </div>

      <div class="recycle-tip-banner">
        <strong>주의사항:</strong> ${advice.caution}
      </div>
    `;
  }

  function validateAndCheckRecycle() {
    const missing = [];
    if (!recycleDraft.wasteId) missing.push("배달 쓰레기의 종류");
    if (!recycleDraft.materialId) missing.push("포장재의 재질");
    if (!recycleDraft.pollutionId) missing.push("음식물 및 기름에 의한 오염 상태");

    const alertEl = document.getElementById("recycleValidationAlert");
    if (missing.length > 0) {
      recycleDraft.checked = false;
      alertEl.classList.remove("hidden");
      alertEl.innerHTML = `<div><strong>선택되지 않은 항목이 있어요! 모두 선택해 주세요.</strong><ul>${missing.map((m) => `<li>${m}</li>`).join("")}</ul></div>`;
      renderRecyclePage();
      return;
    }

    alertEl.classList.add("hidden");
    recycleDraft.checked = true;
    renderRecyclePage();
    showToast("선택하신 조건에 맞는 분리배출 방법을 안내해 드렸어요!");
  }

  /* ========================================================================
     12. 실천 기록, 주간·월간 그래프, 달력 및 기록 수정/취소
     ======================================================================== */
  function renderRecordsPage() {
    const derived = computeDerived(true);
    const { stats, todayKey } = derived;

    // 8개 통계 카드 (실제 기록 수치 중심, 임의 탄소 감축량 배제)
    const statCards = [
      { label: "오늘 완료한 미션", value: `${stats.todayMissions}회`, sub: `${todayKey} 기준` },
      { label: "누적 미션 완료", value: `${stats.totalMissions}회`, sub: "모든 날짜 합산" },
      { label: "누적 경험치", value: `${stats.totalXP} XP`, sub: "식물 1그루 = 100 XP" },
      { label: "일회용품 받지 않기", value: `${stats.disposableCount}회`, sub: "수저·소스/반찬 거절" },
      { label: "분리배출 실천", value: `${stats.recycleCount}회`, sub: "올바른 용기 분리배출" },
      { label: "다회용기 이용", value: `${stats.reusableCount}회`, sub: "다회용기 배달·포장" },
      { label: "성장시킨 식물 수", value: `${stats.completedPlants}그루`, sub: "정원에 심어진 식물" },
      { label: "연속 실천 일수", value: `${stats.currentStreak}일`, sub: `최장 연속 ${stats.longestStreak}일` }
    ];

    document.getElementById("statsDashboardGrid").innerHTML = statCards.map((c) => `
      <div class="card-surface stat-card">
        <span class="stat-card-label">${c.label}</span>
        <strong class="stat-card-value">${c.value}</strong>
        <span class="stat-card-sub">${c.sub}</span>
      </div>
    `).join("");

    renderPracticeChart(todayKey);
    renderCalendar(todayKey);
    renderSelectedDateEditor();

    const unlockedCount = Object.keys(state.unlockedDates).length;
    document.getElementById("achievementsSummaryText").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} 달성 완료`;
    document.getElementById("achievementsGrid").innerHTML = renderAchievementsCardsHtml(stats);
  }

  function renderPracticeChart(todayKey) {
    const dailyMap = {};
    state.logs.forEach((l) => {
      if (!dailyMap[l.date]) dailyMap[l.date] = { count: 0, xp: 0 };
      dailyMap[l.date].count += 1;
      dailyMap[l.date].xp += l.xp;
    });

    let items = [];
    if (uiChartMode === "weekly") {
      for (let i = -6; i <= 0; i++) {
        const dk = shiftDateKey(todayKey, i);
        const [, mm, dd] = dk.split("-");
        items.push({ dateKey: dk, label: `${Number(mm)}/${Number(dd)}`, ...(dailyMap[dk] || { count: 0, xp: 0 }) });
      }
    } else {
      const [y, m] = todayKey.split("-").map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const dk = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        items.push({ dateKey: dk, label: d % 5 === 1 || d === daysInMonth ? `${d}일` : "", ...(dailyMap[dk] || { count: 0, xp: 0 }) });
      }
    }

    const maxVal = Math.max(3, ...items.map((x) => x.count));
    const axisMax = Math.ceil(maxVal / 3) * 3;
    const w = 640;
    const h = 210;
    const padL = 32;
    const padR = 14;
    const padT = 22;
    const padB = 34;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const slotW = chartW / items.length;
    const barW = Math.max(8, Math.min(34, slotW * 0.62));

    const gridLines = [0, 1, 2, 3].map((step) => {
      const yPos = padT + chartH - (chartH * step) / 3;
      const val = (axisMax * step) / 3;
      return `<line x1="${padL}" y1="${yPos}" x2="${w - padR}" y2="${yPos}" stroke="#E3EADC" stroke-dasharray="3 3"/>
              <text x="${padL - 8}" y="${yPos + 4}" text-anchor="end" font-size="10" fill="#7B8C81">${val}</text>`;
    }).join("");

    const bars = items.map((it, idx) => {
      const x = padL + idx * slotW + (slotW - barW) / 2;
      const barH = it.count > 0 ? Math.max(8, (it.count / axisMax) * chartH) : 4;
      const y = padT + chartH - barH;
      const fill = it.count === 0 ? "#E9EFE3" : it.dateKey === todayKey ? "#F28C4B" : "#499F68";
      const valLabel = uiChartMode === "weekly" && it.count > 0
        ? `<text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" font-size="10" fill="#24593C" font-weight="700">${it.count}</text>`
        : "";
      return `
        <g class="chart-bar-group" data-bar-date="${it.dateKey}" data-bar-count="${it.count}" data-bar-xp="${it.xp}" style="cursor:pointer;">
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${fill}"></rect>
          ${valLabel}
          ${it.label ? `<text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" font-size="10.5" fill="#586A5E" font-weight="600">${it.label}</text>` : ""}
        </g>
      `;
    }).join("");

    const host = document.getElementById("practiceChartHost");
    host.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="220" role="img" aria-label="친환경 실천 횟수 막대 그래프">${gridLines}${bars}</svg>`;

    host.querySelectorAll("[data-bar-date]").forEach((g) => {
      const showDetail = () => {
        document.getElementById("chartHoverDetail").textContent =
          `${formatKoreanDate(g.dataset.barDate)}: 미션 ${g.dataset.barCount}회 완료 (+${g.dataset.barXp} XP)`;
      };
      g.addEventListener("mouseenter", showDetail);
      g.addEventListener("click", () => {
        showDetail();
        uiSelectedDate = g.dataset.barDate;
        renderSelectedDateEditor();
        renderCalendar(todayKey);
      });
    });
  }

  function renderCalendar(todayKey) {
    document.getElementById("calendarMonthTitle").textContent = `${uiCalYear}년 ${uiCalMonth}월`;
    const firstDow = new Date(uiCalYear, uiCalMonth - 1, 1).getDay();
    const daysInMonth = new Date(uiCalYear, uiCalMonth, 0).getDate();

    const countByDate = {};
    state.logs.forEach((l) => { countByDate[l.date] = (countByDate[l.date] || 0) + 1; });

    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(`<div class="cal-empty"></div>`);

    for (let d = 1; d <= daysInMonth; d++) {
      const dk = `${uiCalYear}-${String(uiCalMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const cnt = countByDate[dk] || 0;
      const lv = cnt >= 4 ? "lv-3" : cnt >= 2 ? "lv-2" : cnt >= 1 ? "lv-1" : "";
      const isToday = dk === todayKey ? "is-today" : "";
      const isSel = dk === uiSelectedDate ? "selected" : "";
      cells.push(`
        <button type="button" class="cal-day-btn ${lv} ${isToday} ${isSel}" data-cal-date="${dk}">
          <span>${d}</span>
          ${cnt > 0 ? `<span class="cal-day-dot">${cnt}회</span>` : ""}
        </button>
      `);
    }

    const grid = document.getElementById("calendarDaysGrid");
    grid.innerHTML = cells.join("");
    grid.querySelectorAll("[data-cal-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiSelectedDate = btn.dataset.calDate;
        renderCalendar(todayKey);
        renderSelectedDateEditor();
      });
    });
  }

  function renderSelectedDateEditor() {
    document.getElementById("selectedDateLabel").textContent = formatKoreanDate(uiSelectedDate);
    const dayLogs = state.logs.filter((l) => l.date === uiSelectedDate);
    const listHost = document.getElementById("selectedDateLogs");

    if (dayLogs.length === 0) {
      listHost.innerHTML = `<div class="day-log-item" style="justify-content:center;color:var(--text-muted);">이 날짜에 기록된 친환경 실천이 아직 없어요.</div>`;
    } else {
      listHost.innerHTML = dayLogs.map((log) => {
        const optionsHtml = MISSIONS.map((m) =>
          `<option value="${m.id}" ${m.id === log.missionId ? "selected" : ""}>${m.title} (+${m.xp} XP)</option>`
        ).join("");
        return `
          <div class="day-log-item">
            <div>
              <strong style="color:var(--green-deep);display:block;">${MISSION_MAP[log.missionId]?.title || "미션"}</strong>
              <span style="font-size:0.8rem;color:var(--orange-deep);font-weight:700;">+${log.xp} XP</span>
            </div>
            <div class="day-log-controls">
              <select class="eco-select" data-edit-log="${log.id}" aria-label="미션 수정">${optionsHtml}</select>
              <button type="button" class="btn btn-small btn-ghost" data-del-log="${log.id}">취소</button>
            </div>
          </div>
        `;
      }).join("");

      listHost.querySelectorAll("[data-edit-log]").forEach((sel) => {
        sel.addEventListener("change", () => updateLogMission(sel.dataset.editLog, sel.value));
      });
      listHost.querySelectorAll("[data-del-log]").forEach((btn) => {
        btn.addEventListener("click", () => deleteLogById(btn.dataset.delLog));
      });
    }

    const doneSet = new Set(dayLogs.map((l) => l.missionId));
    const addSel = document.getElementById("addRecordMissionSelect");
    addSel.innerHTML = MISSIONS.map((m) =>
      `<option value="${m.id}" ${doneSet.has(m.id) ? "disabled" : ""}>${m.title} (+${m.xp} XP)${doneSet.has(m.id) ? " - 이미 등록됨" : ""}</option>`
    ).join("");
    const firstAvail = MISSIONS.find((m) => !doneSet.has(m.id));
    if (firstAvail) addSel.value = firstAvail.id;
    document.getElementById("btnAddRecordForDate").disabled = !firstAvail;
  }

  /* ========================================================================
     13. KST 자정 초기화 감지 & 전체 렌더
     ======================================================================== */
  function checkKstDateRollover() {
    const nowKey = getKstDateKey();
    if (state.lastActiveDate !== nowKey) {
      state.lastActiveDate = nowKey;
      uiSelectedDate = nowKey;
      saveState();
      renderAll();
      showToast("한국 시간 기준 자정이 지나 일일 미션이 새로 초기화되었어요!");
    }
  }

  function renderAll(animatePlant = false) {
    renderHomeAndGarden(animatePlant);
    renderDiagnosisPage();
    renderOrderPage();
    renderRecyclePage();
    renderRecordsPage();
  }

  /* ========================================================================
     14. 이벤트 바인딩 & 초기화
     ======================================================================== */
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
  });

  // 진단 버튼
  document.getElementById("btnSurveyPrev").addEventListener("click", () => {
    if (surveyStep > 0) {
      surveyStep -= 1;
      document.getElementById("diagnosisValidationAlert").classList.add("hidden");
      renderDiagnosisPage();
    }
  });
  document.getElementById("btnSurveyNext").addEventListener("click", () => {
    if (surveyStep < SURVEY_QUESTIONS.length - 1) {
      if (surveyAnswers[surveyStep] === null) {
        const alertBox = document.getElementById("diagnosisValidationAlert");
        alertBox.classList.remove("hidden");
        alertBox.innerHTML = `<div><strong>현재 질문(${surveyStep + 1}번)의 보기 중 하나를 먼저 선택해 주세요!</strong></div>`;
        return;
      }
      surveyStep += 1;
      document.getElementById("diagnosisValidationAlert").classList.add("hidden");
      renderDiagnosisPage();
    } else {
      evaluateDiagnosis();
    }
  });
  document.getElementById("btnRetakeDiagnosis").addEventListener("click", () => {
    state.diagnosis = null;
    surveyStep = 0;
    surveyAnswers = Array(SURVEY_QUESTIONS.length).fill(null);
    saveState();
    renderDiagnosisPage();
  });

  // 초록 주문서 이벤트
  document.querySelectorAll("[data-order-field]").forEach((btn) => {
    btn.addEventListener("click", () => {
      orderDraft[btn.dataset.orderField] = btn.dataset.val;
      document.getElementById("orderValidationAlert").classList.add("hidden");
      renderOrderPage();
    });
  });
  document.getElementById("partySizeRange").addEventListener("input", (e) => {
    orderDraft.partySize = Number(e.target.value);
    renderOrderPage();
  });
  document.getElementById("chkMinimalWrap").addEventListener("change", (e) => {
    orderDraft.minimalWrap = e.target.checked;
    if (orderDraft.generated) renderOrderPage();
  });
  document.getElementById("btnGenerateOrder").addEventListener("click", validateAndGenerateOrder);
  document.getElementById("btnResetOrder").addEventListener("click", () => {
    orderDraft = { foodId: null, cutlery: null, strawFork: null, sideSauce: null, partySize: 1, minimalWrap: true, generated: false };
    document.getElementById("orderValidationAlert").classList.add("hidden");
    renderOrderPage();
    showToast("주문서 선택을 초기화했어요.");
  });
  document.getElementById("btnCopyOrder").addEventListener("click", async () => {
    const btn = document.getElementById("btnCopyOrder");
    const ta = document.getElementById("generatedOrderText");
    const text = ta.value;
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        document.execCommand("copy");
      }
    } catch (err) {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      document.execCommand("copy");
    }
    const prevLabel = btn.textContent;
    btn.textContent = "복사 완료! ✓";
    setTimeout(() => { btn.textContent = prevLabel; }, 1600);
    showToast("주문 요청사항을 클립보드에 복사했어요!");
  });

  // 분리배출 도우미 이벤트
  document.getElementById("btnCheckRecycle").addEventListener("click", validateAndCheckRecycle);
  document.getElementById("btnResetRecycle").addEventListener("click", () => {
    recycleDraft = { wasteId: null, materialId: null, pollutionId: null, checked: false };
    document.getElementById("recycleValidationAlert").classList.add("hidden");
    renderRecyclePage();
    showToast("분리배출 선택을 초기화했어요.");
  });

  // 정원 씨앗 선택 모달
  document.getElementById("btnHomePickSeed").addEventListener("click", () => openSeedModal({ reason: "browse" }));
  document.getElementById("btnStudioPickSeed").addEventListener("click", () => openSeedModal({ reason: "browse" }));
  document.getElementById("btnOpenSeedModal").addEventListener("click", () => openSeedModal({ reason: "browse" }));
  document.getElementById("btnPickNextSeedNow").addEventListener("click", () => openSeedModal({ reason: "browse" }));
  document.getElementById("btnCloseSeedModal").addEventListener("click", () => {
    document.getElementById("seedModal").classList.add("hidden");
  });
  document.getElementById("btnClosePlantDetail").addEventListener("click", () => {
    document.getElementById("plantDetailModal").classList.add("hidden");
  });

  // 기록 페이지 차트/달력/추가/초기화
  document.querySelectorAll("[data-chart-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiChartMode = btn.dataset.chartMode;
      document.querySelectorAll("[data-chart-mode]").forEach((b) => {
        const active = b.dataset.chartMode === uiChartMode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderPracticeChart(getKstDateKey());
    });
  });

  document.getElementById("btnCalPrev").addEventListener("click", () => {
    uiCalMonth -= 1;
    if (uiCalMonth < 1) { uiCalMonth = 12; uiCalYear -= 1; }
    renderCalendar(getKstDateKey());
  });
  document.getElementById("btnCalNext").addEventListener("click", () => {
    uiCalMonth += 1;
    if (uiCalMonth > 12) { uiCalMonth = 1; uiCalYear += 1; }
    renderCalendar(getKstDateKey());
  });
  document.getElementById("btnCalToday").addEventListener("click", () => {
    initCalendarCursor();
    renderRecordsPage();
  });

  document.getElementById("btnAddRecordForDate").addEventListener("click", () => {
    const mId = document.getElementById("addRecordMissionSelect").value;
    if (mId) completeMission(mId, uiSelectedDate);
  });

  document.getElementById("btnResetAllData").addEventListener("click", () => {
    document.getElementById("confirmModalTitle").textContent = "모든 기록 초기화";
    document.getElementById("confirmModalDesc").textContent = "지금까지 모은 경험치, 정원의 식물, 진단 결과 및 도전과제가 모두 초기화됩니다. 계속할까요?";
    document.getElementById("confirmModal").classList.remove("hidden");
  });
  document.getElementById("btnConfirmCancel").addEventListener("click", () => {
    document.getElementById("confirmModal").classList.add("hidden");
  });
  document.getElementById("btnConfirmOk").addEventListener("click", () => {
    state = createDefaultState();
    saveState();
    initCalendarCursor();
    document.getElementById("confirmModal").classList.add("hidden");
    renderAll();
    showToast("모든 데이터가 깨끗하게 초기화되었어요.");
  });

  // 모달 배경 클릭 닫기
  ["seedModal", "plantDetailModal", "confirmModal"].forEach((id) => {
    document.getElementById(id).addEventListener("click", (e) => {
      if (e.target.id === id) e.target.classList.add("hidden");
    });
  });

  // KST 자정 체크 타이머 & 포커스 감지
  checkKstDateRollover();
  setInterval(checkKstDateRollover, 20000);
  window.addEventListener("focus", checkKstDateRollover);

  // 초기 렌더링
  renderAll(false);
})();
