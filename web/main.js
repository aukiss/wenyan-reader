const $ = (id) => document.getElementById(id);

async function segment() {
  const raw = $("inputText").value.trim();
  if (!raw) return alert("请粘贴原文");
  $("segStatus").textContent = "断句中…";
  try {
    const res = await fetch("/api/segment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: raw })
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    $("segmentedText").value = data.segmented || "";
    $("segStatus").textContent = "断句完成";
  } catch (e) {
    $("segStatus").textContent = "断句失败";
    alert("断句失败：" + e.message);
  }
}

async function speak() {
  const text = $("segmentedText").value.trim();
  if (!text) return alert("没有可朗读的文本");
  $("ttsStatus").textContent = "合成中…";
  $("btnDownloadAudio").disabled = true;
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice: $("voice").value, format: $("format").value })
    });
    if (!res.ok) throw new Error(await res.text());
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    $("player").src = url;
    try { await $("player").play(); } catch(e){}
    $("btnDownloadAudio").disabled = false;
    $("btnDownloadAudio").onclick = () => { const a=document.createElement("a"); a.href=url; a.download=`speech.${$("format").value}`; a.click(); };
    $("ttsStatus").textContent = "合成完成";
  } catch (e) {
    $("ttsStatus").textContent = "合成失败";
    alert("合成失败：" + e.message);
  }
}

function downloadSegmentedText() {
  const seg = $("segmentedText").value;
  if (!seg.trim()) return alert("没有可下载的断句文本");
  const blob = new Blob([seg], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "断句结果.txt"; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

function clearAll() {
  $("inputText").value = "";
  $("segmentedText").value = "";
  $("segStatus").textContent = "";
  $("ttsStatus").textContent = "";
  $("player").src = "";
}

document.addEventListener("DOMContentLoaded", () => {
  $("btnSegment").addEventListener("click", segment);
  $("btnSpeak").addEventListener("click", speak);
  $("btnDownloadText").addEventListener("click", downloadSegmentedText);
  $("btnClear").addEventListener("click", clearAll);
});
