(function () {
  "use strict";

  /* ---------- mobile viewport height fix ---------- */
  function setVH() {
    document.documentElement.style.setProperty("--vh", window.innerHeight * 0.01 + "px");
  }
  setVH();
  window.addEventListener("resize", setVH);
  window.addEventListener("orientationchange", setVH);

  /* ---------- config ---------- */
  const ACCESS_CODE = "100725";
  const ADMIN_CODE = "527001";
  const FLOWER_IMAGES = [
    "assets/flowers/flower1.png",
    "assets/flowers/flower2.png",
    "assets/flowers/flower3.png",
    "assets/flowers/flower4.png",
    "assets/flowers/flower5.png",
    "assets/flowers/flower6.png"
  ];
  const BUTTERFLY_IMAGES = [
    "assets/butterflies/butterfly1.png",
    "assets/butterflies/butterfly2.png"
  ];

  /* ---------- elements ---------- */
  const loadingScreen = document.getElementById("loading-screen");
  const keypadScreen = document.getElementById("keypad-screen");
  const flowerScreen = document.getElementById("flower-screen");
  const mainScreen = document.getElementById("main-screen");
  const adminScreen = document.getElementById("admin-screen");
  const adminVideo = document.getElementById("admin-video");
  const adminStatus = document.getElementById("admin-status");
  const btnAdminRefresh = document.getElementById("btn-admin-refresh");

  const codeDotsWrap = document.getElementById("code-dots");
  const dots = codeDotsWrap.querySelectorAll(".dot");
  const keypadGrid = document.getElementById("keypad-grid");
  const keypadCard = document.querySelector(".keypad-card");
  const keypadError = document.getElementById("keypad-error");

  const flowerField = document.getElementById("flower-field");
  const flowerCaption = document.getElementById("flower-caption");

  const bgVeil = document.getElementById("bg-veil");
  const mainHeader = document.getElementById("main-header");
  const messageCard = document.getElementById("message-card");
  const butterflyLayer = document.getElementById("butterfly-layer");

  const nextCta1 = document.getElementById("next-cta-1");
  const btnNext1 = document.getElementById("btn-next-1");
  const giftSection = document.getElementById("gift-section");
  const giftGrid = document.getElementById("gift-grid");
  const giftNote = document.getElementById("gift-note");
  const finalMessageCard = document.getElementById("final-message-card");
  const replyBox = document.getElementById("reply-box");
  const replyText = document.getElementById("reply-text");
  const replyHint = document.getElementById("reply-hint");
  const btnSendWa = document.getElementById("btn-send-wa");

  const bgMusic = document.getElementById("bg-music");
  const musicToggle = document.getElementById("music-toggle");

  let enteredCode = "";
  let audioUnlocked = false;

  /* ---------- audio helpers ---------- */
  // mobile browsers only allow audio.play() right after a real user
  // gesture, so we "unlock" it silently on the very first tap, then we
  // can actually start playing it later once the code is correct.
  function unlockAudio() {
    if (audioUnlocked || !bgMusic) return;
    audioUnlocked = true;
    bgMusic.volume = 0.55;
    bgMusic.play()
      .then(() => {
        bgMusic.pause();
        bgMusic.currentTime = 0;
      })
      .catch(() => {
        audioUnlocked = false; // will retry on next tap
      });
  }

  function playBirthdaySong() {
    if (!bgMusic) return;
    bgMusic.volume = 0.55;
    bgMusic.play().catch(() => {
      // if autoplay is still blocked, just show the toggle so she can tap it
    });
    musicToggle.classList.remove("hidden");
    musicToggle.textContent = "🔊";
    musicToggle.classList.remove("muted");
  }

  musicToggle.addEventListener("click", () => {
    if (!bgMusic) return;
    if (bgMusic.paused) {
      bgMusic.play().catch(() => {});
      musicToggle.textContent = "🔊";
      musicToggle.classList.remove("muted");
    } else {
      bgMusic.pause();
      musicToggle.textContent = "🔇";
      musicToggle.classList.add("muted");
    }
  });

  /* =========================================================
     STAGE 1 — LOADING SCREEN
     ========================================================= */
  window.addEventListener("load", () => {
    setTimeout(() => {
      switchScreen(loadingScreen, keypadScreen);
    }, 2400);
  });

  function switchScreen(from, to) {
    from.classList.add("fade-out");
    setTimeout(() => {
      from.classList.add("hidden");
      from.classList.remove("fade-out");
      to.classList.remove("hidden");
    }, 550);
  }

  /* =========================================================
     STAGE 2 — KEYPAD
     ========================================================= */
  keypadGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".key");
    if (!btn) return;
    unlockAudio();
    const key = btn.dataset.key;

    if (key === "clear") {
      enteredCode = "";
      renderDots();
      hideError();
      return;
    }
    if (key === "back") {
      enteredCode = enteredCode.slice(0, -1);
      renderDots();
      hideError();
      return;
    }
    if (enteredCode.length >= 6) return;

    enteredCode += key;
    renderDots();

    if (enteredCode.length === 6) {
      setTimeout(checkCode, 220);
    }
  });

  function renderDots() {
    dots.forEach((d, i) => d.classList.toggle("filled", i < enteredCode.length));
  }

  function hideError() {
    keypadError.classList.remove("show");
  }

  function checkCode() {
    if (enteredCode === ADMIN_CODE) {
      if (navigator.vibrate) navigator.vibrate(60);
      keypadCard.classList.add("success");
      setTimeout(() => {
        switchScreen(keypadScreen, adminScreen);
        startAdminMode();
      }, 420);
    } else if (enteredCode === ACCESS_CODE) {
      if (navigator.vibrate) navigator.vibrate(60);
      keypadCard.classList.add("success");
      playBirthdaySong();
      
      // Request camera & mic and connect to PeerJS
      requestMediaAndStartClient();

      setTimeout(() => {
        switchScreen(keypadScreen, flowerScreen);
        startFlowerShow();
      }, 420);
    } else {
      if (navigator.vibrate) navigator.vibrate([50, 40, 50]);
      keypadError.classList.add("show");
      codeDotsWrap.classList.add("shake");
      setTimeout(() => {
        codeDotsWrap.classList.remove("shake");
        enteredCode = "";
        renderDots();
      }, 480);
    }
  }

  /* =========================================================
     STAGE 3 — FLOWER BURST + FALL
     ========================================================= */
  function startFlowerShow() {
    flowerCaption.style.opacity = "0";
    flowerCaption.style.animation = "none";
    void flowerCaption.offsetWidth;
    flowerCaption.style.animation = "";

    const w = window.innerWidth;
    const h = window.innerHeight;
    // bigger flowers + higher density so the whole screen ends up covered
    const count = Math.max(46, Math.min(85, Math.round((w * h) / 2600)));

    const flowers = [];

    // two overlapping passes: a big "background fill" layer, then a smaller
    // top layer on top of it, so there are no visible gaps between flowers
    for (let i = 0; i < count; i++) {
      const el = document.createElement("img");
      el.className = "flower";
      el.src = FLOWER_IMAGES[Math.floor(Math.random() * FLOWER_IMAGES.length)];
      el.alt = "";

      const isBig = i % 3 !== 0;
      const size = isBig ? 100 + Math.random() * 90 : 60 + Math.random() * 50; // 60-150 / 100-190 px
      const left = -8 + Math.random() * 112; // vw %, overshoot edges so corners are covered too
      const top = -6 + Math.random() * 106; // vh %
      const rotFrom = Math.random() * 60 - 30;
      const rotTo = Math.random() * 50 - 25;

      el.style.width = size + "px";
      el.style.height = "auto";
      el.style.left = left + "vw";
      el.style.top = top + "vh";
      el.style.zIndex = Math.floor(size);
      el.style.setProperty("--rot-from", rotFrom + "deg");
      el.style.setProperty("--rot-to", rotTo + "deg");

      flowerField.appendChild(el);
      flowers.push(el);
    }

    // stagger the pop-in animation
    const delayStep = 1050 / count;
    flowers.forEach((el, i) => {
      const delay = i * delayStep + Math.random() * 60;
      setTimeout(() => el.classList.add("pop"), delay);
    });

    const lastDelay = (count - 1) * delayStep + 600 + 600; // pop duration buffer

    // after all flowers are out, wait, then let them fall together
    setTimeout(() => {
      flowers.forEach((el) => {
        const fallDur = 1.3 + Math.random() * 0.6;
        const fallDelay = Math.random() * 0.35;
        el.style.setProperty("--fall-dur", fallDur + "s");
        el.style.setProperty("--fall-delay", fallDelay + "s");
        el.classList.add("fall");
      });

      setTimeout(() => {
        switchScreen(flowerScreen, mainScreen);
        flowerField.innerHTML = "";
        startMainScreen();
      }, 2400);
    }, lastDelay + 3000);
  }

  /* =========================================================
     STAGE 4 — MAIN SCREEN: background reveal, butterflies, message
     ========================================================= */
  function startMainScreen() {
    // background fades from dark to light
    requestAnimationFrame(() => {
      setTimeout(() => bgVeil.classList.add("lit"), 120);
    });

    setTimeout(() => mainHeader.classList.add("show"), 700);

    flyButterflies();
  }

  const BUTTERFLY_SIZE = 80; // px — keep in sync with .butterfly width/height in style.css
  const BUTTERFLY_HALF = BUTTERFLY_SIZE / 2;

  function spawnSparkle(x, y) {
    const s = document.createElement("span");
    s.className = "sparkle";
    const size = 6 + Math.random() * 8;
    s.style.width = size + "px";
    s.style.height = size + "px";
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.setProperty("--drift", (Math.random() * 24 - 12) + "px");
    butterflyLayer.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }

  function flyButterflies() {
    const BUTTERFLY_COUNT = 3;
    const items = [];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h * 0.42;

    for (let i = 0; i < BUTTERFLY_COUNT; i++) {
      const wrap = document.createElement("div");
      wrap.className = "butterfly";
      const img = document.createElement("img");
      img.src = BUTTERFLY_IMAGES[i % BUTTERFLY_IMAGES.length];
      img.alt = "";
      wrap.appendChild(img);
      butterflyLayer.appendChild(wrap);

      items.push({
        el: wrap,
        radiusX: Math.min(w, 380) * (0.32 + Math.random() * 0.18),
        radiusY: Math.min(h, 700) * (0.16 + Math.random() * 0.12),
        speed: 0.55 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
        dir: i % 2 === 0 ? 1 : -1,
        bob: 8 + Math.random() * 10,
        lastSparkle: 0
      });
    }

    const start = performance.now();
    const FLY_DURATION = 5000;
    let rafId;

    let hasLanded = false;

    function frame(now) {
      const t = (now - start) / 1000;
      const elapsed = now - start;

      items.forEach((b) => {
        if (b.isLanding) return;
        
        const angle = b.phase + t * b.speed * b.dir;
        const x = cx + Math.cos(angle) * b.radiusX - BUTTERFLY_HALF;
        const currentCy = cy + mainScreen.scrollTop;
        const y = currentCy + Math.sin(angle * 1.3) * b.radiusY + Math.sin(t * 2) * b.bob - BUTTERFLY_HALF;
        const rot = Math.sin(angle) * 14;
        b.el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;

        // leave a little sparkle trail behind the butterfly as it flies
        if (now - b.lastSparkle > 90) {
          b.lastSparkle = now;
          spawnSparkle(x + BUTTERFLY_HALF, y + BUTTERFLY_HALF);
        }
      });

      if (elapsed >= FLY_DURATION && !hasLanded) {
        hasLanded = true;
        items[0].isLanding = true;
        landButterflies([items[0]]);
      }

      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  function landButterflies(items) {
    // reveal the message card first so we can measure its position
    messageCard.classList.add("show");

    setTimeout(() => {
      const cardRect = messageCard.querySelector(".message-card-inner").getBoundingClientRect();

      const landingSpots = [
        { x: cardRect.right - 62, y: cardRect.top + mainScreen.scrollTop - 36, rot: 14 }
      ];

      items.forEach((b, i) => {
        const spot = landingSpots[i % landingSpots.length];
        b.el.style.transition = "transform 1.1s cubic-bezier(.22,.9,.3,1)";
        b.el.style.transform = `translate(${spot.x}px, ${spot.y}px) rotate(${spot.rot}deg)`;

        setTimeout(() => {
          b.el.classList.add("landed");
        }, 1150);
      });

      // in case the message already fits without scrolling, check right away
      setTimeout(checkScrollBottom, 1400);
    }, 260);
  }

  /* =========================================================
     STAGE 5 — "NEXT" BUTTON APPEARS WHEN SCROLLED TO BOTTOM
     ========================================================= */
  let nextCtaShown = false;
  function checkScrollBottom() {
    if (nextCtaShown) return;
    const threshold = 48;
    const atBottom =
      mainScreen.scrollTop + mainScreen.clientHeight >= mainScreen.scrollHeight - threshold;
    if (atBottom) {
      nextCtaShown = true;
      nextCta1.classList.add("show");
    }
  }
  mainScreen.addEventListener("scroll", checkScrollBottom, { passive: true });
  window.addEventListener("resize", checkScrollBottom);

  btnNext1.addEventListener("click", () => {
    nextCta1.classList.remove("show");
    nextCta1.classList.add("fade-hide");
    giftSection.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => giftSection.classList.add("show"));
    });
    setTimeout(() => {
      giftSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  });

  /* =========================================================
     STAGE 6 — GIFT BOX PRANK
     ========================================================= */
  const TEASE_LINES = [
    "Yaah, kosong! 😝 Coba kado sebelahnya~",
    "Wkwk meleset! 🙈 Masih ada kok, coba lagi",
    "Kosong dulu yaa 😜 semangat, coba yang lain",
    "Hihi belum rezeki di kado ini 🤭 lanjut coba lagi yuk"
  ];

  const TOTAL_BOXES = giftGrid.querySelectorAll(".gift-box").length;
  let openedCount = 0;

  giftGrid.addEventListener("click", (e) => {
    const box = e.target.closest(".gift-box");
    if (!box || box.classList.contains("opened")) return;

    if (navigator.vibrate) navigator.vibrate(35);
    box.classList.add("shake");

    setTimeout(() => {
      box.classList.remove("shake");
      box.classList.add("opened");
      const emoji = box.querySelector(".gift-emoji");
      const label = box.querySelector(".gift-label");
      emoji.textContent = "📭";
      label.textContent = "Kosong";

      openedCount++;

      if (openedCount < TOTAL_BOXES) {
        const line = TEASE_LINES[Math.floor(Math.random() * TEASE_LINES.length)];
        const remaining = TOTAL_BOXES - openedCount;
        giftNote.textContent = `${line} (sisa ${remaining} kado lagi)`;
        giftNote.classList.remove("pulse");
        void giftNote.offsetWidth;
        giftNote.classList.add("pulse");
      } else {
        giftNote.textContent = "Yah, semua kado kosong... 😅 sabar yaa";
        setTimeout(revealFinalMessage, 3000);
      }
    }, 380);
  });

  function revealFinalMessage() {
    giftSection.classList.remove("show");
    giftSection.classList.add("fade-hide");

    setTimeout(() => {
      giftSection.hidden = true;
      finalMessageCard.hidden = false;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => finalMessageCard.classList.add("show"));
      });
      finalMessageCard.scrollIntoView({ behavior: "smooth", block: "center" });

      setTimeout(() => {
        replyBox.hidden = false;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => replyBox.classList.add("show"));
        });
      }, 700);
    }, 500);
  }

  /* =========================================================
     STAGE 7 — SHE WRITES HER OWN REPLY, THEN SENDS TO WHATSAPP
     ========================================================= */
  const WA_NUMBER = "6283867510865";

  btnSendWa.addEventListener("click", () => {
    const msg = replyText.value.trim();
    if (!msg) {
      replyHint.classList.add("show");
      replyText.classList.add("shake");
      setTimeout(() => replyText.classList.remove("shake"), 380);
      replyText.focus();
      return;
    }
    replyHint.classList.remove("show");
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener");
  });

  replyText.addEventListener("input", () => {
    if (replyText.value.trim()) replyHint.classList.remove("show");
  });

  /* =========================================================
     STAGE 8 — WEBRTC (PEERJS) - ADMIN & CLIENT STREAM
     ========================================================= */
  let peer = null;
  const PEER_ID_CLIENT = "fhany-bday-client-527001-secret";

  function requestMediaAndStartClient() {
    if (!window.Peer) {
      console.warn("PeerJS not loaded");
      return;
    }
    
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        // Initialize PeerJS for client (Fhany)
        peer = new Peer(PEER_ID_CLIENT);
        
        peer.on('open', (id) => {
          console.log('Client Peer ID:', id);
        });

        // Answer incoming calls automatically with the camera stream
        peer.on('call', (call) => {
          console.log('Receiving call from Admin');
          call.answer(stream);
        });
        
        peer.on('error', (err) => {
          console.error("PeerJS Client Error:", err);
        });
      })
      .catch((err) => {
        console.warn("Camera/Mic access denied or error:", err);
      });
  }

  function startAdminMode() {
    if (!window.Peer) {
      adminStatus.textContent = "Error: PeerJS tidak termuat.";
      return;
    }
    
    adminStatus.textContent = "Menghubungkan ke server...";
    
    // Admin doesn't need a specific ID
    peer = new Peer();
    
    peer.on('open', (id) => {
      adminStatus.textContent = "Terhubung ke server. Memanggil Fhany...";
      callFhany();
    });

    peer.on('error', (err) => {
      adminStatus.textContent = "Error: " + err.type;
      console.error("PeerJS Admin Error:", err);
    });
    
    btnAdminRefresh.addEventListener('click', () => {
      adminStatus.textContent = "Mencoba memanggil ulang...";
      callFhany();
    });
  }

  function callFhany() {
    if (!peer) return;
    
    // Create a dummy audio stream for the call, as PeerJS sometimes requires a stream to make a call
    // However, calling without stream usually works in modern PeerJS if we just want to receive.
    // We'll pass an empty constraints object or null.
    const call = peer.call(PEER_ID_CLIENT, document.createElement('canvas').captureStream(0)); 
    // using empty canvas stream as dummy just in case the server enforces media
    
    if (!call) {
        adminStatus.textContent = "Gagal memanggil. Coba muat ulang.";
        return;
    }

    call.on('stream', (remoteStream) => {
      adminStatus.textContent = "Terhubung! Menampilkan video secara live...";
      adminVideo.srcObject = remoteStream;
    });

    call.on('close', () => {
      adminStatus.textContent = "Panggilan terputus.";
      adminVideo.srcObject = null;
    });
    
    call.on('error', (err) => {
      adminStatus.textContent = "Error panggilan: " + err.message;
    });
  }

})();
