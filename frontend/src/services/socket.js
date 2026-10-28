import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

let socketInstance = null;
let currentToken = null;

export const getSocket = () => socketInstance;

export const initSocket = (token) => {
	const authToken = token || localStorage.getItem("gz_token");

	if (!authToken) {
		disconnectSocket();
		return null;
	}

	if (
		socketInstance &&
		socketInstance.connected &&
		currentToken === authToken
	) {
		return socketInstance;
	}

	if (socketInstance) {
		socketInstance.disconnect();
		socketInstance = null;
	}

	currentToken = authToken;

	socketInstance = io(SOCKET_URL, {
		auth: { token: authToken },
		transports: ["websocket", "polling"],
	});

	socketInstance.on("connect_error", (err) => {
		console.warn("[Socket.io] Connection error:", err.message);
	});

	return socketInstance;
};

export const disconnectSocket = () => {
	if (socketInstance) {
		socketInstance.disconnect();
		socketInstance = null;
		currentToken = null;
	}
};
