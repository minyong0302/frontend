const archiveYear = "2026";
const archivedActivities = [
  ["spring-opening", "1학기 개강총회"],
  ["python-seminar", "파이썬 세미나"],
  ["github-seminar", "깃허브 세미나"],
  ["retreat", "MT"],
  ["teachers-day", "스승의 날"],
  ["exam-snacks", "기말고사 간식사업"],
  ["spring-closing", "1학기 종강총회"],
  ["fall-opening", "2학기 개강총회"],
  ["esports", "e 스포츠"],
  ["project", "배짱이 프로젝트"],
  ["fall-closing", "2학기 종강총회"],
].map(([key, title]) => ({
  id: `archive-${key}`,
  title,
  imageUrl: `../img/activity-${key}.jpg`,
}));

async function fetchActivities(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Activity API returned ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Invalid activity response");
  return data;
}

function initPhotoControls(card, photos, title, total) {
  const controls = card.querySelector(".photo-controls");
  const counter = controls.querySelector(".photo-count");
  const prev = controls.querySelector(".photo-prev");
  const next = controls.querySelector(".photo-next");
  let current = 0;

  function update() {
    counter.textContent = `${current + 1}/${total}`;
    prev.setAttribute("aria-disabled", String(current === 0));
    next.setAttribute("aria-disabled", String(current === total - 1));
  }

  function goTo(index) {
    if (index < 0 || index >= total) return;
    photos.scrollTo({ left: photos.children[index].offsetLeft, behavior: "instant" });
  }

  photos.tabIndex = 0;
  photos.setAttribute("role", "region");
  photos.setAttribute("aria-label", `${title} 사진 ${total}장`);
  photos.addEventListener("scroll", () => {
    const position = Math.round(photos.scrollLeft / photos.clientWidth);
    const visible = Math.max(0, Math.min(total - 1, position));
    if (!Number.isFinite(visible) || visible === current) return;
    current = visible;
    update();
  }, { passive: true });
  prev.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => goTo(current + 1));
  update();
  controls.hidden = false;
}

function createActivityCard(activity, template) {
  const card = template.content.firstElementChild.cloneNode(true);
  const title = card.querySelector("h2");
  title.id = `activity-title-${activity.id}`;
  title.textContent = activity.title;
  card.setAttribute("aria-labelledby", title.id);

  if (activity.activityDate) {
    const date = card.querySelector("time");
    const [year, month, day] = activity.activityDate.split("-").map(Number);
    date.dateTime = activity.activityDate;
    date.textContent = `${year}년 ${month}월 ${day}일`;
    date.hidden = false;
  }

  const content = card.querySelector(".post-caption p");
  content.textContent = activity.content ?? "";
  content.hidden = !activity.content;

  const photos = card.querySelector(".activity-photos");
  const imageUrls = activity.imageUrls?.length ? activity.imageUrls : (activity.imageUrl ? [activity.imageUrl] : []);
  card.querySelector(".activity-media").hidden = !imageUrls.length;
  card.querySelector(".post-icon-strip").hidden = !imageUrls.length;
  imageUrls.forEach((url, index) => {
    const image = document.createElement("img");
    image.className = "activity-photo";
    image.src = url;
    image.alt = `${activity.title} 사진 ${index + 1}`;
    image.loading = "lazy";
    image.decoding = "async";
    photos.append(image);
  });
  if (imageUrls.length > 1) initPhotoControls(card, photos, activity.title, imageUrls.length);

  return card;
}

async function initActivityPage() {
  const yearFilter = document.querySelector(".year-filter");
  const yearSelect = document.querySelector("#activity-year");
  const emptyMessage = document.querySelector(".activity-empty");
  const cardsContainer = document.querySelector(".activity-records");
  const template = document.querySelector("#activity-post-template");
  let latestRequest = 0;

  function showMessage(message) {
    emptyMessage.hidden = !message;
    if (message) emptyMessage.textContent = message;
  }

  function renderCards(activities) {
    cardsContainer.replaceChildren(...activities.map((activity) => createActivityCard(activity, template)));
  }

  function showArchive() {
    renderCards(archivedActivities);
    showMessage("보관된 2026년 활동 사진을 표시하고 있어요.");
  }

  async function showSelectedYear() {
    const request = ++latestRequest;
    const year = yearSelect.value;
    cardsContainer.replaceChildren();
    showMessage("활동 기록을 불러오는 중이에요.");
    try {
      const activities = await fetchActivities(`/api/activities?year=${encodeURIComponent(year)}`);
      if (request !== latestRequest) return;
      renderCards(activities);
      showMessage(activities.length ? "" : "이 연도에는 등록된 활동이 없어요.");
    } catch {
      if (request !== latestRequest) return;
      if (year === archiveYear) showArchive();
      else showMessage("활동 기록을 불러오지 못했어요.");
    }
  }

  yearFilter.hidden = true;
  showMessage("활동 연도를 불러오는 중이에요.");
  try {
    const years = await fetchActivities("/api/activities/years");
    if (!years.length) {
      showMessage("아직 등록된 활동이 없어요.");
      return;
    }

    yearSelect.replaceChildren(...years.map((year) => new Option(`${year}년`, year)));
    yearSelect.value = String(years[0]);
    yearSelect.addEventListener("change", showSelectedYear);
    yearFilter.hidden = false;
    await showSelectedYear();
  } catch {
    yearSelect.replaceChildren(new Option(`${archiveYear}년`, archiveYear));
    yearFilter.hidden = false;
    showArchive();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initActivityPage, { once: true });
} else {
  void initActivityPage();
}
