const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let drawing = false;
let strokes = [];

/* ---------------- UI CONTROLS ---------------- */

// Clean Color List
const colorList = [
  { name: "Red", value: "#FF0000" },
  { name: "Green", value: "#008000" },
  { name: "Blue", value: "#0000FF" },
  { name: "Yellow", value: "#FFFF00" },
  { name: "Orange", value: "#FFA500" },
  { name: "Pink", value: "#FFC0CB" },
  { name: "Purple", value: "#800080" },
  { name: "Brown", value: "#8B4513" },
  { name: "Black", value: "#000000" },
  { name: "White", value: "#FFFFFF" },
  { name: "Gray", value: "#808080" },
  { name: "Cyan", value: "#00FFFF" },
  { name: "Magenta", value: "#FF00FF" },
  { name: "Lime", value: "#00FF00" },
  { name: "Maroon", value: "#800000" },
  { name: "Olive", value: "#808000" },
  { name: "Navy", value: "#000080" },
  { name: "Teal", value: "#008080" },
  { name: "Gold", value: "#FFD700" },
  { name: "Silver", value: "#C0C0C0" }
];

// Color Dropdown
const colorSelect = document.createElement("select");
colorSelect.style.position = "fixed";
colorSelect.style.top = "10px";
colorSelect.style.left = "10px";
colorSelect.style.zIndex = "999";

colorList.forEach(c => {
  const option = document.createElement("option");
  option.value = c.value;
  option.textContent = c.name;
  colorSelect.appendChild(option);
});

document.body.appendChild(colorSelect);

// Brush Thickness Slider
const thicknessSlider = document.createElement("input");
thicknessSlider.type = "range";
thicknessSlider.min = "2";
thicknessSlider.max = "25";
thicknessSlider.value = "6";
thicknessSlider.style.position = "fixed";
thicknessSlider.style.top = "10px";
thicknessSlider.style.left = "180px";
thicknessSlider.style.zIndex = "999";
document.body.appendChild(thicknessSlider);

// Undo Button
const undoBtn = document.createElement("button");
undoBtn.innerText = "Undo";
undoBtn.style.position = "fixed";
undoBtn.style.top = "10px";
undoBtn.style.right = "170px";
undoBtn.style.zIndex = "999";
document.body.appendChild(undoBtn);

// Reset Button
const resetBtn = document.createElement("button");
resetBtn.innerText = "Reset";
resetBtn.style.position = "fixed";
resetBtn.style.top = "10px";
resetBtn.style.right = "90px";
resetBtn.style.zIndex = "999";
document.body.appendChild(resetBtn);

// Close Button
const closeBtn = document.createElement("button");
closeBtn.innerText = "Close";
closeBtn.style.position = "fixed";
closeBtn.style.top = "10px";
closeBtn.style.right = "20px";
closeBtn.style.zIndex = "999";
document.body.appendChild(closeBtn);

/* ---------------- BUTTON LOGIC ---------------- */

undoBtn.onclick = () => {
  strokes.pop();
  redraw();
};

resetBtn.onclick = () => {
  strokes = [];
  redraw();
};

closeBtn.onclick = () => {
  window.close();
};

/* ---------------- CANVAS RESIZE ---------------- */

function resizeCanvas() {
  canvas.width = video.videoWidth || window.innerWidth;
  canvas.height = video.videoHeight || window.innerHeight;
}

video.addEventListener("loadeddata", resizeCanvas);
window.addEventListener("resize", resizeCanvas);

/* ---------------- REDRAW FUNCTION ---------------- */

function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  strokes.forEach(stroke => {
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();

    for (let i = 0; i < stroke.points.length - 1; i++) {
      ctx.moveTo(stroke.points[i].x, stroke.points[i].y);
      ctx.lineTo(stroke.points[i + 1].x, stroke.points[i + 1].y);
    }

    ctx.stroke();
  });
}

/* ---------------- PALM DETECTION ---------------- */

function palmOpen(lm) {
  return (
    lm[8].y < lm[6].y &&
    lm[12].y < lm[10].y &&
    lm[16].y < lm[14].y &&
    lm[20].y < lm[18].y
  );
}

/* ---------------- MEDIAPIPE ---------------- */

const hands = new Hands({
  locateFile: (file) =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(results => {
  if (!results.multiHandLandmarks || !results.multiHandLandmarks.length) {
    drawing = false;
    return;
  }

  const lm = results.multiHandLandmarks[0];

  if (palmOpen(lm)) {
    drawing = false;
    return;
  }

  const indexTip = lm[8];

  const x = (1 - indexTip.x) * canvas.width;
  const y = indexTip.y * canvas.height;

  if (!drawing) {
    strokes.push({
      color: colorSelect.value,
      size: thicknessSlider.value,
      points: []
    });
    drawing = true;
  }

  strokes[strokes.length - 1].points.push({ x, y });

  redraw();
});

/* ---------------- CAMERA START ---------------- */

const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 1280,
  height: 720
});

camera.start();