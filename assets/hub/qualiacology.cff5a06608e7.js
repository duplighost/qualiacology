document.documentElement.classList.add("js");

const menuButton = document.querySelector("[data-menu-open]");
const menuDialog = document.querySelector("[data-menu-dialog]");

if (menuButton && menuDialog) {
  const unlock = () => {
    document.body.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
  };

  const closeMenu = () => {
    if (typeof menuDialog.close === "function" && menuDialog.open) {
      menuDialog.close();
    } else {
      menuDialog.removeAttribute("open");
      unlock();
      menuButton.focus();
    }
  };

  menuButton.addEventListener("click", () => {
    document.body.classList.add("menu-open");
    menuButton.setAttribute("aria-expanded", "true");
    if (typeof menuDialog.showModal === "function") {
      menuDialog.showModal();
    } else {
      menuDialog.setAttribute("open", "");
    }
    menuDialog.querySelector("[data-menu-close]")?.focus();
  });

  menuDialog.querySelector("[data-menu-close]")?.addEventListener("click", closeMenu);
  menuDialog.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  menuDialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...menuDialog.querySelectorAll("a[href], button:not([disabled])")]
      .filter((element) => element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  menuDialog.addEventListener("close", () => {
    unlock();
    menuButton.focus();
  });
  menuDialog.addEventListener("cancel", unlock);
  menuDialog.addEventListener("pointerdown", (event) => {
    if (event.target === menuDialog) closeMenu();
  });
}

const search = document.querySelector("[data-search]");

