import {
  clearAll,
  deleteRoutine,
  exportData,
  getCheckins,
  getRoutines,
  getSettings,
  importData,
  initStorage,
  saveCheckin,
  saveRoutine,
  saveRoutines,
  saveSettings,
} from "./storage.js";

const app = {
  settings: null,
  routines: [],
  checkins: [],
  activeTab: "today",
  reviewRange: "week",
  navDirection: "forward",
  modal: null,
  runner: null,
  reorder: null,
  sheetDismiss: null,
  suppressClickUntil: 0,
  timerId: null,
  toast: null,
  toastTimerId: null,
  dialog: null,
  dialogResolver: null,
  deferredInstallPrompt: null,
  renderedOnce: false,
  renderMotionTimerId: null,
};

const TAB_ORDER = ["today", "routines", "review", "settings"];
const REVIEW_RANGES = [
  { value: "week", label: "7일", title: "지난 7일" },
  { value: "month", label: "월", title: "이번 달" },
  { value: "year", label: "년", title: "올해" },
];
const SORT_OPTIONS = [
  { value: "manual", label: "내 순서", hint: "꾹 눌러 배치" },
  { value: "priority", label: "우선순위", hint: "P1 먼저" },
  { value: "time", label: "시간", hint: "빠른 시간 먼저" },
];
const SWIPE_THRESHOLD = {
  distance: 64,
  verticalDrift: 72,
  horizontalRatio: 1.35,
};
const LONG_PRESS_MS = 420;
const RENDER_MOTION_MS = 640;
const REORDER_STEP = 1000;
const SHEET_DISMISS_THRESHOLD = 92;
const SHEET_DISMISS_VELOCITY = 0.58;
const SHEET_DISMISS_TRANSITION_MS = 230;

const CATEGORIES = {
  vocal: { label: "보컬", color: "#ff6f61", icon: "mic" },
  fitness: { label: "운동", color: "#17a398", icon: "activity" },
  piano: { label: "피아노", color: "#f5b700", icon: "music" },
  custom: { label: "커스텀", color: "#7bd88f", icon: "spark" },
};

const WEEKDAYS = [
  { value: 1, label: "월" },
  { value: 2, label: "화" },
  { value: 3, label: "수" },
  { value: 4, label: "목" },
  { value: 5, label: "금" },
  { value: 6, label: "토" },
  { value: 0, label: "일" },
];

const PRIORITY_OPTIONS = [
  { value: 1, label: "높음", short: "P1", tone: "high" },
  { value: 2, label: "보통", short: "P2", tone: "medium" },
  { value: 3, label: "낮음", short: "P3", tone: "low" },
];

const ICONS = {
  activity:
    '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
  alert:
    '<path d="M12 9v4"></path><path d="M12 17h.01"></path><path d="M10.3 3.9 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"></path>',
  bar: '<path d="M3 3v18h18"></path><path d="M8 17V9"></path><path d="M13 17V5"></path><path d="M18 17v-6"></path>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5Z"></path>',
  brain: '<path d="M8 6.5A3.5 3.5 0 0 1 14.5 4 3.5 3.5 0 0 1 20 7.5c0 1.2-.6 2.2-1.4 2.8A3.5 3.5 0 0 1 15 16h-1v3a2 2 0 0 1-4 0v-3H9a5 5 0 0 1-1-9.9Z"></path><path d="M12 4v12"></path>',
  briefcase: '<path d="M10 6V5a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v1"></path><path d="M4 7h16v13H4Z"></path><path d="M4 12h16"></path>',
  check: '<path d="m20 6-11 11-5-5"></path>',
  clock: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
  coffee: '<path d="M4 8h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"></path><path d="M17 9h1a3 3 0 0 1 0 6h-1"></path><path d="M7 3v2"></path><path d="M11 3v2"></path>',
  download:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="M7 10l5 5 5-5"></path><path d="M12 15V3"></path>',
  edit:
    '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path>',
  grip:
    '<circle cx="9" cy="5" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="9" cy="12" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="19" r="1"></circle>',
  home: '<path d="m3 11 9-8 9 8"></path><path d="M5 10v10h14V10"></path><path d="M9 20v-6h6v6"></path>',
  leaf: '<path d="M5 21c8 0 15-7 15-15V4h-2C10 4 3 11 3 19v2Z"></path><path d="M4 20 14 10"></path>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v1a7 7 0 0 1-14 0v-1"></path><path d="M12 18v4"></path>',
  minus: '<path d="M5 12h14"></path>',
  music:
    '<path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle>',
  palette: '<circle cx="13.5" cy="6.5" r=".5"></circle><circle cx="17.5" cy="10.5" r=".5"></circle><circle cx="8.5" cy="7.5" r=".5"></circle><path d="M12 3a9 9 0 0 0 0 18h1.2a2 2 0 0 0 1.4-3.4l-.4-.4a2 2 0 0 1 1.4-3.4H17a6 6 0 0 0 0-12Z"></path>',
  pause: '<path d="M8 5v14"></path><path d="M16 5v14"></path>',
  play: '<path d="m8 5 12 7-12 7Z"></path>',
  plus: '<path d="M12 5v14"></path><path d="M5 12h14"></path>',
  refresh:
    '<path d="M21 12a9 9 0 1 1-2.64-6.36"></path><path d="M21 3v6h-6"></path>',
  settings:
    '<path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"></path><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1A2 2 0 0 1 4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1A2 2 0 0 1 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1A2 2 0 0 1 19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"></path><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"></path>',
  target: '<circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="5"></circle><circle cx="12" cy="12" r="1"></circle>',
  trash:
    '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m19 6-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path>',
  upload:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="M17 8l-5-5-5 5"></path><path d="M12 3v12"></path>',
  water: '<path d="M12 2s6 6.4 6 11a6 6 0 0 1-12 0C6 8.4 12 2 12 2Z"></path>',
  x: '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>',
};

const ROUTINE_ICONS = [
  { value: "mic", label: "보컬" },
  { value: "activity", label: "운동" },
  { value: "music", label: "음악" },
  { value: "target", label: "목표" },
  { value: "clock", label: "시간" },
  { value: "book", label: "학습" },
  { value: "brain", label: "집중" },
  { value: "briefcase", label: "업무" },
  { value: "palette", label: "창작" },
  { value: "leaf", label: "휴식" },
  { value: "coffee", label: "아침" },
  { value: "water", label: "건강" },
  { value: "spark", label: "기타" },
];

const PRESETS = [
  {
    title: "보컬 8분 워밍업",
    category: "vocal",
    icon: "mic",
    color: CATEGORIES.vocal.color,
    priority: 1,
    days: [1, 2, 3, 4, 5],
    time: "20:30",
    tinyAction: "히싱 3회",
    baseAction: "호흡 2분, 히싱 5회, 립트릴 2분",
    stretchAction: "스케일 5분 추가",
    cue: "저녁 식사 후 물 한 잔을 마시면",
    place: "방 또는 조용한 연습 자리",
    action: "핸드폰을 내려놓고 히싱 3회부터 한다",
    contract: "완벽한 소리보다 오늘의 작은 공명을 지킨다.",
    obstacles: [
      { name: "귀찮음", action: "타이머 90초만 켜고 히싱 3회로 끝낸다." },
      { name: "두려움", action: "녹음하지 않고 숨소리만 작게 확인한다." },
      { name: "피곤함", action: "앉아서 호흡 5번만 하고 완료로 인정한다." },
    ],
    steps: [
      { name: "복식 호흡", minutes: 2, reps: 0 },
      { name: "히싱", minutes: 0, reps: 5 },
      { name: "립트릴", minutes: 2, reps: 0 },
      { name: "편한 음역 스케일", minutes: 5, reps: 0 },
    ],
  },
  {
    title: "몸 깨우기 루틴",
    category: "fitness",
    icon: "activity",
    color: CATEGORIES.fitness.color,
    priority: 1,
    days: [1, 2, 3, 4, 5, 6, 0],
    time: "09:00",
    tinyAction: "목/어깨 스트레칭 60초",
    baseAction: "스트레칭 3분, 스쿼트 10회, 푸시업 5회",
    stretchAction: "10분 걷기 추가",
    cue: "양치가 끝나면",
    place: "침대 옆 빈 공간",
    action: "매트를 펴지 않고 바로 어깨 스트레칭 60초를 한다",
    contract: "몸을 설득하려 하지 말고 먼저 60초만 움직인다.",
    obstacles: [
      { name: "귀찮음", action: "서서 어깨만 10번 돌린다." },
      { name: "두려움", action: "운동 강도 대신 시작 여부만 기록한다." },
      { name: "피곤함", action: "누워서 호흡 5번, 발목 10번만 돌린다." },
    ],
    steps: [
      { name: "목/어깨 스트레칭", minutes: 1, reps: 0 },
      { name: "고관절 열기", minutes: 2, reps: 0 },
      { name: "스쿼트", minutes: 0, reps: 10 },
      { name: "푸시업", minutes: 0, reps: 5 },
      { name: "걷기", minutes: 10, reps: 0 },
    ],
  },
  {
    title: "피아노 12분 손풀기",
    category: "piano",
    icon: "music",
    color: CATEGORIES.piano.color,
    priority: 2,
    days: [1, 2, 3, 4, 5],
    time: "21:15",
    tinyAction: "오른손 C장조 스케일 1회",
    baseAction: "스케일 5분, 느린 반복 5분, 양손 2분",
    stretchAction: "짧은 곡 4마디 반복 10회",
    cue: "보컬 연습 체크를 마치면",
    place: "피아노 앞",
    action: "의자에 앉아 오른손 C장조 스케일 1회만 친다",
    contract: "곡을 끝내는 날보다 건반 앞에 앉는 날을 늘린다.",
    obstacles: [
      { name: "귀찮음", action: "의자에 앉아 첫 음만 누르고 시작으로 인정한다." },
      { name: "두려움", action: "템포를 절반으로 낮추고 틀려도 멈추지 않는다." },
      { name: "피곤함", action: "오른손만 한 번 치고 종료한다." },
    ],
    steps: [
      { name: "오른손 스케일", minutes: 2, reps: 0 },
      { name: "왼손 스케일", minutes: 2, reps: 0 },
      { name: "느린 구간 반복", minutes: 5, reps: 0 },
      { name: "양손 연결", minutes: 3, reps: 0 },
    ],
  },
];

