/* ==========================================================================
   In-house login guard. Load FIRST in <head> on every page except login.html.
   The session lasts while the app window is open (sessionStorage) and is
   cleared when the app is closed or "Sign out" is used.

   Note: this is a simple on-device lock for shared office PCs. It is not a
   substitute for real account security — the check runs locally.
   ========================================================================== */

(function () {
    // SHA-256 of "<id>:<password>" — the plain password is not stored in the app
    const CREDENTIAL_HASH = "3026f66a9682c99a064c70b95af1ab01836e8009b941eaa0b6bc43a8a280d378";
    const KEY = "vb_session";

    function isSignedIn() {
        try { return sessionStorage.getItem(KEY) === CREDENTIAL_HASH; } catch (e) { return false; }
    }

    async function sha256(text) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }

    window.Auth = {
        isSignedIn,
        async signIn(id, password) {
            const hash = await sha256(`${String(id).trim().toLowerCase()}:${password}`);
            if (hash !== CREDENTIAL_HASH) return false;
            sessionStorage.setItem(KEY, hash);
            return true;
        },
        signOut() {
            try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }
            location.replace("login.html");
        }
    };

    /* Company logo: drop logo.png / logo.svg / logo.jpg into the vbelt folder.
       Each <img data-logo> tries those in turn; if none exists it is removed and
       its fallback sibling ([data-logo-fallback]) stays visible. */
    const LOGO_FILES = ["logo.png", "logo.svg", "logo.jpg", "logo.jpeg", "logo.webp"];
    window.loadLogos = function (root) {
        (root || document).querySelectorAll("img[data-logo]").forEach(img => {
            let i = 0;
            const fallback = img.parentElement && img.parentElement.querySelector("[data-logo-fallback]");
            img.hidden = true;
            img.onload = () => {
                img.hidden = false;
                if (fallback) fallback.hidden = true;
                if (img.parentElement) img.parentElement.classList.add("has-logo");
            };
            img.onerror = () => {
                i++;
                if (i < LOGO_FILES.length) img.src = LOGO_FILES[i];
                else img.remove();
            };
            img.src = LOGO_FILES[0];
        });
    };

    const onLoginPage = /login\.html$/.test(location.pathname);
    if (!onLoginPage && !isSignedIn()) {
        document.documentElement.style.visibility = "hidden";   // no flash of app content
        location.replace("login.html");
    }
})();
