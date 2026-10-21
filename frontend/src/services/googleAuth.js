export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

let scriptLoadingPromise = null;

export const loadGoogleIdentityScript = () => {
	if (typeof window === "undefined") return Promise.resolve(null);

	if (window.google?.accounts?.id) {
		return Promise.resolve(window.google);
	}

	if (scriptLoadingPromise) {
		return scriptLoadingPromise;
	}

	scriptLoadingPromise = new Promise((resolve, reject) => {
		const existing = document.getElementById("google-gsi-client");
		if (existing) {
			if (window.google?.accounts?.id) {
				resolve(window.google);
				return;
			}
			existing.addEventListener("load", () => resolve(window.google));
			existing.addEventListener("error", reject);
			return;
		}

		const script = document.createElement("script");
		script.id = "google-gsi-client";
		script.src = "https://accounts.google.com/gsi/client";
		script.async = true;
		script.defer = true;
		script.onload = () => resolve(window.google);
		script.onerror = (err) => {
			scriptLoadingPromise = null;
			reject(err);
		};
		document.head.appendChild(script);
	});

	return scriptLoadingPromise;
};

export const renderGoogleSignInButton = async ({
	container,
	callback,
	text = "signin_with",
}) => {
	try {
		if (!GOOGLE_CLIENT_ID) return;

		await loadGoogleIdentityScript();
		if (!window.google?.accounts?.id || !container) return;

		window.google.accounts.id.initialize({
			client_id: GOOGLE_CLIENT_ID,
			callback,
		});

		const containerWidth = Math.min(container.offsetWidth || 360, 400);

		window.google.accounts.id.renderButton(container, {
			theme: "filled_black",
			size: "large",
			width: containerWidth,
			text,
			shape: "rectangular",
			logo_alignment: "left",
		});
	} catch {}
};