function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function icon(name, label = "") {
  const paths = ICONS[name] || ICONS.spark;
  return `<svg class="icon" aria-hidden="${label ? "false" : "true"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function iconValue(value, fallback = "spark") {
  return ICONS[value] ? value : fallback;
}

function defaultIconForCategory(category = "custom") {
  return iconValue(CATEGORIES[category]?.icon, CATEGORIES.custom.icon);
}

function routineIcon(routine) {
  return iconValue(routine?.icon, defaultIconForCategory(routine?.category));
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function priorityValue(value) {
  const raw = typeof value === "object" ? value?.priority : value;
  const priority = Number(raw ?? 2);
  return PRIORITY_OPTIONS.some((option) => option.value === priority) ? priority : 2;
}

function priorityMeta(value) {
  const priority = priorityValue(value);
  return PRIORITY_OPTIONS.find((option) => option.value === priority) || PRIORITY_OPTIONS[1];
}

function sortModeValue(value) {
  return SORT_OPTIONS.some((option) => option.value === value) ? value : "priority";
}

function currentSortMode() {
  return sortModeValue(app.settings?.sortMode);
}

function reviewRangeValue(value) {
  return REVIEW_RANGES.some((range) => range.value === value) ? value : "week";
}

function currentReviewRange() {
  app.reviewRange = reviewRangeValue(app.reviewRange);
  return app.reviewRange;
}

function routineOrderValue(routine) {
  const order = Number(routine?.order);
  if (Number.isFinite(order)) return order;
  const created = Date.parse(routine?.createdAt || "");
  if (Number.isFinite(created)) return created;
  return 0;
}

function nextRoutineOrder() {
  return (
    app.routines.reduce((max, routine) => Math.max(max, routineOrderValue(routine)), 0) +
    REORDER_STEP
  );
}

function compareByManualOrder(a, b) {
  return (
    routineOrderValue(a) - routineOrderValue(b) ||
    `${a.time}-${a.title}`.localeCompare(`${b.time}-${b.title}`, "ko")
  );
}

function compareByPriority(a, b) {
  return (
    priorityValue(a) - priorityValue(b) ||
    `${a.time}-${a.title}`.localeCompare(`${b.time}-${b.title}`, "ko") ||
    compareByManualOrder(a, b)
  );
}

function compareByTime(a, b) {
  return (
    `${a.time}-${a.title}`.localeCompare(`${b.time}-${b.title}`, "ko") ||
    priorityValue(a) - priorityValue(b) ||
    compareByManualOrder(a, b)
  );
}

function cleanText(value) {
  return String(value || "").trim();
}

function inferCategory(title, selectedCategory) {
  if (selectedCategory && selectedCategory !== "custom") return selectedCategory;
  const text = title.toLowerCase();
  if (/(보컬|히싱|호흡|립트릴|발성|노래|vocal|sing)/i.test(text)) return "vocal";
  if (/(피아노|건반|스케일|악보|piano|keyboard)/i.test(text)) return "piano";
  if (/(운동|스트레칭|스쿼트|푸시업|걷기|헬스|fitness|workout)/i.test(text)) {
    return "fitness";
  }
  return selectedCategory || "custom";
}

function defaultsForRoutine(title, category, tinyAction) {
  const safeTitle = cleanText(title) || "새 루틴";
  const tiny = cleanText(tinyAction) || `${safeTitle} 1분`;
  const placeByCategory = {
    vocal: "조용한 연습 자리",
    fitness: "바로 움직일 수 있는 자리",
    piano: "피아노 앞",
    custom: "지금 있는 자리",
  };

  return {
    tinyAction: tiny,
    baseAction: `${tiny} 후 3분 더 하기`,
    stretchAction: `${safeTitle} 10분`,
    cue: "앱을 열면",
    place: placeByCategory[category] || placeByCategory.custom,
    action: `${tiny}부터 시작한다`,
    contract: "오늘은 최소 행동만 해도 약속을 지킨 것이다.",
    steps: [{ id: uid("step"), name: tiny, minutes: 1, reps: 0 }],
    obstacles: [
      { name: "귀찮음", action: `${tiny}만 하고 종료한다.` },
      { name: "두려움", action: "완성도 대신 시작 여부만 기록한다." },
      { name: "피곤함", action: "앉아서 한 번만 수행한다." },
    ],
  };
}

function renderPriorityChoices(currentPriority, inputType = "radio", routineId = "") {
  const current = priorityValue(currentPriority);
  return PRIORITY_OPTIONS.map((option) => {
    const active = current === option.value;
    if (inputType === "button") {
      return `
        <button class="priority-choice priority-${option.tone} ${active ? "is-active" : ""}"
          data-action="set-priority"
          data-id="${escapeHtml(routineId)}"
          data-priority="${option.value}"
          aria-pressed="${active}">
          <span>${escapeHtml(option.short)}</span>${escapeHtml(option.label)}
        </button>
      `;
    }

    return `
      <label class="priority-choice priority-${option.tone}">
        <input type="radio" name="priority" value="${option.value}" ${active ? "checked" : ""} />
        <span>${escapeHtml(option.short)}</span>${escapeHtml(option.label)}
      </label>
    `;
  }).join("");
}

function renderIconPicker(currentIcon = "", category = "custom") {
  const checkedIcon = ICONS[currentIcon] ? currentIcon : "";
  const autoIcon = defaultIconForCategory(category);
  return `
    <div class="icon-picker-grid" role="radiogroup" aria-label="루틴 아이콘">
      <label class="icon-choice">
        <input type="radio" name="icon" value="auto" ${!checkedIcon ? "checked" : ""} />
        ${icon(autoIcon)}
        <span>자동</span>
      </label>
      ${ROUTINE_ICONS.map(
        (item) => `
          <label class="icon-choice">
            <input type="radio" name="icon" value="${escapeHtml(item.value)}" ${checkedIcon === item.value ? "checked" : ""} />
            ${icon(item.value)}
            <span>${escapeHtml(item.label)}</span>
          </label>
        `
      ).join("")}
    </div>
  `;
}

function stepNumber(value, max = 240) {
  const number = Math.round(Number(value) || 0);
  return Math.max(0, Math.min(max, number));
}

function renderStepEditorRow(step = {}, index = 0) {
  const name = cleanText(step.name);
  const minutes = stepNumber(step.minutes, 240);
  const reps = stepNumber(step.reps, 999);
  return `
    <article class="step-editor-row" data-step-editor-row>
      <input type="hidden" name="stepId" value="${escapeHtml(step.id || "")}" />
      <span class="step-editor-index" aria-hidden="true">${index + 1}</span>
      <label class="step-editor-name">
        <span>단계 이름</span>
        <input name="stepName" autocomplete="off" value="${escapeHtml(name)}" placeholder="예: 히싱, 오른손 스케일" />
      </label>
      <div class="step-editor-measures">
        ${renderStepNumberField("분", "stepMinutes", minutes, 240)}
        ${renderStepNumberField("횟수", "stepReps", reps, 999)}
      </div>
      <button type="button" class="icon-btn danger step-editor-delete" data-action="delete-editor-step" aria-label="단계 삭제">
        ${icon("trash")}
      </button>
    </article>
  `;
}

function renderStepNumberField(label, name, value, max) {
  return `
    <label class="step-number-field">
      <span>${escapeHtml(label)}</span>
      <div class="step-number-control">
        <button type="button" class="step-number-btn" data-action="adjust-editor-step" data-field="${escapeHtml(name)}" data-delta="-1" aria-label="${escapeHtml(label)} 줄이기">${icon("minus")}</button>
        <input name="${escapeHtml(name)}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${stepNumber(value, max)}" />
        <button type="button" class="step-number-btn" data-action="adjust-editor-step" data-field="${escapeHtml(name)}" data-delta="1" aria-label="${escapeHtml(label)} 늘리기">${icon("plus")}</button>
      </div>
    </label>
  `;
}

function renderStepEditor(steps = []) {
  const rows = steps.length ? steps : [{ name: "", minutes: 1, reps: 0 }];
  return `
    <section class="step-editor" aria-label="실행 단계">
      <div class="step-editor-head">
        <div>
          <span>실행 단계</span>
          <small>수행할 순서대로 적고 분 또는 횟수를 지정하세요.</small>
        </div>
        <button type="button" class="ghost-action" data-action="add-editor-step">
          ${icon("plus")}<span>단계 추가</span>
        </button>
      </div>
      <div class="step-editor-list" data-step-editor-list>
        ${rows.map(renderStepEditorRow).join("")}
      </div>
    </section>
  `;
}

function editorPreviewFromRoutine(routine) {
  const category = inferCategory(routine.title, routine.category || "custom");
  const categoryMeta = CATEGORIES[category] || CATEGORIES.custom;
  const title = cleanText(routine.title) || "새 루틴";
  const defaults = defaultsForRoutine(title, category, routine.tinyAction);
  const priority = priorityMeta(routine);
  return {
    title,
    category,
    categoryLabel: categoryMeta.label,
    iconName: routine.icon ? routineIcon(routine) : defaultIconForCategory(category),
    color: routine.color || categoryMeta.color,
    priority,
    time: routine.time || "20:00",
    daysLabel: scheduleLabel({ days: routine.days?.length ? routine.days : [1, 2, 3, 4, 5] }),
    action: cleanText(routine.tinyAction) || defaults.tinyAction,
  };
}

function editorPreviewFromForm(form) {
  const formData = new FormData(form);
  const title = cleanText(formData.get("title")) || "새 루틴";
  const category = inferCategory(title, formData.get("category") || "custom");
  const categoryMeta = CATEGORIES[category] || CATEGORIES.custom;
  const iconChoice = formData.get("icon");
  const days = formData.getAll("days").map(Number);
  const tinyAction = cleanText(formData.get("tinyAction"));
  const defaults = defaultsForRoutine(title, category, tinyAction);
  const explicitIcon = iconChoice && iconChoice !== "auto" ? iconValue(iconChoice, defaultIconForCategory(category)) : "";

  return {
    title,
    category,
    categoryLabel: categoryMeta.label,
    iconName: explicitIcon || defaultIconForCategory(category),
    color: categoryMeta.color,
    priority: priorityMeta(formData.get("priority")),
    time: formData.get("time") || "20:00",
    daysLabel: scheduleLabel({ days: days.length ? days : [1, 2, 3, 4, 5] }),
    action: tinyAction || defaults.tinyAction,
  };
}

function renderEditorPreview(routine) {
  const preview = editorPreviewFromRoutine(routine);
  return `
    <div class="editor-preview" data-editor-preview style="--accent: ${escapeHtml(preview.color)}">
      <div class="category-mark" data-preview-icon>${icon(preview.iconName)}</div>
      <div class="editor-preview-copy">
        <span data-preview-meta>${escapeHtml(preview.categoryLabel)} · ${escapeHtml(preview.daysLabel)} · ${escapeHtml(preview.time)}</span>
        <strong data-preview-title>${escapeHtml(preview.title)}</strong>
        <small data-preview-action>첫 행동 · ${escapeHtml(preview.action)}</small>
      </div>
      <span class="priority-badge priority-${preview.priority.tone}" data-preview-priority>${escapeHtml(preview.priority.short)} · ${escapeHtml(preview.priority.label)}</span>
    </div>
  `;
}

function syncEditorPreview(form) {
  if (!form) return;
  const preview = editorPreviewFromForm(form);
  const root = form.querySelector("[data-editor-preview]");
  if (!root) return;

  root.style.setProperty("--accent", preview.color);
  const iconTarget = root.querySelector("[data-preview-icon]");
  if (iconTarget) iconTarget.innerHTML = icon(preview.iconName);
  const meta = root.querySelector("[data-preview-meta]");
  if (meta) meta.textContent = `${preview.categoryLabel} · ${preview.daysLabel} · ${preview.time}`;
  const title = root.querySelector("[data-preview-title]");
  if (title) title.textContent = preview.title;
  const action = root.querySelector("[data-preview-action]");
  if (action) action.textContent = `첫 행동 · ${preview.action}`;
  const priority = root.querySelector("[data-preview-priority]");
  if (priority) {
    priority.classList.remove("priority-high", "priority-medium", "priority-low");
    priority.classList.add(`priority-${preview.priority.tone}`);
    priority.textContent = `${preview.priority.short} · ${preview.priority.label}`;
  }
  const details = form.querySelector("[data-editor-details-summary]");
  if (details) details.textContent = `${preview.daysLabel} · ${preview.time}`;
}

function renderPriorityStepper(routine, variant = "compact") {
  const priority = priorityMeta(routine);
  const value = priorityValue(routine);
  return `
    <div class="priority-stepper ${variant}" data-priority-slot="${escapeHtml(routine.id)}" role="group" aria-label="${escapeHtml(routine.title)} 우선순위 조절">
      <button class="priority-triangle" data-action="adjust-priority" data-id="${escapeHtml(routine.id)}" data-direction="up" ${value <= 1 ? "disabled" : ""} aria-label="우선순위 올리기" title="우선순위 올리기">▲</button>
      <span class="priority-pill priority-${priority.tone}">${escapeHtml(priority.short)} · ${escapeHtml(priority.label)}</span>
      <button class="priority-triangle" data-action="adjust-priority" data-id="${escapeHtml(routine.id)}" data-direction="down" ${value >= 3 ? "disabled" : ""} aria-label="우선순위 내리기" title="우선순위 내리기">▼</button>
    </div>
  `;
}

function renderPriorityBadge(routine) {
  const priority = priorityMeta(routine);
  return `<span class="priority-badge priority-${priority.tone}">${escapeHtml(priority.short)} · ${escapeHtml(priority.label)}</span>`;
}

function renderSortSwitch(context = "routines") {
  const current = currentSortMode();
  return `
    <div class="sort-control">
      <span class="sort-label">${icon("bar")}정렬 기준</span>
      <div class="sort-switch" role="group" aria-label="루틴 정렬">
      ${SORT_OPTIONS.map(
        (option) => `
          <button
            class="${current === option.value ? "is-active" : ""}"
            data-action="set-sort-mode"
            data-mode="${option.value}"
            aria-pressed="${current === option.value}"
            title="${escapeHtml(option.hint)}">
            ${escapeHtml(option.label)}
          </button>
        `
      ).join("")}
      </div>
    </div>
    ${
      context === "routines"
        ? `<p class="drag-hint">${icon("grip")}<span>카드를 꾹 눌러 옮기면 내 순서로 저장됩니다.</span></p>`
        : ""
    }
  `;
}

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfYear(date) {
  return new Date(date.getFullYear(), 0, 1);
}

function daysBetween(startDate, endDate) {
  const days = [];
  for (
    let cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    cursor <= endDate;
    cursor = addDays(cursor, 1)
  ) {
    days.push(new Date(cursor));
  }
  return days;
}

function formatDateLabel(key) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(dateFromKey(key));
}

function normalizeRoutine(input) {
  const now = new Date().toISOString();
  const category = input.category || "custom";
  const rawIcon = input.icon === "auto" ? "" : String(input.icon || "");
  return {
    id: input.id || uid("routine"),
    title: input.title.trim(),
    category,
    icon: rawIcon ? iconValue(rawIcon, defaultIconForCategory(category)) : "",
    color: input.color || CATEGORIES[category]?.color || CATEGORIES.custom.color,
    priority: priorityValue(input.priority),
    order: Number.isFinite(Number(input.order)) ? Number(input.order) : Date.now(),
    active: input.active ?? true,
    days: input.days?.length ? input.days.map(Number) : [1, 2, 3, 4, 5],
    time: input.time || "20:00",
    tinyAction: input.tinyAction.trim(),
    baseAction: input.baseAction.trim(),
    stretchAction: input.stretchAction.trim(),
    cue: input.cue.trim(),
    place: input.place.trim(),
    action: input.action.trim(),
    contract: input.contract.trim(),
    obstacles: input.obstacles?.length
      ? input.obstacles
      : [
          { name: "귀찮음", action: "최소 버전만 하고 종료한다." },
          { name: "두려움", action: "완성도 대신 시작 여부만 기록한다." },
          { name: "피곤함", action: "앉아서 한 단계만 수행한다." },
        ],
    steps: input.steps?.length
      ? input.steps.map((step, index) => ({
          id: step.id || uid(`step-${index}`),
          name: step.name.trim(),
          minutes: Number(step.minutes || 0),
          reps: Number(step.reps || 0),
        }))
      : [{ id: uid("step"), name: input.tinyAction.trim(), minutes: 1, reps: 0 }],
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
}

function clonePreset(preset) {
  return normalizeRoutine({
    ...preset,
    id: uid("routine"),
    order: nextRoutineOrder(),
    steps: preset.steps.map((step) => ({ ...step, id: uid("step") })),
  });
}

function customPresets() {
  return Array.isArray(app.settings?.customPresets) ? app.settings.customPresets : [];
}

function presetCatalog() {
  return [
    ...PRESETS.map((preset, index) => ({
      ...preset,
      presetId: `builtin-${index}`,
      source: "builtin",
    })),
    ...customPresets().map((preset) => ({
      ...preset,
      presetId: preset.id,
      source: "custom",
    })),
  ];
}

function normalizePreset(input) {
  const normalized = normalizeRoutine({
    ...input,
    id: input.id || uid("preset"),
    order: 0,
    active: true,
  });
  return {
    ...normalized,
    id: input.id || normalized.id,
    source: "custom",
  };
}

function isDueOn(routine, key) {
  if (!routine.active) return false;
  return routine.days.includes(dateFromKey(key).getDay());
}

function checkinFor(routineId, key) {
  return app.checkins.find(
    (checkin) => checkin.routineId === routineId && checkin.date === key
  );
}

function completedCheckin(checkin) {
  return checkin && ["done", "partial"].includes(checkin.status);
}

function scheduleLabel(routine) {
  const days = [...new Set(routine.days.map(Number))].sort((a, b) => a - b);
  const key = days.join(",");
  if (key === "0,1,2,3,4,5,6") return "매일";
  if (key === "1,2,3,4,5") return "평일";
  if (key === "0,6") return "주말";
  return WEEKDAYS.filter((day) => days.includes(day.value))
    .map((day) => day.label)
    .join(" ");
}

function missedYesterday(routine) {
  const yesterdayKey = dateKey(addDays(new Date(), -1));
  return isDueOn(routine, yesterdayKey) && !checkinFor(routine.id, yesterdayKey);
}

function recommendedLevel(routine) {
  return missedYesterday(routine) ? "tiny" : "base";
}

function levelLabel(level) {
  return { tiny: "최소", base: "기본", stretch: "확장" }[level] || "기본";
}

function levelAction(routine, level) {
  if (level === "tiny") return routine.tinyAction;
  if (level === "stretch") return routine.stretchAction;
  return routine.baseAction;
}

function statusLabel(status) {
  return {
    done: "완료",
    partial: "부분완료",
    skipped: "건너뜀",
  }[status] || "대기";
}

function routineSort(a, b, mode = currentSortMode()) {
  if (mode === "manual") return compareByManualOrder(a, b);
  if (mode === "time") return compareByTime(a, b);
  return compareByPriority(a, b);
}

function sortedRoutines(routines, mode = currentSortMode()) {
  return [...routines].sort((a, b) => routineSort(a, b, mode));
}

async function loadState() {
  await initStorage();
  app.settings = await getSettings();
  app.routines = sortedRoutines(await getRoutines());
  app.checkins = await getCheckins();

  if (!app.settings.seeded && app.routines.length === 0) {
    app.routines = PRESETS.map((preset, index) =>
      normalizeRoutine({
        ...preset,
        id: uid("routine"),
        order: (index + 1) * REORDER_STEP,
        steps: preset.steps.map((step) => ({ ...step, id: uid("step") })),
      })
    );
    await saveRoutines(app.routines);
    app.settings = await saveSettings({ ...app.settings, seeded: true });
  }
}

async function refreshState(options = {}) {
  app.settings = await getSettings();
  app.routines = sortedRoutines(await getRoutines());
  app.checkins = await getCheckins();
  render({ motion: options.motion || "idle" });
}

function setRenderMotion(mode = "idle") {
  if (app.renderMotionTimerId) {
    window.clearTimeout(app.renderMotionTimerId);
    app.renderMotionTimerId = null;
  }

  document.documentElement.dataset.renderMotion = mode;
  if (mode === "idle") return;

  app.renderMotionTimerId = window.setTimeout(() => {
    if (document.documentElement.dataset.renderMotion === mode) {
      document.documentElement.dataset.renderMotion = "idle";
    }
    app.renderMotionTimerId = null;
  }, RENDER_MOTION_MS);
}

function render(options = {}) {
  const motion = options.motion || (app.renderedOnce ? "idle" : "entry");
  setRenderMotion(motion);
  renderToday();
  renderRoutines();
  renderReview();
  renderSettings();
  renderNav();
  renderModal();
  renderDialog();
  renderToast();
  app.renderedOnce = true;
}

function renderNav() {
  document.documentElement.dataset.navDirection = app.navDirection;

  document.querySelectorAll("[data-tab-target]").forEach((button) => {
    const active = button.dataset.tabTarget === app.activeTab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });

  document.querySelectorAll(".view").forEach((view) => {
    view.hidden = view.id !== `${app.activeTab}-view`;
  });
}

function setActiveTab(tab, direction = "") {
  if (!TAB_ORDER.includes(tab) || tab === app.activeTab) return false;
  const previousIndex = TAB_ORDER.indexOf(app.activeTab);
  const nextIndex = TAB_ORDER.indexOf(tab);
  app.navDirection = direction || (nextIndex > previousIndex ? "forward" : "back");
  app.activeTab = tab;
  setRenderMotion(app.navDirection === "back" ? "nav-back" : "nav-forward");
  renderNav();
  window.scrollTo({ top: 0, behavior: "smooth" });
  return true;
}

function moveTab(offset) {
  const currentIndex = TAB_ORDER.indexOf(app.activeTab);
  const nextIndex = Math.min(Math.max(currentIndex + offset, 0), TAB_ORDER.length - 1);
  if (nextIndex === currentIndex) return false;
  return setActiveTab(TAB_ORDER[nextIndex], offset > 0 ? "forward" : "back");
}

function handleAppBack() {
  if (app.dialog) {
    resolveDialog(false);
    return true;
  }

  if (app.reorder) {
    cancelReorder();
    return true;
  }

  if (app.modal) {
    dismissModalWithAnimation();
    return true;
  }

  const currentIndex = TAB_ORDER.indexOf(app.activeTab);
  if (currentIndex > 0) {
    return setActiveTab(TAB_ORDER[currentIndex - 1], "back");
  }

  return false;
}

window.SmallRoutineBack = handleAppBack;

function renderToday() {
  const todayKey = dateKey();
  const due = sortedRoutines(app.routines.filter((routine) => isDueOn(routine, todayKey)));
  const doneCount = due.filter((routine) =>
    completedCheckin(checkinFor(routine.id, todayKey))
  ).length;
  const progress = due.length ? Math.round((doneCount / due.length) * 100) : 0;
  const missed = getMissedItems(3);
  const nextRoutine = due.find((routine) => !completedCheckin(checkinFor(routine.id, todayKey)));

  document.querySelector("#today-view").innerHTML = `
    <section class="today-panel first-band">
      <div class="today-panel-head">
        <div>
          <p class="eyebrow">${escapeHtml(formatDateLabel(todayKey))}</p>
          <h1>오늘 할 일</h1>
          <p>${due.length ? "작은 행동부터 처리합니다." : "오늘 예정된 루틴이 없습니다."}</p>
        </div>
        <button class="primary-action" data-action="open-editor">
          ${icon("plus")}<span>루틴 추가</span>
        </button>
      </div>
      <div class="today-progress-card">
        <div>
          <span class="metric-label">진행</span>
          <strong>${doneCount}/${due.length}</strong>
        </div>
        <div class="today-meter">
          <span style="width: ${progress}%"></span>
        </div>
        <small>${progress}% 완료</small>
      </div>
      ${
        nextRoutine
          ? `<div class="today-focus-card" style="--accent: ${escapeHtml(nextRoutine.color)}">
              <span>다음 행동</span>
              <strong>${escapeHtml(levelAction(nextRoutine, recommendedLevel(nextRoutine)))}</strong>
              <button class="primary-action" data-action="start-routine" data-id="${nextRoutine.id}">
                ${icon("play")}<span>시작</span>
              </button>
            </div>`
          : due.length
            ? `<div class="today-focus-card is-complete" style="--accent: var(--teal)">
                <span>오늘 완료</span>
                <strong>예정된 루틴을 모두 처리했습니다</strong>
                <small>다음 루틴은 내일 목록에서 이어집니다.</small>
              </div>`
          : ""
      }
    </section>

    <section class="content-band">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Today</p>
          <h2>루틴 목록</h2>
        </div>
        <span class="section-note" data-sort-note>${escapeHtml(SORT_OPTIONS.find((option) => option.value === currentSortMode())?.label || "우선순위")} 순</span>
      </div>
      ${
        due.length
          ? `<div class="routine-stack">${due.map(renderTodayCard).join("")}</div>`
          : renderEmptyState("오늘 예정된 루틴이 없습니다", "루틴 만들기에서 새 약속을 추가해 보세요.")
      }
    </section>

    ${
      missed.length
        ? `<section class="content-band">
            <div class="section-heading compact">
              <div>
                <p class="eyebrow">Recovery</p>
                <h2>지연된 항목</h2>
              </div>
            </div>
            <div class="missed-list">${missed.map(renderMissedItem).join("")}</div>
          </section>`
        : ""
    }
  `;
}

function renderTodayCard(routine) {
  const checkin = checkinFor(routine.id, dateKey());
  const category = CATEGORIES[routine.category] || CATEGORIES.custom;
  const level = recommendedLevel(routine);
  const priority = priorityMeta(routine);
  const statusClass = checkin ? `status-${checkin.status}` : "status-waiting";
  const stepSummary = routine.steps
    .slice(0, 3)
    .map((step) => step.name)
    .join(", ");

  return `
    <article class="routine-card today-card priority-${priority.tone}" data-routine-id="${routine.id}" style="--accent: ${escapeHtml(routine.color)}">
      <div class="card-top">
        <div class="category-mark" aria-hidden="true">${icon(routineIcon(routine))}</div>
        <div class="card-title-block">
          <p>${escapeHtml(category.label)} · ${escapeHtml(routine.time)}</p>
          <h3>${escapeHtml(routine.title)}</h3>
          <span class="inline-status ${statusClass}">${escapeHtml(statusLabel(checkin?.status))}</span>
        </div>
        ${renderPriorityBadge(routine)}
      </div>
      <div class="next-action">
        <span>${escapeHtml(levelLabel(level))} 행동</span>
        <strong>${escapeHtml(levelAction(routine, level))}</strong>
        <p>${escapeHtml(stepSummary)}</p>
      </div>
      <div class="card-actions">
        <button class="primary-action" data-action="start-routine" data-id="${routine.id}">
          ${icon("play")}<span>시작</span>
        </button>
        <button class="icon-btn" title="완료" aria-label="완료" data-action="quick-check" data-status="done" data-id="${routine.id}">
          ${icon("check")}
        </button>
      </div>
    </article>
  `;
}

function getMissedItems(daysBack) {
  const today = dateKey();
  const items = [];
  for (let offset = 1; offset <= daysBack; offset += 1) {
    const key = dateKey(addDays(new Date(), -offset));
    app.routines.forEach((routine) => {
      if (isDueOn(routine, key) && !checkinFor(routine.id, key)) {
        items.push({ routine, key, today });
      }
    });
  }
  return items.slice(0, 5);
}

function renderMissedItem({ routine, key }) {
  return `
    <article class="missed-item">
      <div>
        <strong>${escapeHtml(routine.title)}</strong>
        <p>${escapeHtml(formatDateLabel(key))} · 다음 시작은 ${escapeHtml(routine.tinyAction)}</p>
      </div>
      <button class="ghost-action" data-action="start-routine" data-id="${routine.id}">
        ${icon("refresh")}<span>복구</span>
      </button>
    </article>
  `;
}

function renderRoutines() {
  const routineList = app.routines.length
    ? app.routines.map(renderRoutineManageCard).join("")
    : renderEmptyState("아직 루틴이 없습니다", "프리셋을 추가하거나 직접 루틴을 만들어 보세요.");
  const presets = presetCatalog();

  document.querySelector("#routines-view").innerHTML = `
    <section class="content-band first-band">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Routine</p>
          <h2>내 약속</h2>
        </div>
        <button class="primary-action" data-action="open-editor">
          ${icon("plus")}<span>직접 만들기</span>
        </button>
      </div>
      ${renderSortSwitch("routines")}
      <div class="routine-stack manage-stack" data-reorderable="true">${routineList}</div>
    </section>

    <section class="content-band preset-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Presets</p>
          <h2>프리셋</h2>
        </div>
        <button class="primary-action" data-action="open-preset-editor">
          ${icon("plus")}<span>프리셋 만들기</span>
        </button>
      </div>
      <div class="preset-grid">
        ${presets.map(renderPresetCard).join("")}
      </div>
    </section>
  `;
}

function renderPresetCard(preset) {
  const category = CATEGORIES[preset.category] || CATEGORIES.custom;
  const isCustom = preset.source === "custom";
  return `
    <article class="preset-card" style="--accent: ${escapeHtml(preset.color)}">
      <div class="category-mark">${icon(routineIcon(preset))}</div>
      ${isCustom ? `<span class="preset-badge">내 프리셋</span>` : ""}
      <h3>${escapeHtml(preset.title)}</h3>
      <p>${escapeHtml(preset.tinyAction)}</p>
      <div class="preset-actions">
        <button class="ghost-action" data-action="add-preset" data-preset-id="${escapeHtml(preset.presetId)}">
          ${icon("plus")}<span>루틴 추가</span>
        </button>
        ${
          isCustom
            ? `<button class="icon-btn danger" title="프리셋 삭제" aria-label="프리셋 삭제" data-action="delete-preset" data-preset-id="${escapeHtml(preset.presetId)}">${icon("trash")}</button>`
            : ""
        }
      </div>
    </article>
  `;
}

function renderRoutineManageCard(routine) {
  const category = CATEGORIES[routine.category] || CATEGORIES.custom;
  const priority = priorityMeta(routine);
  const activeStatus = routine.active
    ? ""
    : `<span class="inline-status status-skipped">중지</span>`;
  const schedule = scheduleLabel(routine);

  return `
    <article class="routine-card manage-card priority-${priority.tone}" data-routine-id="${routine.id}" style="--accent: ${escapeHtml(routine.color)}">
      <div class="card-top">
        <div class="category-mark">${icon(routineIcon(routine))}</div>
        <div class="card-title-block">
          <p>${escapeHtml(category.label)} · ${escapeHtml(schedule)} · ${escapeHtml(routine.time)}</p>
          <h3>${escapeHtml(routine.title)}</h3>
          ${activeStatus}
        </div>
        ${renderPriorityStepper(routine)}
      </div>
      <div class="routine-brief">
        <p><span>첫 행동</span>${escapeHtml(routine.tinyAction)}</p>
        <p><span>기본</span>${escapeHtml(routine.baseAction)}</p>
      </div>
      <div class="card-actions">
        <button class="ghost-action" data-action="edit-routine" data-id="${routine.id}">
          ${icon("edit")}<span>수정</span>
        </button>
      </div>
    </article>
  `;
}

function renderReview() {
  const range = currentReviewRange();
  const stats = reviewStats(range);
  const missed = Object.entries(stats.missedByRoutine)
    .map(([routineId, count]) => ({
      routine: app.routines.find((routine) => routine.id === routineId),
      count,
    }))
    .filter((item) => item.routine)
    .sort((a, b) => b.count - a.count);

  document.querySelector("#review-view").innerHTML = `
    <section class="content-band first-band">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Review</p>
          <h2>${escapeHtml(stats.title)}</h2>
        </div>
      </div>
      ${renderReviewRangeControl(range)}
      <p class="period-note">${escapeHtml(stats.caption)}</p>
      <div class="overview-grid">
        <div class="metric-tile large">
          <span class="metric-label">성공률</span>
          <strong>${stats.rate}%</strong>
          <div class="meter"><span style="width: ${stats.rate}%"></span></div>
        </div>
        <div class="metric-tile large">
          <span class="metric-label">실행 기록</span>
          <strong>${stats.completed}/${stats.scheduled}</strong>
          <p>부분완료도 재진입 성공으로 계산했습니다.</p>
        </div>
      </div>
      <div class="review-strip is-${escapeHtml(range)}">
        ${stats.units.map(renderReviewUnit).join("")}
      </div>
    </section>

    <section class="content-band">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Adjust</p>
          <h2>${range === "week" ? "더 작게 만들기" : "자주 놓친 루틴"}</h2>
        </div>
      </div>
      ${
        missed.length
          ? missed.map(renderSuggestion).join("")
          : `<p class="quiet-line">선택한 기간에는 조정이 필요한 루틴이 보이지 않습니다.</p>`
      }
    </section>
  `;
}

function renderReviewRangeControl(current) {
  return `
    <div class="review-range-control" role="group" aria-label="리뷰 기간">
      ${REVIEW_RANGES.map(
        (range) => `
          <button
            class="${current === range.value ? "is-active" : ""}"
            data-action="set-review-range"
            data-range="${range.value}"
            aria-pressed="${current === range.value}">
            ${escapeHtml(range.label)}
          </button>
        `
      ).join("")}
    </div>
  `;
}

function reviewPeriod(range) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (range === "month") {
    return {
      start: startOfMonth(end),
      end,
      title: "이번 달",
      caption: `${end.getMonth() + 1}월 1일부터 오늘까지`,
    };
  }
  if (range === "year") {
    return {
      start: startOfYear(end),
      end,
      title: "올해",
      caption: `${end.getFullYear()}년 1월부터 오늘까지`,
    };
  }
  return {
    start: addDays(end, -6),
    end,
    title: "지난 7일",
    caption: "최근 7일의 루틴 실행 흐름",
  };
}

function dayReviewStats(key, todayKey) {
  const due = app.routines.filter((routine) => isDueOn(routine, key));
  const done = due.filter((routine) => completedCheckin(checkinFor(routine.id, key)));
  const missedRoutineIds = [];
  due.forEach((routine) => {
    if (key < todayKey && !checkinFor(routine.id, key)) {
      missedRoutineIds.push(routine.id);
    }
  });
  return {
    key,
    scheduled: due.length,
    completed: done.length,
    missedRoutineIds,
    rate: due.length ? Math.round((done.length / due.length) * 100) : 0,
  };
}

function reviewStats(rangeValue = currentReviewRange()) {
  const range = reviewRangeValue(rangeValue);
  const period = reviewPeriod(range);
  const todayKey = dateKey(period.end);
  const dayStats = daysBetween(period.start, period.end).map((date) =>
    dayReviewStats(dateKey(date), todayKey)
  );
  const missedByRoutine = {};
  let scheduled = dayStats.reduce((sum, day) => sum + day.scheduled, 0);
  let completed = dayStats.reduce((sum, day) => sum + day.completed, 0);

  dayStats.forEach((day) => {
    day.missedRoutineIds.forEach((routineId) => {
      missedByRoutine[routineId] = (missedByRoutine[routineId] || 0) + 1;
    });
  });

  const units =
    range === "year"
      ? yearReviewUnits(dayStats)
      : dayStats.map((day) => ({
          ...day,
          label:
            range === "week"
              ? new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(dateFromKey(day.key))
              : String(dateFromKey(day.key).getDate()),
          detail:
            range === "week"
              ? new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric" }).format(dateFromKey(day.key))
              : new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(dateFromKey(day.key)),
          title: day.key,
        }));

  return {
    title: period.title,
    caption: period.caption,
    scheduled,
    completed,
    rate: scheduled ? Math.round((completed / scheduled) * 100) : 0,
    missedByRoutine,
    units,
  };
}

function yearReviewUnits(dayStats) {
  const firstDate = dayStats.length ? dateFromKey(dayStats[0].key) : new Date();
  const year = firstDate.getFullYear();
  const monthMap = new Map(
    Array.from({ length: 12 }, (_, month) => [
      month,
      {
        label: `${month + 1}월`,
        scheduled: 0,
        completed: 0,
        title: `${year}-${String(month + 1).padStart(2, "0")}`,
      },
    ])
  );
  dayStats.forEach((day) => {
    const date = dateFromKey(day.key);
    const month = date.getMonth();
    const unit = monthMap.get(month);
    unit.scheduled += day.scheduled;
    unit.completed += day.completed;
  });
  return [...monthMap.values()].map((unit) => ({
    ...unit,
    detail: `${unit.completed}/${unit.scheduled}`,
    rate: unit.scheduled ? Math.round((unit.completed / unit.scheduled) * 100) : 0,
  }));
}

function renderReviewUnit(unit) {
  return `
    <div class="review-unit" title="${escapeHtml(unit.title || unit.key || unit.label)}">
      <span>${escapeHtml(unit.label)}</span>
      <div class="review-bar"><i style="height: ${unit.rate}%"></i></div>
      <small>${escapeHtml(unit.detail || `${unit.completed}/${unit.scheduled}`)}</small>
    </div>
  `;
}

function renderSuggestion({ routine, count }) {
  return `
    <article class="suggestion" style="--accent: ${escapeHtml(routine.color)}">
      <div>
        <strong>${escapeHtml(routine.title)}</strong>
        <p>${count}번 놓쳤습니다. 다음 시작은 "${escapeHtml(routine.tinyAction)}"만 남겨두세요.</p>
      </div>
      <button class="ghost-action" data-action="edit-routine" data-id="${routine.id}">
        ${icon("edit")}<span>조정</span>
      </button>
    </article>
  `;
}

function renderSettings() {
  const storageName = "IndexedDB 우선, localStorage fallback";
  const isAndroidApp = document.documentElement.classList.contains("android-shell");
  document.querySelector("#settings-view").innerHTML = `
    <section class="content-band first-band">
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Settings</p>
          <h2>앱 설정</h2>
        </div>
      </div>
      <div class="settings-list">
        ${
          isAndroidApp
            ? `<div class="setting-row">
                <div>
                  <strong>앱 모드</strong>
                  <p>Android 앱으로 실행 중입니다.</p>
                </div>
                <span class="setting-status">${icon("check")}설치됨</span>
              </div>`
            : `<div class="setting-row">
                <div>
                  <strong>홈 화면 설치</strong>
                  <p>안드로이드 Chrome에서 설치하면 앱처럼 열립니다.</p>
                </div>
                <button class="primary-action" data-action="install-app">
                  ${icon("download")}<span>설치</span>
                </button>
              </div>`
        }
        <div class="setting-row">
          <div>
            <strong>데이터 보관</strong>
            <p>${escapeHtml(storageName)} · ${escapeHtml(app.settings?.timezone || "local")}</p>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <strong>백업</strong>
            <p>루틴과 체크인을 JSON으로 내보내거나 가져옵니다.</p>
          </div>
          <div class="button-pair">
            <button class="ghost-action" data-action="export-data">${icon("download")}<span>내보내기</span></button>
            <button class="ghost-action" data-action="import-click">${icon("upload")}<span>가져오기</span></button>
            <input id="import-file" class="visually-hidden" type="file" accept="application/json" />
          </div>
        </div>
        <div class="setting-row danger-row">
          <div>
            <strong>초기화</strong>
            <p>로컬 루틴과 기록을 모두 지웁니다.</p>
          </div>
          <button class="ghost-action danger" data-action="clear-data">${icon("trash")}<span>초기화</span></button>
        </div>
      </div>
    </section>
  `;
}

function renderEmptyState(title, body) {
  return `
    <div class="empty-state">
      <div class="category-mark">${icon("spark")}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(body)}</p>
    </div>
  `;
}

function renderSheetHandle() {
  return `<div class="sheet-grabber" data-sheet-drag-handle aria-hidden="true"><span></span></div>`;
}

function renderModal() {
  const root = document.querySelector("#modal-root");
  if (!app.modal) {
    clearSheetDismissState();
    root.innerHTML = "";
    root.hidden = true;
    return;
  }

  root.hidden = false;
  if (app.modal.type === "runner") {
    root.innerHTML = renderRunnerModal();
  } else if (app.modal.type === "editor") {
    root.innerHTML = renderEditorModal(app.modal.routine);
  } else if (app.modal.type === "preset-editor") {
    root.innerHTML = renderEditorModal(null, { presetMode: true });
  } else if (app.modal.type === "backup-export") {
    root.innerHTML = renderBackupExportModal(app.modal.text || "");
  } else if (app.modal.type === "backup-import") {
    root.innerHTML = renderBackupImportModal();
  }
}

function renderDialog() {
  const root = document.querySelector("#dialog-root");
  if (!root) return;

  if (!app.dialog) {
    root.innerHTML = "";
    root.hidden = true;
    return;
  }

  const dialog = app.dialog;
  const tone = dialog.tone || "default";
  const iconName = dialog.iconName || (tone === "danger" ? "trash" : "check");
  const eyebrow = dialog.eyebrow || (tone === "danger" ? "Confirm" : "Notice");

  root.hidden = false;
  root.innerHTML = `
    <div class="dialog-backdrop" data-action="dialog-cancel"></div>
    <section class="confirm-dialog is-${escapeHtml(tone)}" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div class="dialog-icon" aria-hidden="true">${icon(iconName)}</div>
      <div class="dialog-copy">
        <p class="eyebrow">${escapeHtml(eyebrow)}</p>
        <h2 id="confirm-title">${escapeHtml(dialog.title)}</h2>
        <p>${escapeHtml(dialog.message)}</p>
        ${dialog.detail ? `<small>${escapeHtml(dialog.detail)}</small>` : ""}
      </div>
      <div class="dialog-actions">
        ${
          dialog.cancelText
            ? `<button class="ghost-action" data-action="dialog-cancel">${icon("x")}<span>${escapeHtml(dialog.cancelText)}</span></button>`
            : ""
        }
        <button class="${tone === "danger" ? "primary-action danger-action" : "primary-action"}" data-action="dialog-confirm">
          ${icon(dialog.confirmIcon || "check")}<span>${escapeHtml(dialog.confirmText || "확인")}</span>
        </button>
      </div>
    </section>
  `;
}

function renderToast() {
  const root = document.querySelector("#toast-root");
  if (!root) return;

  if (!app.toast) {
    root.innerHTML = "";
    root.hidden = true;
    return;
  }

  root.hidden = false;
  const toast = typeof app.toast === "string" ? { message: app.toast, type: "success" } : app.toast;
  const type = toast.type || "success";
  const iconName = type === "warning" ? "alert" : type === "danger" ? "trash" : "check";
  root.innerHTML = `
    <div class="toast toast-${escapeHtml(type)}" role="status">
      <span class="toast-icon" aria-hidden="true">${icon(iconName)}</span>
      <span class="toast-message">${escapeHtml(toast.message)}</span>
    </div>
  `;
}

function showToast(message, type = "success") {
  app.toast = { message, type };
  window.clearTimeout(app.toastTimerId);
  renderToast();
  app.toastTimerId = window.setTimeout(() => {
    app.toast = null;
    renderToast();
  }, 2200);
}

function resolveDialog(result) {
  const resolver = app.dialogResolver;
  app.dialog = null;
  app.dialogResolver = null;
  renderDialog();
  if (resolver) resolver(result);
}

function openDialog(options) {
  if (app.dialogResolver) resolveDialog(false);
  return new Promise((resolve) => {
    app.dialogResolver = resolve;
    app.dialog = {
      title: options.title || "확인",
      message: options.message || "",
      detail: options.detail || "",
      eyebrow: options.eyebrow || "",
      confirmText: options.confirmText || "확인",
      cancelText: options.cancelText ?? "취소",
      confirmIcon: options.confirmIcon || "check",
      iconName: options.iconName || "",
      tone: options.tone || "default",
    };
    renderDialog();
  });
}

function showNotice(options) {
  return openDialog({
    ...options,
    cancelText: "",
    confirmText: options.confirmText || "확인",
  });
}

function renderRunnerModal() {
  const routine = app.runner.routine;
  const category = CATEGORIES[routine.category] || CATEGORIES.custom;
  const elapsed = formatSeconds(app.runner.elapsedSeconds);
  const steps = routine.steps.map((step) => {
    const checked = app.runner.completedStepIds.has(step.id);
    const detail = [
      step.minutes ? `${step.minutes}분` : "",
      step.reps ? `${step.reps}회` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return `
      <label class="step-row">
        <input class="step-input" type="checkbox" data-action="toggle-step" data-step-id="${step.id}" ${checked ? "checked" : ""} />
        <span class="step-check" aria-hidden="true">${icon("check")}</span>
        <span class="step-name">${escapeHtml(step.name)}</span>
        <small>${escapeHtml(detail || "체크")}</small>
      </label>
    `;
  });

  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <section class="modal-panel" role="dialog" aria-modal="true" aria-label="루틴 실행">
      ${renderSheetHandle()}
      <button class="icon-btn modal-close" data-action="close-modal" aria-label="닫기">${icon("x")}</button>
      <div class="runner-head" style="--accent: ${escapeHtml(routine.color)}">
        <div class="category-mark">${icon(routineIcon(routine))}</div>
        <div>
          <p>${escapeHtml(category.label)} · ${escapeHtml(routine.place)}</p>
          <h2>${escapeHtml(routine.title)}</h2>
        </div>
      </div>
      <div class="segmented" role="group" aria-label="실행 크기">
        ${["tiny", "base", "stretch"]
          .map(
            (level) => `
          <button class="${app.runner.level === level ? "is-active" : ""}" data-action="set-level" data-level="${level}">
            ${escapeHtml(levelLabel(level))}
          </button>`
          )
          .join("")}
      </div>
      <div class="focus-action">
        <span>지금 할 일</span>
        <strong>${escapeHtml(levelAction(routine, app.runner.level))}</strong>
      </div>
      <div class="timer-tool">
        <strong data-runner-timer>${elapsed}</strong>
        <div class="button-pair">
          <button class="icon-btn" data-runner-timer-toggle data-action="${app.runner.running ? "pause-timer" : "start-timer"}" aria-label="${app.runner.running ? "일시정지" : "타이머 시작"}">
            ${app.runner.running ? icon("pause") : icon("play")}
          </button>
          <button class="icon-btn" data-action="reset-timer" aria-label="타이머 초기화">${icon("refresh")}</button>
        </div>
      </div>
      <div class="counter-tool">
        <span>횟수</span>
        <div>
          <button class="icon-btn" data-action="decrement-count" aria-label="횟수 줄이기">${icon("minus")}</button>
          <strong data-runner-count>${app.runner.count}</strong>
          <button class="icon-btn" data-action="increment-count" aria-label="횟수 늘리기">${icon("plus")}</button>
        </div>
      </div>
      <div class="step-list">${steps.join("")}</div>
      <label class="field-label">
        <span>메모</span>
        <textarea id="runner-note" rows="3" placeholder="오늘의 느낌이나 장애물을 짧게 기록"></textarea>
      </label>
      <div class="obstacle-strip">
        ${routine.obstacles
          .map(
            (item) => `
          <button data-action="use-obstacle" data-text="${escapeHtml(item.action)}">
            <span>${escapeHtml(item.name)}</span>${escapeHtml(item.action)}
          </button>`
          )
          .join("")}
      </div>
      <div class="modal-actions">
        <button class="ghost-action" data-action="save-runner" data-status="skipped">${icon("x")}<span>건너뜀</span></button>
        <button class="ghost-action" data-action="save-runner" data-status="partial">${icon("minus")}<span>부분완료</span></button>
        <button class="primary-action" data-action="save-runner" data-status="done">${icon("check")}<span>완료</span></button>
      </div>
    </section>
  `;
}

