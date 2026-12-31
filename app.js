
(() => {
  "use strict";

  // =====================================
  // JARVIS 2.0 - MAIN INTELLIGENCE CLIENT
  // =====================================

  const API_URL = "https://jarvis-2.hmy38702.workers.dev/api/chat";

  const $ = (id) => document.getElementById(id);

  const messages = $("messages");
  const input = $("messageInput");
  const status = $("listenStatus");
  const micButton = $("micButton");
  const sendButton = $("sendButton");
  const systemStatus = $("systemStatus");
  const aiStatus = $("aiStatus");
  const voiceStatus = $("voiceStatus");
  const voiceSupport = $("voiceSupport");
  const core = $("core");

  let recognition = null;
  let listening = false;
  let thinking = false;
  let speechEnabled = true;

  // Conversation memory for this browser session
  const conversation = [];

  // =====================================
  // SYSTEM INITIALIZATION
  // =====================================

  function initialize() {
    systemStatus.textContent = "INITIALIZING";
    aiStatus.textContent = "READY";

    setupVoice();
    setupButtons();

    systemStatus.textContent = "ONLINE";
    status.textContent = "SYSTEM STANDBY";

    addMessage(
      "JARVIS",
      "Greetings. I am JARVIS, your personal AI assistant. My systems are initialized. How may I assist you?"
    );
  }

  // =====================================
  // DISPLAY MESSAGES
  // =====================================

  function addMessage(sender, message) {
    const item = document.createElement("div");

    item.className = "message";

    if (sender === "YOU") {
      item.classList.add("user-message");
    } else {
      item.classList.add("jarvis-message");
    }

    const name = document.createElement("strong");
    name.textContent = sender;

    const content = document.createElement("p");
    content.textContent = message;

    item.appendChild(name);
    item.appendChild(content);

    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
  }

  // =====================================
  // SEND MESSAGE TO AI BACKEND
  // =====================================

  async function sendMessage() {
    const message = input.value.trim();

    if (!message || thinking) return;

    input.value = "";

    addMessage("YOU", message);

    conversation.push({
      role: "user",
      content: message
    });

    thinking = true;
    setThinking(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: message,
          history: conversation.slice(-20)
        })
      });

      if (!response.ok) {
        throw new Error("AI service returned status " + response.status);
      }

      const data = await response.json();

      const reply = data.reply;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Invalid response from AI service.");
      }

      conversation.push({
        role: "assistant",
        content: reply
      });

      addMessage("JARVIS", reply);

      if (speechEnabled) {
        speak(reply);
      }

    } catch (error) {
      console.error("JARVIS ERROR:", error);

      const errorMessage =
        "I cannot reach my intelligence service right now. Please check the AI connection and try again.";

      addMessage("JARVIS", errorMessage);

      status.textContent = "CONNECTION ERROR";

    } finally {
      thinking = false;
      setThinking(false);
    }
  }

  // =====================================
  // THINKING ANIMATION
  // =====================================

  function setThinking(active) {
    if (active) {
      status.textContent = "PROCESSING REQUEST...";
      aiStatus.textContent = "THINKING";
      core.style.filter = "drop-shadow(0 0 25px #00c8ff)";
    } else {
      status.textContent = "SYSTEM STANDBY";
      aiStatus.textContent = "READY";
      core.style.filter = "";
    }

    sendButton.disabled = active;
  }

  // =====================================
  // VOICE RECOGNITION
  // =====================================

  function setupVoice() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      voiceStatus.textContent = "VOICE INPUT UNSUPPORTED";
      voiceSupport.textContent =
        "Your browser does not support speech recognition. Try Chrome.";

      micButton.disabled = true;
      return;
    }

    recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      listening = true;

      status.textContent = "LISTENING...";
      voiceStatus.textContent = "LISTENING";
      micButton.textContent = "🔴";

      core.style.filter = "drop-shadow(0 0 35px #00c8ff)";
    };

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;

      input.value = transcript;

      stopListening();

      sendMessage();
    };

    recognition.onerror = (event) => {
      console.error("VOICE ERROR:", event.error);

      stopListening();

      voiceSupport.textContent =
        "VOICE ERROR: " + event.error;
    };

    recognition.onend = () => {
      listening = false;

      micButton.textContent = "🎙";
      voiceStatus.textContent = "STANDBY";

      if (!thinking) {
        status.textContent = "SYSTEM STANDBY";
      }
    };

    voiceStatus.textContent = "VOICE READY";
    voiceSupport.textContent = "VOICE RECOGNITION AVAILABLE";
  }

  function startListening() {
    if (!recognition || listening || thinking) return;

    try {
      recognition.start();
    } catch (error) {
      console.error("Could not start microphone:", error);
    }
  }

  function stopListening() {
    if (recognition && listening) {
      recognition.stop();
    }

    listening = false;
    micButton.textContent = "🎙";
  }

  // =====================================
  // TEXT TO SPEECH
  // =====================================

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      voiceSupport.textContent = "SPEECH OUTPUT UNSUPPORTED";
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      status.textContent = "SPEAKING...";
      voiceStatus.textContent = "SPEAKING";
    };

    utterance.onend = () => {
      status.textContent = "SYSTEM STANDBY";
      voiceStatus.textContent = "VOICE READY";
    };

    utterance.onerror = (event) => {
      console.error("Speech output error:", event.error);
      status.textContent = "SYSTEM STANDBY";
    };

    window.speechSynthesis.speak(utterance);
  }

  // =====================================
  // BUTTONS AND KEYBOARD
  // =====================================

  function setupButtons() {
    sendButton.addEventListener("click", sendMessage);

    micButton.addEventListener("click", () => {
      if (listening) {
        stopListening();
      } else {
        startListening();
      }
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        sendMessage();
      }
    });
  }

  // =====================================
  // START JARVIS
  // =====================================

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }

})();