if (search) {
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const platform = document.querySelector("[data-platform]");
  const filterStatus = document.querySelector("[data-filter-status]");
  const empty = document.querySelector(".empty-results");
  const allowed = new Set(["all", ...filterButtons.map((button) => button.dataset.filter)]);
  const normalize = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[’']/g, "").replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const items = [...document.querySelectorAll("[data-filter-kind], [data-tracks]")].map((item) => ({
    item,
    title: normalize(item.querySelector(".card-title, .cover-title").textContent),
    description: normalize(item.querySelector(".card-summary").textContent + " " + (item.querySelector(".card-kicker")?.textContent || "")),
    tracks: JSON.parse(item.dataset.tracks || "[]").map(([id, name]) => ({
      name, text: normalize(name), url: item.querySelector(".cover-title a").getAttribute("href") + "#" + id,
    })),
  }));
  let category = "all";

  // Where the reader was standing BEFORE the browser's own focus-scroll moved them.
  // Clicking a filter focuses it, and because .filter-shell is position: sticky the
  // browser treats the button as off-screen and scrolls to its LAYOUT position - which
  // is near the top of the section, hundreds of pixels from where you were reading.
  // That, not the document collapsing, is what threw you up the page. It fires on
  // pointerdown, before any of this runs, so it has to be captured there.
  let restoreTo = null;

  const applyFilter = (filter, updateUrl = true) => {
    const nextFilter = allowed.has(filter) ? filter : "all";
    category = nextFilter;
    const device = platform?.value || "all";
    const query = normalize(search.value);
    const words = query.split(" ");
    const matches = (value) => words.every((word) => value.includes(word));
    const rail = document.querySelector(".filter-shell");
    let visible = 0;

    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === nextFilter));
    });

    // Filtering collapses the document under you. Measured on production before this
    // existed: pressing Horror at scrollY 3000 shrank the page from 8933px to 3198px,
    // the browser clamped scroll, and the rail you had just clicked landed hundreds of
    // pixels further down the viewport than the cursor that clicked it.
    //
    // Do NOT measure .filter-shell to detect this: it is position: sticky, so while it
    // is stuck its rect is constant and the before/after delta is always 0 - the
    // correction silently never fires, and whether that looks fine depends only on
    // whether the page happens to stay tall enough to keep the rail stuck.
    const grid = document.querySelector(".catalog-grid");

    items.forEach(({ item, title, description, tracks }) => {
      const matchingTracks = query ? tracks.filter((track) => matches(track.text)) : [];
      const hint = item.querySelector(".track-match");
      if (hint) {
        hint.hidden = query.length < 2 || !matchingTracks.length;
        hint.replaceChildren();
        if (!hint.hidden) {
          for (const track of matchingTracks.slice(0, 3)) {
            const link = document.createElement("a");
            link.href = track.url;
            link.textContent = track.name;
            hint.append(link);
          }
        }
      }
      const show = (nextFilter === "all" || item.dataset.filterKind === nextFilter)
        && (device === "all" || item.dataset.platforms.split(" ").includes(device))
        && (matches(title) || matchingTracks.length > 0 || (platform !== null && matches(description)));
      item.hidden = !show;
      if (show) visible += 1;
    });
    empty.hidden = visible > 0;

    if (grid && visible && restoreTo !== null) {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (restoreTo <= maxScroll) {
        // Nothing forced the reader to move, so put them back exactly where they were.
        window.scrollTo({ top: restoreTo, behavior: "instant" });
      } else {
        // The shelf is now shorter than where they were standing, so their position
        // cannot be kept. Land them at the top of the shelf rather than at whatever the
        // clamp happened to leave. "instant" is mandatory: scroll-behavior: smooth would
        // animate the correction into an unexplained slide.
        const header = document.querySelector(".site-header");
        const chrome = (header ? header.getBoundingClientRect().height : 0)
          + (rail ? rail.getBoundingClientRect().height : 0);
        const gridTop = grid.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.max(0, gridTop - chrome - 16), behavior: "instant" });
      }
    }

    const noun = platform ? "game" : "album";
    filterStatus.textContent = `Showing ${visible} ${noun}${visible === 1 ? "" : "s"}.`;

    if (updateUrl && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (nextFilter === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", nextFilter);
      if (device === "all") url.searchParams.delete("platform");
      else url.searchParams.set("platform", device);
      if (search.value.trim()) url.searchParams.set("q", search.value.trim());
      else url.searchParams.delete("q");
      history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const grid = document.querySelector(".catalog-grid");

  filterButtons.forEach((button) => {
    // Keyboard focus SHOULD scroll - a reader tabbing to the rail wants to see it - so
    // only a pointer press arms the restore.
    button.addEventListener("pointerdown", () => { restoreTo = window.scrollY; });
    button.addEventListener("keydown", () => { restoreTo = null; });

    button.addEventListener("click", () => {
      applyFilter(button.dataset.filter);
      restoreTo = null;
      // A result beat, so the shelf reads as having answered. Its own keyframe on the
      // inner card, never `rise` on the <li> — that one is bound to a view timeline.
      if (grid) {
        grid.classList.remove("is-filtering");
        void grid.offsetWidth;
        grid.classList.add("is-filtering");
      }
    });
  });

  document.querySelector(".catalog-grid")?.addEventListener("animationend", (event) => {
    if (event.animationName === "settle") grid?.classList.remove("is-filtering");
  });

  const params = new URLSearchParams(window.location.search);
  search.value = params.get("q") || "";
  if (platform) {
    platform.value = params.get("platform") || "all";
    if (!platform.value) platform.value = "all";
  }
  const refresh = () => {
    restoreTo = null;
    applyFilter(category);
  };
  search.addEventListener("input", refresh);
  platform?.addEventListener("change", refresh);
  empty.querySelector("[data-reset]").addEventListener("click", () => {
    if (platform) platform.value = "all";
    search.value = "";
    category = "all";
    refresh();
    search.focus();
  });
  applyFilter(params.get("filter"), false);
}

// The stills are regular links, including when a visitor opens one in another tab.
const stills = [...document.querySelectorAll(".game-stills a, .shot-link")];
if (stills.length && typeof HTMLDialogElement !== "undefined") {
  const viewer = document.createElement("dialog");
  viewer.className = "still-viewer";
  viewer.setAttribute("aria-label", "Gameplay screenshots");
  viewer.innerHTML = `<div class="viewer-bar">
    <button type="button" data-close>Close</button>
    <span role="status"></span>
    <button type="button" data-prev>Previous</button>
    <button type="button" data-next>Next</button>
  </div>
  <img alt="">`;
  document.body.append(viewer);
  const picture = viewer.querySelector("img");
  let index = 0;
  function showStill(i) {
    index = (i + stills.length) % stills.length;
    const link = stills[index];
    picture.src = link.href;
    picture.alt = link.querySelector("img")?.alt || "Gameplay screenshot";
    viewer.querySelector("[role=status]").textContent = `${index + 1} / ${stills.length}`;
  }
  stills.forEach((link, i) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      showStill(i);
      viewer.showModal();
    });
  });
  viewer.querySelector("[data-close]").onclick = () => viewer.close();
  viewer.querySelector("[data-prev]").onclick = () => showStill(index - 1);
  viewer.querySelector("[data-next]").onclick = () => showStill(index + 1);
  if (stills.length === 1) {
    viewer.querySelectorAll("[data-prev], [data-next], [role=status]").forEach((node) => node.hidden = true);
  } else {
    let start;
    picture.addEventListener("pointerdown", (event) => {
      start = event.pointerType === "touch" && event.isPrimary ? event : null;
    });
    picture.addEventListener("pointercancel", () => { start = null; });
    picture.addEventListener("pointerup", (event) => {
      if (!start || start.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(45, 2 * Math.abs(dy))) showStill(index + (dx < 0 ? 1 : -1));
    });
  }
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showStill(index - 1);
    if (event.key === "ArrowRight") showStill(index + 1);
  });
}

const audioButton = document.querySelector("[data-audio-toggle]");
let setTrailerMute = () => {};

