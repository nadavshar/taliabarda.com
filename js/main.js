/* Talia Barda — Portfolio
   Minimal, dependency-free interactions. */

(function () {
  "use strict";

  /* ---------- Hero background video ----------
     The hero carries either data-video-src (our own MP4, played by the
     browser) or data-vimeo-id (+ data-vimeo-hash for an unlisted video).
     Both start muted, since browsers only allow sound after the visitor
     asks for it; the Sound button unmutes. */
  const hero = document.querySelector(".hero[data-video-src], .hero[data-vimeo-id]");
  if (hero) {
    const media = hero.querySelector("[data-hero-media]");
    const soundBtn = hero.querySelector("[data-hero-sound]");
    const fileSrc = (hero.dataset.videoSrc || "").trim();
    const vimeoId = (hero.dataset.vimeoId || "").trim();
    let setMuted = null;

    const ready = function () {
      media.classList.add("is-loaded");
      if (soundBtn && setMuted) soundBtn.hidden = false;
    };

    if (media && fileSrc) {
      const video = document.createElement("video");
      video.muted = true;
      video.loop = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.preload = "auto";
      video.tabIndex = -1;
      video.addEventListener("playing", ready, { once: true });
      video.src = fileSrc;
      media.appendChild(video);
      const p = video.play();
      if (p && p.catch) p.catch(function () {});
      setMuted = function (muted) {
        video.muted = muted;
        if (!muted) video.volume = 1;
      };
    } else if (media && vimeoId) {
      const hash = (hero.dataset.vimeoHash || "").trim();
      const iframe = document.createElement("iframe");
      iframe.src =
        "https://player.vimeo.com/video/" +
        encodeURIComponent(vimeoId) +
        "?background=1&autoplay=1&loop=1&muted=1&autopause=0&dnt=1" +
        (hash ? "&h=" + encodeURIComponent(hash) : "");
      iframe.allow = "autoplay; fullscreen";
      iframe.title = "Background video";
      iframe.setAttribute("tabindex", "-1");
      iframe.addEventListener("load", ready);
      media.appendChild(iframe);
      const player = function (method, value) {
        iframe.contentWindow.postMessage(
          JSON.stringify({ method: method, value: value }),
          "https://player.vimeo.com"
        );
      };
      setMuted = function (muted) {
        player("setMuted", muted);
        player("setVolume", muted ? 0 : 1);
      };
    }

    if (soundBtn && setMuted) {
      let soundOn = false;
      const setSound = function (on) {
        soundOn = on;
        setMuted(!on);
        soundBtn.classList.toggle("is-on", on);
        soundBtn.querySelector(".hero__sound-label").textContent = on ? "Sound off" : "Sound on";
      };
      soundBtn.addEventListener("click", function () {
        setSound(!soundOn);
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting && soundOn) setSound(false);
        }).observe(hero);
      }
    }
  }

  /* ---------- Navigation overlay ---------- */
  const toggle = document.querySelector("[data-nav-toggle]");
  const overlay = document.querySelector("[data-nav-overlay]");

  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    overlay.setAttribute("aria-hidden", String(!open));
  }

  if (toggle && overlay) {
    toggle.addEventListener("click", function () {
      setNav(!document.body.classList.contains("nav-open"));
    });

    overlay.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
        setNav(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Header color swap after the hero ---------- */
  const header = document.querySelector("[data-header]");
  if (header && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(
      function (entries) {
        header.classList.toggle("is-past-hero", !entries[0].isIntersecting);
      },
      { rootMargin: "-80px 0px 0px 0px" }
    ).observe(hero);
  }

  /* ---------- Scroll reveal ---------- */
  const revealables = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealables.length) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18 }
    );
    revealables.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealables.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Work galleries: peek carousel ----------
     Each .work-gallery is a horizontally scrolling, scroll-snapped
     strip (pure CSS does the "peek the neighbour" layout). This just
     wraps it for positioning and adds prev/next buttons that nudge
     the scroll position by one slide. */
  document.querySelectorAll(".work-gallery").forEach(function (gallery) {
    const viewport = document.createElement("div");
    viewport.className = "work-gallery-viewport";
    gallery.parentNode.insertBefore(viewport, gallery);
    viewport.appendChild(gallery);

    function step(direction) {
      const slide = gallery.querySelector("img");
      if (!slide) return;
      const gap = parseFloat(getComputedStyle(gallery).columnGap || "0") || 0;
      const amount = slide.getBoundingClientRect().width + gap;
      gallery.scrollBy({ left: direction * amount, behavior: "smooth" });
    }

    [
      ["prev", "Previous image", "&#8249;", -1],
      ["next", "Next image", "&#8250;", 1],
    ].forEach(function (entry) {
      const [modifier, label, glyph, direction] = entry;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "work-gallery__nav work-gallery__nav--" + modifier;
      btn.setAttribute("aria-label", label);
      btn.innerHTML = glyph;
      btn.addEventListener("click", function () {
        step(direction);
      });
      viewport.appendChild(btn);
    });

    gallery.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    });
  });

  /* ---------- Video reels ----------
     Any element with data-video="vimeo:ID", "youtube:ID" or "file:PATH" gets a muted,
     looping, chrome-less video over its still. Only elements that are
     mostly on screen play; the rest are torn down, so playback stays
     smooth. Reduced-motion users keep the still. */
  const reels = document.querySelectorAll("[data-video]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reels.length && "IntersectionObserver" in window && !reduceMotion) {
    function videoSrc(spec) {
      const sep = spec.indexOf(":");
      const kind = spec.slice(0, sep);
      // vimeo:ID or vimeo:ID:HASH (the h= code of an unlisted video)
      const parts = spec.slice(sep + 1).split(":");
      const id = encodeURIComponent(parts[0]);
      if (kind === "vimeo") {
        return "https://player.vimeo.com/video/" + id +
          "?background=1&autoplay=1&loop=1&muted=1&autopause=0&dnt=1" +
          (parts[1] ? "&h=" + encodeURIComponent(parts[1]) : "");
      }
      if (kind === "youtube") {
        return "https://www.youtube-nocookie.com/embed/" + id +
          "?autoplay=1&mute=1&loop=1&playlist=" + id +
          "&controls=0&modestbranding=1&playsinline=1&rel=0&disablekb=1&iv_load_policy=3";
      }
      return null;
    }

    function start(el) {
      const media = el.querySelector(".reel__media");
      if (!media) return;
      if (media.firstChild) {
        if (el.dataset.ready) el.classList.add("is-playing");
        return;
      }
      if (el.dataset.video.indexOf("file:") === 0) {
        const video = document.createElement("video");
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.tabIndex = -1;
        video.addEventListener("playing", function () {
          el.dataset.ready = "1";
          if (el.dataset.onscreen) el.classList.add("is-playing");
        });
        video.src = el.dataset.video.slice(5);
        media.appendChild(video);
        return;
      }
      const src = videoSrc(el.dataset.video);
      if (!src) return;
      const iframe = document.createElement("iframe");
      iframe.src = src;
      iframe.allow = "autoplay; encrypted-media; fullscreen";
      iframe.tabIndex = -1;
      iframe.title = "";
      iframe.addEventListener("load", function () {
        // give the player a moment to start so its spinner never shows
        setTimeout(function () {
          if (!iframe.isConnected) return;
          el.dataset.ready = "1";
          if (el.dataset.onscreen) el.classList.add("is-playing");
        }, 1200);
      });
      media.appendChild(iframe);
    }

    function stop(el) {
      el.classList.remove("is-playing");
      setTimeout(function () {
        if (el.dataset.onscreen) return;
        const media = el.querySelector(".reel__media");
        if (media) media.innerHTML = "";
        delete el.dataset.ready;
      }, 1300);
    }

    const reelObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.intersectionRatio >= 0.7) {
            entry.target.dataset.onscreen = "1";
            start(entry.target);
          } else {
            delete entry.target.dataset.onscreen;
            stop(entry.target);
          }
        });
      },
      { threshold: [0, 0.7] }
    );
    reels.forEach(function (el) {
      reelObserver.observe(el);
    });
  }

  /* ---------- Gallery lightbox ---------- */
  const galleryImgs = Array.prototype.slice.call(document.querySelectorAll(".work-gallery img"));
  if (galleryImgs.length) {
    const box = document.createElement("div");
    box.className = "lightbox";
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Photo viewer");
    box.innerHTML =
      '<img class="lightbox__img" alt="">' +
      '<button type="button" class="lightbox__btn lightbox__btn--close" aria-label="Close">&times;</button>' +
      '<button type="button" class="lightbox__btn lightbox__btn--prev" aria-label="Previous photo">&#8249;</button>' +
      '<button type="button" class="lightbox__btn lightbox__btn--next" aria-label="Next photo">&#8250;</button>' +
      '<p class="lightbox__count" aria-live="polite"></p>';
    document.body.appendChild(box);
    const boxImg = box.querySelector(".lightbox__img");
    const count = box.querySelector(".lightbox__count");
    let index = 0;
    let opener = null;

    function show(i) {
      index = (i + galleryImgs.length) % galleryImgs.length;
      const src = galleryImgs[index];
      boxImg.src = src.getAttribute("src");
      boxImg.alt = src.alt;
      count.textContent = index + 1 + " / " + galleryImgs.length;
    }
    function open(i) {
      opener = document.activeElement;
      show(i);
      box.hidden = false;
      document.body.classList.add("lightbox-open");
      requestAnimationFrame(function () { box.classList.add("is-open"); });
      box.querySelector(".lightbox__btn--close").focus();
    }
    function close() {
      box.classList.remove("is-open");
      box.hidden = true;
      document.body.classList.remove("lightbox-open");
      if (opener) opener.focus();
    }

    galleryImgs.forEach(function (img, i) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.addEventListener("click", function () { open(i); });
      img.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open(i);
        }
      });
    });

    box.querySelector(".lightbox__btn--close").addEventListener("click", close);
    box.querySelector(".lightbox__btn--prev").addEventListener("click", function () { show(index - 1); });
    box.querySelector(".lightbox__btn--next").addEventListener("click", function () { show(index + 1); });
    box.addEventListener("click", function (event) {
      if (event.target === box) close();
    });
    document.addEventListener("keydown", function (event) {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") show(index - 1);
      if (event.key === "ArrowRight") show(index + 1);
    });

    let touchX = null;
    box.addEventListener("touchstart", function (event) { touchX = event.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (event) {
      if (touchX === null) return;
      const dx = event.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
