(() => {
  "use strict";

  const RedirectPlatform = {
    Desktop: 'Desktop',
    Mobile: 'Mobile'
  };

  const platform = location.hostname === "m.youtube.com"
    ? RedirectPlatform.Mobile
    : RedirectPlatform.Desktop;

  const initialId = getShortsId(location.href);

  // Functions

  function getShortsId(url) {
    const { hostname, pathname } = new URL(url, location.origin);
    if (hostname !== location.hostname) {
      return
    };
    return pathname.match(/^\/shorts\/([^/]+)/)?.[1];
  }

  function getReelId(e) {
    return e.detail?.endpoint?.reelWatchEndpoint?.videoId
  }

  function redirectShort(id, platform) {
    const href = `/watch?v=${id}`

    let target;
    let event;

    switch (platform) {
      case RedirectPlatform.Desktop:
        target = document.querySelector("ytd-app") ?? document;

        event = new CustomEvent("yt-navigate", {
          bubbles: true,
          detail: {
            endpoint: {
              commandMetadata: {
                webCommandMetadata: {
                  url: href,
                  webPageType: "WEB_PAGE_TYPE_WATCH",
                  rootVe: 3832,
                },
              },
              watchEndpoint: {
                videoId: id,
              },
            },
          }
        }
        );
        break;
      case RedirectPlatform.Mobile:
        target = window;
        event = new CustomEvent("navigate", {
          detail: {
            href: href,
            pushState: true,
          },
        });
        break;
    }

    target.dispatchEvent(event);
  }


  function redirectInitialShort(id) {
    let done = false;
    let fallback;

    const go = () => {
      if (done || getShortsId(location.href) !== id) return;
      done = true;
      clearTimeout(fallback);
      window.removeEventListener("state-navigateend", go);
      redirectShort(id, platform);
    };

    const onInitialData = () => {
      fallback = setTimeout(go, 100);
    };

    window.addEventListener("state-navigateend", go);
    window.addEventListener("initialdata", onInitialData, { once: true });
    fallback = setTimeout(go, 4000);
  }

  function interceptShortsEvent(
    eventName,
    extractVideoId,
    { target = document, redirect = true, defer = false } = {},
  ) {
    target?.addEventListener(
      eventName,
      (e) => {
        const id = extractVideoId(e);
        if (!id) return;

        e.preventDefault(); // cancels the pushState on mobile
        e.stopImmediatePropagation();

        if (!redirect) return;
        const go = () => redirectShort(id, platform);
        defer ? setTimeout(go) : go();
      },
      true,
    );
  }

  // Event listeners
  if (initialId) {
    if (platform === RedirectPlatform.Mobile) {
      redirectInitialShort(initialId);
    } else {
      window.addEventListener("DOMContentLoaded", () => {
        redirectShort(initialId, platform);
      });
    }
  }

  // Backgrounded tab edge cases (desktop)
  interceptShortsEvent(
    "yt-page-data-fetched",
    (e) => e.detail?.pageData?.endpoint?.reelWatchEndpoint?.videoId,
  );
  interceptShortsEvent("yt-navigate-finish", getReelId, { redirect: false });

  // SPA navigation: desktop
  interceptShortsEvent("yt-navigate", getReelId);

  // SPA navigation: mobile
  if (platform === RedirectPlatform.Mobile) {
    interceptShortsEvent("navigate", (e) => getShortsId(e.destination.url), {
      target: window.navigation ?? null,
      defer: true,
    });
  }
})();
