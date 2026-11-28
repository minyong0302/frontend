async function fetchActivities(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Activity API returned ${response.status}`);
  }
  return response.json();
}

function createActivityCard(activity, template) {
  const card = template.content.firstElementChild.cloneNode(true);
  const title = card.querySelector("h2");
  title.id = `activity-title-${activity.id}`;
  title.textContent = activity.title;
  card.setAttribute("aria-labelledby", title.id);

  const date = card.querySelector("time");
  const [year, month, day] = activity.activityDate.split("-").map(Number);
  date.dateTime = activity.activityDate;
  date.textContent = `${year}년 ${month}월 ${day}일`;

  const content = card.querySelector(".post-caption p");
  content.textContent = activity.content ?? "";
  content.hidden = !activity.content;

  const photos = card.querySelector(".activity-photos");
  const imageUrls = activity.imageUrls ?? (activity.imageUrl ? [activity.imageUrl] : []);
  if (imageUrls.length > 1) {
    photos.tabIndex = 0;
    photos.setAttribute("role", "region");
    photos.setAttribute("aria-label", `${activity.title} 사진 ${imageUrls.length}장`);
  }
  imageUrls.forEach((url, index) => {
    const image = document.createElement("img");
    image.className = "activity-photo";
    image.src = url;
    image.alt = `${activity.title} 사진 ${index + 1}`;
    image.loading = "lazy";
    photos.append(image);
  });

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

  async function showSelectedYear() {
    const request = ++latestRequest;
    cardsContainer.replaceChildren();
    showMessage("활동 기록을 불러오는 중이에요.");
    try {
      const year = encodeURIComponent(yearSelect.value);
      const activities = await fetchActivities(`/api/activities?year=${year}`);
      if (request !== latestRequest) return;
      cardsContainer.replaceChildren(...activities.map((activity) => createActivityCard(activity, template)));
      showMessage(activities.length ? "" : "이 연도에는 등록된 활동이 없어요.");
    } catch {
      if (request === latestRequest) showMessage("활동 기록을 불러오지 못했어요.");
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
    showMessage("활동 연도를 불러오지 못했어요.");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initActivityPage, { once: true });
} else {
  void initActivityPage();
}
