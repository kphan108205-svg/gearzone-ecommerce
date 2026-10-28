import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import ChatService from "../services/chatService.js";

let io;

export const initSocket = (httpServer) => {
	io = new Server(httpServer, {
		cors: {
			origin: "*",
			methods: ["GET", "POST"],
		},
	});

	io.use((socket, next) => {
		const token =
			socket.handshake.auth?.token ||
			socket.handshake.headers?.authorization?.split(" ")[1];

		if (!token) {
			return next(new Error("Đã có lỗi xảy ra! Vui lòng thử lại sau."));
		}

		try {
			const decoded = jwt.verify(token, env.jwt.secret);
			socket.data.user = decoded;

			next();
		} catch (error) {
			return next(
				new Error(
					"Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại.",
				),
			);
		}
	});

	io.on("connection", (socket) => {
		const user = socket.data.user;
		const userType = user.userId ? "Khách hàng" : "Nhân viên";
		const id = user.userId || user.staffId;

		console.log(
			`[Socket.io] ${userType} ID đã kết nối (Socket ID: ${socket.id})`,
		);

		if (user.staffId) {
			socket.join("staff_room");
		}

		if (user.userId) {
			socket.join('user_' + user.userId);
		}

		socket.on("join_conversation", (conversationId) => {
			const room = `conversation_${conversationId}`;
			socket.join(room);
			console.log(`Socket ${socket.id} đã vào phòng: ${room}`);
		});

		socket.on("leave_conversation", (conversationId) => {
			const room = `conversation_${conversationId}`;
			socket.leave(room);
			console.log(`Socket ${socket.id} đã rời phòng: ${room}`);
		});

		socket.on("send_message", async (data) => {
			try {
				const { conversationId, message } = data;

				if (!message || !message.trim()) {
					return socket.emit("chat_error", {
						message: "Nội dung tin nhắn không được để trống!",
					});
				}

				let savedMessage;

				if (user.userId) {
					savedMessage = await ChatService.sendMessagesFromUser(
						user.userId,
						message,
					);
				} else if (user.staffId) {
					if (!conversationId) {
						return socket.emit("chat_error", {
							message: "Đã có lỗi xảy ra! Vui lòng thử lại sau!",
						});
					}

					savedMessage = await ChatService.replyMessageFromStaff(
						conversationId,
						user.staffId,
						message,
					);
				}

				const targetRoom = `conversation_${savedMessage.conversation_id}`;
				socket.join(targetRoom);

				io.to(targetRoom).emit("receive_message", savedMessage);
				io.to("staff_room").emit("staff_conversation_updated", {
					conversationId: savedMessage.conversation_id,
					message: savedMessage,
				});
			} catch (error) {
				console.error("Lỗi gửi tin nhắn qua socket:", error.message);
				socket.emit("chat_error", { message: error.message });
			}
		});

		socket.on("typing", (conversationId) => {
			socket.to(`conversation_${conversationId}`).emit("user_typing", {
				senderType: user.userId ? "user" : "staff",
				senderId: id,
			});
		});

		socket.on("stop_typing", (conversationId) => {
			socket.to(`conversation_${conversationId}`).emit("user_stop_typing");
		});

		socket.on("disconnect", () => {
			console.log(`[Socket.io] ${userType} ID ${id} đã ngắt kết nối`);
		});
	});

	return io;
};

export const getIO = () => {
	if (!io) {
		throw new Error("Socket.io chưa được khởi tạo!");
	}

	return io;
};