function renderBackupExportModal(text) {
  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <section class="modal-panel backup-panel" role="dialog" aria-modal="true" aria-label="백업 내보내기">
      ${renderSheetHandle()}
      <button class="icon-btn modal-close" data-action="close-modal" aria-label="닫기">${icon("x")}</button>
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Backup</p>
          <h2>백업 JSON</h2>
        </div>
      </div>
      <p class="backup-note">아래 내용을 보관하면 루틴과 실행 기록을 다시 불러올 수 있습니다.</p>
      <textarea id="backup-export-text" class="backup-textarea" rows="10" readonly>${escapeHtml(text)}</textarea>
      <div class="modal-actions">
        <button class="ghost-action" data-action="download-backup">${icon("download")}<span>파일 저장</span></button>
        <button class="primary-action" data-action="copy-backup">${icon("check")}<span>복사</span></button>
      </div>
    </section>
  `;
}

function renderBackupImportModal() {
  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <section class="modal-panel backup-panel" role="dialog" aria-modal="true" aria-label="백업 불러오기">
      ${renderSheetHandle()}
      <button class="icon-btn modal-close" data-action="close-modal" aria-label="닫기">${icon("x")}</button>
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">Restore</p>
          <h2>백업 불러오기</h2>
        </div>
      </div>
      <p class="backup-note">백업 JSON을 붙여넣거나 파일을 선택하세요. 불러오면 현재 로컬 데이터는 백업 내용으로 교체됩니다.</p>
      <textarea id="backup-import-text" class="backup-textarea" rows="10" placeholder='{"settings":...,"routines":[...],"checkins":[...]}'></textarea>
      <div class="modal-actions">
        <button class="ghost-action" data-action="import-file-click">${icon("upload")}<span>파일 선택</span></button>
        <button class="primary-action" data-action="import-json-text">${icon("check")}<span>불러오기</span></button>
      </div>
    </section>
  `;
}

