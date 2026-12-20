(() => {
  "use strict";

  const config = window.v3Config;
  if (!config) return;

  const $ = (selector) => document.querySelector(selector);
  const visible = (items = []) => items.filter((item) => item.url && item.url.trim());
  const setText = (selector, value) => {
    const node = $(selector);
    if (node) node.textContent = value;
  };

  const makeAction = (item, primary = false) => {
    const link = document.createElement("a");
    link.className = `action-link${primary ? " primary" : ""}`;
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = `<span>${item.name}</span><span aria-hidden="true">&#8599;</span>`;
    return link;
  };

  setText("#artist-kicker", config.artist.kicker);

  const heroActions = $("#hero-actions");
  if (heroActions) {
    visible(config.platforms)
      .filter((item) => item.priority)
      .slice(0, 3)
      .forEach((item, index) => heroActions.appendChild(makeAction(item, index === 0)));
  }

  const platformGrid = $("#platform-grid");
  let releaseCampaign = config.releaseCampaign || null;
  let releaseDate = releaseCampaign?.releaseDate ? new Date(releaseCampaign.releaseDate) : null;
  let releaseDateIsValid = Boolean(releaseDate && !Number.isNaN(releaseDate.getTime()));

  const makePlatformRow = (item, index) => {
    const link = document.createElement("a");
    link.className = "platform-link";
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = `
      <span class="platform-index">${String(index + 1).padStart(2, "0")}</span>
      <span class="platform-name">${item.name}</span>
      <span class="platform-arrow" aria-hidden="true">&#8599;</span>
    `;
    return link;
  };

  const campaignCtaUrl = (released) => {
    const listen = String(releaseCampaign?.listenUrl || "").trim();
    const preSave = String(releaseCampaign?.preSaveUrl || "").trim();
    const live = String(releaseCampaign?.liveUrl || "").trim();
    return released ? (listen || preSave || live) : preSave;
  };

  // The release banner and artist links have separate destinations.
  if (platformGrid) {
    platformGrid.replaceChildren();
    visible(config.platforms).forEach((item,index) => {
      platformGrid.appendChild(makePlatformRow(item,index));
    });
  }

  const countdownSection = $("#release-countdown");
  const countdownClock = $("#release-countdown-clock");
  const countdownCta = $("#release-countdown-cta");
  const countdownCtaLabel = $("#release-cta-label");
  const releaseStateLabel = $("#release-state-label");
  const releaseDateLabel = $("#release-date-label");
  const releaseCampaignTitle = $("#release-campaign-title");
  const releaseDays = $("#release-days");
  const releaseHours = $("#release-hours");
  const releaseMinutes = $("#release-minutes");
  const releaseSeconds = $("#release-seconds");
  let countdownTimer = null;
  let lastReleasedState = null;

  const pad2 = (value) => String(Math.max(0, value)).padStart(2, "0");

  const renderReleaseCampaign = () => {
    if (!countdownSection || !releaseCampaign || !releaseDateIsValid) {
      if (countdownSection) countdownSection.hidden = true;
      return;
    }

    const now = Date.now();
    const target = releaseDate.getTime();
    const remaining = target - now;
    const released = remaining <= 0;
    const destination = campaignCtaUrl(released);

    countdownSection.hidden = false;
    countdownSection.setAttribute("aria-label",releaseCampaign.title);
    if(countdownClock) countdownClock.setAttribute("aria-label", "Time until " + releaseCampaign.title);
    if(countdownCta) countdownCta.hidden=!destination;
    countdownSection.classList.toggle("is-live", released);
    if (releaseCampaignTitle) releaseCampaignTitle.textContent = releaseCampaign.title || "new music";

    if (countdownCta) {
      if (destination) {
        countdownCta.href = destination;
        countdownCta.removeAttribute("aria-disabled");
      } else {
        countdownCta.removeAttribute("href");
        countdownCta.setAttribute("aria-disabled", "true");
      }
    }

    if (released) {
      if (releaseStateLabel) releaseStateLabel.textContent = "OUT NOW";
      if (releaseDateLabel) releaseDateLabel.textContent = "NEW " + (releaseCampaign.kind || "single").toUpperCase();
      if (countdownCtaLabel) countdownCtaLabel.textContent = destination.includes("open.spotify.com/artist/") ? "SPOTIFY" : "LISTEN NOW";
      if (countdownClock) countdownClock.hidden = true;
    } else {
      if (releaseStateLabel) releaseStateLabel.textContent = "NEW " + (releaseCampaign.kind || "single").toUpperCase();
      if (releaseDateLabel) {
        releaseDateLabel.textContent = releaseDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();
      }
      if (countdownCtaLabel) countdownCtaLabel.textContent = "PRE-SAVE";
      if (countdownClock) countdownClock.hidden = false;

      const totalSeconds = Math.max(0, Math.ceil(remaining / 1000));
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      if (releaseDays) releaseDays.textContent = pad2(days);
      if (releaseHours) releaseHours.textContent = pad2(hours);
      if (releaseMinutes) releaseMinutes.textContent = pad2(minutes);
      if (releaseSeconds) releaseSeconds.textContent = pad2(seconds);
    }

    lastReleasedState = released;
  };

  if (countdownSection && releaseCampaign && releaseDateIsValid) {
    const stopClock = () => { clearInterval(countdownTimer); countdownTimer = null; };
    const syncClock = () => {
      stopClock();
      renderReleaseCampaign();
      if (releaseDate.getTime() > Date.now()) {
        countdownTimer = window.setInterval(() => {
          renderReleaseCampaign();
          if (lastReleasedState) stopClock();
        }, 1000);
      }
    };
    syncClock();
function validate(input){
  if(!Array.isArray(input)||input.length>50)throw Error('choose a release schedule with up to 50 entries.');
  const validDate=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const link=s=>{
    if(!s)return '';
    const url=new URL(s);
    if(url.protocol!=='https:'||url.username||url.password||url.href.length>1000)throw Error('use public https links.');
    return url.href;
  };
  const rows=input.map(({title,kind,announce,date,preSaveUrl,listenUrl})=>{
    if(typeof title!=='string'||!title.trim()||title.length>80||!['single','ep','album'].includes(kind))throw Error('check the title and release type.');
    if(!validDate(announce)||!validDate(date)||announce>date)throw Error('announce on or before release day.');
    if(!listenUrl)throw Error('add a listening link. a public hyperfollow link works too.');
    return {title:title.trim(),kind,announce,date,preSaveUrl:link(preSaveUrl),listenUrl:link(listenUrl)};
  }).sort((a,b)=>a.announce.localeCompare(b.announce));
  if(rows.some((r,i)=>i&&r.announce<=rows[i-1].date))throw Error('leave each release at least its own day before the next announcement.');
  return rows;
}
function campaign(rows,now){
  const active=rows.filter(r=>new Date(r.announce+'T00:00:00').getTime()<=now).at(-1);
  return active?{...active,releaseDate:active.date+'T00:00:00'}:null;
}

    let rows=[],wake;
    function applySchedule(){
      clearTimeout(wake);
      const now=Date.now();
      releaseCampaign=campaign(rows,now)||config.releaseCampaign;
      releaseDate=new Date(releaseCampaign.releaseDate);
      releaseDateIsValid=Number.isFinite(releaseDate.getTime());
      syncClock();
      const next=rows.map(r=>new Date(r.announce+'T00:00:00').getTime()).find(d=>d>now);
      if(next)wake=setTimeout(applySchedule,Math.min(next-now+20,86400000));
    }
    async function readSchedule(){
      try {
        const response=await fetch('/music.json',{cache:'no-store',credentials:'omit'});
        if(!response.ok)return;
        rows=validate(await response.json());
        applySchedule();
      }catch{ /* Keep the last working banner. */ }
    }
    readSchedule();
    window.addEventListener("pageshow", event=>{if(event.persisted){applySchedule();readSchedule();}});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)applySchedule()});
    window.addEventListener('pagehide',()=>clearTimeout(wake));
    window.addEventListener("pagehide", stopClock);
  } else if (countdownSection) {
    countdownSection.hidden = true;
  }

  const release = config.latestRelease;
  setText("#hero-release-title", release.title);
  setText("#release-title", release.title);
  setText("#release-meta", [release.type, release.year].filter(Boolean).join(" / "));
  setText("#release-description", release.description);

  const releaseArt = $("#release-art");
  if (releaseArt) {
    releaseArt.src = release.artwork;
    releaseArt.alt = `${release.title} - ${config.artist.name} artwork`;
  }

  const releaseLinks = $("#release-links");
  if (releaseLinks) {
    visible(release.links).forEach((item, index) => releaseLinks.appendChild(makeAction(item, index === 0)));
  }

  const supportLinks = $("#support-links");
  if (supportLinks) {
    visible(config.support).forEach((item, index) => supportLinks.appendChild(makeAction(item, index === 0)));
  }

  if(new URLSearchParams(location.search).get("topic")==="cd") {
    const topic=$("#contact-topic");
    if(topic)topic.value="CD inquiry";
  }
  const form = $("#contact-form");
  const formStatus = $("#form-status");
  if (form && formStatus) {
    const submitButton = form.querySelector(".submit-button");
    const submitLabel = form.querySelector(".submit-label");
    const defaultSubmitLabel = submitLabel.textContent;
    const turnstileContainer = $("#turnstile-container");
    const turnstileSiteKey = String(config.security?.turnstileSiteKey || "").trim();
    const turnstileConfigured = Boolean(
      turnstileSiteKey && !turnstileSiteKey.includes("PASTE_YOUR_")
    );

    let turnstileWidgetId = null;
    let turnstileToken = "";
    let pendingTurnstileSubmit = false;
    let inFlight = false;
    let successTimer;
    let challengeTimer = null;

    const setFormStatus = (message = "", state = "") => {
      formStatus.textContent = message;
      formStatus.classList.toggle("is-success", state === "success");
      formStatus.classList.toggle("is-error", state === "error");
    };

    const setSending = (sending, checking = false) => {
      form.classList.toggle("is-sending", sending);
      form.classList.toggle("is-checking", checking);
      submitButton.disabled = sending;
    };

    const clearChallengeTimer = () => {
      if (challengeTimer) {
        window.clearTimeout(challengeTimer);
        challengeTimer = null;
      }
    };

    const resetSubmissionState = () => {
      clearChallengeTimer();
      pendingTurnstileSubmit = false;
      setSending(false, false);
      submitLabel.textContent = defaultSubmitLabel;
    };

    const resetTurnstile = () => {
      turnstileToken = "";
      if (turnstileWidgetId !== null && window.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetId);
        } catch (_) {
          // Widget may already have refreshed itself.
        }
      }
    };

    const sendContactForm = async () => {
      if (!turnstileToken || inFlight) return;
      inFlight = true;

      pendingTurnstileSubmit = false;
      clearChallengeTimer();

      const data = new FormData(form);
      data.set("name", String(data.get("name") || "").trim());
      data.set("email", String(data.get("email") || "").trim());
      data.set("message", String(data.get("message") || "").trim());
      data.set("cf-turnstile-response", turnstileToken);

      const endpoint = config.contact.endpoint || form.getAttribute("action") || "/api/contact";
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 10000);

      setSending(true, false);
      submitLabel.textContent = "Sending...";

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: data,
          signal: controller.signal
        });

        let payload = {};
        try {
          payload = await response.json();
        } catch (_) {
          payload = {};
        }

        if (!response.ok || payload?.ok !== true) {
          throw new Error(payload?.error || "Could not send right now.");
        }

        form.reset();
        setFormStatus("Sent. Thanks.", "success");
        submitLabel.textContent = "Message sent";
        successTimer = window.setTimeout(() => {
          submitLabel.textContent = defaultSubmitLabel;
        }, 3200);
      } catch (error) {
        setFormStatus(error?.message || "Could not send. Try again in a moment.", "error");
        submitLabel.textContent = defaultSubmitLabel;
      } finally {
        window.clearTimeout(timeout);
        inFlight = false;
        setSending(false, false);
        turnstileToken = "";
        resetTurnstile();
      }
    };

    const describeTurnstileError = (rawCode) => {
      const code = String(rawCode || "");

      if (["110100", "110110", "400020"].includes(code)) {
        return "Contact security is not working right now. Try again later.";
      }

      if (code === "110200") {
        return "Contact security is not set up for this domain yet.";
      }

      if (code === "400070") {
        return "Contact security is temporarily unavailable.";
      }

      if (code === "200500") {
        return "Security check did not load. Try disabling an ad blocker, then try again.";
      }

      if (code === "200100") {
        return "Security check failed. Refresh the page and try again.";
      }

      if (code.startsWith("300") || code.startsWith("600")) {
        return "Security check failed. Refresh the page or try another browser.";
      }

      return "Security check failed. Try again.";
    };

    const isPermanentTurnstileError = (rawCode) => {
      const code = String(rawCode || "");
      return ["110100", "110110", "110200", "200100", "400020", "400070"].includes(code);
    };

    const initTurnstile = () => {
      if (!turnstileConfigured || !turnstileContainer || !window.turnstile) return false;
      if (turnstileWidgetId !== null) return true;

      try {
        // Use Turnstile's normal render-time execution. It prepares a token in
        // the background before the visitor clicks Send, while interaction-only
        // appearance keeps the widget invisible unless Cloudflare needs input.
        turnstileWidgetId = window.turnstile.render(turnstileContainer, {
          sitekey: turnstileSiteKey,
          action: "contact",
          appearance: "interaction-only",
          theme: "light",
          retry: "auto",
          "retry-interval": 2000,
          "refresh-expired": "auto",
          "refresh-timeout": "auto",
          callback: (token) => {
            turnstileToken = token;
            clearChallengeTimer();
            if (pendingTurnstileSubmit) {
              sendContactForm();
            }
          },
          "error-callback": (errorCode) => {
            console.warn("Turnstile client error", errorCode);
            turnstileToken = "";

            if (isPermanentTurnstileError(errorCode)) {
              resetSubmissionState();
              setFormStatus(describeTurnstileError(errorCode), "error");
            } else if (pendingTurnstileSubmit) {
              // Turnstile retries transient failures automatically. Keep the
              // submission pending so the success callback can continue it.
              setSending(true, true);
              submitLabel.textContent = "Checking...";
              setFormStatus("Security check failed. Trying again...", "");
            }

            return true;
          },
          "expired-callback": () => {
            turnstileToken = "";
          },
          "timeout-callback": () => {
            turnstileToken = "";
            if (pendingTurnstileSubmit) {
              setFormStatus("Security check timed out. Trying again...", "");
            }
          }
        });
        return true;
      } catch (error) {
        console.warn("Turnstile could not initialize", error);
        return false;
      }
    };

    if (turnstileConfigured) {
      initTurnstile();
      window.addEventListener("load", initTurnstile, { once: true });
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (inFlight || pendingTurnstileSubmit) return;
      clearTimeout(successTimer);
      setFormStatus();

      if (!form.reportValidity()) return;

      const preflight = new FormData(form);
      if (String(preflight.get("website") || "").trim()) {
        form.reset();
        setFormStatus("Message sent. Thank you.", "success");
        return;
      }

      if (!turnstileConfigured) {
        setFormStatus("Contact security is not configured yet.", "error");
        return;
      }

      if (!initTurnstile() || turnstileWidgetId === null) {
        setFormStatus("Security check is still loading. Refresh and try again.", "error");
        return;
      }

      // In the normal case Turnstile already prepared a fresh token while the
      // visitor filled in the form, so the send begins immediately.
      if (turnstileToken) {
        sendContactForm();
        return;
      }

      // If Cloudflare still needs to finish a challenge, wait for the callback.
      pendingTurnstileSubmit = true;
      setSending(true, true);
      submitLabel.textContent = "Checking...";
      setFormStatus("Checking...", "");

      challengeTimer = window.setTimeout(() => {
        resetSubmissionState();
        resetTurnstile();
        setFormStatus("Security check took too long. Refresh and try again.", "error");
      }, 25000);

      // reset() starts a fresh render-mode challenge if the previous token was
      // unavailable or expired. Cloudflare will retry transient failures too.
      resetTurnstile();
    });
  }

  const socialLinks = $("#social-links");
  if (socialLinks) {
    visible(config.socials).forEach((item) => {
      const link = document.createElement("a");
      link.className = "social-link";
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.name;
      socialLinks.appendChild(link);
    });
  }

  setText("#year", new Date().getFullYear());
})();