if (audioButton) {
  let audio;
  setTrailerMute = (muted) => {
    if (audio) audio.muted = muted;
  };
  let playing = false;
  const label = audioButton.querySelector("[data-audio-label]");

  const renderAudioState = () => {
    audioButton.setAttribute("aria-pressed", String(playing));
    if (label) label.textContent = playing ? "Sound on" : "Sound off";
  };

  audioButton.addEventListener("click", async () => {
    if (!audio) {
      audio = new Audio();
      audio.src = audioButton.dataset.audioSrc;
      audio.loop = true;
      audio.volume = 0.22;
      audio.preload = "none";
      audio.addEventListener("pause", () => {
        if (!audio.ended) {
          playing = false;
          renderAudioState();
        }
      });
    }

    if (playing) {
      audio.pause();
      playing = false;
      renderAudioState();
      return;
    }

    try {
      await audio.play();
      playing = true;
      renderAudioState();
    } catch {
      playing = false;
      renderAudioState();
    }
  });

  renderAudioState();
}

// Keep the video a normal link until someone asks to watch it here.
const trailer = document.querySelector("[data-feature-trailer]");
if (trailer && typeof HTMLDialogElement !== "undefined" && HTMLDialogElement.prototype.showModal) {
  trailer.setAttribute("aria-haspopup", "dialog");
  trailer.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    const viewer = document.createElement("dialog");
    viewer.className = "still-viewer trailer-viewer";
    viewer.setAttribute("aria-label", trailer.dataset.featureTrailer + " trailer");
    viewer.innerHTML = `<div class="viewer-bar">
      <a>Open video</a>
      <button type="button">Close</button>
    </div>
    <video controls playsinline preload="none">
      <track kind="captions" srclang="en" label="English">
    </video>`;
    const video = viewer.querySelector("video");
    video.setAttribute("aria-label", viewer.getAttribute("aria-label"));
    video.poster = trailer.dataset.poster;
    video.querySelector("track").src = trailer.dataset.captions;
    video.src = trailer.href;
    viewer.querySelector("a").href = trailer.href;
    const close = () => viewer.close();
    viewer.querySelector("button").onclick = close;
    viewer.addEventListener("click", (e) => {
      if (e.target === viewer) close();
    });
    setTrailerMute(true);
    viewer.addEventListener("close", () => {
      window.removeEventListener("pagehide", close);
      video.pause();
      video.removeAttribute("src");
      video.load();
      viewer.remove();
      setTrailerMute(false);
      trailer.focus({ preventScroll: true });
    });
    window.addEventListener("pagehide", close);
    document.body.append(viewer);
    viewer.showModal();
    video.focus({ preventScroll: true });
    video.play().catch(() => {}); // The viewer still has native controls and the direct link.
  });
}

// The Discord, live: how many people are in the server right now, from its public widget.
// Discord lets any site read it and refreshes it every five minutes; no cookies and no
// referrer go with the request. If the number never comes, the line stays empty.
const presenceLines = [...document.querySelectorAll("[data-discord-presence]")];

if (presenceLines.length && "fetch" in window) {
  const server = encodeURIComponent(presenceLines[0].dataset.discordPresence);
  const count = (n) => {
    const number = document.createElement("b");
    number.textContent = n.toLocaleString("en-US");
    return number;
  };

  fetch(`https://discord.com/api/guilds/${server}/widget.json`, { credentials: "omit", referrerPolicy: "no-referrer" })
    .then((response) => (response.ok ? response.json() : null))
    .then((widget) => {
      const online = Number(widget?.presence_count);
      if (!Number.isInteger(online) || online < 1) return;
      // Discord lists up to 100 of the people online; the ones in a voice channel carry
      // its id. Saturdays at 4 PM ET, that is the live chat.
      const inVoice = (widget.members || []).filter((member) => member.channel_id).length;
      presenceLines.forEach((line) => {
        line.replaceChildren(count(online), " online now");
        if (inVoice) line.append(" · ", count(inVoice), " in voice");
      });
    })
    .catch(() => {});
}

// And how many members it has: Discord counts them on the server's invite and lets any
// site read that the same way. The page is built with a round number; the exact one
// replaces it when it comes, and if it never comes the round one stays.
const memberCounts = [...document.querySelectorAll("[data-discord-members]")];

if (memberCounts.length && "fetch" in window) {
  const invite = encodeURIComponent(memberCounts[0].dataset.discordMembers);

  fetch(`https://discord.com/api/v10/invites/${invite}?with_counts=true`, { credentials: "omit", referrerPolicy: "no-referrer" })
    .then((response) => (response.ok ? response.json() : null))
    .then((details) => {
      const members = Number(details?.approximate_member_count);
      if (!Number.isInteger(members) || members < 1) return;
      memberCounts.forEach((node) => {
        node.textContent = members.toLocaleString("en-US");
      });
    })
    .catch(() => {});
}

document.querySelectorAll("[data-current-year]").forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});