function renderEditorModal(routine = null, options = {}) {
  const presetMode = Boolean(options.presetMode);
  const isEditing = Boolean(routine);
  const current = routine || normalizeRoutine({
    title: "",
    category: "custom",
    color: CATEGORIES.custom.color,
    priority: 2,
    days: [1, 2, 3, 4, 5],
    time: "20:00",
    tinyAction: "",
    baseAction: "",
    stretchAction: "",
    cue: "",
    place: "",
    action: "",
    contract: "",
    obstacles: [
      { name: "귀찮음", action: "최소 버전만 하고 종료한다." },
      { name: "두려움", action: "완성도 대신 시작 여부만 기록한다." },
      { name: "피곤함", action: "앉아서 한 단계만 수행한다." },
    ],
    steps: [],
  });
  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <section class="modal-panel editor-panel" role="dialog" aria-modal="true" aria-label="루틴 편집">
      ${renderSheetHandle()}
      <button class="icon-btn modal-close" data-action="close-modal" aria-label="닫기">${icon("x")}</button>
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">${presetMode ? "Preset" : routine ? "Edit" : "New"}</p>
          <h2>${presetMode ? "프리셋 만들기" : routine ? "루틴 수정" : "루틴 만들기"}</h2>
        </div>
      </div>
      <form id="routine-form" class="quick-routine-form" data-mode="${presetMode ? "preset" : "routine"}" data-id="${escapeHtml(current.id || "")}">
        <label class="field-label hero-field">
          <span>루틴 이름</span>
          <input name="title" required autocomplete="off" value="${escapeHtml(current.title)}" placeholder="예: 보컬 히싱, 피아노 스케일, 스트레칭" />
        </label>
        ${renderEditorPreview(current)}
        <fieldset class="priority-picker">
          <legend>우선순위</legend>
          ${renderPriorityChoices(current.priority)}
        </fieldset>
        <fieldset class="icon-picker">
          <legend>아이콘</legend>
          ${renderIconPicker(current.icon, current.category)}
        </fieldset>
        <details class="advanced-editor" ${isEditing ? "open" : ""}>
          <summary>
            <span>일정/단계 조정</span>
            <small data-editor-details-summary>${escapeHtml(scheduleLabel(current))} · ${escapeHtml(current.time)}</small>
          </summary>
          <label class="field-label">
            <span>첫 행동</span>
            <input name="tinyAction" autocomplete="off" value="${escapeHtml(current.tinyAction)}" placeholder="비워두면 1분짜리 행동으로 자동 생성" />
          </label>
          <div class="quick-options-grid">
            <label class="field-label">
              <span>분야</span>
              <select name="category">
                ${Object.entries(CATEGORIES)
                  .map(
                    ([key, value]) => `<option value="${key}" ${current.category === key ? "selected" : ""}>${escapeHtml(value.label)}</option>`
                  )
                  .join("")}
              </select>
            </label>
            <label class="field-label">
              <span>시간</span>
              <input name="time" type="time" value="${escapeHtml(current.time)}" />
            </label>
          </div>
          <fieldset class="day-picker">
            <legend>요일</legend>
            ${WEEKDAYS.map(
              (day) => `
              <label>
                <input type="checkbox" name="days" value="${day.value}" ${current.days.includes(day.value) ? "checked" : ""} />
                <span>${escapeHtml(day.label)}</span>
              </label>`
            ).join("")}
          </fieldset>
          <div class="form-grid">
            <label class="field-label">
              <span>기본 버전</span>
              <input name="baseAction" value="${escapeHtml(current.baseAction)}" placeholder="비워두면 자동 생성" />
            </label>
            <label class="field-label">
              <span>확장 버전</span>
              <input name="stretchAction" value="${escapeHtml(current.stretchAction)}" placeholder="비워두면 자동 생성" />
            </label>
            <label class="field-label">
              <span>장소</span>
              <input name="place" value="${escapeHtml(current.place)}" placeholder="비워두면 자동 생성" />
            </label>
          </div>
          <div class="form-grid">
            <label class="field-label">
              <span>언제</span>
              <input name="cue" value="${escapeHtml(current.cue)}" placeholder="비워두면 자동 생성" />
            </label>
            <label class="field-label">
              <span>바로 할 행동</span>
              <input name="action" value="${escapeHtml(current.action)}" placeholder="비워두면 자동 생성" />
            </label>
            <label class="field-label">
              <span>자기계약</span>
              <input name="contract" value="${escapeHtml(current.contract)}" placeholder="비워두면 자동 생성" />
            </label>
          </div>
          ${renderStepEditor(current.steps)}
          <div class="form-grid">
            ${["귀찮음", "두려움", "피곤함"]
              .map((name, index) => {
                const obstacle = current.obstacles[index] || { name, action: "" };
                return `
                  <label class="field-label">
                    <span>${name}</span>
                    <input name="obstacle-${index}" value="${escapeHtml(obstacle.action)}" placeholder="비워두면 자동 생성" />
                  </label>`;
              })
              .join("")}
          </div>
        </details>
        <div class="modal-actions">
          <button type="button" class="ghost-action" data-action="close-modal">${icon("x")}<span>취소</span></button>
          <button type="submit" class="primary-action">${icon("check")}<span>${presetMode ? "프리셋 저장" : routine ? "변경 저장" : "루틴 만들기"}</span></button>
        </div>
        ${
          isEditing && !presetMode
            ? `<div class="editor-secondary-actions">
                <button type="button" class="ghost-action" data-action="toggle-routine" data-id="${escapeHtml(current.id)}">
                  ${current.active ? icon("pause") : icon("play")}<span>${current.active ? "잠시 중지" : "다시 활성화"}</span>
                </button>
                <button type="button" class="ghost-action danger" data-action="delete-routine" data-id="${escapeHtml(current.id)}">
                  ${icon("trash")}<span>삭제</span>
                </button>
              </div>`
            : ""
        }
      </form>
    </section>
  `;
}

function formatSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function syncRunnerModal() {
  if (!app.runner || app.modal?.type !== "runner") return;

  document.querySelectorAll('.segmented [data-action="set-level"]').forEach((button) => {
    button.classList.toggle("is-active", button.dataset.level === app.runner.level);
  });

  const focusAction = document.querySelector(".focus-action strong");
  if (focusAction) {
    focusAction.textContent = levelAction(app.runner.routine, app.runner.level);
  }

  const timer = document.querySelector("[data-runner-timer]");
  if (timer) {
    timer.textContent = formatSeconds(app.runner.elapsedSeconds);
  }

  const timerToggle = document.querySelector("[data-runner-timer-toggle]");
  if (timerToggle) {
    const nextAction = app.runner.running ? "pause-timer" : "start-timer";
    const nextLabel = app.runner.running ? "일시정지" : "타이머 시작";
    if (timerToggle.dataset.action !== nextAction) {
      timerToggle.dataset.action = nextAction;
      timerToggle.innerHTML = app.runner.running ? icon("pause") : icon("play");
    }
    timerToggle.setAttribute("aria-label", app.runner.running ? "일시정지" : "타이머 시작");
    timerToggle.title = nextLabel;
  }

  const count = document.querySelector("[data-runner-count]");
  if (count) {
    count.textContent = app.runner.count;
  }
}

function startTimer() {
  if (app.timerId) return;
  app.runner.running = true;
  syncRunnerModal();
  app.timerId = window.setInterval(() => {
    app.runner.elapsedSeconds += 1;
    syncRunnerModal();
  }, 1000);
}

function pauseTimer() {
  app.runner.running = false;
  window.clearInterval(app.timerId);
  app.timerId = null;
  syncRunnerModal();
}

function stopTimer() {
  window.clearInterval(app.timerId);
  app.timerId = null;
  if (app.runner) app.runner.running = false;
}

function openRunner(id) {
  const routine = app.routines.find((item) => item.id === id);
  if (!routine) return;
  stopTimer();
  const existing = checkinFor(id, dateKey());
  app.runner = {
    routine,
    level: recommendedLevel(routine),
    completedStepIds: new Set(existing?.completedStepIds || []),
    elapsedSeconds: Math.round(Number(existing?.minutes || 0) * 60),
    count: Number(existing?.count || 0),
    running: false,
  };
  app.modal = { type: "runner" };
  renderModal();
  requestAnimationFrame(() => {
    const note = document.querySelector("#runner-note");
    if (note) note.value = existing?.memo || "";
  });
}

async function quickCheck(id, status) {
  const routine = app.routines.find((item) => item.id === id);
  if (!routine) return;
  const today = dateKey();
  await saveCheckin({
    id: `${today}_${id}`,
    routineId: id,
    date: today,
    status,
    level: recommendedLevel(routine),
    completedStepIds: status === "done" ? routine.steps.map((step) => step.id) : [],
    count: 0,
    minutes: 0,
    memo: "",
    createdAt: new Date().toISOString(),
  });
  await refreshState();
  showToast(status === "done" ? "완료로 기록했습니다." : "오늘 기록을 남겼습니다.");
}

async function saveRunner(status) {
  const note = document.querySelector("#runner-note")?.value || "";
  const routine = app.runner.routine;
  const today = dateKey();
  await saveCheckin({
    id: `${today}_${routine.id}`,
    routineId: routine.id,
    date: today,
    status,
    level: app.runner.level,
    completedStepIds: Array.from(app.runner.completedStepIds),
    count: app.runner.count,
    minutes: Math.round((app.runner.elapsedSeconds / 60) * 10) / 10,
    memo: note.trim(),
    createdAt: new Date().toISOString(),
  });
  closeModal();
  await refreshState();
  showToast(status === "done" ? "좋아요. 오늘의 약속을 지켰습니다." : "작게라도 이어간 기록을 남겼습니다.");
}

function openEditor(id = null) {
  const routine = id ? app.routines.find((item) => item.id === id) : null;
  app.modal = { type: "editor", routine };
  renderModal();
}

function openPresetEditor() {
  app.modal = { type: "preset-editor" };
  renderModal();
}

function closeModal() {
  stopTimer();
  clearSheetDismissState();
  app.modal = null;
  app.runner = null;
  renderModal();
}

function clearSheetDismissState() {
  const state = app.sheetDismiss;
  if (state?.panel) {
    state.panel.classList.remove("is-sheet-dragging", "is-sheet-settling", "is-sheet-closing");
    state.panel.style.transform = "";
    state.panel.style.opacity = "";
    state.panel.style.transition = "";
  }
  if (state?.backdrop) {
    state.backdrop.style.opacity = "";
    state.backdrop.style.transition = "";
  }
  document.body.classList.remove("is-sheet-dragging");
  app.sheetDismiss = null;
}

function releaseSheetPointer(state) {
  if (!state?.handle?.releasePointerCapture || state.pointerId == null) return;
  try {
    if (state.handle.hasPointerCapture?.(state.pointerId)) {
      state.handle.releasePointerCapture(state.pointerId);
    }
  } catch {
    // The browser may release pointer capture automatically during cancellation.
  }
}

function captureSheetPointer(handle, pointerId) {
  if (!handle?.setPointerCapture) return;
  try {
    handle.setPointerCapture(pointerId);
  } catch {
    // Pointer capture is best-effort for embedded WebViews.
  }
}

function dragSheetTo(deltaY) {
  const state = app.sheetDismiss;
  if (!state?.panel) return;
  const y = Math.max(0, deltaY);
  const progress = Math.min(y / 320, 1);

  state.active = state.active || y > 4;
  if (state.active) document.body.classList.add("is-sheet-dragging");

  state.panel.style.transform = `translate3d(0, ${Math.round(y)}px, 0) scale(${1 - progress * 0.018})`;
  state.panel.style.opacity = String(1 - progress * 0.12);
  if (state.backdrop) {
    state.backdrop.style.opacity = String(Math.max(0.18, 1 - progress * 0.72));
  }
}

function resetSheetDrag() {
  const state = app.sheetDismiss;
  if (!state?.panel) {
    clearSheetDismissState();
    return;
  }

  releaseSheetPointer(state);
  state.panel.classList.remove("is-sheet-dragging");
  state.panel.classList.add("is-sheet-settling");
  state.panel.style.transform = "translate3d(0, 0, 0) scale(1)";
  state.panel.style.opacity = "1";
  if (state.backdrop) state.backdrop.style.opacity = "1";
  document.body.classList.remove("is-sheet-dragging");

  window.setTimeout(clearSheetDismissState, SHEET_DISMISS_TRANSITION_MS);
}

function dismissModalWithAnimation() {
  if (!app.modal) return;
  const panel = document.querySelector("#modal-root .modal-panel");
  const backdrop = document.querySelector("#modal-root .modal-backdrop");
  if (!panel) {
    closeModal();
    return;
  }

  stopTimer();
  releaseSheetPointer(app.sheetDismiss);
  document.body.classList.remove("is-sheet-dragging");
  app.sheetDismiss = null;

  panel.classList.remove("is-sheet-dragging");
  panel.classList.add("is-sheet-closing");
  if (backdrop) backdrop.style.transition = `opacity ${SHEET_DISMISS_TRANSITION_MS}ms var(--ease-out)`;

  requestAnimationFrame(() => {
    panel.style.transform = "translate3d(0, calc(100% + 28px), 0) scale(0.982)";
    panel.style.opacity = "0.96";
    if (backdrop) backdrop.style.opacity = "0";
  });

  window.setTimeout(() => {
    closeModal();
  }, SHEET_DISMISS_TRANSITION_MS);
}

function beginSheetDismiss(event) {
  if (!app.modal || event.button > 0) return;
  const handle = event.target instanceof Element ? event.target.closest("[data-sheet-drag-handle]") : null;
  if (!handle) return;

  const panel = handle.closest(".modal-panel");
  if (!panel) return;

  event.preventDefault();
  captureSheetPointer(handle, event.pointerId);
  clearSheetDismissState();
  panel.classList.add("is-sheet-dragging");
  app.sheetDismiss = {
    panel,
    handle,
    backdrop: document.querySelector("#modal-root .modal-backdrop"),
    pointerId: event.pointerId,
    startY: event.clientY,
    lastY: event.clientY,
    startedAt: performance.now(),
    active: false,
  };
}

function updateSheetDismiss(event) {
  const state = app.sheetDismiss;
  if (!state || state.pointerId !== event.pointerId) return;

  state.lastY = event.clientY;
  const deltaY = event.clientY - state.startY;
  if (deltaY > 0) event.preventDefault();
  dragSheetTo(deltaY);
}

function finishSheetDismiss(event) {
  const state = app.sheetDismiss;
  if (!state || state.pointerId !== event.pointerId) return;

  const deltaY = Math.max(0, (event.clientY || state.lastY) - state.startY);
  const elapsed = Math.max(performance.now() - state.startedAt, 1);
  const velocity = deltaY / elapsed;
  const shouldClose = deltaY >= SHEET_DISMISS_THRESHOLD || velocity >= SHEET_DISMISS_VELOCITY;

  if (shouldClose) dismissModalWithAnimation();
  else resetSheetDrag();
}

function bindSheetDismissGesture() {
  document.addEventListener("pointerdown", beginSheetDismiss);
  document.addEventListener("pointermove", updateSheetDismiss, { passive: false });
  document.addEventListener("pointerup", finishSheetDismiss);
  document.addEventListener("pointercancel", (event) => {
    const state = app.sheetDismiss;
    if (!state || state.pointerId !== event.pointerId) return;
    resetSheetDrag();
  });
}

function parseSteps(text, fallback) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) {
    return [{ id: uid("step"), name: fallback, minutes: 1, reps: 0 }];
  }
  return lines.map((line) => {
    const [name, minutes = "0", reps = "0"] = line.split("|").map((item) => item.trim());
    return {
      id: uid("step"),
      name: name || fallback,
      minutes: Number(minutes) || 0,
      reps: Number(reps) || 0,
    };
  });
}

function parseStepFields(form, fallback) {
  const rows = Array.from(form.querySelectorAll("[data-step-editor-row]"));
  const parsed = rows
    .map((row, index) => {
      const id = row.querySelector('[name="stepId"]')?.value || "";
      const name = cleanText(row.querySelector('[name="stepName"]')?.value);
      const minutes = stepNumber(row.querySelector('[name="stepMinutes"]')?.value, 240);
      const reps = stepNumber(row.querySelector('[name="stepReps"]')?.value, 999);
      if (!name && minutes === 0 && reps === 0) return null;
      return {
        id: id || uid(`step-${index}`),
        name: name || fallback,
        minutes,
        reps,
      };
    })
    .filter(Boolean);

  return parsed.length
    ? parsed
    : [{ id: uid("step"), name: fallback, minutes: 1, reps: 0 }];
}

function renumberEditorSteps() {
  document.querySelectorAll("[data-step-editor-row]").forEach((row, index) => {
    const marker = row.querySelector(".step-editor-index");
    if (marker) marker.textContent = String(index + 1);
  });
}

function addEditorStep() {
  const list = document.querySelector("[data-step-editor-list]");
  if (!list) return;
  const index = list.querySelectorAll("[data-step-editor-row]").length;
  list.insertAdjacentHTML("beforeend", renderStepEditorRow({ name: "", minutes: 1, reps: 0 }, index));
  renumberEditorSteps();
  const row = list.querySelector("[data-step-editor-row]:last-child");
  row?.querySelector('[name="stepName"]')?.focus();
}

function deleteEditorStep(button) {
  const row = button.closest("[data-step-editor-row]");
  const list = row?.closest("[data-step-editor-list]");
  if (!row || !list) return;
  const rows = list.querySelectorAll("[data-step-editor-row]");
  if (rows.length <= 1) {
    row.querySelector('[name="stepId"]').value = "";
    row.querySelector('[name="stepName"]').value = "";
    row.querySelector('[name="stepMinutes"]').value = "1";
    row.querySelector('[name="stepReps"]').value = "0";
    row.querySelector('[name="stepName"]').focus();
    return;
  }
  row.remove();
  renumberEditorSteps();
}

function adjustEditorStep(button) {
  const row = button.closest("[data-step-editor-row]");
  const field = button.dataset.field;
  const input = row?.querySelector(`[name="${field}"]`);
  if (!input) return;
  const max = field === "stepReps" ? 999 : 240;
  const delta = Number(button.dataset.delta) || 0;
  input.value = String(stepNumber(Number(input.value) + delta, max));
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

async function handleRoutineForm(form) {
  const formData = new FormData(form);
  const presetMode = form.dataset.mode === "preset";
  const id = form.dataset.id || "";
  const existing = app.routines.find((routine) => routine.id === id);
  const title = cleanText(formData.get("title")) || "새 루틴";
  const category = inferCategory(title, formData.get("category") || "custom");
  const selectedIcon = formData.get("icon");
  const tinyAction = cleanText(formData.get("tinyAction"));
  const defaults = defaultsForRoutine(title, category, tinyAction);
  const days = formData.getAll("days").map(Number);
  const routine = normalizeRoutine({
    id: existing?.id || (presetMode ? uid("preset") : uid("routine")),
    createdAt: existing?.createdAt,
    active: existing?.active ?? true,
    order: presetMode ? 0 : existing?.order ?? nextRoutineOrder(),
    title,
    category,
    icon:
      selectedIcon === "auto"
        ? ""
        : iconValue(selectedIcon, existing?.icon || defaultIconForCategory(category)),
    color: CATEGORIES[category]?.color || CATEGORIES.custom.color,
    priority: Number(formData.get("priority") || existing?.priority || 2),
    days,
    time: formData.get("time") || "20:00",
    tinyAction: tinyAction || defaults.tinyAction,
    baseAction: cleanText(formData.get("baseAction")) || defaults.baseAction,
    stretchAction: cleanText(formData.get("stretchAction")) || defaults.stretchAction,
    cue: cleanText(formData.get("cue")) || defaults.cue,
    place: cleanText(formData.get("place")) || defaults.place,
    action: cleanText(formData.get("action")) || defaults.action,
    contract: cleanText(formData.get("contract")) || defaults.contract,
    steps: parseStepFields(form, defaults.tinyAction),
    obstacles: [
      { name: "귀찮음", action: cleanText(formData.get("obstacle-0")) || defaults.obstacles[0].action },
      { name: "두려움", action: cleanText(formData.get("obstacle-1")) || defaults.obstacles[1].action },
      { name: "피곤함", action: cleanText(formData.get("obstacle-2")) || defaults.obstacles[2].action },
    ],
  });

  if (presetMode) {
    await saveCustomPreset(routine);
    closeModal();
    await refreshState();
    showToast("프리셋을 저장했습니다.");
    return;
  }

  await saveRoutine(routine);
  closeModal();
  await refreshState();
  showToast("루틴을 저장했습니다.");
}

async function saveCustomPreset(preset) {
  const nextPreset = normalizePreset(preset);
  const presets = customPresets().filter((item) => item.id !== nextPreset.id);
  app.settings = await saveSettings({
    ...app.settings,
    customPresets: [...presets, nextPreset],
  });
}

async function deletePreset(presetId) {
  const preset = customPresets().find((item) => item.id === presetId);
  if (!preset) return;
  const confirmed = await openDialog({
    tone: "danger",
    iconName: "trash",
    confirmIcon: "trash",
    eyebrow: "Preset",
    title: "프리셋을 삭제할까요?",
    message: `"${preset.title}" 프리셋만 삭제됩니다.`,
    detail: "이미 추가한 루틴에는 영향을 주지 않습니다.",
    confirmText: "삭제",
    cancelText: "유지",
  });
  if (!confirmed) return;
  app.settings = await saveSettings({
    ...app.settings,
    customPresets: customPresets().filter((item) => item.id !== presetId),
  });
  renderRoutines();
  renderModal();
  showToast("프리셋을 삭제했습니다.");
}

async function addPreset(presetId) {
  const preset = presetCatalog().find((item) => item.presetId === presetId);
  if (!preset) return;
  await saveRoutine(clonePreset(preset));
  await refreshState();
  showToast("프리셋을 내 루틴에 추가했습니다.");
}

async function toggleRoutine(id) {
  const routine = app.routines.find((item) => item.id === id);
  if (!routine) return;
  const shouldCloseModal = app.modal?.routine?.id === id;
  await saveRoutine({ ...routine, active: !routine.active });
  if (shouldCloseModal) closeModal();
  await refreshState();
  showToast(routine.active ? "루틴을 잠시 중지했습니다." : "루틴을 다시 활성화했습니다.");
}

async function setRoutinePriority(id, priority) {
  const routineIndex = app.routines.findIndex((item) => item.id === id);
  const routine = app.routines[routineIndex];
  if (!routine) return;
  const nextPriority = priorityValue(priority);
  if (nextPriority === priorityValue(routine)) return;
  const meta = priorityMeta(nextPriority);
  const saved = await saveRoutine({ ...routine, priority: nextPriority });
  app.routines[routineIndex] = saved;
  updatePriorityControls(saved);
  reorderRoutineCardsInDom();
  showToast(`우선순위를 ${meta.label}으로 바꿨습니다.`);
}

async function adjustRoutinePriority(id, direction) {
  const routine = app.routines.find((item) => item.id === id);
  if (!routine) return;
  const current = priorityValue(routine);
  const nextPriority = direction === "up" ? Math.max(1, current - 1) : Math.min(3, current + 1);
  await setRoutinePriority(id, nextPriority);
}

function updatePriorityControls(routine) {
  const priority = priorityMeta(routine);
  const value = priorityValue(routine);

  document.querySelectorAll(`[data-routine-id="${CSS.escape(routine.id)}"]`).forEach((card) => {
    card.classList.remove("priority-high", "priority-medium", "priority-low");
    card.classList.add(`priority-${priority.tone}`);
  });

  document.querySelectorAll(`[data-priority-slot="${CSS.escape(routine.id)}"]`).forEach((slot) => {
    const pill = slot.querySelector(".priority-pill");
    if (pill) {
      pill.classList.remove("priority-high", "priority-medium", "priority-low");
      pill.classList.add(`priority-${priority.tone}`);
      pill.textContent = `${priority.short} · ${priority.label}`;
    }

    const up = slot.querySelector('[data-direction="up"]');
    const down = slot.querySelector('[data-direction="down"]');
    if (up) up.disabled = value <= 1;
    if (down) down.disabled = value >= 3;
  });

  document.querySelectorAll(`[data-routine-id="${CSS.escape(routine.id)}"] .priority-badge`).forEach((badge) => {
    badge.classList.remove("priority-high", "priority-medium", "priority-low");
    badge.classList.add(`priority-${priority.tone}`);
    badge.textContent = `${priority.short} · ${priority.label}`;
  });
}

function reorderRoutineCardsInDom() {
  document.querySelectorAll(".routine-stack").forEach((stack) => {
    const cards = [...stack.querySelectorAll("[data-routine-id]")];
    if (cards.length < 2) return;

    const cardById = new Map(cards.map((card) => [card.dataset.routineId, card]));
    const currentIds = cards.map((card) => card.dataset.routineId);
    const orderedIds = sortedRoutines(
      [...cardById.keys()].map((id) => app.routines.find((routine) => routine.id === id)).filter(Boolean)
    ).map((routine) => routine.id);

    if (orderedIds.every((id, index) => id === currentIds[index])) return;

    const firstRects = new Map(cards.map((card) => [card.dataset.routineId, card.getBoundingClientRect()]));
    orderedIds.forEach((id) => {
      const card = cardById.get(id);
      if (card) stack.append(card);
    });

    cards.forEach((card) => {
      const first = firstRects.get(card.dataset.routineId);
      if (!first || !card.animate) return;
      const last = card.getBoundingClientRect();
      const deltaY = first.top - last.top;
      if (Math.abs(deltaY) < 1) return;
      card.animate(
        [
          { transform: `translate3d(0, ${deltaY}px, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
    });
  });
}

