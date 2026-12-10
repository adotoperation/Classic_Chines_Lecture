"use strict";

const GEMINI_MODEL = "gemini-2.5-flash-preview-tts";
const VOICE_NAME = "Laomedeia";

function makeWavHeader(dataLength, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const buf = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataLength, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataLength, 40);
  return buf;
}

function pcmToWav(pcmBuffer, mimeType = "") {
  const rateMatch = /rate=(\d+)/i.exec(mimeType);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const header = makeWavHeader(pcmBuffer.length, sampleRate, 1, 16);
  return Buffer.concat([header, pcmBuffer]);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function buildInstruction(text, style) {
  if (style === "cheonjamun") {
    return `다음 한국어 천자문 한자 암기 구절을 쉼표마다 잠시 쉬며 리듬감 있고 또박또박하게 읽어주세요. 다른 말이나 설명은 붙이지 말고 본문만 읽으세요.\n\n${text}`;
  }
  if (style === "dictation") {
    return `다음 한자 받아쓰기 문제를 한국어 선생님이 불러주듯 차분하고 또박또박한 발음으로 한 번만 읽어주세요. 부가 설명은 하지 마세요.\n\n${text}`;
  }
  return `다음 한국어 한자 훈과 음을 또박또박 정확하게 읽어주세요. 다른 말은 덧붙이지 마세요.\n\n${text}`;
}

async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-gemini-key");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method === "GET") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        configured: Boolean(process.env.GEMINI_API_KEY),
        voice: VOICE_NAME,
        model: GEMINI_MODEL,
      })
    );
    return;
  }

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    return;
  }

  const headerKey = typeof req.headers["x-gemini-key"] === "string" ? req.headers["x-gemini-key"].trim() : "";
  const apiKey = (process.env.GEMINI_API_KEY || "").trim() || headerKey;
  if (!apiKey) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "GEMINI_API_KEY not configured", fallback: true }));
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Invalid JSON body" }));
    return;
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const style = typeof body.style === "string" ? body.style : "single";
  if (!text || text.length > 800) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Text must be 1..800 characters" }));
    return;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    contents: [{ parts: [{ text: buildInstruction(text, style) }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: VOICE_NAME,
          },
        },
      },
    },
  };

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      res.statusCode = upstream.status === 401 || upstream.status === 403 ? upstream.status : 502;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: `Gemini TTS error (${upstream.status})`, detail: errText.slice(0, 300) }));
      return;
    }

    const data = await upstream.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find((p) => p.inlineData && p.inlineData.data);
    if (!audioPart) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "No audio returned by Gemini TTS" }));
      return;
    }

    const mimeType = audioPart.inlineData.mimeType || "audio/L16;rate=24000";
    const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");

    let outBuf = rawBuf;
    let outMime = mimeType;
    if (/audio\/(L16|pcm)/i.test(mimeType) || !/audio\/(wav|mpeg|mp3|ogg|webm)/i.test(mimeType)) {
      outBuf = pcmToWav(rawBuf, mimeType);
      outMime = "audio/wav";
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", outMime);
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800");
    res.end(outBuf);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: err.message || "TTS proxy failure" }));
  }
}

module.exports = handler;
module.exports.makeWavHeader = makeWavHeader;
module.exports.pcmToWav = pcmToWav;
