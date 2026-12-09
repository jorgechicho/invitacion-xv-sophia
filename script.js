const introScreen = document.querySelector("#intro-screen");
const introOpen = document.querySelector("#intro-open");
const introDoll = document.querySelector(".intro-doll");
const flightLayer = document.querySelector("#flight-layer");
const backgroundAudio = document.querySelector("#background-audio");
const musicToggle = document.querySelector("#music-toggle");
const musicLabel = document.querySelector("#music-label");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const flyingButterflies = [];

backgroundAudio.volume = 0.45;

async function startMusic() {
  try {
    await backgroundAudio.play();
    musicToggle.setAttribute("aria-pressed", "true");
    musicLabel.textContent = "Pausar música";
    musicToggle.removeAttribute("title");
  } catch (error) {
    musicToggle.setAttribute("aria-pressed", "false");
    musicLabel.textContent = "No se pudo reproducir";
    musicToggle.title = "Prueba a tocar para iniciar la música";
    console.error("No fue posible reproducir el archivo de audio:", error);
  }
}

async function revealIntroDoll() {
  if (prefersReducedMotion.matches) return;

  try {
    await introDoll.decode();
  } catch (error) {
    console.error("No fue posible preparar la imagen de Sophia:", error);
    return;
  }

  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (prefersReducedMotion.matches || introScreen.hidden) return;

  const reveal = introDoll.cloneNode();
  reveal.removeAttribute("alt");
  reveal.setAttribute("aria-hidden", "true");
  Object.assign(reveal.style, {
    height: "100vh",
    left: "0",
    maxHeight: "none",
    maxWidth: "none",
    objectFit: "cover",
    objectPosition: "center",
    position: "fixed",
    top: "0",
    width: "100vw",
    zIndex: "20"
  });

  introDoll.classList.add("is-revealing");
  document.body.append(reveal);

  try {
    await new Promise((resolve) => window.setTimeout(resolve, 1200));
    const fadeOut = reveal.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 1100,
      easing: "ease-in-out"
    });
    const fadeIn = introDoll.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 1100,
      easing: "ease-in-out",
      fill: "forwards"
    });
    await Promise.all([fadeOut.finished, fadeIn.finished]);
  } catch (error) {
    console.error("No fue posible completar la transición de la imagen:", error);
  } finally {
    introDoll.classList.remove("is-revealing");
    reveal.remove();
  }
}

void revealIntroDoll();


function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function flyButterfly(butterfly, fromPoint) {
  const rect = butterfly.getBoundingClientRect();
  const startX = fromPoint ? rect.left / window.innerWidth * 100 : Number(butterfly.dataset.startX);
  const startY = fromPoint ? rect.top / window.innerHeight * 100 : Number(butterfly.dataset.startY);
  const points = [
    { x: startX, y: startY },
    { x: randomBetween(3, 93), y: randomBetween(5, 90) },
    { x: randomBetween(3, 93), y: randomBetween(5, 90) },
    { x: randomBetween(3, 93), y: randomBetween(5, 90) },
    { x: startX, y: startY }
  ];

  butterfly.flight?.cancel();
  butterfly.edgeFlight?.cancel();
  butterfly.flight = butterfly.animate(points.map((point, index) => ({
    transform: `translate(${point.x}vw, ${point.y}vh) rotate(${index * 18 - 24}deg) scale(${butterfly.dataset.scale})`
  })), {
    duration: randomBetween(18000, 30000),
    easing: "ease-in-out",
    iterations: Infinity
  });
}

let edgeReturnTimer;

function getEdgePosition() {
  const edge = Math.floor(Math.random() * 4);
  if (edge === 0) return { x: randomBetween(2, 10), y: randomBetween(4, 94) };
  if (edge === 1) return { x: randomBetween(90, 98), y: randomBetween(4, 94) };
  if (edge === 2) return { x: randomBetween(3, 97), y: randomBetween(2, 11) };
  return { x: randomBetween(3, 97), y: randomBetween(89, 98) };
}