function updateSortControls() {
  const mode = currentSortMode();
  document.querySelectorAll('[data-action="set-sort-mode"]').forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
  document.querySelectorAll("[data-sort-note]").forEach((note) => {
    const label = SORT_OPTIONS.find((option) => option.value === mode)?.label || "우선순위";
    note.textContent = `${label} 순`;
  });
}

async function setSortMode(mode) {
  const nextMode = sortModeValue(mode);
  if (nextMode === currentSortMode()) return;
  app.settings = await saveSettings({ ...app.settings, sortMode: nextMode });
  app.routines = sortedRoutines(app.routines, nextMode);
  updateSortControls();
  reorderRoutineCardsInDom();
  const label = SORT_OPTIONS.find((option) => option.value === nextMode)?.label || "우선순위";
  showToast(`${label} 정렬로 바꿨습니다.`);
}

async function saveManualRoutineOrder(orderedIds) {
  const orderMap = new Map(orderedIds.map((id, index) => [id, (index + 1) * REORDER_STEP]));
  const nextRoutines = app.routines.map((routine) =>
    orderMap.has(routine.id) ? { ...routine, order: orderMap.get(routine.id) } : routine
  );
  app.routines = sortedRoutines(await saveRoutines(nextRoutines), "manual");
  app.settings = await saveSettings({ ...app.settings, sortMode: "manual" });
  updateSortControls();
  reorderRoutineCardsInDom();
  showToast("내 순서로 저장했습니다.");
}

