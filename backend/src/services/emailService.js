import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class EmailService {
	constructor() {
		this.transporter = null;
		this.initTransporter();
	}

	initTransporter() {
		if (env.mail.user && env.mail.pass) {
			this.transporter = nodemailer.createTransport({
				host: env.mail.host,
				port: env.mail.port,
				secure: env.mail.port === 465,
				auth: {
					user: env.mail.user,
					pass: env.mail.pass,
				},
			});
		}
	}

	async sendResetPasswordOtp(toEmail, userName, otp) {
		if (!this.transporter && env.mail.user && env.mail.pass) {
			this.initTransporter();
		}

		if (!this.transporter) {
			console.error("[EmailService Error] Chưa cấu hình tài khoản gửi email SMTP trong file môi trường.");
			throw new AppError(
				"Dịch vụ gửi email hiện không khả dụng. Vui lòng thử lại sau hoặc liên hệ hỗ trợ!",
				500,
			);
		}

		const resetLink = `${env.corsOrigin}/forgot-password?email=${encodeURIComponent(toEmail)}&otp=${otp}`;

		const htmlContent = `
		<div style="background-color: #070a11; color: #e2e8f0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px 20px; line-height: 1.6;">
			<div style="max-width: 560px; margin: 0 auto; background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
				<!-- Header -->
				<div style="background: linear-gradient(135deg, #ef4444 0%, #ea580c 100%); padding: 25px; text-align: center;">
					<h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 2px;">GEARZONE</h1>
					<p style="color: rgba(255,255,255,0.9); margin: 5px 0 0; font-size: 13px;">Hệ Thống Phụ Kiện Gaming & Công Nghệ Cao Cấp</p>
				</div>

				<!-- Body -->
				<div style="padding: 30px;">
					<p style="font-size: 16px; color: #ffffff; margin-top: 0;">Xin chào <strong>${userName || "Quý khách"}</strong>,</p>
					<p style="color: #94a3b8; font-size: 14px;">
						Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản GearZone của bạn. Dưới đây là mã xác thực OTP dùng một lần của bạn:
					</p>

					<!-- OTP Box -->
					<div style="text-align: center; margin: 30px 0;">
						<div style="display: inline-block; background: #070a11; border: 2px solid #ef4444; border-radius: 12px; padding: 18px 36px; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #ef4444;">
							${otp}
						</div>
						<p style="color: #ef4444; font-size: 12px; margin-top: 10px; font-weight: 500;">
							Mã có hiệu lực trong 15 phút
						</p>
					</div>

					<p style="color: #94a3b8; font-size: 13px; text-align: center;">
						Bạn có thể nhấn vào liên kết bên dưới để truy cập nhanh trang xác thực:
					</p>

					<div style="text-align: center; margin-top: 20px;">
						<a href="${resetLink}" style="display: inline-block; background: #ef4444; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 13px; font-weight: bold; text-transform: uppercase;">
							Đặt Lại Mật Khẩu
						</a>
					</div>

					<hr style="border: 0; border-top: 1px solid #1e293b; margin: 30px 0;" />

					<p style="color: #64748b; font-size: 12px; margin-bottom: 0;">
						* Vì lý do an toàn, tuyệt đối <strong>không chia sẻ mã này</strong> cho bất kỳ ai.<br />
						* Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này hoặc liên hệ hotline để được hỗ trợ.
					</p>
				</div>

				<!-- Footer -->
				<div style="background: #090d16; padding: 15px 20px; text-align: center; border-top: 1px solid #1e293b;">
					<p style="color: #475569; font-size: 11px; margin: 0;">
						© 2026 GearZone E-Commerce. All rights reserved.
					</p>
				</div>
			</div>
		</div>
		`;

		const mailOptions = {
			from: env.mail.from,
			to: toEmail,
			subject: `[GearZone] Mã xác nhận đặt lại mật khẩu của bạn: ${otp}`,
			html: htmlContent,
		};

		try {
			await this.transporter.sendMail(mailOptions);
			return true;
		} catch (error) {
			console.error("[EmailService Error] Lỗi khi gửi email:", error.message);
			throw new AppError(
				"Không thể gửi email xác thực lúc này. Vui lòng kiểm tra lại địa chỉ email hoặc thử lại sau!",
				500,
			);
		}
	}
}

export default new EmailService();

