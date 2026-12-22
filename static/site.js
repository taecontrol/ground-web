const dialog = document.querySelector("dialog");
const preview = document.createElement("img");
dialog.append(preview);
for (const link of document.querySelectorAll(".shot")) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const shot = link.querySelector("img");
    preview.src = shot.currentSrc || shot.src;
    preview.alt = shot.alt;
    dialog.showModal();
  });
}
dialog.addEventListener("click", (event) => {
  if (event.target !== preview) dialog.close();
});

const agent = document.querySelector(".agent");
const ask = agent.querySelector("button");
const answer = agent.querySelector(".response");
const prompt = agent.querySelector(".lookup > p");
function showResponse(visible) {
  answer.setAttribute("aria-hidden", String(!visible));
  prompt.setAttribute("aria-hidden", String(visible));
  ask.querySelector("span").textContent = visible ? ask.dataset.reset : ask.dataset.ask;
  agent.classList.toggle("answered", visible);
}
ask.hidden = false;
showResponse(false);
ask.addEventListener("click", () => showResponse(!agent.classList.contains("answered")));
answer.querySelector("a").addEventListener("click", () => {
  document.getElementById("card").checked = true;
});