async function removeRoutine(id) {
  const routine = app.routines.find((item) => item.id === id);
  if (!routine) return;
  const confirmed = await openDialog({
    tone: "danger",
    iconName: "trash",
    confirmIcon: "trash",
    eyebrow: "Routine",
    title: "루틴을 삭제할까요?",
    message: `"${routine.title}" 루틴과 실행 기록이 이 기기에서 삭제됩니다.`,
    detail: "백업하지 않았다면 되돌릴 수 없습니다.",
    confirmText: "삭제",
    cancelText: "유지",
  });
  if (!confirmed) return;
  await deleteRoutine(id);
  if (app.modal?.routine?.id === id) closeModal();
  await refreshState();
  showToast("루틴을 삭제했습니다.");
}

async function exportJson() {
  const payload = await exportData();
  const text = JSON.stringify(payload, null, 2);
  app.modal = { type: "backup-export", text };
  renderModal();
  showToast("백업 JSON을 준비했습니다.");
}

async function downloadBackup() {
  const text = document.querySelector("#backup-export-text")?.value || app.modal?.text || "";
  if (!text.trim()) {
    showToast("저장할 백업 내용이 없습니다.", "warning");
    return;
  }
  const blob = new Blob([text], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `routine-backup-${dateKey()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("백업 파일 저장을 요청했습니다.");
}

async function copyBackup() {
  const textarea = document.querySelector("#backup-export-text");
  const text = textarea?.value || app.modal?.text || "";
  if (!text.trim()) {
    showToast("복사할 백업 내용이 없습니다.", "warning");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast("백업 JSON을 복사했습니다.");
  } catch {
    textarea?.focus();
    textarea?.select();
    showToast("복사가 막혔습니다. 선택된 내용을 직접 복사하세요.", "warning");
  }
}

async function openImportModal() {
  app.modal = { type: "backup-import" };
  renderModal();
}

async function importJsonText() {
  const text = document.querySelector("#backup-import-text")?.value.trim() || "";
  if (!text) {
    showToast("붙여넣은 백업 JSON이 없습니다.", "warning");
    return;
  }

  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    showToast("JSON 형식이 올바르지 않습니다.", "warning");
    return;
  }

  await importData(payload);
  closeModal();
  await refreshState();
  showToast("백업 데이터를 불러왔습니다.");
}

async function importJson(file) {
  if (!file) return;
  const text = await file.text();
  const payload = JSON.parse(text);
  await importData(payload);
  closeModal();
  await refreshState();
  showToast("백업 데이터를 가져왔습니다.");
}

async function clearData() {
  const confirmed = await openDialog({
    tone: "danger",
    iconName: "trash",
    confirmIcon: "trash",
    eyebrow: "Reset",
    title: "로컬 데이터를 초기화할까요?",
    message: "이 기기에 저장된 루틴, 체크인, 프리셋 설정을 모두 지웁니다.",
    detail: "필요하면 먼저 설정에서 JSON 백업을 내보내세요.",
    confirmText: "초기화",
    cancelText: "취소",
  });
  if (!confirmed) return;
  await clearAll();
  await refreshState();
  showToast("로컬 데이터를 초기화했습니다.", "warning");
}

async function installApp() {
  if (app.deferredInstallPrompt) {
    app.deferredInstallPrompt.prompt();
    await app.deferredInstallPrompt.userChoice;
    app.deferredInstallPrompt = null;
    return;
  }
  await showNotice({
    tone: "default",
    iconName: "download",
    confirmIcon: "check",
    eyebrow: "Install",
    title: "브라우저 메뉴에서 설치하세요",
    message: "현재 브라우저가 자동 설치창을 제공하지 않습니다.",
    detail: "Chrome 메뉴의 홈 화면에 추가 또는 앱 설치를 선택하면 됩니다.",
    confirmText: "확인",
  });
}

function useObstacle(text) {
  const note = document.querySelector("#runner-note");
  if (!note) return;
  note.value = note.value ? `${note.value}\n${text}` : text;
  note.focus();
}

function canStartSwipe(target) {
  if (app.modal || app.dialog || !(target instanceof Element)) return false;
  if (target.closest(".manage-card[data-routine-id]")) return false;
  return !target.closest(
    "#modal-root, #dialog-root, .bottom-nav, input, textarea, select, button, a, [contenteditable='true']"
  );
}

function bindSwipeNavigation() {
  let gesture = null;

  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1 || !canStartSwipe(event.target)) {
        gesture = null;
        return;
      }
      const touch = event.touches[0];
      gesture = {
        x: touch.clientX,
        y: touch.clientY,
      };
    },
    { passive: true }
  );

  document.addEventListener(
    "touchend",
    (event) => {
      if (!gesture || event.changedTouches.length !== 1) {
        gesture = null;
        return;
      }

      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - gesture.x;
      const deltaY = touch.clientY - gesture.y;
      const horizontal = Math.abs(deltaX);
      const vertical = Math.abs(deltaY);
      gesture = null;

      if (
        horizontal < SWIPE_THRESHOLD.distance ||
        vertical > SWIPE_THRESHOLD.verticalDrift ||
        horizontal / Math.max(vertical, 1) < SWIPE_THRESHOLD.horizontalRatio
      ) {
        return;
      }

      moveTab(deltaX < 0 ? 1 : -1);
    },
    { passive: true }
  );

  document.addEventListener(
    "touchcancel",
    () => {
      gesture = null;
    },
    { passive: true }
  );
}

function reorderTarget(target) {
  if (app.modal || !(target instanceof Element)) return null;
  if (target.closest("button, input, textarea, select, a, details, .priority-control, .priority-stepper")) {
    return null;
  }
  const card = target.closest(".manage-card[data-routine-id]");
  const stack = card?.closest("[data-reorderable='true']");
  return card && stack ? { card, stack } : null;
}

function clearReorderTimer() {
  if (!app.reorder?.timerId) return;
  window.clearTimeout(app.reorder.timerId);
  app.reorder.timerId = null;
}

function beginReorder(target, eventState) {
  if (app.reorder) cancelReorder();
  app.reorder = {
    ...target,
    ...eventState,
    active: false,
    timerId: window.setTimeout(startReorder, LONG_PRESS_MS),
  };
  target.card.classList.add("is-holdable");
}

function captureReorderPointer(card, pointerId) {
  if (!card.setPointerCapture) return;
  try {
    card.setPointerCapture(pointerId);
  } catch {
    // Pointer capture can fail after a cancelled touch sequence.
  }
}

function releaseReorderPointer(state) {
  if (!state?.card?.releasePointerCapture || state.pointerId == null) return;
  try {
    if (state.card.hasPointerCapture?.(state.pointerId)) {
      state.card.releasePointerCapture(state.pointerId);
    }
  } catch {
    // A cancelled pointer may already be released by the browser.
  }
}

function matchingTouch(touchList, touchId) {
  return [...touchList].find((touch) => touch.identifier === touchId) || null;
}

function startReorder() {
  const state = app.reorder;
  if (!state || state.active) return;

  const rect = state.card.getBoundingClientRect();
  const placeholder = document.createElement("div");
  placeholder.className = "routine-drop-placeholder";
  placeholder.style.height = `${rect.height}px`;
  state.card.after(placeholder);

  state.active = true;
  state.placeholder = placeholder;
  state.top = rect.top;
  state.left = rect.left;
  state.width = rect.width;
  state.height = rect.height;

  state.stack.classList.add("is-reordering");
  state.card.classList.add("is-dragging");
  document.body.classList.add("is-routine-dragging");
  Object.assign(state.card.style, {
    position: "fixed",
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    zIndex: "90",
    transform: "translate3d(0, 0, 0)",
    willChange: "transform",
  });
}

function updateReorder(clientY) {
  const state = app.reorder;
  if (!state?.active) return;

  state.card.style.transform = `translate3d(0, ${clientY - state.startY}px, 0)`;
  const midpoint = clientY;
  const candidates = [...state.stack.querySelectorAll(".manage-card[data-routine-id]:not(.is-dragging)")];
  const target = candidates.find((card) => {
    const rect = card.getBoundingClientRect();
    return midpoint < rect.top + rect.height / 2;
  });

  if (target) state.stack.insertBefore(state.placeholder, target);
  else state.stack.append(state.placeholder);
}

async function finishReorder(shouldSave) {
  const state = app.reorder;
  if (!state) return;
  clearReorderTimer();
  releaseReorderPointer(state);

  state.card.classList.remove("is-holdable");
  if (!state.active) {
    app.reorder = null;
    return;
  }

  state.placeholder.before(state.card);
  state.placeholder.remove();
  state.stack.classList.remove("is-reordering");
  state.card.classList.remove("is-dragging");
  document.body.classList.remove("is-routine-dragging");
  Object.assign(state.card.style, {
    position: "",
    top: "",
    left: "",
    width: "",
    zIndex: "",
    transform: "",
    willChange: "",
  });

  const orderedIds = [...state.stack.querySelectorAll(".manage-card[data-routine-id]")].map(
    (card) => card.dataset.routineId
  );
  app.reorder = null;
  app.suppressClickUntil = Date.now() + 350;

  if (shouldSave && orderedIds.length > 1) {
    await saveManualRoutineOrder(orderedIds);
  }
}

function cancelReorder() {
  const state = app.reorder;
  if (!state) return;
  clearReorderTimer();
  releaseReorderPointer(state);
  state.card.classList.remove("is-holdable");
  if (state.active) {
    state.placeholder?.replaceWith(state.card);
    state.stack.classList.remove("is-reordering");
    state.card.classList.remove("is-dragging");
    document.body.classList.remove("is-routine-dragging");
    Object.assign(state.card.style, {
      position: "",
      top: "",
      left: "",
      width: "",
      zIndex: "",
      transform: "",
      willChange: "",
    });
  }
  app.reorder = null;
}

function bindRoutineReorder() {
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;
    if (event.button && event.button !== 0) return;
    const target = reorderTarget(event.target);
    if (!target) return;

    captureReorderPointer(target.card, event.pointerId);
    beginReorder(target, {
      inputType: "pointer",
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    });
  });

  document.addEventListener("pointermove", (event) => {
    const state = app.reorder;
    if (!state || state.inputType !== "pointer" || state.pointerId !== event.pointerId) return;

    const distance = Math.hypot(event.clientX - state.startX, event.clientY - state.startY);
    if (!state.active && distance > 12) {
      cancelReorder();
      return;
    }
    if (state.active) {
      event.preventDefault();
      updateReorder(event.clientY);
    }
  });

  document.addEventListener("pointerup", async (event) => {
    const state = app.reorder;
    if (!state || state.inputType !== "pointer" || state.pointerId !== event.pointerId) return;
    await finishReorder(true);
  });

  document.addEventListener("pointercancel", cancelReorder);

  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) return;
      const target = reorderTarget(event.target);
      if (!target) return;

      const touch = event.touches[0];
      beginReorder(target, {
        inputType: "touch",
        touchId: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
      });
    },
    { passive: true }
  );

  document.addEventListener(
    "touchmove",
    (event) => {
      const state = app.reorder;
      if (!state || state.inputType !== "touch") return;

      const touch = matchingTouch(event.touches, state.touchId);
      if (!touch) return;

      const distance = Math.hypot(touch.clientX - state.startX, touch.clientY - state.startY);
      if (!state.active && distance > 12) {
        cancelReorder();
        return;
      }

      if (state.active) {
        event.preventDefault();
        updateReorder(touch.clientY);
      }
    },
    { passive: false }
  );

  document.addEventListener(
    "touchend",
    async (event) => {
      const state = app.reorder;
      if (!state || state.inputType !== "touch") return;
      if (!matchingTouch(event.changedTouches, state.touchId)) return;
      await finishReorder(true);
    },
    { passive: true }
  );

  document.addEventListener("touchcancel", (event) => {
    const state = app.reorder;
    if (!state || state.inputType !== "touch") return;
    if (matchingTouch(event.changedTouches, state.touchId)) cancelReorder();
  });
}

function bindEvents() {
  bindSwipeNavigation();
  bindRoutineReorder();
  bindSheetDismissGesture();

  document.addEventListener("click", async (event) => {
    if (Date.now() < app.suppressClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const target = event.target.closest("[data-action], [data-tab-target]");
    if (!target) return;

    if (target.matches("button, a, label") || target.closest("form")) {
      event.preventDefault();
    }

    if (target.dataset.tabTarget) {
      setActiveTab(target.dataset.tabTarget);
      return;
    }

    const { action, id, status, level, text, priority, mode, direction, presetId } = target.dataset;
    if (action === "dialog-cancel") {
      resolveDialog(false);
      return;
    }
    if (action === "dialog-confirm") {
      resolveDialog(true);
      return;
    }
    if (action === "open-editor") openEditor();
    if (action === "open-preset-editor") openPresetEditor();
    if (action === "edit-routine") openEditor(id);
    if (action === "close-modal") dismissModalWithAnimation();
    if (action === "start-routine") openRunner(id);
    if (action === "quick-check") await quickCheck(id, status);
    if (action === "save-runner") await saveRunner(status);
    if (action === "set-level") {
      app.runner.level = level;
      syncRunnerModal();
    }
    if (action === "toggle-step") {
      if (target.checked) app.runner.completedStepIds.add(target.dataset.stepId);
      else app.runner.completedStepIds.delete(target.dataset.stepId);
    }
    if (action === "start-timer") startTimer();
    if (action === "pause-timer") pauseTimer();
    if (action === "reset-timer") {
      app.runner.elapsedSeconds = 0;
      syncRunnerModal();
    }
    if (action === "increment-count") {
      app.runner.count += 1;
      syncRunnerModal();
    }
    if (action === "decrement-count") {
      app.runner.count = Math.max(0, app.runner.count - 1);
      syncRunnerModal();
    }
    if (action === "use-obstacle") useObstacle(text);
    if (action === "add-preset") await addPreset(presetId);
    if (action === "delete-preset") await deletePreset(presetId);
    if (action === "add-editor-step") addEditorStep();
    if (action === "delete-editor-step") deleteEditorStep(target);
    if (action === "adjust-editor-step") adjustEditorStep(target);
    if (action === "set-priority") await setRoutinePriority(id, priority);
    if (action === "adjust-priority") await adjustRoutinePriority(id, direction);
    if (action === "set-sort-mode") await setSortMode(mode);
    if (action === "set-review-range") {
      app.reviewRange = reviewRangeValue(target.dataset.range);
      setRenderMotion("entry");
      renderReview();
    }
    if (action === "toggle-routine") await toggleRoutine(id);
    if (action === "delete-routine") await removeRoutine(id);
    if (action === "export-data") await exportJson();
    if (action === "download-backup") await downloadBackup();
    if (action === "copy-backup") await copyBackup();
    if (action === "import-click") await openImportModal();
    if (action === "import-file-click") document.querySelector("#import-file")?.click();
    if (action === "import-json-text") await importJsonText();
    if (action === "clear-data") await clearData();
    if (action === "install-app") await installApp();
  });

  document.addEventListener("submit", async (event) => {
    if (event.target.id !== "routine-form") return;
    event.preventDefault();
    await handleRoutineForm(event.target);
  });

  document.addEventListener("input", (event) => {
    const form = event.target instanceof Element ? event.target.closest("#routine-form") : null;
    if (form) syncEditorPreview(form);
  });

  document.addEventListener("change", async (event) => {
    const form = event.target instanceof Element ? event.target.closest("#routine-form") : null;
    if (form) syncEditorPreview(form);

    if (event.target.id === "import-file") {
      await importJson(event.target.files?.[0]);
      event.target.value = "";
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    app.deferredInstallPrompt = event;
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("./sw.js");
  } catch (error) {
    console.warn("Service worker registration failed", error);
  }
}

async function init() {
  bindEvents();
  await loadState();
  render();
  window.SmallRoutineBack = handleAppBack;
  await registerServiceWorker();
}

init();
