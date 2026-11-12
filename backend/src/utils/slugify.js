export const slugify = (text) => {
	if (!text) return "";

	let raw = text.toString().trim();
	const stripped = raw.replace(/\(.*?\)/g, "").trim();
	if (stripped.length >= 3) {
		raw = stripped;
	}

	return raw
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[đĐ]/g, "d")
		.replace(/[^a-z0-9 -]/g, "")
		.replace(/\s+/g, "-")
		.replace(/-+/g, "-");
};