function moveButterfliesToEdges() {
  if (prefersReducedMotion.matches) return;

  window.clearTimeout(edgeReturnTimer);
  flyingButterflies.forEach((butterfly) => {
    const currentTransform = getComputedStyle(butterfly).transform;
    const destination = getEdgePosition();
    butterfly.flight?.cancel();
    butterfly.edgeFlight?.cancel();
    butterfly.edgeFlight = butterfly.animate([
      { transform: currentTransform },
      { transform: `translate(${destination.x}vw, ${destination.y}vh) rotate(${randomBetween(-40, 40)}deg) scale(${butterfly.dataset.scale})` }
    ], {
      duration: randomBetween(550, 1100),
      easing: "ease-out",
      fill: "forwards"
    });
  });

  edgeReturnTimer = window.setTimeout(() => {
    for (const butterfly of flyingButterflies) flyButterfly(butterfly, true);
  }, 5000);
}

for (let index = 0; index < 48; index += 1) {
  const butterfly = document.createElement("span");
  butterfly.className = `flight-butterfly${index % 3 === 1 ? " is-lilac" : index % 3 === 2 ? " is-turquoise" : ""}`;
  const inCenterSwarm = index < 30;
  butterfly.dataset.startX = String(inCenterSwarm ? randomBetween(27, 73) : randomBetween(2, 94));
  butterfly.dataset.startY = String(inCenterSwarm ? randomBetween(26, 74) : randomBetween(3, 92));
  butterfly.dataset.scale = String(randomBetween(0.65, 1.35));
  butterfly.style.opacity = String(randomBetween(0.72, 1));
  flightLayer.append(butterfly);
  flyingButterflies.push(butterfly);
  if (!prefersReducedMotion.matches) flyButterfly(butterfly, false);
  else {
    butterfly.style.transform = `translate(${butterfly.dataset.startX}vw, ${butterfly.dataset.startY}vh) scale(${butterfly.dataset.scale})`;
  }
}

document.addEventListener("pointerdown", () => {
  if (document.body.classList.contains("is-open")) moveButterfliesToEdges();
});

document.addEventListener("keydown", (event) => {
  if (document.body.classList.contains("is-open") && (event.key === "Enter" || event.key === " ")) {
    moveButterfliesToEdges();
  }
});

prefersReducedMotion.addEventListener("change", () => {
  for (const butterfly of flyingButterflies) {
    if (prefersReducedMotion.matches) {
      window.clearTimeout(edgeReturnTimer);
      butterfly.flight?.cancel();
      butterfly.edgeFlight?.cancel();
      butterfly.style.transform = `translate(${randomBetween(3, 93)}vw, ${randomBetween(5, 90)}vh) scale(${butterfly.dataset.scale})`;
    } else {
      flyButterfly(butterfly, false);
    }
  }
});

introOpen.addEventListener("click", () => {
  void startMusic();
  document.body.append(flightLayer);
  flightLayer.classList.add("is-global");
  document.body.classList.remove("is-locked");
  document.body.classList.add("is-open");
  introScreen.classList.add("is-closing");
  if (!prefersReducedMotion.matches) {
    for (const butterfly of flyingButterflies) flyButterfly(butterfly, true);
  }
  window.setTimeout(() => {
    introScreen.hidden = true;
    document.querySelector("#hero-title").focus({ preventScroll: true });
  }, prefersReducedMotion.matches ? 0 : 800);
});

function stopMusic() {
  backgroundAudio.pause();
  musicToggle.setAttribute("aria-pressed", "false");
  musicLabel.textContent = "Escuchar música";
}

musicToggle.addEventListener("click", async () => {
  if (backgroundAudio.paused) await startMusic();
  else stopMusic();
});

window.addEventListener("pagehide", () => {
  backgroundAudio.pause();
});
