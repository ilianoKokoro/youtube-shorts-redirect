(() => {
    "use strict";

    /**
     * Redirects a YouTube Shorts video to the Watch Page via YouTube SPA navigation.
     *
     * @param {string} shortsVideoId
     */
    function redirectShort(shortsVideoId) {
        const target = document.querySelector("ytd-app") ?? document;

        target.dispatchEvent(
            new CustomEvent("yt-navigate", {
                bubbles: true,
                detail: {
                    endpoint: {
                        commandMetadata: {
                            webCommandMetadata: {
                                url: "/watch?v=" + shortsVideoId,
                                webPageType: "WEB_PAGE_TYPE_WATCH",
                                rootVe: 3832,
                            },
                        },
                        watchEndpoint: {
                            videoId: shortsVideoId,
                        },
                    },
                },
            }),
        );
    }

    /**
     * Intercepts YouTube navigation events containing a Shorts endpoint.
     *
     * @param {string} eventName
     * @param {(detail: any) => string | undefined} extractVideoId
     * @param {boolean} redirectAfterStop
     */
    function interceptShortsEvent(
        eventName,
        extractVideoId,
        redirectAfterStop,
    ) {
        document.addEventListener(
            eventName,
            (e) => {
                const shortsVideoId = extractVideoId(e.detail);

                if (!shortsVideoId) return;

                e.stopPropagation();
                e.stopImmediatePropagation();

                if (redirectAfterStop) {
                    redirectShort(shortsVideoId);
                }
            },
            true,
        );
    }

    // Direct URL load
    const initialId = location.pathname.split("/shorts/")[1]?.split("?")[0];

    if (initialId) {
        window.addEventListener("DOMContentLoaded", () => {
            redirectShort(initialId);
        });
    }

    // Intercept stale yt-page-data-fetched with reel watch endpoint
    // (backgrounded tab edge case)
    interceptShortsEvent(
        "yt-page-data-fetched",
        (detail) => detail?.pageData?.endpoint?.reelWatchEndpoint?.videoId,
        true,
    );

    // Suppress stale yt-navigate-finish with reel watch endpoint
    // (backgrounded tab edge case)
    interceptShortsEvent(
        "yt-navigate-finish",
        (detail) => detail?.endpoint?.reelWatchEndpoint?.videoId,
        false,
    );

    // SPA navigation interception
    interceptShortsEvent(
        "yt-navigate",
        (detail) => detail?.endpoint?.reelWatchEndpoint?.videoId,
        true,
    );
})();
