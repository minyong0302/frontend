const form = document.querySelector("#activity-form");
const fields = form.querySelector("fieldset");
const title = form.querySelector("#title");
const imageInput = form.querySelector("#images");
const previewList = form.querySelector("#photo-previews");
const status = document.querySelector("#upload-status");

function renderPreviews() {
  previewList.replaceChildren();
  previewList.hidden = imageInput.files.length === 0;

  Array.from(imageInput.files).forEach((file, index) => {
    const item = document.createElement("li");
    const image = document.createElement("img");
    const url = URL.createObjectURL(file);
    const releaseUrl = () => URL.revokeObjectURL(url);
    image.addEventListener("load", releaseUrl, { once: true });
    image.addEventListener("error", releaseUrl, { once: true });
    image.src = url;
    image.alt = file.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "삭제";
    remove.setAttribute("aria-label", `${file.name} 삭제`);
    remove.addEventListener("click", () => {
      const remaining = new DataTransfer();
      Array.from(imageInput.files).forEach((selected, selectedIndex) => {
        if (selectedIndex !== index) remaining.items.add(selected);
      });
      imageInput.files = remaining.files;
      renderPreviews();
      imageInput.focus();
    });
    item.append(image, remove);
    previewList.append(item);
  });
}

imageInput.addEventListener("change", renderPreviews);
title.addEventListener("input", () => title.setCustomValidity(""));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (fields.disabled) return;

  const trimmedTitle = title.value.trim();
  title.setCustomValidity(trimmedTitle ? "" : "제목을 입력해 주세요.");
  if (!form.reportValidity()) return;

  const body = new FormData(form);
  body.set("title", trimmedTitle);
  if (!imageInput.files.length) body.delete("images");
  fields.disabled = true;
  status.textContent = "활동 기록을 등록하는 중이에요.";
  try {
    const response = await fetch(form.action, { method: "POST", body });
    if (response.status === 201) {
      form.reset();
      renderPreviews();
      status.textContent = "활동 기록을 등록했어요.";
      return;
    }
    const error = await response.json().catch(() => null);
    const fallback = {
      401: "관리자 로그인이 필요해요.",
      403: "활동 기록을 등록할 권한이 없어요.",
      413: "사진 용량이 너무 커요.",
    };
    status.textContent = fallback[response.status] ||
      (typeof error?.message === "string" && error.message) ||
      "활동 기록을 등록하지 못했어요.";
  } catch {
    status.textContent = "서버에 연결하지 못했어요. 연결을 확인해 주세요.";
  } finally {
    fields.disabled = false;
  }
});
